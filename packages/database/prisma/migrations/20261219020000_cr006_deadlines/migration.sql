ALTER TYPE app.notification_event_type ADD VALUE 'DEADLINE_ADVANCE';
ALTER TYPE app.notification_event_type ADD VALUE 'DEADLINE_TODAY';
ALTER TYPE app.notification_event_type ADD VALUE 'DEADLINE_OVERDUE';

ALTER TABLE app.tasks
 ADD deadline_at timestamptz(3),
 ADD deadline_revision integer NOT NULL DEFAULT 0 CHECK(deadline_revision>=0),
 ADD deadline_cycle uuid,
 ADD deadline_modified_at timestamptz(3),
 ADD deadline_modified_by_id uuid REFERENCES app.account_identities(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 ADD deadline_action text CHECK(deadline_action IN ('ADDED','UPDATED','REMOVED'));
CREATE INDEX task_deadline_idx ON app.tasks(deadline_at);
ALTER TABLE app.completion_submissions
 ADD deadline_at_submission timestamptz(3),
 ADD deadline_timeliness text NOT NULL DEFAULT 'NOT_APPLICABLE',
 ADD CHECK(deadline_timeliness=CASE WHEN deadline_at_submission IS NULL THEN 'NOT_APPLICABLE'
 WHEN submitted_at<=deadline_at_submission THEN 'ON_TIME' ELSE 'LATE' END);

CREATE FUNCTION app.capture_deadline() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF (OLD.deadline_at_submission,OLD.deadline_timeliness) IS DISTINCT FROM
     (NEW.deadline_at_submission,NEW.deadline_timeliness) THEN RAISE EXCEPTION 'Immutable deadline evidence'; END IF;
 ELSE
  SELECT deadline_at INTO NEW.deadline_at_submission FROM app.tasks WHERE id=NEW.task_id FOR UPDATE;
  NEW.deadline_timeliness:=CASE WHEN NEW.deadline_at_submission IS NULL THEN 'NOT_APPLICABLE'
    WHEN NEW.submitted_at<=NEW.deadline_at_submission THEN 'ON_TIME' ELSE 'LATE' END;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER capture_deadline BEFORE INSERT OR UPDATE ON app.completion_submissions
 FOR EACH ROW EXECUTE FUNCTION app.capture_deadline();

CREATE FUNCTION app.stamp_deadline() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF OLD.deadline_at IS DISTINCT FROM NEW.deadline_at THEN
  IF NEW.deadline_at<=clock_timestamp() OR NEW.status IN ('UNDER_REVIEW','COMPLETED')
   OR OLD.status='COMPLETED' OR (OLD.status='UNDER_REVIEW' AND
     (NEW.status<>'REOPENED' OR OLD.deadline_at IS NULL OR OLD.deadline_at>=clock_timestamp() OR NEW.deadline_at IS NULL))
   THEN RAISE EXCEPTION 'Invalid deadline change'; END IF;
  NEW.deadline_revision:=coalesce(OLD.deadline_revision,0)+1;
  NEW.deadline_cycle:=uuidv7();
  NEW.deadline_modified_at:=clock_timestamp();
  NEW.deadline_modified_by_id:=NEW.current_assigner_id;
  NEW.deadline_action:=CASE WHEN NEW.deadline_at IS NULL THEN 'REMOVED' WHEN OLD.deadline_at IS NULL THEN 'ADDED' ELSE 'UPDATED' END;
 ELSIF (NEW.deadline_revision,NEW.deadline_cycle,NEW.deadline_modified_at,NEW.deadline_modified_by_id,NEW.deadline_action)
 IS DISTINCT FROM (coalesce(OLD.deadline_revision,0),OLD.deadline_cycle,OLD.deadline_modified_at,OLD.deadline_modified_by_id,OLD.deadline_action)
 THEN RAISE EXCEPTION 'Deadline metadata is managed internally';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER stamp_deadline BEFORE INSERT OR UPDATE ON app.tasks FOR EACH ROW EXECUTE FUNCTION app.stamp_deadline();

-- Only pending work. The task's cycle UUID names a single revision across ownership changes.
CREATE TABLE app.deadline_jobs(
 task_id uuid REFERENCES app.tasks(id) ON DELETE CASCADE ON UPDATE RESTRICT,
 recipient uuid NOT NULL REFERENCES app.account_identities(id),
 event app.notification_event_type NOT NULL,
 revision integer NOT NULL,
 due_at timestamptz(3) NOT NULL,
 PRIMARY KEY(task_id,recipient,event)
);
CREATE INDEX deadline_due_idx ON app.deadline_jobs(due_at);

CREATE FUNCTION app.schedule_deadline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 today_at timestamptz;
 start_at timestamptz:=statement_timestamp();
 late boolean:=false;
BEGIN
 IF NEW.deadline_at IS NULL AND OLD.deadline_at IS NULL THEN RETURN NEW; END IF;
 IF (OLD.deadline_at,OLD.current_assignee_id,OLD.current_assigner_id,OLD.status)
 IS NOT DISTINCT FROM (NEW.deadline_at,NEW.current_assignee_id,NEW.current_assigner_id,NEW.status) THEN RETURN NEW; END IF;
 IF OLD.current_assignee_id IS NOT DISTINCT FROM NEW.current_assignee_id AND OLD.deadline_at=NEW.deadline_at
 AND OLD.status IN ('ASSIGNED','IN_PROGRESS','REOPENED') AND NEW.status IN ('ASSIGNED','IN_PROGRESS','REOPENED')
 THEN start_at:='-infinity'; END IF;
 DELETE FROM app.deadline_jobs WHERE task_id=NEW.id;
 IF NEW.deadline_at IS NULL OR NEW.status='COMPLETED' THEN RETURN NEW; END IF;
 IF NEW.status='UNDER_REVIEW' THEN
  SELECT EXISTS(SELECT FROM app.completion_submissions WHERE task_id=NEW.id AND status='PENDING' AND deadline_timeliness='LATE') INTO late;
  IF NOT late THEN RETURN NEW; END IF;
 END IF;
 today_at:=((NEW.deadline_at AT TIME ZONE 'Asia/Kolkata')::date + time '09:00') AT TIME ZONE 'Asia/Kolkata';
 INSERT INTO app.deadline_jobs(task_id,recipient,event,revision,due_at)
 SELECT NEW.id,v.who,v.kind::app.notification_event_type,NEW.deadline_revision,v.due
 FROM (VALUES
 (NEW.current_assignee_id,'DEADLINE_ADVANCE',NEW.deadline_at-interval '24 hours'),
 (NEW.current_assignee_id,'DEADLINE_TODAY',today_at),
 (NEW.current_assignee_id,'DEADLINE_OVERDUE',NEW.deadline_at+interval '1 millisecond'),
 (NEW.current_assigner_id,'DEADLINE_OVERDUE',NEW.deadline_at+interval '1 millisecond')
 ) v(who,kind,due)
 WHERE v.who IS NOT NULL AND (NOT late OR v.who=NEW.current_assigner_id)
 AND (v.kind='DEADLINE_OVERDUE' OR (v.due>=greatest(start_at,NEW.deadline_modified_at) AND v.due<=NEW.deadline_at))
 AND NOT EXISTS(SELECT FROM app.notification_event_receipts r WHERE r.business_event_id=NEW.deadline_cycle
 AND r.recipient_identity_id=v.who AND r.event_type=v.kind::app.notification_event_type)
 ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE TRIGGER schedule_deadline AFTER INSERT OR UPDATE ON app.tasks FOR EACH ROW EXECUTE FUNCTION app.schedule_deadline();
REVOKE ALL ON FUNCTION app.schedule_deadline() FROM PUBLIC;

CREATE FUNCTION app.dispatch_due_deadlines() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 j app.deadline_jobs%ROWTYPE;
 t app.tasks%ROWTYPE;
 fired timestamptz;
 delivered integer:=0;
 overdue boolean;
BEGIN
 IF pg_is_in_recovery() THEN RETURN 0; END IF;
 FOR j IN SELECT * FROM app.deadline_jobs WHERE due_at<=statement_timestamp() ORDER BY due_at LIMIT 20 LOOP
  PERFORM FROM app.accounts WHERE id=j.recipient AND status='ACTIVE' FOR SHARE SKIP LOCKED;
  IF NOT FOUND THEN CONTINUE; END IF;
  SELECT * INTO t FROM app.tasks WHERE id=j.task_id FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN CONTINUE; END IF;
  DELETE FROM app.deadline_jobs WHERE task_id=t.id AND recipient=j.recipient AND event=j.event AND revision=j.revision AND due_at=j.due_at;
  IF NOT FOUND THEN CONTINUE; END IF;
  fired:=clock_timestamp();
  overdue:=j.event='DEADLINE_OVERDUE';
  IF t.deadline_at IS NULL OR t.deadline_revision<>j.revision OR t.status='COMPLETED'
    OR (t.deadline_at<fired)<>overdue
    OR (j.recipient IS DISTINCT FROM t.current_assignee_id AND NOT (overdue AND j.recipient=t.current_assigner_id))
    OR (t.status='UNDER_REVIEW' AND (j.recipient<>t.current_assigner_id OR NOT EXISTS(
       SELECT FROM app.completion_submissions WHERE task_id=t.id AND status='PENDING' AND deadline_timeliness='LATE')))
    THEN CONTINUE; END IF;
  INSERT INTO app.notification_event_receipts(business_event_id,recipient_identity_id,event_type)
    VALUES(t.deadline_cycle,j.recipient,j.event) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN CONTINUE; END IF;
  INSERT INTO app.notifications(recipient_account_id,business_event_id,event_type,category,title,summary,destination_type,destination_task_id,created_at)
   VALUES(j.recipient,uuidv7(),j.event,'TASK_MANAGEMENT',
    CASE WHEN t.status='UNDER_REVIEW' THEN 'Task submitted late'
         WHEN overdue AND j.recipient=t.current_assigner_id THEN 'Assigned task overdue'
         WHEN overdue THEN 'Task overdue' WHEN j.event='DEADLINE_TODAY' THEN 'Task due today' ELSE 'Task deadline approaching' END,
    t.task_id||' — '||t.title||' · Deadline '||to_char(t.deadline_at AT TIME ZONE 'Asia/Kolkata','DD Mon YYYY, HH24:MI')||' IST',
    'TASK',t.id,fired);
  INSERT INTO app.synchronization_revisions AS s(account_id,domain,revision,updated_at)
   VALUES(j.recipient,'NOTIFICATIONS',1,fired)
   ON CONFLICT(account_id,domain) DO UPDATE SET revision=s.revision+1,updated_at=excluded.updated_at;
  delivered:=delivered+1;
 END LOOP;
 RETURN delivered;
END $$;
REVOKE ALL ON FUNCTION app.dispatch_due_deadlines() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.dispatch_due_deadlines() TO app_worker;
