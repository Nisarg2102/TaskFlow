-- Local operation status only. Receipts share the business database restore point.
CREATE TABLE app.operation_receipts (
  operation_id uuid PRIMARY KEY,
  actor_id uuid NOT NULL REFERENCES app.account_identities(id) ON DELETE RESTRICT,
  record_type text NOT NULL,
  request_digest text NOT NULL,
  plan_digest text NOT NULL,
  plan_revision integer NOT NULL,
  state text NOT NULL DEFAULT 'PREPARED' CHECK(state IN ('PREPARED','COMMITTED','ABORTED','UNRESOLVED')),
  version integer NOT NULL DEFAULT 1 CHECK(version > 0),
  created_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz(3) NOT NULL DEFAULT clock_timestamp()
);
REVOKE ALL ON app.operation_receipts FROM PUBLIC, app_worker, app_api;
GRANT SELECT, INSERT(operation_id,actor_id,record_type,request_digest,plan_digest,plan_revision),
  UPDATE(state,version,updated_at) ON app.operation_receipts TO app_api;
