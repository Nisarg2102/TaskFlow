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
