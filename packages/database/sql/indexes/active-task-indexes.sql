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
