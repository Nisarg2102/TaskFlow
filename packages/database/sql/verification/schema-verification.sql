-- Catalog verification for the 25 canonical tables and sequences (PRISMA_SQL_SPECIFICATION §91)

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'app'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;

SELECT sequence_name
FROM information_schema.sequences
WHERE sequence_schema = 'app'
ORDER BY sequence_name;
