/**
 * Canonical 25 application tables in schema `app` (TECH-REC-001 §34 & PRJ-STR-001 §70).
 */
export const DATABASE_TABLES = [
  'account_identities',
  'accounts',
  'password_credentials',
  'google_identities',
  'sessions',
  'otp_challenges',
  'email_change_requests',
  'registration_requests',
  'tasks',
  'assignment_relationships',
  'task_reassignment_history',
  'completion_submissions',
  'task_queries',
  'query_replies',
  'notifications',
  'notification_effect_tasks',
  'notification_event_receipts',
  'email_outbox',
  'email_delivery_attempts',
  'synchronization_revisions',
  'idempotency_records',
  'rate_limit_counters',
  'employee_deletion_records',
  'task_deletion_records',
  'deletion_reconciliation_records',
] as const;

export type DatabaseTableName = (typeof DATABASE_TABLES)[number];

export type DatabaseRoleName =
  | 'app_schema_owner'
  | 'app_api'
  | 'app_worker'
  | 'app_recovery_coordinator'
  | 'app_monitor';
