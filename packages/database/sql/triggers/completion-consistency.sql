-- Completion submission immutability and deferred task/completion consistency triggers

CREATE OR REPLACE FUNCTION app.protect_completion_submission()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.task_id IS DISTINCT FROM OLD.task_id
     OR NEW.assignment_relationship_id IS DISTINCT FROM OLD.assignment_relationship_id
     OR NEW.submitted_by_id IS DISTINCT FROM OLD.submitted_by_id
     OR NEW.remarks IS DISTINCT FROM OLD.remarks
     OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at
  THEN
    RAISE EXCEPTION 'Immutable completion submission content modification'
      USING ERRCODE = '23514';
  END IF;

  IF OLD.status IN ('ACCEPTED', 'REJECTED', 'SUPERSEDED') THEN
    RAISE EXCEPTION 'Finalized completion submission cannot be modified'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_completion_submission
  BEFORE UPDATE ON app.completion_submissions
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_completion_submission();

CREATE OR REPLACE FUNCTION app.verify_completion_consistency()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_task_id UUID;
  v_task_status app.task_status;
  v_pending_count INTEGER;
  v_accepted_count INTEGER;
  v_accepted app.completion_submissions%ROWTYPE;
  v_rel app.assignment_relationships%ROWTYPE;
  v_identity app.account_identities%ROWTYPE;
BEGIN
  IF TG_TABLE_NAME = 'tasks' THEN
    v_task_id := COALESCE(NEW.id, OLD.id);
  ELSE
    v_task_id := COALESCE(NEW.task_id, OLD.task_id);
  END IF;

  SELECT status INTO v_task_status
  FROM app.tasks
  WHERE id = v_task_id;

  -- Skip legitimately deleted tasks
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT
    COUNT(*) FILTER (WHERE status = 'PENDING'),
    COUNT(*) FILTER (WHERE status = 'ACCEPTED')
  INTO v_pending_count, v_accepted_count
  FROM app.completion_submissions
  WHERE task_id = v_task_id;

  IF v_task_status = 'UNDER_REVIEW' THEN
    IF v_pending_count <> 1 OR v_accepted_count <> 0 THEN
      RAISE EXCEPTION 'UNDER_REVIEW task % must have 1 pending and 0 accepted submissions', v_task_id
        USING ERRCODE = '23514';
    END IF;
  ELSIF v_task_status = 'COMPLETED' THEN
    IF v_pending_count <> 0 OR v_accepted_count <> 1 THEN
      RAISE EXCEPTION 'COMPLETED task % must have 0 pending and 1 accepted submission', v_task_id
        USING ERRCODE = '23514';
    END IF;

    SELECT * INTO v_accepted
    FROM app.completion_submissions
    WHERE task_id = v_task_id
      AND status = 'ACCEPTED';

    SELECT * INTO v_rel
    FROM app.assignment_relationships
    WHERE id = v_accepted.assignment_relationship_id;

    IF v_accepted.assigner_name_snapshot IS DISTINCT FROM v_rel.assigner_name_snapshot
       OR v_accepted.assigner_role_snapshot IS DISTINCT FROM v_rel.assigner_role_snapshot
    THEN
      RAISE EXCEPTION 'Accepted completion % assigner snapshots must match original relationship', v_accepted.id
        USING ERRCODE = '23514';
    END IF;

    IF v_accepted.employee_snapshot_source = 'DELETION_SNAPSHOT' THEN
      SELECT * INTO v_identity
      FROM app.account_identities
      WHERE id = v_accepted.submitted_by_id;

      IF v_identity.deleted_at IS NULL
         OR v_accepted.employee_snapshot_at IS DISTINCT FROM v_identity.historical_captured_at
         OR v_accepted.completed_employee_name IS DISTINCT FROM v_identity.historical_name
         OR v_accepted.completed_employee_role IS DISTINCT FROM v_identity.historical_role
      THEN
        RAISE EXCEPTION 'Accepted completion % deletion snapshot does not match identity evidence', v_accepted.id
          USING ERRCODE = '23514';
      END IF;
    END IF;
  ELSE
    IF v_pending_count <> 0 OR v_accepted_count <> 0 THEN
      RAISE EXCEPTION 'Task % with status % must have 0 pending and 0 accepted submissions', v_task_id, v_task_status
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_verify_completion_consistency_tasks
  AFTER INSERT OR UPDATE OR DELETE ON app.tasks
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION app.verify_completion_consistency();

CREATE CONSTRAINT TRIGGER trg_verify_completion_consistency_submissions
  AFTER INSERT OR UPDATE OR DELETE ON app.completion_submissions
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION app.verify_completion_consistency();
