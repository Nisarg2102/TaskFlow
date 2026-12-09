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
