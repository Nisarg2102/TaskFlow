-- Unread notifications and worker polling partial indexes

CREATE INDEX idx_notifications_unread
  ON app.notifications (recipient_account_id, created_at DESC, id DESC)
  WHERE read_at IS NULL;

CREATE INDEX idx_outbox_ready
  ON app.email_outbox (next_attempt_at, id)
  WHERE status IN ('PENDING', 'RETRY_SCHEDULED');

CREATE INDEX idx_outbox_processing_lease
  ON app.email_outbox (lease_expires_at, id)
  WHERE status = 'PROCESSING';
