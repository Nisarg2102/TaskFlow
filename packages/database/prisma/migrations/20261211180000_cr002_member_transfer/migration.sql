-- CR-002 preserves all existing history and adds separate transfer provenance.
ALTER TYPE app.assignment_creation_source ADD VALUE IF NOT EXISTS 'MEMBER_TRANSFER';
ALTER TYPE app.assignment_closure_source ADD VALUE IF NOT EXISTS 'MEMBER_TRANSFER';
ALTER TYPE app.reassignment_source ADD VALUE IF NOT EXISTS 'MEMBER_TRANSFER';

ALTER TABLE app.task_reassignment_history
  ADD COLUMN previous_relationship_id uuid,
  ADD COLUMN new_relationship_id uuid,
  ADD COLUMN previous_name_snapshot varchar(100),
  ADD COLUMN previous_role_snapshot app.employee_role,
  ADD COLUMN replacement_name_snapshot varchar(100),
  ADD COLUMN replacement_role_snapshot app.employee_role,
  ADD COLUMN actor_name_snapshot varchar(100),
  ADD COLUMN actor_role_snapshot app.employee_role;

ALTER TABLE app.task_reassignment_history
  ADD CONSTRAINT fk_transfer_previous_relationship
    FOREIGN KEY (previous_relationship_id, task_id, previous_employee_id)
    REFERENCES app.assignment_relationships (id, task_id, employee_id)
    DEFERRABLE INITIALLY DEFERRED,
  ADD CONSTRAINT fk_transfer_new_relationship
    FOREIGN KEY (new_relationship_id, task_id, replacement_employee_id)
    REFERENCES app.assignment_relationships (id, task_id, employee_id)
    DEFERRABLE INITIALLY DEFERRED;
