-- Assignment relationship immutability and deferred task/relationship consistency triggers

CREATE OR REPLACE FUNCTION app.protect_assignment_relationship()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.task_id IS DISTINCT FROM OLD.task_id
     OR NEW.assigner_id IS DISTINCT FROM OLD.assigner_id
     OR NEW.employee_id IS DISTINCT FROM OLD.employee_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.creation_source IS DISTINCT FROM OLD.creation_source
     OR NEW.assigner_name_snapshot IS DISTINCT FROM OLD.assigner_name_snapshot
     OR NEW.assigner_role_snapshot IS DISTINCT FROM OLD.assigner_role_snapshot
     OR NEW.employee_name_snapshot IS DISTINCT FROM OLD.employee_name_snapshot
     OR NEW.employee_role_snapshot IS DISTINCT FROM OLD.employee_role_snapshot
  THEN
    RAISE EXCEPTION 'Immutable assignment relationship modification'
      USING ERRCODE = '23514';
  END IF;

  IF OLD.closed_at IS NOT NULL
     AND (NEW.closed_at IS DISTINCT FROM OLD.closed_at
          OR NEW.closure_source IS DISTINCT FROM OLD.closure_source)
  THEN
    RAISE EXCEPTION 'Closed assignment relationship cannot be reopened or altered'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_assignment_relationship
  BEFORE UPDATE ON app.assignment_relationships
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_assignment_relationship();

CREATE OR REPLACE FUNCTION app.verify_assignment_consistency()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_task_id UUID;
  v_task app.tasks%ROWTYPE;
  v_open_count INTEGER;
  v_active_rel app.assignment_relationships%ROWTYPE;
BEGIN
  IF TG_TABLE_NAME = 'tasks' THEN
    v_task_id := COALESCE(NEW.id, OLD.id);
  ELSE
    v_task_id := COALESCE(NEW.task_id, OLD.task_id);
  END IF;

  SELECT * INTO v_task
  FROM app.tasks
  WHERE id = v_task_id;

  -- Skip legitimately deleted tasks
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COUNT(*) INTO v_open_count
  FROM app.assignment_relationships
  WHERE task_id = v_task_id
    AND closed_at IS NULL;

  IF v_task.current_assignee_id IS NULL THEN
    IF v_open_count <> 0 THEN
      RAISE EXCEPTION 'Unassigned task % must have zero active assignment relationships (found %)',
        v_task_id, v_open_count
        USING ERRCODE = '23514';
    END IF;
  ELSE
    IF v_open_count <> 1 THEN
      RAISE EXCEPTION 'Assigned task % must have exactly one active assignment relationship (found %)',
        v_task_id, v_open_count
        USING ERRCODE = '23514';
    END IF;

    SELECT * INTO v_active_rel
    FROM app.assignment_relationships
    WHERE task_id = v_task_id
      AND closed_at IS NULL;

    IF v_active_rel.assigner_id <> v_task.current_assigner_id
       OR v_active_rel.employee_id <> v_task.current_assignee_id
    THEN
      RAISE EXCEPTION 'Active assignment relationship does not match task % participants',
        v_task_id
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_verify_assignment_consistency_tasks
  AFTER INSERT OR UPDATE OR DELETE ON app.tasks
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION app.verify_assignment_consistency();

CREATE CONSTRAINT TRIGGER trg_verify_assignment_consistency_relationships
  AFTER INSERT OR UPDATE OR DELETE ON app.assignment_relationships
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION app.verify_assignment_consistency();
