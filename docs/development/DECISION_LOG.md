# CD-00 decision log

The owner authorized corrections to TECH-REC-001, CR-001 technical design and the development/project-structure plans in this chat. Those instructions persist; do not request the same permission solely because legacy source text remains. Recommendations made during CD-00 are not automatically approved.

| ID | Decision and source | Status |
|---|---|---|
| DEC-001 | CR-001 v2.0 explicit business amendment controls completed retention/history and Entity Name | Established business baseline |
| DEC-002 | User “fix it by your understanding” and “you have my requirements fix by fulfilling them” authorized the documented technical reconciliations | Preserve selected resolutions; verify exact scope/source consistency |
| DEC-003 | User “correct it” authorized DEV-PLAN v2.1 and PRJ-STR v1.1 | Current corrected working planning baseline |
| DEC-004 | Current assignment permits analysis/control records only; CD-01 waits for owner's approval | Active boundary |
| DEC-005 | Stage 16 provider selection postponed | No provider or paid-service approval inferred |

New unresolved decisions will be recorded with options and source evidence as the remaining analysis proceeds. No new business decision has been approved by this batch.

| DEC-006 | Owner progressive verification amendment authorizes CD-01 and explicitly supersedes DEC-004’s requirement to finish all CD-00 before CD-01. | Approved; outstanding module-level checks and unresolved decisions remain gates |

| DEC-007 | Owner selected `task_readable_id_seq` and `registration_readable_id_seq` as canonical sequence names for CONFLICT-DB-001 on 09 December 2026. | Approved; use consistently across schema, allocation and recovery |

| DEC-008 | Category B internal technical decision for CD-03/CD-04 idempotency reservation gap: use transaction-scoped `pg_advisory_xact_lock` on a domain-separated 64-bit SHA-256 digest of `(scope_type, scope_fingerprint, operation, idempotency_key)` at Lock Rank 1, followed by exact tuple lookup and single immutable `INSERT` into `app.idempotency_records` on commit. Preserves immutable non-null `response_status` without provisional rows. | Implemented & verified by `apps/api` and `tests/database/cd04-infra.test.ts` |
| DEC-009 | Category B internal technical decision for Prisma 7 monorepo driver integration: use Prisma 7 `prisma-client` generator (`moduleFormat = "cjs"`, `output = "../src/generated/prisma"`) with `@prisma/adapter-pg` and `pg.Pool` (connection string without `?schema=app` so Prisma addresses `"app"."..."` while `_prisma_migrations` remains isolated). | Implemented & verified by `@tasky/database` build & PostgreSQL 18 tests |
| DEC-010 | Owner defers selection and purchase of independent recovery storage until Stage 16. Keep the recovery port provider-independent and use isolated local fixtures for verification. | Approved for local development. Production independent storage and replay remain pending. |
