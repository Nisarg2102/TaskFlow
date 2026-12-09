-- Sequences and constraints for core identity, auth, task, query, notification, outbox, and operational tables.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Owner-approved canonical readable identifier sequences (DEC-007)
CREATE SEQUENCE IF NOT EXISTS app.task_readable_id_seq
  AS BIGINT
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  NO CYCLE;

CREATE SEQUENCE IF NOT EXISTS app.registration_readable_id_seq
  AS BIGINT
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  NO CYCLE;

-- account_identities
ALTER TABLE app.account_identities
  ADD CONSTRAINT chk_account_identities_deleted_after_created
  CHECK (deleted_at IS NULL OR deleted_at >= created_at);

ALTER TABLE app.account_identities
  ADD CONSTRAINT chk_account_identities_historical_snapshot
  CHECK (
    (historical_name IS NULL AND historical_role IS NULL AND historical_captured_at IS NULL)
    OR (
      historical_name IS NOT NULL
      AND char_length(btrim(historical_name)) BETWEEN 1 AND 100
      AND historical_role IS NOT NULL
      AND deleted_at IS NOT NULL
      AND historical_captured_at = deleted_at
    )
  );

-- accounts
ALTER TABLE app.accounts
  ADD CONSTRAINT chk_accounts_full_name
  CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 100);

ALTER TABLE app.accounts
  ADD CONSTRAINT chk_accounts_version_positive
  CHECK (version >= 1);

ALTER TABLE app.accounts
  ADD CONSTRAINT chk_accounts_updated_after_created
  CHECK (updated_at >= created_at);

ALTER TABLE app.accounts
  ADD CONSTRAINT chk_accounts_lifecycle
  CHECK (
    (status = 'ACTIVE' AND role IS NOT NULL AND activated_at IS NOT NULL)
    OR (status IN ('PENDING', 'REJECTED') AND role IS NULL AND activated_at IS NULL)
  );

ALTER TABLE app.accounts
  ADD CONSTRAINT chk_accounts_system_role_scope
  CHECK (
    (is_system_account = TRUE AND status = 'ACTIVE' AND role IN ('ADMIN', 'HEAD'))
    OR (is_system_account = FALSE AND (role IS NULL OR role IN ('HOD', 'MEMBER')))
  );

-- password_credentials
ALTER TABLE app.password_credentials
  ADD CONSTRAINT chk_password_credentials_non_empty
  CHECK (char_length(password_hash) > 0);

ALTER TABLE app.password_credentials
  ADD CONSTRAINT chk_password_credentials_changed_after_created
  CHECK (password_changed_at >= created_at);

-- google_identities
ALTER TABLE app.google_identities
  ADD CONSTRAINT chk_google_identities_non_empty
  CHECK (char_length(btrim(provider_issuer)) > 0 AND char_length(btrim(provider_subject)) > 0);

-- sessions
ALTER TABLE app.sessions
  ADD CONSTRAINT chk_sessions_temporal
  CHECK (
    expires_at > created_at
    AND last_activity_at >= created_at
    AND (revoked_at IS NULL OR revoked_at >= created_at)
    AND (reauthenticated_at IS NULL OR reauthenticated_at >= created_at)
  );

-- otp_challenges (TECH-REC-001 SCHEMA_CONTRACT_AMENDMENTS explicit NULL handling)
ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_attempts
  CHECK (failed_attempts BETWEEN 0 AND 5);

ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_expires_after_created
  CHECK (expires_at > created_at);

ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_consumed_evidence
  CHECK (
    (status = 'CONSUMED' AND consumed_at IS NOT NULL AND consumed_at >= created_at)
    OR (status <> 'CONSUMED' AND consumed_at IS NULL)
  );

ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_invalidated_after_created
  CHECK (invalidated_at IS NULL OR invalidated_at >= created_at);

ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_proof_purpose
  CHECK (
    (proof_expires_at IS NULL AND proof_consumed_at IS NULL)
    OR (purpose IN ('REGISTRATION', 'PASSWORD_RECOVERY'))
  );

ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_proof_expiry
  CHECK (
    proof_expires_at IS NULL
    OR (status = 'CONSUMED' AND consumed_at IS NOT NULL AND proof_expires_at > consumed_at)
  );

ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_proof_consumption
  CHECK (
    proof_consumed_at IS NULL
    OR (
      proof_expires_at IS NOT NULL
      AND consumed_at IS NOT NULL
      AND proof_consumed_at >= consumed_at
      AND proof_consumed_at < proof_expires_at
    )
  );

ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_invalidation_order
  CHECK (
    consumed_at IS NULL
    OR invalidated_at IS NULL
    OR invalidated_at >= consumed_at
  );

ALTER TABLE app.otp_challenges
  ADD CONSTRAINT chk_otp_challenges_email_change_ref
  CHECK (email_change_request_id IS NULL OR purpose = 'EMAIL_CHANGE');

-- email_change_requests
ALTER TABLE app.email_change_requests
  ADD CONSTRAINT chk_email_change_requests_version
  CHECK (version >= 1);

ALTER TABLE app.email_change_requests
  ADD CONSTRAINT chk_email_change_requests_expires
  CHECK (expires_at > created_at);

ALTER TABLE app.email_change_requests
  ADD CONSTRAINT chk_email_change_requests_lifecycle
  CHECK (
    (status = 'COMPLETED' AND completed_at IS NOT NULL AND invalidated_at IS NULL)
    OR (status IN ('SUPERSEDED', 'INVALIDATED') AND invalidated_at IS NOT NULL AND completed_at IS NULL)
    OR (status IN ('PENDING', 'EXPIRED') AND completed_at IS NULL AND invalidated_at IS NULL)
  );

-- registration_requests
ALTER TABLE app.registration_requests
  ADD CONSTRAINT chk_registration_requests_version
  CHECK (version >= 1);

ALTER TABLE app.registration_requests
  ADD CONSTRAINT chk_registration_requests_role
  CHECK (requested_role IN ('HOD', 'MEMBER'));

ALTER TABLE app.registration_requests
  ADD CONSTRAINT chk_registration_requests_full_name
  CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 100);

ALTER TABLE app.registration_requests
  ADD CONSTRAINT chk_registration_requests_rejection_reason
  CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 2000);

ALTER TABLE app.registration_requests
  ADD CONSTRAINT chk_registration_requests_lifecycle
  CHECK (
    (status = 'PENDING' AND reviewed_by_id IS NULL AND reviewed_at IS NULL AND rejection_reason IS NULL)
    OR (status = 'APPROVED' AND reviewed_by_id IS NOT NULL AND reviewed_at IS NOT NULL AND rejection_reason IS NULL)
    OR (status = 'REJECTED' AND reviewed_by_id IS NOT NULL AND reviewed_at IS NOT NULL)
  );

-- tasks
ALTER TABLE app.tasks
  ADD CONSTRAINT chk_tasks_title
  CHECK (char_length(title) BETWEEN 1 AND 200 AND title ~ '[^[:space:]]');

ALTER TABLE app.tasks
  ADD CONSTRAINT chk_tasks_entity_name
  CHECK (
    char_length(entity_name) BETWEEN 1 AND 150
    AND entity_name ~ '[^[:space:]]'
    AND entity_name = upper(btrim(regexp_replace(entity_name, '[[:space:]]+', ' ', 'g')))
  );

ALTER TABLE app.tasks
  ADD CONSTRAINT chk_tasks_description
  CHECK (char_length(description) BETWEEN 1 AND 5000 AND description ~ '[^[:space:]]');

ALTER TABLE app.tasks
  ADD CONSTRAINT chk_tasks_no_self_assignment
  CHECK (current_assignee_id IS NULL OR current_assignee_id <> current_assigner_id);

ALTER TABLE app.tasks
  ADD CONSTRAINT chk_tasks_counters_versions
  CHECK (query_counter >= 0 AND version >= 1);

ALTER TABLE app.tasks
  ADD CONSTRAINT chk_tasks_creator_snapshot
  CHECK (char_length(btrim(creator_name_snapshot)) BETWEEN 1 AND 100);

-- assignment_relationships
ALTER TABLE app.assignment_relationships
  ADD CONSTRAINT chk_assignment_relationships_participants
  CHECK (assigner_id <> employee_id);

ALTER TABLE app.assignment_relationships
  ADD CONSTRAINT chk_assignment_relationships_closure
  CHECK (
    (closed_at IS NULL AND closure_source IS NULL)
    OR (closed_at IS NOT NULL AND closure_source IS NOT NULL AND closed_at >= created_at)
  );

ALTER TABLE app.assignment_relationships
  ADD CONSTRAINT chk_assignment_relationships_snapshots
  CHECK (
    char_length(btrim(assigner_name_snapshot)) BETWEEN 1 AND 100
    AND char_length(btrim(employee_name_snapshot)) BETWEEN 1 AND 100
  );

-- task_reassignment_history
ALTER TABLE app.task_reassignment_history
  ADD CONSTRAINT chk_task_reassignment_history_distinct_employees
  CHECK (previous_employee_id <> replacement_employee_id);

-- task_queries
ALTER TABLE app.task_queries
  ADD CONSTRAINT chk_task_queries_positive
  CHECK (query_number >= 1 AND version >= 1);

ALTER TABLE app.task_queries
  ADD CONSTRAINT chk_task_queries_message
  CHECK (char_length(message) BETWEEN 1 AND 5000 AND message ~ '[^[:space:]]');

ALTER TABLE app.task_queries
  ADD CONSTRAINT chk_task_queries_resolution_pair
  CHECK ((last_resolved_by_id IS NULL) = (last_resolved_at IS NULL));

ALTER TABLE app.task_queries
  ADD CONSTRAINT chk_task_queries_reopen_pair
  CHECK ((last_reopened_by_id IS NULL) = (last_reopened_at IS NULL));

ALTER TABLE app.task_queries
  ADD CONSTRAINT chk_task_queries_author_snapshot
  CHECK (char_length(btrim(author_name_snapshot)) BETWEEN 1 AND 100);

-- query_replies
ALTER TABLE app.query_replies
  ADD CONSTRAINT chk_query_replies_positive
  CHECK (reply_number >= 1);

ALTER TABLE app.query_replies
  ADD CONSTRAINT chk_query_replies_message
  CHECK (char_length(message) BETWEEN 1 AND 5000 AND message ~ '[^[:space:]]');

ALTER TABLE app.query_replies
  ADD CONSTRAINT chk_query_replies_author_snapshot
  CHECK (char_length(btrim(author_name_snapshot)) BETWEEN 1 AND 100);

-- notifications
ALTER TABLE app.notifications
  ADD CONSTRAINT chk_notifications_text
  CHECK (
    char_length(title) BETWEEN 1 AND 200
    AND title ~ '[^[:space:]]'
    AND char_length(summary) BETWEEN 1 AND 500
    AND summary ~ '[^[:space:]]'
  );

ALTER TABLE app.notifications
  ADD CONSTRAINT chk_notifications_temporal_and_count
  CHECK (
    (read_at IS NULL OR read_at >= created_at)
    AND (affected_count IS NULL OR affected_count >= 1)
  );

ALTER TABLE app.notifications
  ADD CONSTRAINT chk_notifications_destination_consistency
  CHECK (
    (destination_type IN ('NONE', 'ACCOUNT_SECURITY', 'TASK_COLLECTION')
      AND destination_task_id IS NULL
      AND destination_submission_id IS NULL
      AND destination_query_id IS NULL
      AND destination_registration_id IS NULL
      AND destination_identity_id IS NULL
      AND destination_email_change_id IS NULL)
    OR (destination_type = 'TASK'
      AND destination_task_id IS NOT NULL
      AND destination_submission_id IS NULL
      AND destination_query_id IS NULL
      AND destination_registration_id IS NULL
      AND destination_identity_id IS NULL
      AND destination_email_change_id IS NULL)
    OR (destination_type = 'COMPLETION'
      AND destination_task_id IS NULL
      AND destination_submission_id IS NOT NULL
      AND destination_query_id IS NULL
      AND destination_registration_id IS NULL
      AND destination_identity_id IS NULL
      AND destination_email_change_id IS NULL)
    OR (destination_type = 'QUERY'
      AND destination_task_id IS NULL
      AND destination_submission_id IS NULL
      AND destination_query_id IS NOT NULL
      AND destination_registration_id IS NULL
      AND destination_identity_id IS NULL
      AND destination_email_change_id IS NULL)
    OR (destination_type = 'REGISTRATION'
      AND destination_task_id IS NULL
      AND destination_submission_id IS NULL
      AND destination_query_id IS NULL
      AND destination_registration_id IS NOT NULL
      AND destination_identity_id IS NULL
      AND destination_email_change_id IS NULL)
    OR (destination_type = 'EMPLOYEE_PROFILE'
      AND destination_task_id IS NULL
      AND destination_submission_id IS NULL
      AND destination_query_id IS NULL
      AND destination_registration_id IS NULL
      AND destination_identity_id IS NOT NULL
      AND destination_email_change_id IS NULL)
    OR (destination_type = 'EMAIL_CHANGE'
      AND destination_task_id IS NULL
      AND destination_submission_id IS NULL
      AND destination_query_id IS NULL
      AND destination_registration_id IS NULL
      AND destination_identity_id IS NULL
      AND destination_email_change_id IS NOT NULL)
  );

-- email_outbox
ALTER TABLE app.email_outbox
  ADD CONSTRAINT chk_email_outbox_attempt_count
  CHECK (attempt_count BETWEEN 0 AND 5);

ALTER TABLE app.email_outbox
  ADD CONSTRAINT chk_email_outbox_lease_state
  CHECK (
    (status = 'PROCESSING' AND lease_owner IS NOT NULL AND lease_token IS NOT NULL AND lease_expires_at IS NOT NULL)
    OR (status <> 'PROCESSING' AND lease_owner IS NULL AND lease_token IS NULL AND lease_expires_at IS NULL)
  );

ALTER TABLE app.email_outbox
  ADD CONSTRAINT chk_email_outbox_lifecycle_timestamps
  CHECK (
    (status IN ('PENDING', 'RETRY_SCHEDULED') AND next_attempt_at IS NOT NULL AND accepted_at IS NULL AND terminal_at IS NULL)
    OR (status = 'PROCESSING' AND accepted_at IS NULL AND terminal_at IS NULL)
    OR (status = 'ACCEPTED' AND accepted_at IS NOT NULL AND terminal_at IS NOT NULL AND next_attempt_at IS NULL)
    OR (status IN ('FAILED', 'CANCELLED') AND accepted_at IS NULL AND terminal_at IS NOT NULL AND next_attempt_at IS NULL)
  );

-- email_delivery_attempts
ALTER TABLE app.email_delivery_attempts
  ADD CONSTRAINT chk_email_delivery_attempts_number
  CHECK (attempt_number BETWEEN 1 AND 5);

ALTER TABLE app.email_delivery_attempts
  ADD CONSTRAINT chk_email_delivery_attempts_lifecycle
  CHECK (
    (status = 'STARTED' AND finished_at IS NULL)
    OR (status <> 'STARTED' AND finished_at IS NOT NULL AND finished_at >= started_at)
  );

ALTER TABLE app.email_delivery_attempts
  ADD CONSTRAINT chk_email_delivery_attempts_duration
  CHECK (duration_ms IS NULL OR duration_ms >= 0);

-- synchronization_revisions
ALTER TABLE app.synchronization_revisions
  ADD CONSTRAINT chk_synchronization_revisions_non_negative
  CHECK (revision >= 0);

-- idempotency_records
ALTER TABLE app.idempotency_records
  ADD CONSTRAINT chk_idempotency_records_temporal_and_status
  CHECK (expires_at > created_at AND response_status BETWEEN 100 AND 599);

-- rate_limit_counters
ALTER TABLE app.rate_limit_counters
  ADD CONSTRAINT chk_rate_limit_counters_valid
  CHECK (request_count >= 0 AND window_expires_at > window_started_at);
-- Completion submission lifecycle and historical snapshot constraints (CR-001 / TECH-REC-002)

ALTER TABLE app.completion_submissions
  ADD CONSTRAINT chk_completion_submissions_version
  CHECK (version >= 1);

ALTER TABLE app.completion_submissions
  ADD CONSTRAINT chk_completion_submissions_remarks
  CHECK (char_length(remarks) BETWEEN 1 AND 5000 AND remarks ~ '[^[:space:]]');

ALTER TABLE app.completion_submissions
  ADD CONSTRAINT chk_completion_submissions_lifecycle
  CHECK (
    (
      status = 'PENDING'
      AND reviewed_by_id IS NULL
      AND reviewed_at IS NULL
      AND rejection_instructions IS NULL
      AND superseded_at IS NULL
    )
    OR (
      status = 'ACCEPTED'
      AND reviewed_by_id IS NOT NULL
      AND reviewed_at IS NOT NULL
      AND reviewed_at >= submitted_at
      AND rejection_instructions IS NULL
      AND superseded_at IS NULL
    )
    OR (
      status = 'REJECTED'
      AND reviewed_by_id IS NOT NULL
      AND reviewed_at IS NOT NULL
      AND reviewed_at >= submitted_at
      AND rejection_instructions IS NOT NULL
      AND char_length(rejection_instructions) BETWEEN 1 AND 5000
      AND rejection_instructions ~ '[^[:space:]]'
      AND superseded_at IS NULL
    )
    OR (
      status = 'SUPERSEDED'
      AND reviewed_by_id IS NULL
      AND reviewed_at IS NULL
      AND rejection_instructions IS NULL
      AND superseded_at IS NOT NULL
      AND superseded_at >= submitted_at
    )
  );

ALTER TABLE app.completion_submissions
  ADD CONSTRAINT chk_completion_submissions_accepted_snapshots
  CHECK (
    (
      status = 'ACCEPTED'
      AND completed_employee_name IS NOT NULL
      AND char_length(btrim(completed_employee_name)) BETWEEN 1 AND 100
      AND completed_employee_role IS NOT NULL
      AND employee_snapshot_at IS NOT NULL
      AND employee_snapshot_source IN ('LIVE_AT_ACCEPTANCE', 'DELETION_SNAPSHOT')
      AND (
        (employee_snapshot_source = 'LIVE_AT_ACCEPTANCE' AND employee_snapshot_at = reviewed_at)
        OR (employee_snapshot_source = 'DELETION_SNAPSHOT' AND employee_snapshot_at <= reviewed_at)
      )
      AND assigner_name_snapshot IS NOT NULL
      AND char_length(btrim(assigner_name_snapshot)) BETWEEN 1 AND 100
      AND assigner_role_snapshot IS NOT NULL
    )
    OR (
      status <> 'ACCEPTED'
      AND completed_employee_name IS NULL
      AND completed_employee_role IS NULL
      AND employee_snapshot_at IS NULL
      AND employee_snapshot_source IS NULL
      AND assigner_name_snapshot IS NULL
      AND assigner_role_snapshot IS NULL
    )
  );

ALTER TABLE app.completion_submissions
  ADD CONSTRAINT chk_completion_submissions_reviewer_snapshots
  CHECK (
    (
      status IN ('ACCEPTED', 'REJECTED')
      AND reviewer_name_snapshot IS NOT NULL
      AND char_length(btrim(reviewer_name_snapshot)) BETWEEN 1 AND 100
      AND reviewer_role_snapshot IS NOT NULL
    )
    OR (
      status IN ('PENDING', 'SUPERSEDED')
      AND reviewer_name_snapshot IS NULL
      AND reviewer_role_snapshot IS NULL
    )
  );
-- Deletion accountability and reconciliation constraints

ALTER TABLE app.employee_deletion_records
  ADD CONSTRAINT chk_employee_deletion_records_valid
  CHECK (
    char_length(btrim(employee_name)) BETWEEN 1 AND 100
    AND transferred_task_count >= 0
    AND unassigned_task_count >= 0
    AND assigner_transfer_count >= 0
  );

ALTER TABLE app.task_deletion_records
  ADD CONSTRAINT chk_task_deletion_records_valid
  CHECK (
    char_length(btrim(task_title)) BETWEEN 1 AND 200
    AND task_status <> 'COMPLETED'
  );

ALTER TABLE app.deletion_reconciliation_records
  ADD CONSTRAINT chk_deletion_reconciliation_reference
  CHECK (
    (deletion_type = 'EMPLOYEE' AND employee_deletion_id IS NOT NULL AND task_deletion_id IS NULL)
    OR (deletion_type = 'TASK' AND task_deletion_id IS NOT NULL AND employee_deletion_id IS NULL)
  );

ALTER TABLE app.deletion_reconciliation_records
  ADD CONSTRAINT chk_deletion_reconciliation_state
  CHECK (
    (status = 'PERSISTED' AND external_reference IS NOT NULL AND externally_persisted_at IS NOT NULL)
    OR (status IN ('PENDING', 'FAILED'))
  );
-- Partial unique indexes and active task query indexes

CREATE UNIQUE INDEX uq_accounts_system_role
  ON app.accounts (role)
  WHERE is_system_account = TRUE;

CREATE UNIQUE INDEX uq_otp_active_scope
  ON app.otp_challenges (operation_scope_hash, purpose)
  WHERE status = 'ACTIVE';

CREATE UNIQUE INDEX uq_email_change_pending
  ON app.email_change_requests (target_identity_id)
  WHERE status = 'PENDING';

CREATE UNIQUE INDEX uq_registration_pending
  ON app.registration_requests (applicant_identity_id)
  WHERE status = 'PENDING';

CREATE UNIQUE INDEX uq_registration_approved
  ON app.registration_requests (applicant_identity_id)
  WHERE status = 'APPROVED';

CREATE UNIQUE INDEX uq_assignment_active
  ON app.assignment_relationships (task_id)
  WHERE closed_at IS NULL;

CREATE UNIQUE INDEX uq_completion_pending
  ON app.completion_submissions (task_id)
  WHERE status = 'PENDING';

CREATE UNIQUE INDEX uq_completion_accepted
  ON app.completion_submissions (task_id)
  WHERE status = 'ACCEPTED';

-- Recent assignment lists (HISTORICAL_TASK_CONTRACTS.md §79)
CREATE INDEX idx_tasks_recent_assigned_to_me
  ON app.tasks (current_assignee_id, assigned_at DESC, id DESC)
  WHERE status IN ('ASSIGNED', 'IN_PROGRESS', 'UNDER_REVIEW', 'REOPENED');

CREATE INDEX idx_tasks_recent_assigned_by_me
  ON app.tasks (current_assigner_id, GREATEST(assigned_at, assigner_responsibility_since) DESC, id DESC)
  WHERE status IN ('ASSIGNED', 'IN_PROGRESS', 'UNDER_REVIEW', 'REOPENED');

CREATE INDEX idx_tasks_unassigned_assigner
  ON app.tasks (current_assigner_id, created_at DESC, id DESC)
  WHERE current_assignee_id IS NULL AND status <> 'COMPLETED';

CREATE INDEX idx_tasks_unfinished_assignee
  ON app.tasks (current_assignee_id, status)
  WHERE current_assignee_id IS NOT NULL AND status <> 'COMPLETED';
-- Completed task keyset pagination and historical authorization indexes (HISTORICAL_TASK_CONTRACTS.md §79)

CREATE INDEX idx_completion_accepted_reviewed
  ON app.completion_submissions (reviewed_at DESC, task_id DESC)
  WHERE status = 'ACCEPTED';

CREATE INDEX idx_completion_accepted_submitter
  ON app.completion_submissions (submitted_by_id, reviewed_at DESC, task_id DESC)
  WHERE status = 'ACCEPTED';

CREATE INDEX idx_completion_accepted_reviewer
  ON app.completion_submissions (reviewed_by_id, reviewed_at DESC, task_id DESC)
  WHERE status = 'ACCEPTED';

CREATE INDEX idx_completion_accepted_role
  ON app.completion_submissions (completed_employee_role, reviewed_at DESC, task_id DESC)
  WHERE status = 'ACCEPTED';
-- Trigram expression indexes for case-insensitive contains search (SCHEMA_CONTRACT_AMENDMENTS.md & HISTORICAL_TASK_CONTRACTS.md)

CREATE INDEX idx_tasks_entity_name_trgm
  ON app.tasks
  USING GIN (lower(entity_name) gin_trgm_ops);

CREATE INDEX idx_tasks_title_trgm
  ON app.tasks
  USING GIN (lower(title) gin_trgm_ops);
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
