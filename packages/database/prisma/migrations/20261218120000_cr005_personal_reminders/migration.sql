ALTER TYPE app.notification_event_type ADD VALUE 'PERSONAL_TASK_REMINDER';

-- Pending until triggered. Cancellation removes the row, clearing removes trigger metadata.
CREATE TABLE app.personal_task_reminders (
 id uuid PRIMARY KEY DEFAULT uuidv7(),
 task_id uuid NOT NULL REFERENCES app.tasks(id) ON UPDATE RESTRICT ON DELETE CASCADE,
 employee_id uuid NOT NULL REFERENCES app.accounts(id) ON UPDATE RESTRICT ON DELETE CASCADE,
 assignment_relationship_id uuid NOT NULL REFERENCES app.assignment_relationships(id) ON UPDATE RESTRICT ON DELETE CASCADE,
 remind_at timestamptz(3) NOT NULL,
 triggered_at timestamptz(3),
 notification_id uuid UNIQUE REFERENCES app.notifications(id) ON UPDATE RESTRICT ON DELETE CASCADE,
 created_at timestamptz(3) NOT NULL DEFAULT now(),
 updated_at timestamptz(3) NOT NULL DEFAULT now(),
 version integer NOT NULL DEFAULT 1 CHECK (version > 0),
 CHECK ((triggered_at IS NULL) = (notification_id IS NULL) AND triggered_at >= remind_at OR
        (triggered_at IS NULL AND notification_id IS NULL))
);
CREATE UNIQUE INDEX one_pending_reminder ON app.personal_task_reminders(employee_id,task_id) WHERE triggered_at IS NULL;
CREATE INDEX due_reminders ON app.personal_task_reminders(remind_at,id) WHERE triggered_at IS NULL;
CREATE INDEX reminder_assignment ON app.personal_task_reminders(assignment_relationship_id);
CREATE INDEX reminder_task ON app.personal_task_reminders(task_id);
CREATE INDEX reminder_employee ON app.personal_task_reminders(employee_id);
GRANT SELECT,INSERT,DELETE ON app.personal_task_reminders TO app_api;
GRANT UPDATE(remind_at,updated_at,version) ON app.personal_task_reminders TO app_api;

CREATE FUNCTION app.check_reminder() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.triggered_at IS NOT NULL OR NOT EXISTS (
   SELECT FROM app.accounts a JOIN app.tasks t ON t.current_assignee_id=a.id
   JOIN app.assignment_relationships r ON r.task_id=t.id AND r.employee_id=a.id
   WHERE a.id=NEW.employee_id AND a.role IN ('HEAD','HOD','MEMBER') AND a.status='ACTIVE'
   AND t.id=NEW.task_id AND t.status IN ('ASSIGNED','IN_PROGRESS','REOPENED')
   AND r.id=NEW.assignment_relationship_id AND r.closed_at IS NULL
   FOR SHARE OF a,t,r
 ) THEN RAISE EXCEPTION 'Invalid reminder assignment'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER check_reminder BEFORE INSERT OR UPDATE OF remind_at,employee_id,task_id,assignment_relationship_id
ON app.personal_task_reminders FOR EACH ROW EXECUTE FUNCTION app.check_reminder();

-- Runs synchronously in the originating workflow, including bulk operations.
CREATE FUNCTION app.cancel_personal_reminders() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF TG_TABLE_NAME='tasks' THEN
  DELETE FROM app.personal_task_reminders WHERE task_id=OLD.id AND triggered_at IS NULL;
 ELSIF TG_TABLE_NAME='accounts' THEN
  DELETE FROM app.personal_task_reminders WHERE employee_id=OLD.id AND triggered_at IS NULL;
 ELSE
  DELETE FROM app.personal_task_reminders WHERE assignment_relationship_id=OLD.id AND triggered_at IS NULL;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER cancel_task_reminder AFTER UPDATE OF current_assignee_id,status ON app.tasks
 FOR EACH ROW WHEN (OLD.current_assignee_id IS DISTINCT FROM NEW.current_assignee_id OR NEW.status IN ('UNDER_REVIEW','COMPLETED'))
 EXECUTE FUNCTION app.cancel_personal_reminders();
CREATE TRIGGER cancel_employee_reminder AFTER UPDATE OF role,status ON app.accounts
 FOR EACH ROW WHEN (NEW.role IS NULL OR NEW.role NOT IN ('HEAD','HOD','MEMBER') OR NEW.status <> 'ACTIVE')
 EXECUTE FUNCTION app.cancel_personal_reminders();
CREATE TRIGGER cancel_assignment_reminder AFTER UPDATE OF closed_at ON app.assignment_relationships
 FOR EACH ROW WHEN (NEW.closed_at IS NOT NULL) EXECUTE FUNCTION app.cancel_personal_reminders();

CREATE FUNCTION app.dispatch_due_reminders() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 candidate record;
 label text;
 nid uuid;
 fired timestamptz(3);
 delivered integer := 0;
BEGIN
 IF pg_is_in_recovery() THEN RETURN 0; END IF;
 FOR candidate IN SELECT * FROM app.personal_task_reminders
 WHERE triggered_at IS NULL AND remind_at <= statement_timestamp() ORDER BY remind_at,id LIMIT 20 LOOP
  -- Never wait behind a workflow while holding a reminder lock.
  PERFORM FROM app.accounts WHERE id=candidate.employee_id FOR SHARE SKIP LOCKED;
  IF NOT FOUND THEN CONTINUE; END IF;
  PERFORM FROM app.tasks WHERE id=candidate.task_id FOR SHARE SKIP LOCKED;
  IF NOT FOUND THEN CONTINUE; END IF;
  PERFORM FROM app.assignment_relationships WHERE id=candidate.assignment_relationship_id FOR SHARE SKIP LOCKED;
  IF NOT FOUND THEN CONTINUE; END IF;
  PERFORM FROM app.personal_task_reminders WHERE id=candidate.id AND version=candidate.version
   AND triggered_at IS NULL AND remind_at<=clock_timestamp() FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN CONTINUE; END IF;
  SELECT t.task_id INTO label FROM app.tasks t JOIN app.accounts a ON t.current_assignee_id=a.id
   JOIN app.assignment_relationships r ON r.task_id=t.id AND r.employee_id=a.id
   WHERE t.id=candidate.task_id AND a.id=candidate.employee_id AND a.status='ACTIVE'
    AND a.role IN ('HEAD','HOD','MEMBER') AND t.status IN ('ASSIGNED','IN_PROGRESS','REOPENED')
    AND r.id=candidate.assignment_relationship_id AND r.closed_at IS NULL;
  IF NOT FOUND THEN
   DELETE FROM app.personal_task_reminders WHERE id=candidate.id;
   CONTINUE;
  END IF;
  fired:=clock_timestamp();
  INSERT INTO app.notification_event_receipts(business_event_id,recipient_identity_id,event_type,created_at)
   VALUES(candidate.id,candidate.employee_id,'PERSONAL_TASK_REMINDER',fired) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN
   DELETE FROM app.personal_task_reminders WHERE id=candidate.id;
   CONTINUE;
  END IF;
  INSERT INTO app.notifications(recipient_account_id,business_event_id,event_type,category,title,summary,destination_type,destination_task_id,created_at)
   VALUES(candidate.employee_id,candidate.id,'PERSONAL_TASK_REMINDER','TASK_MANAGEMENT','Personal Task Reminder',
    'You set a reminder for this task. '||label,'TASK',candidate.task_id,fired) RETURNING id INTO nid;
  UPDATE app.personal_task_reminders SET triggered_at=fired,updated_at=fired,notification_id=nid,version=version+1 WHERE id=candidate.id;
  INSERT INTO app.synchronization_revisions AS s(account_id,domain,revision,updated_at)
   VALUES(candidate.employee_id,'NOTIFICATIONS',1,fired),(candidate.employee_id,'TASKS',1,fired)
   ON CONFLICT(account_id,domain) DO UPDATE SET revision=s.revision+1,updated_at=excluded.updated_at;
  delivered:=delivered+1;
 END LOOP;
 RETURN delivered;
END $$;
REVOKE ALL ON FUNCTION app.dispatch_due_reminders() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.dispatch_due_reminders() TO app_worker;
