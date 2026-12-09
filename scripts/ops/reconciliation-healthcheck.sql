-- Pre-reopening recovery and retention verification queries (CD-25 / SEC-CLEAN-01)

-- 1. Check unresolved deletion reconciliations requiring coordinator inspection
SELECT id, deletion_type, status, business_event_id, created_at
FROM app.deletion_reconciliation_records
WHERE status <> 'PERSISTED'
ORDER BY created_at ASC;

-- 2. Inspect max allocated readable sequence values prior to sequence fencing
SELECT
  last_value AS current_task_seq
FROM app.task_readable_id_seq;

SELECT
  last_value AS current_request_seq
FROM app.registration_readable_id_seq;

-- 3. Count sessions past the retention warning threshold and unresolved delivery outcomes.
SELECT count(*) AS expired_sessions_pending_cleanup
FROM app.sessions
WHERE LEAST(revoked_at, expires_at) <= CURRENT_TIMESTAMP - INTERVAL '6 days 12 hours';

SELECT count(*) AS unknown_outcome_email_attempts
FROM app.email_delivery_attempts
WHERE status = 'OUTCOME_UNKNOWN';
