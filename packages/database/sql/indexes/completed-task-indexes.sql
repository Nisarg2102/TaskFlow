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
