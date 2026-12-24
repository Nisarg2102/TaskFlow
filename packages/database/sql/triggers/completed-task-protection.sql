-- Permanent completed-task immutability & narrow employee-deletion maintenance exception (CR-001 / TECH-REC-002)

CREATE OR REPLACE FUNCTION app.protect_completed_task()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted_at TIMESTAMPTZ(3);
BEGIN
  IF OLD.status <> 'COMPLETED' THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Completed task % cannot be deleted', OLD.id
      USING ERRCODE = '23514';
  END IF;

  -- Narrow completed employee-deletion maintenance exception:
  -- Only clearing current_assignee_id when that identity is permanently deleted and has no live account.
  IF OLD.current_assignee_id IS NOT NULL
     AND NEW.current_assignee_id IS NULL
     AND NEW.id = OLD.id
     AND NEW.task_id = OLD.task_id
     AND NEW.title = OLD.title
     AND NEW.entity_name = OLD.entity_name
     AND NEW.task_date = OLD.task_date
     AND NEW.description = OLD.description
     AND NEW.original_creator_id = OLD.original_creator_id
     AND NEW.current_assigner_id = OLD.current_assigner_id
     AND NEW.priority = OLD.priority
     AND NEW.status = OLD.status
     AND NEW.created_at = OLD.created_at
     AND NEW.assigned_at = OLD.assigned_at
     AND NEW.assigner_responsibility_since = OLD.assigner_responsibility_since
     AND NEW.last_modified_at = OLD.last_modified_at
     AND NEW.query_counter = OLD.query_counter
     AND NEW.creator_name_snapshot = OLD.creator_name_snapshot
     AND NEW.creator_role_snapshot = OLD.creator_role_snapshot
     AND NEW.version = OLD.version + 1
     AND NEW.updated_at >= OLD.updated_at
  THEN
    SELECT deleted_at INTO v_deleted_at
    FROM app.account_identities
    WHERE id = OLD.current_assignee_id;

    IF v_deleted_at IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM app.accounts WHERE id = OLD.current_assignee_id)
    THEN
      RETURN NEW;
    END IF;
  END IF;

  RAISE EXCEPTION 'Completed task % is immutable', OLD.id
    USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER trg_protect_completed_task
  BEFORE UPDATE OR DELETE ON app.tasks
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_completed_task();

CREATE OR REPLACE FUNCTION app.protect_completed_task_relationship()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_task_status app.task_status;
  v_deleted_at TIMESTAMPTZ(3);
BEGIN
  SELECT status INTO v_task_status
  FROM app.tasks
  WHERE id = OLD.task_id;

  IF v_task_status IS DISTINCT FROM 'COMPLETED' THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Assignment relationship % of completed task cannot be deleted', OLD.id
      USING ERRCODE = '23514';
  END IF;

  -- Narrow exception: closing an open relationship once for a permanently deleted completed assignee.
  IF OLD.closed_at IS NULL
     AND NEW.closed_at IS NOT NULL
     AND NEW.closure_source = 'COMPLETED_ASSIGNEE_DELETION'
     AND NEW.id = OLD.id
     AND NEW.task_id = OLD.task_id
     AND NEW.assigner_id = OLD.assigner_id
     AND NEW.employee_id = OLD.employee_id
     AND NEW.created_at = OLD.created_at
     AND NEW.creation_source = OLD.creation_source
     AND NEW.assigner_name_snapshot = OLD.assigner_name_snapshot
     AND NEW.assigner_role_snapshot = OLD.assigner_role_snapshot
     AND NEW.employee_name_snapshot = OLD.employee_name_snapshot
     AND NEW.employee_role_snapshot = OLD.employee_role_snapshot
  THEN
    SELECT deleted_at INTO v_deleted_at
    FROM app.account_identities
    WHERE id = OLD.employee_id;

    IF v_deleted_at IS NOT NULL
       AND NEW.closed_at = v_deleted_at
       AND NOT EXISTS (SELECT 1 FROM app.accounts WHERE id = OLD.employee_id)
    THEN
      RETURN NEW;
    END IF;
  END IF;

  RAISE EXCEPTION 'Assignment relationship % of completed task is immutable', OLD.id
    USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER trg_protect_completed_task_relationship
  BEFORE UPDATE OR DELETE ON app.assignment_relationships
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_completed_task_relationship();

CREATE OR REPLACE FUNCTION app.protect_completed_task_child()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_task_id UUID;
  v_task_status app.task_status;
BEGIN
  IF TG_TABLE_NAME = 'query_replies' THEN
    SELECT task_id INTO v_task_id
    FROM app.task_queries
    WHERE id = OLD.query_id;
  ELSE
    v_task_id := OLD.task_id;
  END IF;

  SELECT status INTO v_task_status
  FROM app.tasks
  WHERE id = v_task_id;

  IF v_task_status = 'COMPLETED' THEN
    RAISE EXCEPTION 'Child record in % of completed task % is immutable', TG_TABLE_NAME, v_task_id
      USING ERRCODE = '23514';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_protect_completed_submissions
  BEFORE UPDATE OR DELETE ON app.completion_submissions
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_completed_task_child();

CREATE TRIGGER trg_protect_completed_reassignments
  BEFORE DELETE ON app.task_reassignment_history
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_completed_task_child();

CREATE TRIGGER trg_protect_completed_queries
  BEFORE UPDATE OR DELETE ON app.task_queries
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_completed_task_child();

CREATE TRIGGER trg_protect_completed_query_replies
  BEFORE DELETE ON app.query_replies
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_completed_task_child();
