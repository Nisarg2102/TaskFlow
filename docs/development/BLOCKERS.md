# CD-00 blockers and remaining work

CD-00 is IN PROGRESS, not ready for final approval. Remaining work includes full accessible-source reading, diagram/visual inspection, atomic requirement extraction, all API contracts and complete physical/security cross-checks, acceptance semantic deduplication and a detailed implementation backlog.

Substantial development remains blocked by the incomplete analysis baseline and required owner approval after the final report. No owner decision is requested prematurely by this checkpoint. Already resolved conflicts do not require repeat approval.

Implementation prerequisites: PostgreSQL18 availability and Docker for planned tests; application/Git/package structure not initialized. Production prerequisites remain Stage16 provider/network/secrets/durability decisions, test evidence and client acceptance. Credentials not configured in workspace are UNKNOWN outside workspace, not automatically missing account-wide.

Dashboard Functionalities §1 lists Asana, ClickUp, Monday, Planner and Todoist as inspiration; this is not a substantive competitor analysis. No standalone analysis identified so far. Original source approval metadata varies and must be qualified rather than inferred from a title saying Final.

AUTH-004: secure Google linking is a documented requirement without a complete current API/proof continuation. Preserve the requirement and complete the design before CD-05/07 acceptance; do not treat it as an excluded feature.

## Docker verification — 09 December 2026

Docker CLI 29.10.1 and Compose v5.8.1 are installed. The ordinary sandbox cannot connect to `/Users/mac/.docker/run/docker.sock` (permission denied). With the approved elevated permission, `docker info` succeeded against Docker Desktop server 29.10.1 and `docker run hello-world` exited successfully. Docker availability is no longer a blocker; subsequent sandboxed daemon access requires permission. Compose configuration validates with `docker compose config -q` using temporary example values. No PostgreSQL container was started and no database/schema was created. Actual PostgreSQL 18 connectivity, Testcontainers, schema and integration tests remain unverified.

## Local PostgreSQL 18 — 09 December 2026

Native installations: Homebrew PostgreSQL 14.24 and `/Library/PostgreSQL/18/bin/postgres` 18.4 exist. No PostgreSQL server was found listening on 5432 or 5433 before setup; a PostgreSQL-related pgAgent and PgBouncer process were present. Existing stopped `workspace-files-postgres-1` was left untouched.

Tasky Compose runs `postgres:18` as `tasky-dev-postgres-1`, healthy on 127.0.0.1:5433 with database/user `tasky_dev` and persistent named volume `tasky-dev_tasky_postgres`. Authentication over TCP succeeded using `psql` and reported PostgreSQL 18.7. `.env` is ignored by Git, mode 0600, and stores a randomly generated password and PostgreSQL DATABASE_URL; no credentials are recorded here. Compose includes health checks. The `docker compose up -d postgres` command creates the default development database/role but no application schema or migrations. `docker compose down -v` would destroy the persisted volume and must not be run without explicit authorization.

Docker CLI and Compose available; daemon access from this sandbox requires permission. A separate temporary PostgreSQL 18 container was successfully started and stopped using installed Testcontainers. This is a container startup check, not a database test suite. Prisma uses the standard PostgreSQL URL format in `.env`, but Prisma itself is not installed/configured or tested; full Prisma compatibility remains pending CD-03. Initial image bootstrap user has elevated database privileges and is for isolated local development only; separate least-privilege runtime/worker roles remain future design work.

## CD-01 tooling and accessibility continuation

Pinned Prisma CLI and database-package @prisma/client 7.10.1, without schema, generated client or migration. Added React Testing Library/Vitest test, Playwright axe smoke check and local-only k6 script. Axe initially found missing document title; title added and both browser tests passed. Workspace build, lint, typecheck, format check and 7 unit/foundation tests passed; earlier isolated PostgreSQL test passed. No business acceptance tests. Jest still requires experimental VM modules. k6 smoke run not executed: automatic permission review rejected binding a server to 0.0.0.0 as potentially exposing it beyond localhost, explicitly prohibited workaround. k6 is not installed locally. CD-01 remains IN PROGRESS: Prisma schema/configuration remains gated by CD-03 reconciliation; complete mandatory application config contracts and independent CD-01 checks remain.

## BATCH-01 database review — sequence conflict

Identified and recorded CONFLICT-DB-001: DB-DES-004 §10.1–10.2 names task_number_seq/request_number_seq; DB-DES-006 §81, DB-DES-008 §54 and DB-DES-009 §50 use task_readable_id_seq/registration_readable_id_seq. No explicit amendment resolving the names was located. Recommend standardizing on the latter pair; owner decision is required under AGENTS.md §5 before implementing affected sequences and allocation/recovery paths. Creating two independent sequence pairs risks duplicate readable IDs. Also reconfirmed SCHEMA_CONTRACT_AMENDMENTS requires a reconciled machine-readable field/FK/index/trigger/grant catalog, channel-specific enums and event-destination mapping; these are not yet complete. DB-DES-004 §33's email_outbox_id is stale and superseded by TECH-REC-001 canonical email_delivery_attempts.outbox_id, so this occurrence does not need a new decision. No schema or migrations created and no database mutated.

## BATCH-01 owner decision — sequence names

Owner selected `task_readable_id_seq` and `registration_readable_id_seq` for CONFLICT-DB-001. Decision recorded in DECISION_LOG.md and CONFLICT_REGISTER.md. This resolves only physical object naming; full physical schema, security and recovery reconciliation remain required before migrations. Shared contracts and request-correlation foundation tested in preceding entry. CD-02, CD-03 and CD-04 remain incomplete; no migrations or business endpoints.


## BATCH-01 completion assessment — 09 December 2026

- **Resolved in BATCH-01**: Missing physical Prisma schema (25 tables/enums + 4 migrations), idempotency reservation contract gap (`DEC-008`), `@tasky/*` shared contracts/utils/config packages, API/Worker/Frontend core infrastructure, least-privilege DB roles, and PostgreSQL 18 executable verification tests.
- **Open for BATCH-02**: `CONFLICT-AUTH-004` (Google account linking ownership-proof / continuation contract) before implementing Google OAuth account linking in CD-05..07; `AUTH-08` Google reauthentication freshness provider verification.
- **Open for BATCH-02..05**: Visual verification against `stitch_tasky/` mockups (`CONFLICT-VIS-001` Company Name -> Entity Name and removal of management completion analytics enforced cleanly in code/contracts).
- **Open for BATCH-06 (Stage 16)**: External Resend API credentials/domain, compromised-password remote/local dataset source, external durable recovery storage provider, production monitoring/backup/deployment selection, and k6 load certification (currently `DevelopmentOnlyEmailProvider` and `DevelopmentOnlyInMemoryRecoveryJournalAdapter` act as explicit non-production local adapters).
- **Environment constraints noted**: macOS container sandbox restricts Docker socket, global pnpm store tarballs, and local `127.0.0.1` test server binds; these run cleanly when executed outside the restricted network/socket sandbox (`NO_PROXY=127.0.0.1,localhost` needed for Playwright local probe when host `HTTP_PROXY` env is present).

## Historical BATCH-07 gates before AUTH-004 reconciliation

Local Docker, database migrations and the BATCH-07 start authorization are established. Outstanding owner decisions are secure Google linking (CONFLICT-AUTH-004), Stage 16 infrastructure and independent journal provider selection, and eventual client sign-off. Live identity exchange, real inbox delivery, recovery drill, staged load testing and final document-to-test reconciliation remain open. See BATCH_07_ACCEPTANCE.md.

CD-27 identified SEC-REC-02 in the own-password change path. The ordinary password change and session revocation tests pass, but the required recovery intent is missing. See SECURITY_REGISTER.md. Stage 16 provider selection alone cannot close this implementation gap.

## Historical AUTH-004 eligibility decision before technical approval

Eligibility resolved for all four roles. Technical decisions listed in GOOGLE_LINKING_PROPOSAL.md still block implementation and live association tests. Stage 16 independent journal provider remains deferred.

## AUTH-004 — 12 December 2026 · Approved amendment

Implemented and tested with an isolated Google adapter. Owner deferred live four-role Google verification. Stage 16 independent journal integration and a provider-backed recovery drill remain production gates.

## Current local verification and production gates · 14 December 2026

The earlier SEC-REC-02 implementation gap is superseded by SECURITY_REGISTER.md §SEC-REC-02. Both password workflows use the recovery coordinator. AUTH-004 technical approval is recorded in GOOGLE_LINKING_PROPOSAL.md. The owner deferred live four-role Google consent and fresh email delivery testing. Stage 16 still requires an approved independent provider, a durable journal and production restoration and replay evidence. Client sign-off remains separate.

## CR-004 · 17 December 2026

CHAT-INFRA-004 · Production only. No approved host controls or provider restore evidence for chat exclusions. Verify the complete CD-25 chat checklist including cPanel, snapshots and disaster recovery before activation. The local configuration deliberately accepts only dedicated loopback stores.


## CR-005 · Personal task reminders · 18 December 2026

Stage 16 must provide the independent recovery evidence and a verified always-running worker on target hosting. Keep restored dispatch paused per DR-CR005. No new provider selected.


## CR-006 v1.1 · 21 December 2026

Production only. Independent post-restore reconciliation evidence and drill, Node.js and PostgreSQL support, continuous worker availability, memory and process limits, capacity and infrastructure approval remain open. No outstanding Option A decision.

## Stages 5–8 · 21 December 2026 · Local verification

CR-006 migration deployed locally on original and demo. All 27 pre-existing application tables matched immediately after deployment in each database. This supersedes earlier local rollout and 100-session blockers. [Test register](TEST_REGISTER.md#expanded-full-stack-and-capacity-evidence) records 500-account results on both builds. The standard build now uses the demo's Webpack option because the default Turbopack build could not bind its helper port. No runtime security controls relaxed. Patched transitive Effect, glob and minimatch via pnpm overrides. Full audit clean. Build, lint, types, boundary check and final 20 public browser checks passed.

Real accounts untouched by login tests per owner. Original web and API tested locally without starting the original email worker. Demo uses its development mail sink. Live Google consent and external delivery remain deferred. Production hardening, hosting, recovery drill and client sign-off remain separate. No new business conflict.

## DR-NEON-01 · [Interim recovery decision](../operations/MASTER_INFRASTRUCTURE_SPECIFICATION.md#7-main-database--neon-postgresql)

Independent storage procurement and 30-day retention are deferred until upgrade. The production guard in RecoveryJournalCoordinator still returns 503 for protected writes without a durable adapter. Safe restored dispatch and recovery targets remain unverified.

## Stage 16 · Hosting and branch decisions

DR-NEON-02 removes journal procurement. The runtime dependency remains open. Vercel Hobby selection and Master casing are settled. Commercial eligibility remains a release limitation.

## Stage 16 · Local infrastructure verification

Hosted verification requires actual worker URL, provider settings, verified sender and release approval. Commercial plan restrictions and shared Render hours remain open. [Runbook](../operations/STAGE_16_RUNBOOK.md)

### Stage 16 public pages and preflight — 24 December 2026

The earlier independent journal runtime blocker is superseded by DR-NEON-02. Production selects PostgresReceipts. Restore reconciliation remains manual. Open gates include the disclosed OAuth credential, owner review of public copy, first protected accounts, isolated CI, hosting eligibility and hosted tests.

### CR-008 · Office-hour reliability

Live activation deferred by owner. Confirm Render eligibility and secret provisioning before enabling automated recovery.
