-- Trigram expression indexes for case-insensitive contains search (SCHEMA_CONTRACT_AMENDMENTS.md & HISTORICAL_TASK_CONTRACTS.md)

CREATE INDEX idx_tasks_entity_name_trgm
  ON app.tasks
  USING GIN (lower(entity_name) gin_trgm_ops);

CREATE INDEX idx_tasks_title_trgm
  ON app.tasks
  USING GIN (lower(title) gin_trgm_ops);
