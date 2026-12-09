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
