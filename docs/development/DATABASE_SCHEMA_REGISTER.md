# Database schema readiness

Status: Requires further investigation; no executable schema/migrations exist. Target 25 application tables with corrected field and history amendments. Existing prose decisions are not a complete verified catalog.

| Area | Current contract | Remaining CD-00 verification |
|---|---|---|
| Identity/accounts | Permanent identities separate from removable live accounts | All FK targets, delete actions and snapshot constraints |
| Task lifecycle | Five statuses; accepted submission authoritative | Deferred exact-one checks, protected dependency update/delete paths |
| Reply allocation | Parent query lock; no persisted reply counter | Repositories, schema examples and all test expectations |
| Worker | lease_token, outbox_id, recipient_account_id, ACCEPTED | Every SQL snippet, attempt/outbox state transition and grants |
| Proof | Nullable expiry/consumption fields, split consumption | Null semantics, invalidation and cleanup eligibility |
| Historical snapshots | Current TECH-REC-002 detailed dictionary | Complete catalog mapping, evidence provenance, accepted-after-deletion |
| Indexes | Active/history/search strategies specified | Exact expression/operator-class/uniqueness catalog; no EXPLAIN evidence |
| Recovery | Independent journal and fencing contracts | Provider capabilities and restore guarantees postponed |

No migrations created. Do not mark schema ready until complete types, defaults, enums, FKs, indexes, triggers, functions and grants are accounted for.

## Current amendment cross-check

Read SCHEMA_CONTRACT_AMENDMENTS.md and HISTORICAL_TASK_CONTRACTS.md completely in this continuation. The following are verified design contracts, not executable objects or passed tests:

| Invariant | Required contract | Acceptance check still to implement |
|---|---|---|
| Split verification | otp_challenges proof_expires_at/proof_consumed_at nullable TIMESTAMPTZ(3); consumed OTP precedes separate5-minute proof; email change has no proof | Explicit NULL handling, CONSUMED evidence, purpose restriction, expiry, one-use consumption and invalidation ordering |
| Typed destinations | Six notification FKs RESTRICT update/delete; invalidate destination type and all typed columns atomically before eligible deletion | Orphan prevention; affected revisions; reject target rewrites |
| Cleanup holds | OTP/email-request links nullable RESTRICT; detach only terminal outbox, no active lease/unresolved attempt, payloadNULL | Usable proof/unresolved delivery retained and alerted; references never redirected |
| Relationship integrity | UNIQUE(id,task_id,employee_id); completion/query compositeFK binds original employee and task; CASCADE delete,RESTRICT update | Combined cascade graph, deferred final-state checks and parent task locking |
| Completed task identity | Accepted submitted_by/reviewed_by and original relationship assigner remain distinct | Current role/name never substituted for event evidence; acceptance after deletion uses tagged validated snapshot |
| Historical snapshots | Task creator, assignment participants, query/reply author event snapshots; completion snapshots conditional on accepted/rejected state | No fabricated defaults; explicit all-null/all-required states; deletion fallback timestamp and identity binding |
| Accepted uniqueness | Partial unique accepted submission per task; deferred exactly-one accepted/zero pending onCompleted | Child/parent mutation order, direct insert and cascade-negative tests |
| Completed maintenance | Only coordinated employee deletion may clear matching current_assignee, close still-open relationship once and incrementversion/updated_at | No business-field, accepted-history, reviewer or current-assigner changes; no runtime flag privilege bypass |
| Historical authorization | Active account AND Admin/self/or currentHeadHOD with Member-history or actual accepted reviewer | Former creator/assignee/rejected reviewer alone denied; query additionally requires original participation |
| Recent lists | assigned_at separate from assigner_responsibility_since; by-me GREATEST ofboth | Assignee-only/assigner-only changes and unassignment maintain correct ordering; active-only,limit5 |
| Search/pagination | Matching lower(entity_name)/lower(title) trigram expressions; accepted review timestamp/taskUUID keyset | Authorized options/results beforepagination, OR-authorization queryplans; 15min viewer/filter-bound cursor |
| Recovery | Preserve acknowledgedCompleted dependencies and reconcile identities/security/deletions before reopening | Provider-backed restore exercise; no local mock durability claim |

Conceptual ERD: inspected supplied PNG and all54 relationship declarations in CONCEPTUAL_RELATIONSHIPS.mmd (25 named entities including standalone rate_limit_counters). The PNG consolidates identity relationships and is not an exact physical FK catalog. It omits most columns, conditional uniqueness, compositeFK details, trigger/grant rules and CR-001 snapshot additions. Use current conceptual overlay plus detailed contracts for implementation; do not derive migrations from the image. Remaining work is the complete original dictionary/SQL/index/grant crosswalk, not an unresolved choice to add more tables.

## Prisma source completeness check

DB-DES-009 original §§4–5 provides one explicitly illustrative `AccountIdentity` model and a registry of 25 model names; it does not provide 25 complete Prisma model bodies. The current DB-DES-009 v1.1 overlay explicitly calls for later implementation of indexes, FKs, triggers and grants and says not to treat prose as an executable migration. Therefore the title “complete schema” cannot establish executable schema completeness; each missing model, inverse relation, enum mapping and physical artifact must be reconciled against the dictionary and amendments and verified by tests. This is a technical delivery gap, not proof the design omits every underlying field. Source: `Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md` §§4–8 and `Database design/15 Stage 15B Reconciliation/v1.1/CURRENT_DESIGN/DB_DES_009_PRISMA_SQL_v1.1.md` Current requirements.

## CD-03 sequence naming conflict

CONFLICT-DB-001: DB-DES-004 §10 names `task_number_seq`/`request_number_seq`; DB-DES-006 §81, DB-DES-008 §54 and DB-DES-009 §50 use `task_readable_id_seq`/`registration_readable_id_seq`. No explicit reconciliation found in the reviewed technical amendments. Do not create both independent pairs or implement dependent allocation and recovery paths until the owner-approved canonical pair is recorded. All unrelated safe work may proceed.

CONFLICT-DB-001 resolved by owner: use `task_readable_id_seq` and `registration_readable_id_seq`. Complete the independent physical schema reconciliation before migrations.

## CD-03 physical reconciliation — base dictionary triage

DEC-007 resolves CONFLICT-DB-001 in favor of task_readable_id_seq and registration_readable_id_seq. Extracted 25 original DB-DES-003 dictionary sections and compared their 252 field names with DB-DES-009 model field tables: no base-name differences. DATABASE_DICTIONARY_EXTRACT.json and DATABASE_FIELD_NAME_COMPARISON.json contain the mechanical comparison; DATABASE_FIELD_TYPE_TRIAGE.json records individual original types and Prisma registry type text. This is not physical reconciliation or a migration-ready manifest: it does not apply CR-001 snapshots/proofs, establish nullability/default equivalence, enum mappings, FK actions, indexes, triggers, grants, locks or behavior. Notifications title/summary are TEXT in the logical dictionary but VARCHAR(200)/VARCHAR(500) in DB-DES-009, consistent with dictionary §24.7's length limits; verify final SQL and tests rather than assuming prose alone is enforcement. Schema/migrations remain uncreated.

## CD-03 amended field inventory

Created DATABASE_APPROVED_FIELD_DELTAS.json from the explicitly stated TECH-REC-001 proof columns and TECH-REC-002 physical dictionary delta (25 entries, including replacement of company_name); DATABASE_DRAFT_FIELD_CATALOG.json merges these with the 252 original logical fields into 276 candidate fields across 25 tables. Entries are explicitly marked incomplete and must not generate migrations: type/default/nullability, all relational constraints, enum mappings, grants, indexes, triggers, transaction behavior and cross-document reconciliation remain unverified. These are machine-readable planning aids, not accepted schema or evidence. No SQL/migration/database mutation was performed.

## CD-03 idempotency reservation implementation gap

DB-DES-003 §30.2 defines `response_status` required and immutable, plus immutable result fields. DB-DES-006 §§87–89 requires key reservation before other business locks and persistence of the committed result after mutation; the documents examined do not specify a writable in-progress row or reservation-lock implementation. Preserve uniqueness `(scope_type, scope_fingerprint, operation, idempotency_key)`, rollback with business transaction and current authorization on replay. Do not invent a provisional successful response, add a schema column or mark completion on uniqueness alone. A possible implementation is a transaction-scoped PostgreSQL advisory lock keyed by a domain-separated scope/operation/key digest, followed by a final committed-result insert in the same transaction: hash collision may serialize unrelated operations but must never grant replay, and full tuple equality must still be checked by unique constraint. This is a technical proposal, not yet verified; confirm it complies with the approved architecture and security contract, document the decision, and test lock-order, collision, transaction timeout, concurrency and rollback before use. Owner approval is necessary if review establishes a change to the approved security policy or architecture, not merely because the technique must be designed. No code or SQL executed.

## CD-03 key and transaction detail

Added DATABASE_REVIEWED_KEYS.json for seven individually cross-referenced keys relevant to assignment, query numbering, outbox, attempts, rate limiting and idempotency. It is intentionally selected, not the complete unique/index/FK catalog and does not define executable SQL. Recorded the idempotency reservation gap in DATABASE_SCHEMA_REGISTER.md: early transactional reservation and immutable non-null response status require an explicit locking/commit design; do not fabricate preliminary result state. Proposed transaction-scoped locking plus final insert is subject to security and concurrency verification. Physical reconciliation and all migration implementation remain incomplete.


## BATCH-01 CD-03 physical reconciliation and executable schema — 09 December 2026

Status: **READY / VERIFIED AGAINST ISOLATED POSTGRESQL 18**.

- Reconciled all 25 tables and 25 native enums in PostgreSQL schema `app` inside `packages/database/prisma/schema.prisma`, incorporating `DEC-007` (`task_readable_id_seq`, `registration_readable_id_seq`), `CR-001` (`entity_name`, permanent completed tasks, historical identity snapshots, `completed_at` = accepted review timestamp), `TECH-REC-001` (`otp_challenges` proof columns, `email_delivery_attempts.outbox_id`, composite FKs, deletion reconciliation records), and `TECH-REC-002` (25-table historical protection triggers).
- Created 4 version-controlled SQL + Prisma migrations (`20261209143000_0001_initial_schema`, `20261209143100_0002_constraints_and_indexes`, `20261209143200_0003_triggers_and_functions`, `20261209143300_0004_roles_and_permissions`) backed by modular verification/definition SQL under `packages/database/sql/`.
- Resolved idempotency reservation via `DEC-008` (`pg_advisory_xact_lock` at Lock Rank 1 + immutable `INSERT` into `app.idempotency_records`).
- Verified migrations, 25 tables, 2 sequences, 24-row `system-accounts` seed, allocator/reply locking, OTP proof constraints, deferred completion invariant triggers, completed-task immutability + narrow employee-deletion exception, and least-privilege `app_worker` vs `app_api` role grants against isolated PostgreSQL 18 (Testcontainers).

## BATCH-07 physical column check

Matched initial migration table/column pairs to the original dictionary and approved field delta extract. All 25 delta pairs were present. CR-001 accounts for the sole removed original field (tasks.company_name). The resulting set matched all 276 physical columns. This check covers names; execution evidence for selected constraints is in TEST_REGISTER.md.

## CR-002 reconciliation

The additive CR-002 migrations add MEMBER_TRANSFER enum values and reassignment-history relationship references and actor/participant snapshots. An isolated upgrade test verifies existing protected credentials, tasks, relationships, queries, replies, pending and accepted completions, notifications and legacy reassignment history survive both migrations.

## 12 December 2026 — Original development database alignment

Owner authorized tasky_dev migration. Restored private backup in isolated PostgreSQL 18, rehearsed CR-002 member transfer and transfer integrity, then ran Prisma migrate deploy and status on port 5433. All 25 application tables matched the migrated backup. Both local databases matched all six migration checksums and app definitions after accounting for pg_trgm 1.6 in public (dev) versus app (demo) and separate migration ledgers. Read-only shared service checks passed for all four roles in both databases for overview, distributions, task listing/search and workload list/detail. No live write workflows exercised. Temporary rehearsal instance removed. Demo data remained separate.

## AUTH-004 — 12 December 2026 · Approved amendment

Migration 20261212164000_auth004_google_link adds google_link_attempts, a unique nullable link_operation_id on google_identities and GOOGLE_ACCOUNT_LINKED. Both local databases passed all seven migration checksum checks and retained identical digests for the 25 original tables across their existing columns.

## CR-003 · Assignee transfer authority · 15 December 2026

20261215150000_cr003_transfer_roles replaces chk_member_transfer_provenance in one ALTER TABLE statement. It validates role combinations at transfer time and requires actor role to match the prior employee role. Existing relationship IDs, actor and name constraints remain. No row rewrites, reseeding or changes to original migrations.

## CR-004 · 17 December 2026

packages/database/chat/init.sql defines a separate PostgreSQL 18 unlogged chat_message table in temporary storage, with six indexes including primary and uniqueness constraints plus the expiry index. Conversation, preview, read state, retry and notification state have no independent lifetime. The business Prisma schema and migrations remain unchanged.


## CR-005 · Personal task reminders · 18 December 2026

Migration 20261218120000_cr005_personal_reminders deployed to local tasky_dev and tasky_demo after verifying each had eight earlier migrations. Both had zero reminder rows immediately after deployment. 27 tables, 35 notification events. No reset or seed. See Database design/README.md.


## CR-006 v1.1 · 21 December 2026

20261219020000_cr006_deadlines adds deadline_at, deadline_revision, deadline_cycle, deadline_modified_at, deadline_modified_by_id and deadline_action to tasks, deadline_at_submission and deadline_timeliness to completion_submissions, and deadline_jobs. Three notification enum values. Read Database design/README.md. Applied in disposable PostgreSQL 18 only.

## Stages 5–8 · 21 December 2026 · Local verification

CR-006 migration deployed locally on original and demo. All 27 pre-existing application tables matched immediately after deployment in each database. This supersedes earlier local rollout and 100-session blockers. [Test register](TEST_REGISTER.md#expanded-full-stack-and-capacity-evidence) records 500-account results on both builds. The standard build now uses the demo's Webpack option because the default Turbopack build could not bind its helper port. No runtime security controls relaxed. Patched transitive Effect, glob and minimatch via pnpm overrides. Full audit clean. Build, lint, types, boundary check and final 20 public browser checks passed.

Real accounts untouched by login tests per owner. Original web and API tested locally without starting the original email worker. Demo uses its development mail sink. Live Google consent and external delivery remain deferred. Production hardening, hosting, recovery drill and client sign-off remain separate. No new business conflict.

## Stage 16 · Local infrastructure verification

20261224090000_operation_receipts adds app.operation_receipts with identity reference, digests and versioned transitions. Monitoring D1 is separate. No existing database migrated. [Runbook](../operations/STAGE_16_RUNBOOK.md)

## Neon chat cleanup verification

Applied packages/database/chat/neon-worker-lock.sql as one transaction in chat_original only. No additional business migration. Verified 12 finished migrations and 29 app tables in taskflow.

### Stage 16 monitoring — 24 December 2026

Dedicated Cloudflare D1 taskflow-monitor in APAC. Applied monitoring/migrations/0001_monitor.sql and recorded it in d1_migrations. No changes to Neon.

### CR-008 · Office-hour reliability

Monitoring D1 only, monitoring/migrations/0002_recovery.sql adds restart claims and outcomes. Local SQLite simulation only. No PostgreSQL migration.
