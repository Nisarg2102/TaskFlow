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
