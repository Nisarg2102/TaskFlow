-- Assignment, completion, deleted identity, and reply numbering integrity verification (PRISMA_SQL_SPECIFICATION §§92-94 & TECH-REC-001 §44)

-- 1. Assignment consistency
SELECT t.id, t.current_assignee_id, COUNT(ar.id) AS active_relationships
FROM app.tasks t
LEFT JOIN app.assignment_relationships ar
  ON ar.task_id = t.id AND ar.closed_at IS NULL
GROUP BY t.id, t.current_assignee_id
HAVING (t.current_assignee_id IS NULL AND COUNT(ar.id) <> 0)
    OR (t.current_assignee_id IS NOT NULL AND COUNT(ar.id) <> 1);

-- 2. Completion consistency
SELECT
  t.id,
  t.status,
  COUNT(cs.id) FILTER (WHERE cs.status = 'PENDING') AS pending_count,
  COUNT(cs.id) FILTER (WHERE cs.status = 'ACCEPTED') AS accepted_count
FROM app.tasks t
LEFT JOIN app.completion_submissions cs ON cs.task_id = t.id
GROUP BY t.id, t.status
HAVING COUNT(cs.id) FILTER (WHERE cs.status = 'PENDING') <> CASE WHEN t.status = 'UNDER_REVIEW' THEN 1 ELSE 0 END
    OR COUNT(cs.id) FILTER (WHERE cs.status = 'ACCEPTED') <> CASE WHEN t.status = 'COMPLETED' THEN 1 ELSE 0 END;

-- 3. Deleted permanent identity consistency
SELECT ai.id
FROM app.account_identities ai
JOIN app.accounts a ON a.id = ai.id
WHERE ai.deleted_at IS NOT NULL;

-- 4. Contiguous reply numbering
SELECT q.id, COUNT(r.id) AS actual_count, COALESCE(MAX(r.reply_number), 0) AS max_number
FROM app.task_queries q
LEFT JOIN app.query_replies r ON r.query_id = q.id
GROUP BY q.id
HAVING COUNT(r.id) <> COALESCE(MAX(r.reply_number), 0);
