-- Recovery reconciliation verification query (CONTRACT_COMPLETION.md)

SELECT id, business_event_id, deletion_type, status, created_at
FROM app.deletion_reconciliation_records
WHERE status <> 'PERSISTED'
ORDER BY created_at ASC;
