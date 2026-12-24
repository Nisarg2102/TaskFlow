BEGIN;
ALTER TYPE app.notification_event_type ADD VALUE 'GOOGLE_ACCOUNT_LINKED';
ALTER TABLE app.google_identities ADD COLUMN link_operation_id uuid UNIQUE;
CREATE TABLE app.google_link_attempts (
 id uuid PRIMARY KEY DEFAULT uuidv7(),
 session_id uuid NOT NULL UNIQUE REFERENCES app.sessions(id) ON DELETE CASCADE,
 state_hash text NOT NULL UNIQUE,
 sealed_context text NOT NULL,
 verified boolean NOT NULL DEFAULT false,
 expires_at timestamptz(3) NOT NULL
);
CREATE INDEX idx_google_link_expiry ON app.google_link_attempts(expires_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON app.google_link_attempts TO app_api;
COMMIT;
