-- Runtime least-privilege verification query

SELECT
  has_table_privilege('app_worker', 'app.password_credentials', 'SELECT') AS worker_can_read_passwords,
  has_table_privilege('app_worker', 'app.sessions', 'SELECT') AS worker_can_read_sessions,
  has_table_privilege('app_worker', 'app.task_queries', 'SELECT') AS worker_can_read_queries,
  has_function_privilege('app_worker', 'app.claim_email_outbox_events(integer, text)', 'EXECUTE') AS worker_can_claim_outbox,
  has_sequence_privilege('app_api', 'app.task_readable_id_seq', 'USAGE') AS api_direct_sequence_usage,
  has_function_privilege('app_api', 'app.allocate_readable_id(text)', 'EXECUTE') AS api_allocator_execute;
