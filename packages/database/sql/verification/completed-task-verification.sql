-- Completed task snapshot & protection verification (HISTORICAL_TASK_CONTRACTS)

SELECT cs.id, cs.task_id
FROM app.completion_submissions cs
JOIN app.tasks t ON t.id = cs.task_id
WHERE cs.status = 'ACCEPTED'
  AND (
    t.status <> 'COMPLETED'
    OR cs.completed_employee_name IS NULL
    OR cs.completed_employee_role IS NULL
    OR cs.employee_snapshot_at IS NULL
    OR cs.employee_snapshot_source IS NULL
    OR cs.assigner_name_snapshot IS NULL
    OR cs.assigner_role_snapshot IS NULL
    OR cs.reviewer_name_snapshot IS NULL
    OR cs.reviewer_role_snapshot IS NULL
  );
