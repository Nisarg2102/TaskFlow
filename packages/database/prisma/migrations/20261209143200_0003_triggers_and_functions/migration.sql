-- Immutable record protection triggers

CREATE OR REPLACE FUNCTION app.protect_task_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.task_id IS DISTINCT FROM OLD.task_id
     OR NEW.original_creator_id IS DISTINCT FROM OLD.original_creator_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.creator_name_snapshot IS DISTINCT FROM OLD.creator_name_snapshot
     OR NEW.creator_role_snapshot IS DISTINCT FROM OLD.creator_role_snapshot
  THEN
    RAISE EXCEPTION 'Immutable task identity modification'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_task_identity
  BEFORE UPDATE ON app.tasks
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_task_identity();

CREATE OR REPLACE FUNCTION app.protect_registration_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Registration requests cannot be deleted'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.request_id IS DISTINCT FROM OLD.request_id
     OR NEW.applicant_identity_id IS DISTINCT FROM OLD.applicant_identity_id
     OR NEW.full_name IS DISTINCT FROM OLD.full_name
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.requested_role IS DISTINCT FROM OLD.requested_role
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Immutable registration request field modification'
      USING ERRCODE = '23514';
  END IF;

  IF OLD.status IN ('APPROVED', 'REJECTED') THEN
    RAISE EXCEPTION 'Finalized registration decision cannot be modified'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_registration_request
  BEFORE UPDATE OR DELETE ON app.registration_requests
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_registration_request();

CREATE OR REPLACE FUNCTION app.reject_row_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  RAISE EXCEPTION 'Immutable record in %.% cannot be updated', TG_TABLE_SCHEMA, TG_TABLE_NAME
    USING ERRCODE = '23514';
END;
$$;

CREATE OR REPLACE FUNCTION app.reject_row_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  RAISE EXCEPTION 'Accountability record in %.% cannot be deleted', TG_TABLE_SCHEMA, TG_TABLE_NAME
    USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER trg_immutable_task_reassignment_history
  BEFORE UPDATE ON app.task_reassignment_history
  FOR EACH ROW
  EXECUTE FUNCTION app.reject_row_update();

CREATE TRIGGER trg_immutable_query_replies
  BEFORE UPDATE ON app.query_replies
  FOR EACH ROW
  EXECUTE FUNCTION app.reject_row_update();

CREATE TRIGGER trg_immutable_employee_deletion_records_update
  BEFORE UPDATE ON app.employee_deletion_records
  FOR EACH ROW
  EXECUTE FUNCTION app.reject_row_update();

CREATE TRIGGER trg_immutable_employee_deletion_records_delete
  BEFORE DELETE ON app.employee_deletion_records
  FOR EACH ROW
  EXECUTE FUNCTION app.reject_row_delete();

CREATE TRIGGER trg_immutable_task_deletion_records_update
  BEFORE UPDATE ON app.task_deletion_records
  FOR EACH ROW
  EXECUTE FUNCTION app.reject_row_update();

CREATE TRIGGER trg_immutable_task_deletion_records_delete
  BEFORE DELETE ON app.task_deletion_records
  FOR EACH ROW
  EXECUTE FUNCTION app.reject_row_delete();

CREATE TRIGGER trg_immutable_notification_event_receipts
  BEFORE UPDATE ON app.notification_event_receipts
  FOR EACH ROW
  EXECUTE FUNCTION app.reject_row_update();

CREATE TRIGGER trg_immutable_idempotency_records
  BEFORE UPDATE ON app.idempotency_records
  FOR EACH ROW
  EXECUTE FUNCTION app.reject_row_update();

CREATE OR REPLACE FUNCTION app.protect_task_query_immutable()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.task_id IS DISTINCT FROM OLD.task_id
     OR NEW.assignment_relationship_id IS DISTINCT FROM OLD.assignment_relationship_id
     OR NEW.query_number IS DISTINCT FROM OLD.query_number
     OR NEW.created_by_id IS DISTINCT FROM OLD.created_by_id
     OR NEW.message IS DISTINCT FROM OLD.message
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.author_name_snapshot IS DISTINCT FROM OLD.author_name_snapshot
     OR NEW.author_role_snapshot IS DISTINCT FROM OLD.author_role_snapshot
  THEN
    RAISE EXCEPTION 'Immutable task query field modification'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_task_query_immutable
  BEFORE UPDATE ON app.task_queries
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_task_query_immutable();

-- Prevent rewriting notification destinations to a different target (SCHEMA_CONTRACT_AMENDMENTS.md)
CREATE OR REPLACE FUNCTION app.protect_notification_destination_rewrite()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.recipient_account_id IS DISTINCT FROM OLD.recipient_account_id
     OR NEW.business_event_id IS DISTINCT FROM OLD.business_event_id
     OR NEW.event_type IS DISTINCT FROM OLD.event_type
     OR NEW.category IS DISTINCT FROM OLD.category
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.summary IS DISTINCT FROM OLD.summary
     OR NEW.affected_count IS DISTINCT FROM OLD.affected_count
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Immutable notification metadata modification'
      USING ERRCODE = '23514';
  END IF;

  IF (NEW.destination_type IS DISTINCT FROM OLD.destination_type
      OR NEW.destination_task_id IS DISTINCT FROM OLD.destination_task_id
      OR NEW.destination_submission_id IS DISTINCT FROM OLD.destination_submission_id
      OR NEW.destination_query_id IS DISTINCT FROM OLD.destination_query_id
      OR NEW.destination_registration_id IS DISTINCT FROM OLD.destination_registration_id
      OR NEW.destination_identity_id IS DISTINCT FROM OLD.destination_identity_id
      OR NEW.destination_email_change_id IS DISTINCT FROM OLD.destination_email_change_id)
     AND NEW.destination_type <> 'NONE'
  THEN
    RAISE EXCEPTION 'Notification destination cannot be rewritten to another target'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_notification_destination_rewrite
  BEFORE UPDATE ON app.notifications
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_notification_destination_rewrite();

-- Narrow cleanup-detachment rule for optional security references (SCHEMA_CONTRACT_AMENDMENTS.md)
CREATE OR REPLACE FUNCTION app.protect_otp_cleanup_reference()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF NEW.email_change_request_id IS DISTINCT FROM OLD.email_change_request_id THEN
    IF NEW.email_change_request_id IS NOT NULL THEN
      RAISE EXCEPTION 'OTP email_change_request_id cannot be reassigned'
        USING ERRCODE = '23514';
    END IF;
    IF OLD.status = 'ACTIVE' THEN
      RAISE EXCEPTION 'Active OTP email_change_request_id cannot be cleared'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_otp_cleanup_reference
  BEFORE UPDATE ON app.otp_challenges
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_otp_cleanup_reference();

CREATE OR REPLACE FUNCTION app.protect_outbox_cleanup_reference()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF NEW.otp_challenge_id IS DISTINCT FROM OLD.otp_challenge_id THEN
    IF NEW.otp_challenge_id IS NOT NULL THEN
      RAISE EXCEPTION 'Outbox otp_challenge_id cannot be reassigned'
        USING ERRCODE = '23514';
    END IF;
    IF OLD.status NOT IN ('ACCEPTED', 'FAILED', 'CANCELLED')
       OR NEW.protected_payload IS NOT NULL
    THEN
      RAISE EXCEPTION 'Outbox otp_challenge_id cannot be cleared while non-terminal or carrying payload'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_outbox_cleanup_reference
  BEFORE UPDATE ON app.email_outbox
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_outbox_cleanup_reference();
-- Permanent identity and protected system account triggers

CREATE OR REPLACE FUNCTION app.protect_account_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Permanent account identities cannot be deleted'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Immutable account identity field modification'
      USING ERRCODE = '23514';
  END IF;

  IF OLD.deleted_at IS NOT NULL THEN
    IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
       OR NEW.historical_name IS DISTINCT FROM OLD.historical_name
       OR NEW.historical_role IS DISTINCT FROM OLD.historical_role
       OR NEW.historical_captured_at IS DISTINCT FROM OLD.historical_captured_at
    THEN
      RAISE EXCEPTION 'Deleted permanent identity cannot be reactivated or altered'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    IF EXISTS (SELECT 1 FROM app.accounts WHERE id = NEW.id) THEN
      RAISE EXCEPTION 'Live account must be removed before marking permanent identity deleted'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_account_identity
  BEFORE UPDATE OR DELETE ON app.account_identities
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_account_identity();

CREATE OR REPLACE FUNCTION app.protect_live_account()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted_at TIMESTAMPTZ(3);
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.is_system_account THEN
      RAISE EXCEPTION 'Protected system account cannot be deleted'
        USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  END IF;

  SELECT deleted_at INTO v_deleted_at
  FROM app.account_identities
  WHERE id = NEW.id;

  IF v_deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Deleted permanent identity cannot hold a live account'
      USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.is_system_account IS DISTINCT FROM OLD.is_system_account
    THEN
      RAISE EXCEPTION 'Immutable live account field modification'
        USING ERRCODE = '23514';
    END IF;

    IF OLD.is_system_account AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Protected system account role cannot be modified'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_live_account
  BEFORE INSERT OR UPDATE OR DELETE ON app.accounts
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_live_account();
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
-- Canonical worker claim and lease renewal SQL functions (TECH-REC-001 v1.1 §§21, 23)

CREATE OR REPLACE FUNCTION app.claim_email_outbox_events(
  p_batch_size INTEGER,
  p_worker_id TEXT
)
RETURNS TABLE (
  id UUID,
  lease_token UUID,
  lease_expires_at TIMESTAMPTZ(3),
  attempt_count INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 20 THEN
    RAISE EXCEPTION 'Invalid claim batch size: %', p_batch_size
      USING ERRCODE = '22023';
  END IF;

  IF p_worker_id IS NULL OR char_length(btrim(p_worker_id)) = 0 THEN
    RAISE EXCEPTION 'Worker identity is required'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH candidates AS (
    SELECT eo.id
    FROM app.email_outbox AS eo
    WHERE eo.status IN ('PENDING', 'RETRY_SCHEDULED')
      AND eo.next_attempt_at <= clock_timestamp()
      AND eo.attempt_count < 5
    ORDER BY eo.next_attempt_at, eo.id
    LIMIT LEAST(p_batch_size, 20)
    FOR UPDATE SKIP LOCKED
  )
  UPDATE app.email_outbox AS e
  SET status = 'PROCESSING',
      lease_owner = p_worker_id,
      lease_token = uuidv7(),
      lease_expires_at = clock_timestamp() + INTERVAL '60 seconds',
      updated_at = clock_timestamp()
  FROM candidates AS c
  WHERE e.id = c.id
  RETURNING e.id, e.lease_token, e.lease_expires_at, e.attempt_count;
END;
$$;

CREATE OR REPLACE FUNCTION app.renew_email_outbox_lease(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID
)
RETURNS TABLE (
  id UUID,
  lease_expires_at TIMESTAMPTZ(3)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
BEGIN
  RETURN QUERY
  UPDATE app.email_outbox AS e
  SET lease_expires_at = clock_timestamp() + INTERVAL '60 seconds',
      updated_at = clock_timestamp()
  WHERE e.id = p_outbox_id
    AND e.status = 'PROCESSING'
    AND e.lease_owner = p_worker_id
    AND e.lease_token = p_lease_token
    AND e.lease_expires_at > clock_timestamp()
  RETURNING e.id, e.lease_expires_at;
END;
$$;

REVOKE ALL ON FUNCTION app.claim_email_outbox_events(INTEGER, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.renew_email_outbox_lease(UUID, TEXT, UUID) FROM PUBLIC;
-- Canonical worker attempt reservation, fenced finalization, and expired lease recovery (TECH-REC-001 v1.1 §§22, 25-29)

CREATE OR REPLACE FUNCTION app.reserve_email_delivery_attempt(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID
)
RETURNS TABLE (
  attempt_id UUID,
  outbox_id UUID,
  attempt_number INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
BEGIN
  RETURN QUERY
  WITH reserved AS (
    UPDATE app.email_outbox AS e
    SET attempt_count = e.attempt_count + 1,
        updated_at = clock_timestamp()
    WHERE e.id = p_outbox_id
      AND e.status = 'PROCESSING'
      AND e.lease_owner = p_worker_id
      AND e.lease_token = p_lease_token
      AND e.lease_expires_at > clock_timestamp()
      AND e.attempt_count < 5
      AND NOT EXISTS (
        SELECT 1
        FROM app.email_delivery_attempts AS a
        WHERE a.outbox_id = p_outbox_id
          AND a.lease_token = p_lease_token
          AND a.status = 'STARTED'
      )
    RETURNING e.id, e.attempt_count, e.lease_token
  )
  INSERT INTO app.email_delivery_attempts (
    id,
    outbox_id,
    attempt_number,
    worker_id,
    lease_token,
    status,
    started_at
  )
  SELECT
    uuidv7(),
    r.id,
    r.attempt_count,
    p_worker_id,
    r.lease_token,
    'STARTED',
    clock_timestamp()
  FROM reserved AS r
  RETURNING id AS attempt_id, email_delivery_attempts.outbox_id, email_delivery_attempts.attempt_number;
END;
$$;

CREATE OR REPLACE FUNCTION app.finalize_email_outbox_accepted(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID,
  p_provider_message_id TEXT,
  p_provider_status_code INTEGER,
  p_duration_ms INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := clock_timestamp();
  v_outbox_updated INTEGER := 0;
  v_attempt_updated INTEGER := 0;
BEGIN
  UPDATE app.email_outbox
  SET status = 'ACCEPTED',
      provider_message_id = p_provider_message_id,
      accepted_at = v_now,
      terminal_at = v_now,
      next_attempt_at = NULL,
      lease_owner = NULL,
      lease_token = NULL,
      lease_expires_at = NULL,
      protected_payload = NULL,
      updated_at = v_now
  WHERE id = p_outbox_id
    AND status = 'PROCESSING'
    AND lease_owner = p_worker_id
    AND lease_token = p_lease_token
    AND lease_expires_at > v_now;

  GET DIAGNOSTICS v_outbox_updated = ROW_COUNT;
  IF v_outbox_updated <> 1 THEN
    RETURN FALSE;
  END IF;

  UPDATE app.email_delivery_attempts
  SET status = 'ACCEPTED',
      finished_at = v_now,
      provider_message_id = p_provider_message_id,
      provider_status_code = p_provider_status_code,
      duration_ms = p_duration_ms
  WHERE outbox_id = p_outbox_id
    AND lease_token = p_lease_token
    AND worker_id = p_worker_id
    AND status = 'STARTED';

  GET DIAGNOSTICS v_attempt_updated = ROW_COUNT;
  IF v_attempt_updated <> 1 THEN
    RAISE EXCEPTION 'Missing matching STARTED attempt for outbox %', p_outbox_id
      USING ERRCODE = '23514';
  END IF;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION app.finalize_email_outbox_retry_or_fail(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID,
  p_attempt_outcome app.email_delivery_attempt_outcome,
  p_error_code TEXT,
  p_provider_status_code INTEGER,
  p_duration_ms INTEGER,
  p_next_attempt_at TIMESTAMPTZ(3),
  p_terminal_failure BOOLEAN
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := clock_timestamp();
  v_attempt_count INTEGER;
  v_is_terminal BOOLEAN;
  v_attempt_updated INTEGER := 0;
BEGIN
  IF p_attempt_outcome NOT IN ('FAILED', 'OUTCOME_UNKNOWN', 'CANCELLED') THEN
    RAISE EXCEPTION 'Invalid final attempt outcome: %', p_attempt_outcome
      USING ERRCODE = '22023';
  END IF;

  SELECT attempt_count INTO v_attempt_count
  FROM app.email_outbox
  WHERE id = p_outbox_id
    AND status = 'PROCESSING'
    AND lease_owner = p_worker_id
    AND lease_token = p_lease_token
    AND lease_expires_at > v_now
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  v_is_terminal := p_terminal_failure OR v_attempt_count >= 5;

  IF NOT v_is_terminal AND (p_next_attempt_at IS NULL OR p_next_attempt_at <= v_now) THEN
    RAISE EXCEPTION 'Retry requires future next_attempt_at'
      USING ERRCODE = '22023';
  END IF;

  UPDATE app.email_outbox
  SET status = CASE WHEN v_is_terminal THEN 'FAILED'::app.email_outbox_status ELSE 'RETRY_SCHEDULED'::app.email_outbox_status END,
      next_attempt_at = CASE WHEN v_is_terminal THEN NULL ELSE p_next_attempt_at END,
      terminal_at = CASE WHEN v_is_terminal THEN v_now ELSE NULL END,
      last_error_code = p_error_code,
      lease_owner = NULL,
      lease_token = NULL,
      lease_expires_at = NULL,
      protected_payload = CASE WHEN v_is_terminal THEN NULL ELSE protected_payload END,
      updated_at = v_now
  WHERE id = p_outbox_id;

  UPDATE app.email_delivery_attempts
  SET status = p_attempt_outcome,
      finished_at = v_now,
      provider_status_code = p_provider_status_code,
      error_code = p_error_code,
      duration_ms = p_duration_ms
  WHERE outbox_id = p_outbox_id
    AND lease_token = p_lease_token
    AND worker_id = p_worker_id
    AND status = 'STARTED';

  GET DIAGNOSTICS v_attempt_updated = ROW_COUNT;
  IF v_attempt_updated <> 1 THEN
    RAISE EXCEPTION 'Missing matching STARTED attempt for outbox %', p_outbox_id
      USING ERRCODE = '23514';
  END IF;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION app.cancel_email_outbox_event(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID,
  p_reason_code TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := clock_timestamp();
  v_updated INTEGER := 0;
BEGIN
  UPDATE app.email_outbox
  SET status = 'CANCELLED',
      terminal_at = v_now,
      next_attempt_at = NULL,
      last_error_code = p_reason_code,
      lease_owner = NULL,
      lease_token = NULL,
      lease_expires_at = NULL,
      protected_payload = NULL,
      updated_at = v_now
  WHERE id = p_outbox_id
    AND status = 'PROCESSING'
    AND lease_owner = p_worker_id
    AND lease_token = p_lease_token
    AND lease_expires_at > v_now;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated <> 1 THEN
    RETURN FALSE;
  END IF;

  UPDATE app.email_delivery_attempts
  SET status = 'CANCELLED',
      finished_at = v_now,
      error_code = p_reason_code
  WHERE outbox_id = p_outbox_id
    AND lease_token = p_lease_token
    AND worker_id = p_worker_id
    AND status = 'STARTED';

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION app.recover_expired_email_leases(
  p_batch_size INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := clock_timestamp();
  v_recovered INTEGER := 0;
  v_row RECORD;
  v_has_started BOOLEAN;
  v_delay INTERVAL;
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid recovery batch size: %', p_batch_size
      USING ERRCODE = '22023';
  END IF;

  FOR v_row IN
    SELECT eo.id, eo.attempt_count, eo.lease_token
    FROM app.email_outbox AS eo
    WHERE eo.status = 'PROCESSING'
      AND eo.lease_expires_at <= v_now
    ORDER BY eo.lease_expires_at, eo.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE app.email_delivery_attempts
    SET status = 'OUTCOME_UNKNOWN',
        finished_at = v_now,
        error_code = 'LEASE_EXPIRED'
    WHERE outbox_id = v_row.id
      AND lease_token = v_row.lease_token
      AND status = 'STARTED';

    v_has_started := FOUND;

    IF v_row.attempt_count >= 5 THEN
      UPDATE app.email_outbox
      SET status = 'FAILED',
          terminal_at = v_now,
          next_attempt_at = NULL,
          last_error_code = 'LEASE_EXPIRED_EXHAUSTED',
          lease_owner = NULL,
          lease_token = NULL,
          lease_expires_at = NULL,
          protected_payload = NULL,
          updated_at = v_now
      WHERE id = v_row.id;
    ELSIF NOT v_has_started AND v_row.attempt_count = 0 THEN
      -- Crashed before reserving an attempt: return to PENDING without consuming attempt.
      UPDATE app.email_outbox
      SET status = 'PENDING',
          next_attempt_at = v_now,
          lease_owner = NULL,
          lease_token = NULL,
          lease_expires_at = NULL,
          updated_at = v_now
      WHERE id = v_row.id;
    ELSE
      v_delay := CASE v_row.attempt_count
        WHEN 1 THEN INTERVAL '5 seconds'
        WHEN 2 THEN INTERVAL '15 seconds'
        WHEN 3 THEN INTERVAL '45 seconds'
        ELSE INTERVAL '120 seconds'
      END;

      UPDATE app.email_outbox
      SET status = 'RETRY_SCHEDULED',
          next_attempt_at = v_now + v_delay,
          last_error_code = 'LEASE_EXPIRED',
          lease_owner = NULL,
          lease_token = NULL,
          lease_expires_at = NULL,
          updated_at = v_now
      WHERE id = v_row.id;
    END IF;

    v_recovered := v_recovered + 1;
  END LOOP;

  RETURN v_recovered;
END;
$$;

REVOKE ALL ON FUNCTION app.reserve_email_delivery_attempt(UUID, TEXT, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.finalize_email_outbox_accepted(UUID, TEXT, UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.finalize_email_outbox_retry_or_fail(UUID, TEXT, UUID, app.email_delivery_attempt_outcome, TEXT, INTEGER, INTEGER, TIMESTAMPTZ, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cancel_email_outbox_event(UUID, TEXT, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.recover_expired_email_leases(INTEGER) FROM PUBLIC;
-- Protected readable identifier allocator and restricted cleanup functions (CONTRACT_COMPLETION.md)

CREATE OR REPLACE FUNCTION app.allocate_readable_id(p_kind TEXT)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF p_kind = 'TASK' THEN
    RETURN nextval('app.task_readable_id_seq');
  ELSIF p_kind = 'REQ' THEN
    RETURN nextval('app.registration_readable_id_seq');
  ELSE
    RAISE EXCEPTION 'Unsupported readable identifier kind: %', p_kind
      USING ERRCODE = '22023';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_expired_sessions(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
  v_cutoff TIMESTAMPTZ(3) := clock_timestamp() - INTERVAL '6 days';
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_expired_sessions'));

  WITH doomed AS (
    SELECT s.id
    FROM app.sessions AS s
    WHERE (s.revoked_at IS NOT NULL AND s.revoked_at <= v_cutoff)
       OR (s.expires_at <= v_cutoff)
    ORDER BY s.created_at, s.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM app.sessions AS s
  USING doomed AS d
  WHERE s.id = d.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_terminal_email_events(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
  v_cutoff TIMESTAMPTZ(3) := clock_timestamp() - INTERVAL '6 days';
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_terminal_email_events'));

  WITH eligible AS (
    SELECT eo.id
    FROM app.email_outbox AS eo
    WHERE eo.status IN ('ACCEPTED', 'FAILED', 'CANCELLED')
      AND eo.terminal_at <= v_cutoff
      AND eo.protected_payload IS NULL
      AND eo.lease_token IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM app.email_delivery_attempts AS a
        WHERE a.outbox_id = eo.id
          AND a.status IN ('STARTED', 'OUTCOME_UNKNOWN')
      )
    ORDER BY eo.terminal_at, eo.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM app.email_outbox AS eo
  USING eligible AS e
  WHERE eo.id = e.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_terminal_otp_challenges(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
  v_cutoff TIMESTAMPTZ(3) := clock_timestamp() - INTERVAL '6 days';
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_terminal_otp_challenges'));

  -- Detach eligible terminal outbox rows first (SCHEMA_CONTRACT_AMENDMENTS.md)
  WITH candidate_challenges AS (
    SELECT oc.id
    FROM app.otp_challenges AS oc
    WHERE (oc.expires_at <= v_cutoff OR oc.status IN ('INVALIDATED', 'SUPERSEDED', 'ATTEMPTS_EXHAUSTED'))
      AND (oc.proof_expires_at IS NULL OR oc.proof_expires_at <= clock_timestamp() OR oc.proof_consumed_at IS NOT NULL OR oc.invalidated_at IS NOT NULL)
      AND NOT EXISTS (
        SELECT 1
        FROM app.email_outbox AS eo
        LEFT JOIN app.email_delivery_attempts AS a
          ON a.outbox_id = eo.id AND a.status IN ('STARTED', 'OUTCOME_UNKNOWN')
        WHERE eo.otp_challenge_id = oc.id
          AND (eo.status NOT IN ('ACCEPTED', 'FAILED', 'CANCELLED') OR eo.protected_payload IS NOT NULL OR eo.lease_token IS NOT NULL OR a.id IS NOT NULL)
      )
    ORDER BY oc.created_at, oc.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  ),
  detached AS (
    UPDATE app.email_outbox AS eo
    SET otp_challenge_id = NULL,
        updated_at = clock_timestamp()
    FROM candidate_challenges AS cc
    WHERE eo.otp_challenge_id = cc.id
    RETURNING cc.id
  )
  DELETE FROM app.otp_challenges AS oc
  USING candidate_challenges AS cc
  WHERE oc.id = cc.id
    AND NOT EXISTS (
      SELECT 1 FROM app.email_outbox AS eo WHERE eo.otp_challenge_id = oc.id
    );

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_expired_idempotency(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_expired_idempotency'));

  WITH doomed AS (
    SELECT ir.id
    FROM app.idempotency_records AS ir
    WHERE ir.expires_at <= clock_timestamp()
      AND NOT EXISTS (
        SELECT 1
        FROM app.deletion_reconciliation_records AS dr
        WHERE dr.business_event_id = ir.business_event_id
          AND dr.status <> 'PERSISTED'
      )
    ORDER BY ir.expires_at, ir.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM app.idempotency_records AS ir
  USING doomed AS d
  WHERE ir.id = d.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_expired_rate_limits(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
  v_now TIMESTAMPTZ(3) := clock_timestamp();
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_expired_rate_limits'));

  WITH doomed AS (
    SELECT rlc.id
    FROM app.rate_limit_counters AS rlc
    WHERE rlc.window_expires_at <= v_now
      AND (rlc.blocked_until IS NULL OR rlc.blocked_until <= v_now)
    ORDER BY rlc.window_expires_at, rlc.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM app.rate_limit_counters AS rlc
  USING doomed AS d
  WHERE rlc.id = d.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION app.allocate_readable_id(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_expired_sessions(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_terminal_email_events(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_terminal_otp_challenges(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_expired_idempotency(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_expired_rate_limits(INTEGER) FROM PUBLIC;
