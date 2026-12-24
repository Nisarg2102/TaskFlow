-- Require complete provenance for new employee-initiated transfers.
ALTER TABLE app.task_reassignment_history
  ADD CONSTRAINT chk_member_transfer_provenance CHECK (
    source <> 'MEMBER_TRANSFER'::app.reassignment_source OR (
      previous_relationship_id IS NOT NULL
      AND new_relationship_id IS NOT NULL
      AND previous_relationship_id <> new_relationship_id
      AND performed_by_id = previous_employee_id
      AND previous_employee_id <> replacement_employee_id
      AND nullif(btrim(previous_name_snapshot), '') IS NOT NULL
      AND previous_role_snapshot IS NOT NULL
      AND previous_role_snapshot = 'MEMBER'::app.employee_role
      AND nullif(btrim(replacement_name_snapshot), '') IS NOT NULL
      AND replacement_role_snapshot IS NOT NULL
      AND replacement_role_snapshot = 'MEMBER'::app.employee_role
      AND nullif(btrim(actor_name_snapshot), '') IS NOT NULL
      AND actor_role_snapshot IS NOT NULL
      AND actor_role_snapshot = 'MEMBER'::app.employee_role
    )
  );
