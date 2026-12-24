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
