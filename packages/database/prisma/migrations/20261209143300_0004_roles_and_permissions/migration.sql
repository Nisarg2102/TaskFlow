-- Least-privilege database roles (NOLOGIN roles created idempotently for runtime separation)

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_schema_owner') THEN
    CREATE ROLE app_schema_owner NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN
    CREATE ROLE app_api NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_worker') THEN
    CREATE ROLE app_worker NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_recovery_coordinator') THEN
    CREATE ROLE app_recovery_coordinator NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_monitor') THEN
    CREATE ROLE app_monitor NOLOGIN;
  END IF;
END
$$;
-- Revoke default PUBLIC privileges across schema app

REVOKE CREATE ON SCHEMA app FROM PUBLIC;
REVOKE USAGE ON SCHEMA app FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA app FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA app FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app FROM PUBLIC;
-- Least-privilege runtime grants for app_api and app_recovery_coordinator

GRANT USAGE ON SCHEMA app TO app_api;
GRANT USAGE ON SCHEMA app TO app_recovery_coordinator;

-- API business & security tables (explicit operations only; no DDL, no TRUNCATE, no direct sequences, no delivery attempts writes)
GRANT SELECT, INSERT, UPDATE ON app.account_identities TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.accounts TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.password_credentials TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.google_identities TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.sessions TO app_api;
GRANT SELECT, INSERT, UPDATE ON app.otp_challenges TO app_api;
GRANT SELECT, INSERT, UPDATE ON app.email_change_requests TO app_api;
GRANT SELECT, INSERT, UPDATE ON app.registration_requests TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.tasks TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.assignment_relationships TO app_api;
GRANT SELECT, INSERT, DELETE ON app.task_reassignment_history TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.completion_submissions TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.task_queries TO app_api;
GRANT SELECT, INSERT, DELETE ON app.query_replies TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.notifications TO app_api;
GRANT SELECT, INSERT, DELETE ON app.notification_effect_tasks TO app_api;
GRANT SELECT, INSERT ON app.notification_event_receipts TO app_api;
GRANT SELECT, INSERT, UPDATE ON app.email_outbox TO app_api;
GRANT SELECT ON app.email_delivery_attempts TO app_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.synchronization_revisions TO app_api;
GRANT SELECT, INSERT, DELETE ON app.idempotency_records TO app_api;
GRANT SELECT, INSERT, UPDATE ON app.rate_limit_counters TO app_api;
GRANT SELECT, INSERT ON app.employee_deletion_records TO app_api;
GRANT SELECT, INSERT ON app.task_deletion_records TO app_api;
GRANT SELECT, INSERT ON app.deletion_reconciliation_records TO app_api;

GRANT EXECUTE ON FUNCTION app.allocate_readable_id(TEXT) TO app_api;

-- Recovery coordinator: restricted reconciliation read/update only (no ordinary business-table access)
GRANT SELECT, UPDATE ON app.deletion_reconciliation_records TO app_recovery_coordinator;
GRANT SELECT ON app.employee_deletion_records TO app_recovery_coordinator;
GRANT SELECT ON app.task_deletion_records TO app_recovery_coordinator;
-- Least-privilege runtime grants for app_worker (SECURITY_AND_RETENTION.md §26 & CONTRACT_COMPLETION.md)
-- Explicitly excludes password_credentials, google_identities, sessions, task_queries, query_replies,
-- tasks, assignment_relationships, completion_submissions, registration_requests, and recovery writes.

GRANT USAGE ON SCHEMA app TO app_worker;

-- Minimal delivery eligibility reads only
GRANT SELECT (id, deleted_at) ON app.account_identities TO app_worker;
GRANT SELECT (id, status, email, normalized_email, role) ON app.accounts TO app_worker;
GRANT SELECT (id, account_identity_id, email_change_request_id, purpose, status, expires_at, invalidated_at, consumed_at) ON app.otp_challenges TO app_worker;
GRANT SELECT (id, target_identity_id, status, expires_at, invalidated_at, completed_at) ON app.email_change_requests TO app_worker;

-- Worker outbox & attempt function execution (no direct DELETE on business or recovery tables)
GRANT SELECT ON app.email_outbox TO app_worker;
GRANT SELECT ON app.email_delivery_attempts TO app_worker;

GRANT EXECUTE ON FUNCTION app.claim_email_outbox_events(INTEGER, TEXT) TO app_worker;
GRANT EXECUTE ON FUNCTION app.renew_email_outbox_lease(UUID, TEXT, UUID) TO app_worker;
GRANT EXECUTE ON FUNCTION app.reserve_email_delivery_attempt(UUID, TEXT, UUID) TO app_worker;
GRANT EXECUTE ON FUNCTION app.finalize_email_outbox_accepted(UUID, TEXT, UUID, TEXT, INTEGER, INTEGER) TO app_worker;
GRANT EXECUTE ON FUNCTION app.finalize_email_outbox_retry_or_fail(UUID, TEXT, UUID, app.email_delivery_attempt_outcome, TEXT, INTEGER, INTEGER, TIMESTAMPTZ, BOOLEAN) TO app_worker;
GRANT EXECUTE ON FUNCTION app.cancel_email_outbox_event(UUID, TEXT, UUID, TEXT) TO app_worker;
GRANT EXECUTE ON FUNCTION app.recover_expired_email_leases(INTEGER) TO app_worker;

GRANT EXECUTE ON FUNCTION app.cleanup_expired_sessions(INTEGER) TO app_worker;
GRANT EXECUTE ON FUNCTION app.cleanup_terminal_email_events(INTEGER) TO app_worker;
GRANT EXECUTE ON FUNCTION app.cleanup_terminal_otp_challenges(INTEGER) TO app_worker;
GRANT EXECUTE ON FUNCTION app.cleanup_expired_idempotency(INTEGER) TO app_worker;
GRANT EXECUTE ON FUNCTION app.cleanup_expired_rate_limits(INTEGER) TO app_worker;
