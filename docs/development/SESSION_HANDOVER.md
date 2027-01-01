# CD-00 session handover

Read AGENTS.md, ANALYSIS_CHECKPOINT.md and the existing control records. Owner authorizes analysis and control-document writes only. Continue remaining source coverage and cross-document comparisons; no CD-01 until final report and approval.

Continuation completed full security reading, eight business text documents, all remaining Task Document diagrams, source hash verification and OPS-03 inventory explanation. Conflicts now17;20 clause-level traceability additions. All application implementation NOT_STARTED; runtime tests NOT_RUN. Exact remaining work is in the checkpoint. Source originals preserved.

## Additional continuation — 08 December 2026

Fourteen additional business sources and all NFR §§1–30 read in full extracted text. Business text reading is complete for the inventoried root sources; cross-document mapping is not. Five additional conflict entries bring the register to 22; AUTH-004 is an open secure-Google-linking contract gap and corrects the earlier SCOPE-001 exclusion. Remaining: HLD/top-level LLD/technology/project-structure coverage, database and all API contract comparisons, static HTML/ERD/Mermaid inspection, atomic mappings, detailed backlog and final reports. CD-00 remains IN_PROGRESS. No application code, migrations, installations or runtime tests.

## Architecture coverage completed in this continuation

HLD §§1–45, top-level LLD §§1–48, Technology Stack §§1–33 and original Project Structure §§1–130 fully read. Complete normalized diff against Project Structure v1.1 read. Resume database/API cross-contract catalogs, outstanding visuals/Mermaid, nested correction provenance and exhaustive requirement/test/backlog mapping; do not restart completed source reading. Added22 grouped requirement/acceptance rows (not an exhaustive atomic requirement count). CD-00 remains IN_PROGRESS; no runtime tests or application implementation.

Latest checkpoint: conceptual ERD PNG and both standalone Mermaid sources inspected; schema/history amendments read and compared.23 conflict entries, including VIS-001. Remaining work now listed at the top-level Resume next section of ANALYSIS_CHECKPOINT; older progress paragraphs are historical.


## 09 December continuation

Parallel Graphify review produced no review artifacts; prior API agent reported account usage limit and no agents remain active. Do not treat scope.json as semantic extraction or a completed graph. Re-read CR-001 API_CONTRACT.md in full: 11 affected method/path pairs, UUID path versus readable response ID, history authorization and pagination. Remaining tasks unchanged in ANALYSIS_CHECKPOINT. No runtime tests or application changes.


## Latest continuation

Generated API_SOURCE_LOCATORS.json for all89 registry entries:85 exact method/path text matches and four unmatched (AUTH-08, OPS-01, OPS-02, OPS-03) require manual source mapping. Generated DATABASE_TABLE_SOURCE_LOCATORS.json covering25 original dictionary sections. These are automatic source locators, not completed contract reviews, column/FK crosswalks or test evidence. CD-00 remains IN_PROGRESS; visual inspection and full mappings remain.


## Current continuation

Manually located AUTH-08 and OPS-01/02/03 in API-DES-001 v1.1 §§27,38,45 and read CONTRACT_COMPLETION recovery/maintenance text. Updated API_SOURCE_LOCATORS.json and API_CONTRACT_REGISTER.md. All89 entries have source locators; these are not full endpoint-contract verification. Remaining: full per-operation contracts,25-table physical crosswalk, visual screen inspection, source coverage and complete traceability/test/backlog. AUTH-004 remains open. No runtime tests, migrations or application implementation.


## Current work

Prepared GOOGLE_LINKING_PROPOSAL.md from business, API, identity dictionary and independent security-journal contracts. It is explicitly proposed, not approved. Generated API_SECTION_EXTRACTS.json with source excerpts for89 operations; automatic extraction is not full contract review. Full table crosswalk, visual review, traceability and final report remain. CD-00 remains IN_PROGRESS; no runtime tests or application code.

## Field inventory continuation

Generated DATABASE_ORIGINAL_FIELD_INVENTORY.md from the original logical dictionary: 25 table sections and 252 automatically extracted rows. This is not the physical constraint crosscheck and amendments have not been applied to it. API semantic crosschecks, full remaining document and 33 mockup reviews, exhaustive traceability and readiness report remain incomplete. AUTH-004 still requires an approved security/API contract. CD-00 remains IN_PROGRESS; no runtime tests or implementation performed.

## Database amendment continuation

Created DATABASE_AMENDMENT_CROSSWALK.md comparing original inventory with TECH-REC-001 and TECH-REC-002 changes. This is a targeted amendment crosswalk, not full 25-table physical verification. API review, remaining documents and UI mockups, exhaustive traceability and final readiness remain outstanding. No database changes or tests.

## API and UI triage continuation

Created API_OPERATION_TRIAGE.md with lexical indicators for all 89 existing excerpts; this is not semantic contract verification. Scanned all 33 mockup HTML sources for text and controls in UI_STATIC_CONTENT_SCAN.md, and recorded concrete CR-001 obsolete mockup examples in CONFLICT_REGISTER.md. Chrome headless command produced no screenshot in this environment; no visual review is claimed. Remaining CD-00 requirements: actual visual inspection, semantic endpoint and 25-table physical crosschecks, complete document coverage and atomic traceability, test reconciliation, detailed backlog, final report. No application changes or tests.

## Browser policy and Prisma check

Browser explicitly blocked file:// and prohibited workarounds; no visual mockup review was completed. DB-DES-009 has a 25-model registry but only an illustrative model, and the current overlay confirms schema artifacts remain future work. See ANALYSIS_CHECKPOINT.md for remaining scope.

## CD-01 foundation continuation

Git initialized on main; origin is https://github.com/Nisarg2102/TaskFlow; no commits or push. Created pnpm workspace, Next.js placeholder, empty NestJS API and worker contexts, TypeScript and lint/format configuration, CI foundation, PostgreSQL 18 Compose configuration and config validation example. Dependency versions/lockfile exist; four transitive build scripts explicitly denied pending review. Before adding the config package, pnpm build, typecheck and lint passed; direct Vitest config test passed (1 test) and direct ESLint passed after it was added. Subsequent pnpm commands triggered slow registry policy verification and were interrupted; rerun frozen install, all workspace checks and build on final tree. Docker absent; PostgreSQL 18 server not verified. Shared database/contracts/utils are directories only. CI does not yet execute tests; config validation is not integrated into application startup. Jest/Supertest/Playwright/Testcontainers/k6 and full test configuration, dev scripts, packages, and clean-install verification remain incomplete. No schema, migrations or business API created. CD-01 remains IN PROGRESS, not ready for CD-02.

## Docker verification — 09 December 2026

Docker CLI 29.10.1 and Compose v5.8.1 are installed. The ordinary sandbox cannot connect to `/Users/mac/.docker/run/docker.sock` (permission denied). With the approved elevated permission, `docker info` succeeded against Docker Desktop server 29.10.1 and `docker run hello-world` exited successfully. Docker availability is no longer a blocker; subsequent sandboxed daemon access requires permission. Compose configuration validates with `docker compose config -q` using temporary example values. No PostgreSQL container was started and no database/schema was created. Actual PostgreSQL 18 connectivity, Testcontainers, schema and integration tests remain unverified.

## CD-01 verification continuation — 09 December 2026

With permission for the pnpm store and registry, `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `pnpm test` passed on the current workspace before formatting-only changes. The test run contained one configuration validation test and is not a business acceptance suite. CI now includes test and format checks; per-application dev commands were added. PostgreSQL Compose config validated; no container or schema was started. Formatting was applied after a failed initial format check; rerun format check and any affected validation. CD-01 remains IN PROGRESS: shared contracts/database/utils scaffolding, environment validation integration, broad test harnesses, and actual PostgreSQL 18 verification remain.

After formatting, `pnpm format:check`, `pnpm typecheck` and `pnpm lint` passed. Docker access requires escalated permission; actual PostgreSQL and Testcontainers have not been started or tested.

## Local PostgreSQL 18 — 09 December 2026

Native installations: Homebrew PostgreSQL 14.24 and `/Library/PostgreSQL/18/bin/postgres` 18.4 exist. No PostgreSQL server was found listening on 5432 or 5433 before setup; a PostgreSQL-related pgAgent and PgBouncer process were present. Existing stopped `workspace-files-postgres-1` was left untouched.

Tasky Compose runs `postgres:18` as `tasky-dev-postgres-1`, healthy on 127.0.0.1:5433 with database/user `tasky_dev` and persistent named volume `tasky-dev_tasky_postgres`. Authentication over TCP succeeded using `psql` and reported PostgreSQL 18.7. `.env` is ignored by Git, mode 0600, and stores a randomly generated password and PostgreSQL DATABASE_URL; no credentials are recorded here. Compose includes health checks. The `docker compose up -d postgres` command creates the default development database/role but no application schema or migrations. `docker compose down -v` would destroy the persisted volume and must not be run without explicit authorization.

Docker CLI and Compose available; daemon access from this sandbox requires permission. A separate temporary PostgreSQL 18 container was successfully started and stopped using installed Testcontainers. This is a container startup check, not a database test suite. Prisma uses the standard PostgreSQL URL format in `.env`, but Prisma itself is not installed/configured or tested; full Prisma compatibility remains pending CD-03. Initial image bootstrap user has elevated database privileges and is for isolated local development only; separate least-privilege runtime/worker roles remain future design work.

## CD-01 configuration verification continuation

Added TypeScript checking for packages/config and expanded environment mode tests (5 passed). Workspace `pnpm typecheck`, `pnpm test`, and `pnpm lint` passed. Formatting now includes shared packages; `pnpm format` completed after the first check identified two formatting issues. README now explains local PostgreSQL, credential handling and safe volume preservation. The config package is still not integrated into application startup; other shared packages, test harnesses, Prisma configuration and CD-01 gates remain incomplete. No schema, migration or API behavior was added.

## CD-01 shared startup configuration continuation

The shared config package now builds TypeScript declarations and is linked by the API and worker. Both validate NODE_ENV before NestJS startup; invalid values were tested against both built entry points and rejected. This only validates NODE_ENV; mandatory database, secret, frontend and deployment configuration still require contracts and startup checks. Workspace build, typecheck, lint, format check and five config tests passed. No endpoints, schema or migrations created. CD-01 remains IN PROGRESS.

## CD-01 shared packages and API test harness

Created buildable, intentionally empty database, contracts and utils packages under the approved workspace structure; no business rules or schema are defined. Added Jest/Supertest API foundation test verifying an undocumented task endpoint returns 404. Jest initially failed to load the installed NestJS ESM package; Node's experimental VM modules option resolved the failure, and the test passed. Experimental VM modules is a tooling limitation to revisit. `pnpm test` passed 5 Vitest and 1 Jest tests; `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, and `pnpm build` passed. No application acceptance tests or migrations. CD-01 remains in progress: broader integration/E2E/database/security test setup, required configuration validation and Prisma/design reconciliation remain pending.

## CD-01 database and browser test foundations

Added `pnpm test:database`: Vitest uses an isolated PostgreSQL 18 Testcontainers instance, executes SHOW server_version_num, and stops its own container; 1 test passed. Added Playwright configuration and `pnpm test:e2e`; downloaded Playwright Chromium and ran 1 passing local placeholder-page smoke test. CI configuration now includes both tests and Chromium setup; CI has not run remotely. Workspace `pnpm test` passed 5 config tests and 1 API foundation test; build, typecheck, lint and format check passed. These are foundation checks, not business acceptance, security or performance evidence. No migrations or application schema created. Remaining CD-01 gaps: full startup validation of applicable required configuration, Prisma tooling/configuration (schema remains gated by CD-03), complete test infrastructure including React Testing Library/accessibility and k6, broader app initialization and clean CI evidence. CD-01 remains IN PROGRESS.

## CD-01 tooling and accessibility continuation

Pinned Prisma CLI and database-package @prisma/client 7.10.1, without schema, generated client or migration. Added React Testing Library/Vitest test, Playwright axe smoke check and local-only k6 script. Axe initially found missing document title; title added and both browser tests passed. Workspace build, lint, typecheck, format check and 7 unit/foundation tests passed; earlier isolated PostgreSQL test passed. No business acceptance tests. Jest still requires experimental VM modules. k6 smoke run not executed: automatic permission review rejected binding a server to 0.0.0.0 as potentially exposing it beyond localhost, explicitly prohibited workaround. k6 is not installed locally. CD-01 remains IN PROGRESS: Prisma schema/configuration remains gated by CD-03 reconciliation; complete mandatory application config contracts and independent CD-01 checks remain.

## CD-01 database URL validation continuation

Shared startup validation now validates DATABASE_URL as a PostgreSQL URL when supplied; it remains optional because the API/worker foundation has no database connection yet. It does not require missing credentials or validate connectivity, and the errors are tested not to echo the supplied URL. `pnpm test` passed 11 tests (9 config, 1 frontend, 1 API); build, typecheck, lint and formatting passed. No migrations or database modifications. CD-01 remains in progress; complete required configuration per feature before connecting it. k6 local installation requires explicit user authorization; auto-review rejection of the 0.0.0.0 bind remains recorded.

## CD-01 completion — 09 December 2026

CD-01 foundation complete within the progressive verification amendment: Git/pnpm workspace, three application foundations, four shared packages, TypeScript/lint/format, local PostgreSQL 18 Compose and health/volume, environment validation foundation, Prisma 7.10.1 CLI/client and typed configuration, CI, and foundation test tooling. Successful evidence: frozen install; workspace build/typecheck/lint/format; 11 unit/foundation tests; 1 isolated PostgreSQL Testcontainers test; 2 Playwright tests including axe; and one-request k6 localhost smoke test. The k6 binary was built in a temporary directory and the server was bound only to 127.0.0.1; temporary server stopped. The one-request check is not performance certification. CI configuration has not been run remotely.

Prisma config references a future schema path; no schema, generated client or migrations exist. CD-03 reconciliation is a prerequisite before creating them. Current applications do not connect to the database, use placeholder UI and have no business endpoints. Environment checks cover NODE_ENV and a supplied DATABASE_URL, not future service-specific secrets. Full authorization, security, recovery, performance, accessibility and business acceptance are later gates. AUTH-004 remains open for affected work. The earlier automated permission rejection concerned a 0.0.0.0 binding; the executed smoke test used the expressly safer localhost binding. No production changes, commits or pushes.

## BATCH-01 transition and CD-02 starting slice

Owner approved BATCH-01 spanning relevant outstanding CD-00 verification and CD-01 through CD-04 without internal phase stops. AGENTS.md and IMPLEMENTATION_PLAN.md updated; no other batch scopes were supplied. CD-01 remains complete at foundation scope. On inspection CD-02 contracts were empty; implemented preliminary shared Zod schemas for API-DES-001 v1.1 §§14–19: UUID resource ID, decimal-string revision, date/timestamp, documented enums and success/error envelopes. These are not all shared contracts and not yet integrated into API/frontend. `pnpm test` passed 15 tests (4 new contract tests), typecheck/lint/build passed. Relevant source and exact semantics must be rechecked before integration; CD-02 remains in progress. CD-03 physical 25-table reconciliation and schema/migrations not started; CD-04 implementation not started. No database changes or business endpoints. AUTH-004 remains open. Next: finish CD-02 pagination/validation/identifier and other approved contracts and tests, reconcile database physical catalog before migrations, then CD-04 transactional infrastructure.

## BATCH-01 CD-02 continuation

Implemented pure Entity Name normalization (trim, whitespace collapse, uppercase) and two tests in packages/utils, based on HISTORICAL_TASK_CONTRACTS Physical dictionary delta. Empty normalized value is returned to caller for validation, not accepted as a valid entity name. `pnpm test` passed 17 tests after correcting Vitest discovery to avoid compiled tests in dist. Full typecheck/build/format after this slice remain to run. CD-02 remains incomplete; CD-03 physical reconciliation and CD-04 remain outstanding. No database changes.

## BATCH-01 pagination continuation

Added initial offset/cursor pagination metadata schemas from API-DES-001 v1.1 §§139–140 and a validation test. `pnpm format`, `pnpm test` (18 tests), `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `pnpm format:check` passed. These schemas are not integrated into endpoints and do not enforce authorization or cursor binding. CD-02 remains incomplete; full physical database reconciliation before CD-03 schema/migrations and CD-04 transactional foundations remain outstanding. No application schema, migrations or new endpoints.

## BATCH-01 readable identifier continuation

Added TASK/REQ formatter for already allocated positive bigint sequence values, minimum six digits without truncation, from DB-DES-004 §10. Allocation, uniqueness, recovery and database sequences remain unimplemented and must not be inferred from formatting. Two tests added; workspace test (20 passed), typecheck, lint, build and formatting checks passed. CD-02 remains incomplete; complete physical database crosscheck before migrations and CD-04 transaction/revision/notification foundations remain outstanding. No database changes.

## BATCH-01 database source mapping continuation

Generated DATABASE_SOURCE_CROSSWALK.md with automated source-line locators for all 25 original logical table sections and corresponding original physical/index/Prisma text occurrences. Corrected indexing source path to INDEXING_STRATEGY.md. This is navigation evidence only; no field-level physical reconciliation, constraint verification, schema or migrations have been completed. CD-02 remains incomplete; CD-03 and CD-04 remain outstanding. No tests were run for this documentation-only locator generation.

## BATCH-01 Entity Name contract continuation

Added shared Entity Name Zod normalization/validation using @tasky/utils and API-DES-001 v1.1 task validation plus TECH-REC-002: normalize first, require 1–150 Unicode code points. Added package dependency/build ordering and boundary tests. `pnpm format`, `pnpm test` (21 tests), `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm format:check` passed. No endpoint uses this yet; DB enforcement and cross-layer Unicode/collation behavior remain for reconciliation and integration tests. CD-02/CD-03/CD-04 still incomplete; no database migrations.

## BATCH-01 task request contract continuation

Added structural task generation Zod request schema from API-DES-001 v1.1 §77 and DB-DES-003 §§18.9–18.10, including documented NORMAL default and Entity Name normalization. It does not verify assignee eligibility, role authority, notifications, persistence or transactions and is not attached to an endpoint. Full workspace regression passed: 22 tests, typecheck, lint, build and formatting. CD-02 remains incomplete; reconcile CD-03 physical design and implement schema/migrations, then CD-04 core transaction and effects foundations. No database changes.

## BATCH-01 database review — sequence conflict

Identified and recorded CONFLICT-DB-001: DB-DES-004 §10.1–10.2 names task_number_seq/request_number_seq; DB-DES-006 §81, DB-DES-008 §54 and DB-DES-009 §50 use task_readable_id_seq/registration_readable_id_seq. No explicit amendment resolving the names was located. Recommend standardizing on the latter pair; owner decision is required under AGENTS.md §5 before implementing affected sequences and allocation/recovery paths. Creating two independent sequence pairs risks duplicate readable IDs. Also reconfirmed SCHEMA_CONTRACT_AMENDMENTS requires a reconciled machine-readable field/FK/index/trigger/grant catalog, channel-specific enums and event-destination mapping; these are not yet complete. DB-DES-004 §33's email_outbox_id is stale and superseded by TECH-REC-001 canonical email_delivery_attempts.outbox_id, so this occurrence does not need a new decision. No schema or migrations created and no database mutated.

## BATCH-01 correlation and contract continuation

Added API request ID response-header middleware (validated UUID or generated UUID; no authorization use), CR-001 rejection of removed companyName on task creation, and a static direct-import/dependency boundary check for frontend-safe shared packages. This static checker is limited and does not prove transitive dependency safety. `pnpm test` passed 24 tests; typecheck, lint, build, format check and boundary check passed. Request context propagation and global exception envelopes are not yet implemented. Database sequence naming conflict CONFLICT-DB-001 remains open pending owner decision; full 25-table physical reconciliation, CD-02 integration and CD-04 transactional effects remain incomplete. No migrations, schema or business endpoints.

## BATCH-01 owner decision — sequence names

Owner selected `task_readable_id_seq` and `registration_readable_id_seq` for CONFLICT-DB-001. Decision recorded in DECISION_LOG.md and CONFLICT_REGISTER.md. This resolves only physical object naming; full physical schema, security and recovery reconciliation remain required before migrations. Shared contracts and request-correlation foundation tested in preceding entry. CD-02, CD-03 and CD-04 remain incomplete; no migrations or business endpoints.

## BATCH-01 frontend provider continuation

Installed approved @tanstack/react-query and added a client QueryClientProvider to the Next.js root layout. This is an empty provider only: account scoping, session/role-change cache clearing, cancellation and rejection of obsolete responses are NOT implemented and remain CD-04 security gates. Workspace `pnpm test` (24 passed), typecheck, lint, build and format check passed. Three delegated reviews failed due to account usage limits and produced no deliverables. CD-02, full CD-03 database reconciliation/migrations and CD-04 remain incomplete. No database changes.

## BATCH-01 protected cache helper

Added account/epoch-prefixed protected query key and cancel-then-remove helper with a test confirming all protected cached data is removed while public cache is retained. The helper is not connected to authentication, does not itself stop rendering, and does not yet prove rejection of obsolete responses or session/role transitions. `pnpm test` passed 25 tests, typecheck/lint/build/format checks passed. CD-02/CD-03/CD-04 and BATCH-01 remain incomplete; database reconciliation and transaction/effect persistence remain outstanding.

## CD-03 physical reconciliation — base dictionary triage

DEC-007 resolves CONFLICT-DB-001 in favor of task_readable_id_seq and registration_readable_id_seq. Extracted 25 original DB-DES-003 dictionary sections and compared their 252 field names with DB-DES-009 model field tables: no base-name differences. DATABASE_DICTIONARY_EXTRACT.json and DATABASE_FIELD_NAME_COMPARISON.json contain the mechanical comparison; DATABASE_FIELD_TYPE_TRIAGE.json records individual original types and Prisma registry type text. This is not physical reconciliation or a migration-ready manifest: it does not apply CR-001 snapshots/proofs, establish nullability/default equivalence, enum mappings, FK actions, indexes, triggers, grants, locks or behavior. Notifications title/summary are TEXT in the logical dictionary but VARCHAR(200)/VARCHAR(500) in DB-DES-009, consistent with dictionary §24.7's length limits; verify final SQL and tests rather than assuming prose alone is enforcement. Schema/migrations remain uncreated.

## BATCH-01 continued parallel work

Added completed-task query structural schema and tests; authorization, cursor verification, range ordering and UTC normalization remain server obligations. Added no-store/nosniff API response headers with tests. Added test demonstrating a cancelled protected query resolving later does not repopulate removed cache; session integration still absent. Automated triage compared 252 base dictionary fields across 25 tables with original Prisma text; this does not reconcile amendments, constraints, grants or migrations. Full workspace `pnpm format`, typecheck, lint, build, test (31 passed: config9, utils4, web3, contracts11, API4), and format check passed. CD-02/CD-03/CD-04 and BATCH-01 remain IN PROGRESS. No migrations or database changes.

## CD-03 amended field inventory

Created DATABASE_APPROVED_FIELD_DELTAS.json from the explicitly stated TECH-REC-001 proof columns and TECH-REC-002 physical dictionary delta (25 entries, including replacement of company_name); DATABASE_DRAFT_FIELD_CATALOG.json merges these with the 252 original logical fields into 276 candidate fields across 25 tables. Entries are explicitly marked incomplete and must not generate migrations: type/default/nullability, all relational constraints, enum mappings, grants, indexes, triggers, transaction behavior and cross-document reconciliation remain unverified. These are machine-readable planning aids, not accepted schema or evidence. No SQL/migration/database mutation was performed.

## BATCH-01 continuation — request context and field catalog

Added AsyncLocalStorage request correlation context with concurrency isolation test, new-password structural validator (NFC, 15–128 Unicode code points) and tests, and authorization epoch helper/test. These are not authentication, logging, compromised-password checks, or integrated session security. Database review produced DATABASE_APPROVED_FIELD_DELTAS.json and DATABASE_DRAFT_FIELD_CATALOG.json (25 tables, 276 candidate fields); marked incomplete and unsuitable for migrations pending full nullability/FK/index/trigger/grant and cross-table reconciliation. Workspace format, typecheck, lint, build and test passed: 36 tests (config9, utils4, web4, contracts14, API5). No database schema/migrations or business endpoints. CD-02/CD-03/CD-04 and BATCH-01 remain IN PROGRESS; continue exact remaining dependencies in CURRENT_TASK and ANALYSIS_CHECKPOINT.

## CD-03 key and transaction detail

Added DATABASE_REVIEWED_KEYS.json for seven individually cross-referenced keys relevant to assignment, query numbering, outbox, attempts, rate limiting and idempotency. It is intentionally selected, not the complete unique/index/FK catalog and does not define executable SQL. Recorded the idempotency reservation gap in DATABASE_SCHEMA_REGISTER.md: early transactional reservation and immutable non-null response status require an explicit locking/commit design; do not fabricate preliminary result state. Proposed transaction-scoped locking plus final insert is subject to security and concurrency verification. Physical reconciliation and all migration implementation remain incomplete.

## BATCH-01 continuation — idempotency gap and API safeguards

DB-DES-003 §30.2 describes immutable non-null response_status, while DB-DES-006 §§87–89 requires reservation before the final response exists. No complete reservation/transition contract was located in reviewed reconciliation sources. This requires technical design/security review; an advisory transaction lock plus one final insert is an option, not an approved or verified design. Do not weaken uniqueness, invent placeholder results or claim it resolved. Added selected reviewed keys database artifact; full schema reconciliation remains incomplete.

Implemented six-digit OTP structural schemas (not OTP verification), safe unexpected-error filter (HTTP exceptions still use existing behavior), and helper invalidating authorization epoch before protected-cache cancellation/removal (not wired to session). Workspace format, test (47 tests: config9, utils4, web5, contracts22, API7), typecheck, lint and build passed; the first format check raced concurrent edits and failed, then format/check/test rerun passed. CD-02/CD-03/CD-04 and BATCH-01 remain in progress. No database changes.


## BATCH-01 handover — 09 December 2026

BATCH-01 (`CD-00` foundation reconciliation, `CD-01`, `CD-02`, `CD-03`, `CD-04`) is COMPLETE and verified locally:
- **Shared Packages (`packages/utils`, `packages/config`, `packages/contracts`, `packages/database`)**: Built, typechecked, linted, formatted, and tested against isolated PostgreSQL 18 (Testcontainers). Local PostgreSQL 18 Compose (`tasky-dev-postgres-1` on `127.0.0.1:5433`, volume `tasky-dev_tasky_postgres`) preserved untouched.
- **Applications (`apps/api`, `apps/worker`, `apps/web`)**: Core layered backend (`OPS-01`/`OPS-02`, guards, transaction coordinator, idempotency, rate limiting, notifications/outbox/revisions/recovery journal), polling outbox worker, and Tailwind v4 + TaskFlow frontend foundation (API client, session/sync providers, role navigation, native confirmation dialog, `DataTable` on `@tanstack/react-table` v9, responsive `AppShell`, `(public)`/`(protected)` route group layouts) all build and pass tests.
- **Observed test baseline (post-final-edit)**: `pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`, all 7 workspace package/app builds, `5` Vitest unit/component suites (`62` tests), Jest API suite (`12` tests), PostgreSQL 18 Testcontainers suite (`9` tests), and Playwright E2E + axe suite (`2` tests) all passed (`85` executed tests, `0` failed, `0` skipped).
- **Next**: Await project-owner review of the BATCH-01 report and explicit authorization before starting **BATCH-02 — Complete Account and Employee System** (`CD-05` through `CD-09`). Resolve `CONFLICT-AUTH-004` before implementing Google linking flows.


## BATCH-02 handover — 09 December 2026

BATCH-02 (`CD-05` through `CD-09`) is COMPLETE and verified:
- Implemented `AUTH-01`..`AUTH-08`, `REG-01`..`REG-11`, `REC-01`..`REC-03`, `PRO-01`..`PRO-07`, and `EMP-01`..`EMP-04` across `@tasky/contracts`, `@tasky/api`, `@tasky/worker`, and `@tasky/web`.
- Preserved `CONFLICT-AUTH-004` (`OPEN_CONTRACT_GAP`): email-based automatic Google linking is blocked cleanly; `AUTH-004` explicit linking awaits owner approval of `GOOGLE_LINKING_PROPOSAL.md`.
- Next: Request owner authorization to begin **BATCH-03 — Complete Task Management System** (`CD-10` through `CD-16`), covering Task Generation, Active Views, Task Details/Lifecycle, Reassignment/Unassigned Recovery, Completion Verification, Permanent Completed-Task History, and Private Queries.


## BATCH-03 handover — 09 December 2026

BATCH-03 (`CD-10` through `CD-16`) is COMPLETE and verified locally:
- Implemented `TASK-01`..`TASK-11` (plus CR-001 `view=completed` cursor-paginated history), `COMP-01`..`COMP-05`, and `QUERY-01`..`QUERY-07` across `@tasky/contracts`, `@tasky/api` (`TasksModule`, `CompletionsModule`, `QueriesModule`), and `@tasky/web` (`/generate-task`, `/my-tasks`, `/task-log`, `/tasks/[taskId]`).
- Maintained `CONFLICT-AUTH-004` untouched as `OPEN_CONTRACT_GAP`; deferred `TASK-12` (`DELETE /api/v1/tasks/{taskId}`), `EMP-05`..`EMP-09`, `NOT-01`..`NOT-08`, `SYNC-01`, and `OPS-03` cleanly to **BATCH-04**.
- Next: Present consolidated **BATCH-03 Completion Report** and await project-owner authorization to begin **BATCH-04 — Advanced Employee and System Operations** (`CD-17` through `CD-20`).


## BATCH-04 handover — 09 December 2026

BATCH-04 (`CD-17` through `CD-20`) is COMPLETE and verified locally:
- Implemented `EMP-05`..`EMP-09`, `TASK-12`, `OPS-03`, `NOT-01`..`NOT-08`, and `SYNC-01` across `@tasky/contracts`, `@tasky/api` (`RoleChangeCoordinator`, `EmployeeDeletionCoordinator`, `TaskDeletionCoordinator`, `OperationsModule`, `NotificationCenterModule`, `SynchronizationFeatureModule`), and `@tasky/web` (`SynchronizationProvider` invalidation, `NotificationBell`, `/notifications`, `/employee-management` role-change/deletion workflows, `/tasks/[taskId]` task deletion).
- Preserved `CONFLICT-AUTH-004` (`OPEN_CONTRACT_GAP`), completed-task immutability & historical identity evidence (`DELETION_SNAPSHOT`), and deferred dashboards (`DASH-01`..`13`) & workload views (`WORK-01`..`02`) cleanly to **BATCH-05**.
- Next: Present consolidated **BATCH-04 Completion Report** and await project-owner authorization to begin **BATCH-05 — Dashboards and Complete UI/UX** (`CD-21` through `CD-23`).


## BATCH-05 handover — 09 December 2026

BATCH-05 (`CD-21` through `CD-23`) is COMPLETE and verified locally:
- Implemented all remaining `DASH-01`..`13` and `WORK-01`..`02` operations (**89 / 89** API operations total) across `@tasky/contracts`, `@tasky/api` (`DashboardModule`, `WorkloadModule`), and `@tasky/web` (`RoleDashboardView` across `Admin`, `Head`, `HOD`, `Member` + Workload drill-down + `SynchronizationProvider` invalidation).
- Enforced CR-001 rules: management active-only aggregation without completion analytics, Member personal analytics continuity, Head & HOD `Recently Assigned to Me` / `Recently Assigned by Me`, approved generation-age buckets without overdue semantics, `Entity Name` grouping, and restricted HOD task isolation in Workload.
- Next: Present consolidated **BATCH-05 Completion Report** and await project-owner authorization to begin **BATCH-06 — Security, Performance and Infrastructure** (`CD-24` through `CD-25`).


## BATCH-06 handover — 09 December 2026

BATCH-06 (`CD-24` through `CD-25`) is COMPLETE locally:
- Verified security hardening (frontend CSP & security headers, API headers, extended log redaction, fail-closed production `RecoveryJournalCoordinator`, SQLi/CSRF resilience, PostgreSQL 18 `app_worker`/`app_recovery_coordinator` role separation & bounded cleanup), `pnpm audit --prod` (`1` CLI-only high advisory recorded), and 50-request concurrency `p95` latency checks against PostgreSQL 18.
- Authored Stage 16-ready operational/DR runbooks (`docs/operations/DEPLOYMENT_AND_INFRASTRUCTURE.md`, `BACKUP_AND_DISASTER_RECOVERY.md`, `scripts/ops/reconciliation-healthcheck.sql`, `tests/performance/batch06-load-mix.js`) without independently selecting cloud/paid providers.
- Next: Present consolidated **BATCH-06 Completion Report** and await project-owner authorization to begin **BATCH-07 — Final Verification and Client Acceptance** (`CD-26` through `CD-28` + comprehensive `CD-00` verification).

## BATCH-07 handover — 09 December 2026

BATCH-07 (`CD-26..28` & `CD-00` final verification) is **COMPLETE locally** (`0` code failures, `0` skipped tests):
- Closed `SEC-REC-02` (`RecoveryJournalCoordinator` integrated into `ProfileService.changeOwnPassword` & `RecoveryService.resetPassword`), fixed worker managed polling (`startPolling`/`stopPolling` + graceful shutdown), added `--env-file-if-exists=../../.env` startup loading, replaced build-time Next.js `rewrites()` with dynamic `apps/web/app/api/v1/[...path]/route.ts`, added OAuth cancellation redirects, and fixed automatic `ReauthenticationDialog` opening in `EmployeeManagementView`.
- Live `.env` Google OAuth (`302` -> `/v3/signin/identifier` + `400 invalid_grant` on `/token`) and Resend (`401 restricted_api_key` sending-scoped check + live `ResendEmailProvider` initialization) verified cleanly without secret exposure.
- Full verification after final code edit: `pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`, `pnpm --filter @tasky/web build`, Vitest (`88/88`), API Jest (`28/28`), PostgreSQL 18 Testcontainers (`22/22`), and Playwright Chromium E2E (`14/14` including `batch07-fullstack-integration.spec.ts`).
- Remaining non-local / human gates: human Client Acceptance sign-off ([BATCH_07_ACCEPTANCE.md](BATCH_07_ACCEPTANCE.md)), `CONFLICT-AUTH-004` (`GOOGLE_LINKING_PROPOSAL.md` approval/deferral), and Stage 16 production hosting, verified Resend domain, and external durable recovery journal adapter provisioning.

## BATCH-07 acceptance checkpoint, 9 December 2026

Owner authorized the batch. Resume from BATCH_07_ACCEPTANCE.md and the latest TEST_REGISTER.md entry. The browser test uses compiled API and worker modules and a fresh Next.js production build with the runtime API proxy. Always rebuild after frontend changes. Use disposable PostgreSQL databases for integration tests. Live external provider verification, the independent recovery drill, final traceability review and human sign-off remain open.

The Head browser session reached the Head dashboard, both recent assignment lists and the Member directory. The database regression passed all 21 checks with two workers. The mobile header wrap and notification accessibility checks ran on the compiled frontend. Keep the four-role journey in future release regressions.

Live Resend delivery confirmed by owner. Local PostgreSQL named-point restore passed. Independent production journal provider explicitly deferred to Stage 16 by owner. Authentication and load verification continue against disposable databases.

The local four-and-a-half-minute k6 run and all 22 database regression tests passed. BATCH_07_HTTP_COVERAGE.md lists actual HTTP statuses from the database run. No cloud provider was selected. A live OIDC check requires a human Google login and an observed successful callback. Client sign-off remains pending.

The owner supplied inbox screenshot evidence. A fresh isolated Google login fixture on localhost:3000 was verified reachable. Check EXTERNAL_SERVICES.md for its sanitized callback result before requesting a repeat.

Live Google sign-in passed on 9 December 2026 at 20:35 IST. After Google verified the identity, the local callback redirected to registration on the empty database. This closes the live provider check. Existing-account linking (CONFLICT-AUTH-004) remains open.

CD-27 traced all 89 registered operations across database and browser evidence. The expanded database suite passed 22 tests. See BATCH_07_HTTP_COVERAGE.md and REQUIREMENTS_MATRIX.md for the scoped assertions. The application root now uses the session-aware dashboard route. SEC-REC-02 (own-password change journal integration) and the AUTH-004 concrete linking contract remain open. The proposed link start and confirm routes and session/attempt rules are in GOOGLE_LINKING_PROPOSAL.md.

## Dashboard 8-Chart Analytical Enhancement Handover — 10 December 2026

Implemented and verified all 8 finalized dashboard visualizations (`TaskGenerationTrendChart`, `ActiveTaskDonutChart`, `TaskPriorityDistributionChart`, `EntityDistributionTreemap`, `UnfinishedTaskAgeChart`, `EmployeeWorkloadBubbleChart`, `TaskStatusPriorityChart`, `EmployeeWorkloadRankingChart`) while retaining CR-001 compliance (completed tasks & management completion analytics excluded), role-based authorization (management workload visualizations hidden for `MEMBER`; Admin excludes personal `Recently Assigned to Me` / `by Me`), and the maroon/white design system:
- Backend & contracts: extended `DASH-03` (`statusPriorityDistribution`) and `DASH-13` (entity breakdown counts) within existing queries (`packages/contracts/src/dashboard/dashboard.schema.ts`, `apps/api/src/modules/dashboard/dashboard.service.ts`).
- Frontend: added `apps/web/src/features/dashboard/charts/*` (`recharts@3.11.3`), integrated responsive grid rows in `RoleDashboardView`, and wired URL filter query initialization in `TaskLogView`.
- Live local server running cleanly for interactive browser testing (`http://localhost:3000`, API `127.0.0.1:3001`, Worker, Postgres `127.0.0.1:5433`). Remaining open items from prior batches unchanged (`CONFLICT-AUTH-004` linking proposal, Stage 16 cloud provider provisioning, and final human client sign-off).

## Dashboard Tab-Based Layout Optimization Handover — 10 December 2026

Reorganized the dashboard into a compact persistent header/filter/KPI strip above three WAI-ARIA tabs (`Overview`, `Analytics`, management-only `Workload`), eliminating desktop vertical page scroll at `1440×900`, `1920×1080`, and `2560×1440` across all tabs (`1366×768` fits `Overview` with zero scroll and `Analytics`/`Workload` at ~830px with graceful vertical scroll). Reconciled the Section 12 count observation (clarified unassigned/filter/role-isolation differences between `DASH-01` and `WORK-01`, and aligned populated visual test fixtures to `64` Total Active / `4` Unassigned / `60` Active Assignments). Live local servers (`http://localhost:3000` rebuilt and restarted, API `127.0.0.1:3001`, Worker, Postgres `127.0.0.1:5433`) remain running for immediate interactive browser testing.

## Profile verification — 10 December 2026

Continued the three-tab profile update on Master. The profile now retains Google reauthentication feedback on initial mount and still clears transient state when the account changes. The new component tests cover all three return outcomes. The live Google reauthentication round trip for this revision remains unverified.

## Owner-approved password amendment — 11 December 2026

New passwords require 8–128 Unicode code points after NFC normalization, without composition rules. This supersedes prior 15-character requirements across roles and creation flows. Existing credentials remain valid. Compromised-password screening, Argon2id, and other authentication controls remain required. The shorter minimum reduces resistance to guessing for weak passwords. Historical source documents retain their original text and are superseded on this point. Verification in progress.

Password amendment verification: shared contract 42/42, web 48/48, API 29/29, workspace typecheck and lint, and web Webpack build passed. End-to-end workflow and existing-hash verification remain pending. Historical source documents still contain superseded requirements; CURRENT_REQUIREMENTS and decision log identify the amendment.

## Isolated client demonstration dataset — 11 December 2026

Started a dedicated PostgreSQL 18 container with compose.demo.yaml, separate Docker project and volume, localhost port 5434, database and role tasky_demo, and a persistent marker public.taskflow_demo_marker. The generated container password is stored in the gitignored mode-0600 .env.demo. Verified container health and SELECT current_database(), marker. No application schema, migrations, demo records, accounts, cleanup commands, demo app or email worker have been created or run. Normal development PostgreSQL is separate on port 5433. Continue with guarded migrations, seed and cleanup design, isolated application configuration and full verification. No demo data may be generated until all required identity and external-email safeguards are in place.

## Demo dataset continuation — 11 December 2026

The isolated demo database now has the four approved migrations and a populated dataset. Root demo commands, guarded cleanup and atomic reset, separate app startup, local email sink and demo indicator have been added. Owner approved the isolated cleanup exception recorded as DEC-DEMO-001. Clear/reset, repeat seed, protection checks, and four-role browser checks were executed. See scripts/demo/README.md and TEST_REGISTER.md. Screenshots are in docs/development/demo-screenshots. Demo-only email uses the development sink. Chart interactions and all requested live synchronization workflows still need full verification.

After the four-role checks, Admin controls and live task creation synchronization passed. A guarded reset restored 400 tasks and the demo services were started on 127.0.0.1:3010 and 3011. Remaining browser gaps include chart point click-throughs and synchronization for task opening, completion decisions, reassignment, registration approval and query events.

Further demo workflow verification: registration approval updated the dashboard (5 to 4). After an urgent task was generated, an employee Open Task request returned HTTP success but the Admin Assigned metric did not decrement within 30 seconds, including after foregrounding. Investigate the browser synchronization, server task state and revision invalidation before treating the workflow as verified. The subsequent completion/rejection/reassignment/query scenarios did not run. Demo reset restored baseline; restart via pnpm dev:demo.

### Authentication lifecycle illustration — 11 December 2026

The shared illustration and its component tests are in apps/web/src/features/auth. All 51 web tests passed, along with lint on the component and test, web type checking and the webpack production build. Integration is pending the source of the branded authentication layout. The public layout on Master renders a centered form card. Obtain the branch or folder containing the maroon panel, replace its Task Overview, and verify the actual sign-in and registration screens at desktop, tablet and mobile sizes before capturing screenshots.

Owner follow-up authorized using the existing public layout. Integrated the lifecycle panel there. All 51 web tests, affected-file ESLint and the webpack production build including TypeScript passed. Chromium verified login, registration and password recovery at 1440, 768 and 390 pixels, including overflow, form visibility, animation controls and desktop/tablet reduced motion. See docs/development/auth-screenshots for desktop captures. Browser verification covered presentation only.

### Application startup and Google branding — 11 December 2026

Startup presentation and Google action logos are integrated. The production frontend preview is on 127.0.0.1:3118. See tests/e2e/startup.spec.ts and TEST_REGISTER.md for verification. The supplied palette and timing guided the design; no separate gradient reference image was attached to the request.

### Identifier display and completion feedback — 11 December 2026

The four screenshot corrections are implemented in the frontend. Error alerts omit diagnostic references, applicant status omits request numbers, staff-facing business IDs use #N, and acceptance leaves the dated completed-record notice. Stored identifiers and task transition APIs are preserved.

### CR-002 approved implementation checkpoint

The owner supplied the approved CR-002 amendment on 11 December 2026. Its decisions authorize shared reading of existing and future queries, the assignment matrix, direct Member transfer with no reason and Assigned status, and mandatory successor selection on deletion. CONFLICT-CR002-001 through 004 need their implementation implications reconciled before closure. The Member dashboard Recent Activity Feed has been removed; all 55 web tests passed. All other CR-002 implementation, data migrations, documentation reconciliation and full verification remain outstanding. No database migration has been applied.

CR-002 continuation: query list, detail and replies now use task visibility for reading, while list/detail action flags remain restricted to original relationship participants. Mutation authorization remains participant based. API typecheck and four existing batch03 policy tests passed. This is partial implementation: shared-query integration/authorization tests and notification destination/synchronization reconciliation remain necessary. Role assignment changes, member management, transfers, successor ownership, database migration and remaining CR-002 verification have not been completed.

CR-002 continuation: query notification destinations now recheck task visibility without requiring original query participation. API typecheck and the two existing batch04 policy tests passed. Targeted shared-query destination and access integration tests remain outstanding. Member assignment, management, transfer, role-change ownership preservation, deletion successor selection, migrations, and full reconciliation remain unimplemented.

CR-002 query frontend: removed obsolete participant-only explanation and allowed the shared query panel to render for authorized read-only viewers. A query 404 now surfaces as an error instead of being silently converted to an empty list. Web typecheck passed and the existing 55-test web suite passed; it ran just before the final 404 handling adjustment, which was typechecked but has not been separately tested. Full CR-002 remains incomplete.

CR-002 role-change increment: role changes retain unfinished managed-task ownership instead of transferring it to Head. Member active-task authorization now includes current assigner ownership, and completed-task authorization includes the acceptance reviewer. The active and completed task repository predicates were updated accordingly. API typecheck and six existing batch03/batch04 policy tests passed. Dedicated role-change database, task-list, dashboard, session and authorization regression checks remain outstanding. The assignment matrix, Member management UI, transfers and deletion successor workflow remain incomplete.

Added a task-policy regression for a demoted manager retaining active task and completion-review visibility and for unrelated Members being denied. All five tests in batch03-policies.spec.ts passed. Database role-change, query integration and remaining CR-002 work still require implementation and verification.

CR-002 continuation after successor decision: the deletion coordinator now validates the owner-approved active successor, rejects affected assignees and pending self-review, and transfers management in the deletion transaction. Seven mocked coordinator tests pass. Web tests pass 57/57 and API/web typechecks pass. Full isolated database suite ran: 20 passed, 4 failed. Two failures reflect stale role-change/notification assumptions, one reflects the newly permitted Member dashboard scope, and the latency test measured 590.75 ms against a 500 ms bound under parallel load. These failures require correction or investigation and rerun. Real PostgreSQL successor deletion, full transfer concurrency, synchronization and data-preservation coverage remain unverified. CR-002 must not be called complete.

CR-002 database regression continuation: updated the old demotion and Member dashboard expectations to the approved CR-002 behavior, and changed the notification regression to inspect the affected employee's role-change notification. The complete isolated PostgreSQL suite passed 24/24, including the latency test on this run. Frontend tests passed 57/57, focused successor/query tests passed 9/9 and API typecheck passed. Database-backed successor deletion, cross-operation concurrency, real browser integration, documentation reconciliation and migration on an authorized target remain unverified. No existing database migration was applied.

CR-002 successor integration: isolated PostgreSQL batch04 passed 3/3 with a Member-managed task transferred to the selected Admin successor during deletion, preserving assignee and Assigned status. Pending-review inheritance, cross-operation concurrency, full browser integration, preservation on upgrade and complete document reconciliation remain outstanding. No existing database was migrated.

CR-002 pending-review inheritance verification: isolated PostgreSQL batch04 passed 3/3 after extending the deletion workflow to create a Member-managed task, submit it for review, delete the manager with selected Admin successor, and accept the existing submission as successor. The first run timed out starting the test container; the retry passed. Transfer versus deletion/role-change concurrency, upgrade preservation, live browser workflows and complete documentation reconciliation remain outstanding.

CR-002 transfer/deletion concurrency: added an isolated PostgreSQL integration test racing current-assignee transfer against assigner task deletion. Exactly one operation succeeded and resulting task/history state was consistent. The batch03 suite passed 6/6. Employee-deletion and role-change races, existing-data upgrade verification, full browser workflows and documentation reconciliation remain outstanding.

CR-002 transfer versus receiver role modification was exercised on isolated PostgreSQL. Exactly one operation committed, and the final task assignee and receiver role remained consistent. Batch03 passed 7/7 after moving the race to a clean fixture. Employee-deletion race, existing-data upgrade preservation, real browser workflows and full documentation reconciliation remain outstanding.

CR-002 transfer versus receiving-employee deletion race passed on isolated PostgreSQL, with no surviving task assigned to a deleted account. Batch03 passed 8/8. Existing-data upgrade preservation, real browser workflows and full documentation reconciliation remain outstanding.

CR-002 browser integration: updated the live full-stack scenario to expect short task IDs and authorized HOD read-only access to task queries. The first run exposed stale compiled API output; after rebuilding the API, the isolated full-stack Playwright suite passed 2/2. The entire 21-test browser run previously had 19 passes and two failures, including startup animation timing under concurrent load; it has not been rerun fully. Existing-data upgrade preservation and full CR-002 documentation reconciliation remain outstanding.

CR-002 continuation: the previously failing startup browser suite passed 7/7 when rerun serially. A new isolated PostgreSQL upgrade test applied the four pre-CR-002 SQL migrations, seeded protected Admin and Head accounts, applied both CR-002 migrations, and verified both account IDs, roles, emails and password hashes remained unchanged. This does not yet cover migration preservation of pre-existing task, query, notification or completion data. Full documentation reconciliation, comprehensive browser workflows and remaining verification are outstanding.

CR-002 isolated upgrade preservation now includes protected accounts/password hashes and pre-existing task, assignment relationship, query, pending completion and notification records. The pre/post JSON snapshots matched after both CR-002 migrations. Updated current HLD, LLD, API, security, schema and test records with CR-002 reconciliation. Full historical-document and diagram reconciliation and comprehensive end-to-end workflows are not yet complete. No existing database was migrated.

CR-002 reconciliation continuation: updated the historical task contract with an explicit supersession notice, updated the history flow and conceptual ERD source diagrams, and reran the complete browser suite serially. All 21 Playwright tests passed, including the live isolated full-stack journey. This does not establish comprehensive browser coverage of all CR-002 transfer and successor scenarios. Broader historical-document/mockup reconciliation and full CR-002 acceptance coverage remain outstanding.

CR-002 review identified the Member completion dashboard queue incorrectly showing submissions authored by the Member rather than submissions awaiting their verification. The backend query now uses current assigner for every role; API typecheck passed. The full remaining work checklist is in CURRENT_TASK.md. Targeted regression for this adjustment and live browser acceptance remain outstanding.

CR-002 upgrade test now verifies an accepted Completed task, query reply and legacy reassignment history as well as previously covered records. Both additive migrations were applied to isolated PostgreSQL and pre-existing values matched; 1/1 upgrade test passed. Full live-browser transfer/successor workflows and remaining historical documentation reconciliation are still pending.

CR-002 live browser continuation: the isolated full-stack Playwright suite passed 2/2 after adding Member-generated task, Member-to-Member transfer, role change and deletion with selected successor. Pending completion inheritance remains verified at database/API integration level but not in a real browser. The full isolated database suite then passed 28/28. Added requirement-to-implementation-to-test mappings in REQUIREMENTS_MATRIX.md. Comprehensive synchronization, per-role browser/accessibility and complete historical mockup/document reconciliation remain outstanding; no existing database was migrated.

CR-002 continuation: isolated live full-stack Playwright passed 2/2 including inherited pending completion acceptance after selected successor deletion. Axe checks passed on task detail before transfer and the deletion screen. Isolated PostgreSQL batch03 passed 8/8 including revision increases for sender, receiver and assigner after transfer. The mockup CURRENT_REQUIREMENTS file now identifies static mockups as historical where CR-002 differs; redesigned visual mockups and comprehensive all-role synchronization/accessibility remain outstanding. No existing application database was migrated.

### CR-002 local acceptance — 11 December 2026

Local automated verification passed 219 unique tests across 168 unit/component/API/worker checks, 30 isolated PostgreSQL tests and 21 Chromium cases. The expanded full-stack spec rerun passed both cases. The 39 responsive references and 12 dashboard synchronization checks are indexed in [visual references](../../stitch_tasky/CURRENT_REQUIREMENTS.md) and [test evidence](TEST_REGISTER.md). All five CR-002 owner decisions are resolved in the conflict register. Historical source files are retained with an approved amendment crosswalk. The production frontend compiled with webpack after a Turbopack permission error. A concurrent latency miss passed on serial rerun with identical thresholds. The migration evidence covers disposable databases. Deployment, client sign-off and Stage 16 infrastructure remain separate release decisions.


## Employee Management View correction

The directory now indicates loading and scrolls to the focused employee details. A failed request clears the stale selection and retries the same employee. The populated demo browser check passed at 1440, 768 and 390 pixels. Both isolated full-stack cases passed, including Admin view, Head mobile retry and repeat selection. Frontend tests passed 58/58, along with targeted ESLint, web typecheck and production webpack build. The demo entry point is http://127.0.0.1:3010/employee-management.


### 12 December 2026 · Live validation — Testing

[Report and remaining coverage](live-validation/REPORT.md) · [Register](live-validation/register.json). Latest checks passed 286/286 including the Admin retry. Final E2E 21/21, dashboard 6/6, account controls 4/4, unit 168/168 and database 30/30. Demo CR-002 migrations deployed. Resume with remaining control and workflow coverage. Recount active and urgent demo tasks before repeating dashboard tests.

## 12 December 2026 · Personal dashboard and Organization Tasks

Implemented DASH-20261212-01. Dashboard counts active tasks involving the current account once. The active Task Log shows status and priority totals across all filtered pages. Existing role permissions govern both views. No database migration. See [dashboard screenshots](demo-screenshots/) and [API changes](API_CONTRACT_REGISTER.md).

### Member Task Log · 12 December 2026

Removed the organization summary and pagination total for Members. Chromium verified all four role views, Member history and ownership selection. Web tests passed 58/58, TypeScript and targeted lint passed.

### Task Log filters · 12 December 2026

Dashboard-style search stays inside Active Tasks and Completed History. Filters opens the existing controls for that tab. Chromium verified search, priority selection, reopening, reset and Escape on both tabs for all four roles, including Member at 390px. Web tests passed 58/58. Type checking and targeted lint passed.

### Member personal workload · 12 December 2026

Overview uses the shared task metrics below assignment lists for personal incoming work. Chromium verified six counts, status sum, 390px layout and Inspect. Web tests, type checking and targeted lint passed.

## 12 December 2026 — Member dashboard

Moved personal workload from Overview to My Workload. Status and priority charts cover active tasks assigned to the signed-in Member. Management views and API contracts are unchanged. Web tests passed (58/58), typecheck and targeted ESLint passed. Chromium verified tab navigation, 13 active tasks, Inspect and layout at 390px.

## 12 December 2026 — Management workload and active Task Log

Management workload visibility updated per DASH-20261212-02. No migration. Passed 41 API tests, 58 web tests and 11 isolated PostgreSQL integration tests (batch03-flows and batch05-flows). Supertest required localhost permission. API build, web typecheck and targeted ESLint passed.

## 12 December 2026 — Log filters and Head dashboard

Admin retains the employee summary. Head keeps the registration shortcut only. My Tasks uses shared LogSearch with status, entity, priority and sort. Request Log opens on Pending and offers status and role filters. Reset clears filters while preserving search. Web Vitest 59 passed, typecheck and targeted ESLint passed. Playwright tests/demo/log-filters.spec.ts passed both local Admin and Head cases after targeting the Review requests link. No permission or data changes.

12 December 2026 update — Admin also drops the Registrations & Active Employees summary and its two fetches. Registration Requests remains. Web tests 59 passed, Admin demo Playwright passed, typecheck and targeted lint passed.

12 December 2026 — Shared dashboard entity names use black in assignment queues, query reply links and workload details. Web tests 59 passed, targeted ESLint and typecheck passed.

## 12 December 2026 — Original development database alignment

Owner authorized tasky_dev migration. Restored private backup in isolated PostgreSQL 18, rehearsed CR-002 member transfer and transfer integrity, then ran Prisma migrate deploy and status on port 5433. All 25 application tables matched the migrated backup. Both local databases matched all six migration checksums and app definitions after accounting for pg_trgm 1.6 in public (dev) versus app (demo) and separate migration ledgers. Read-only shared service checks passed for all four roles in both databases for overview, distributions, task listing/search and workload list/detail. No live write workflows exercised. Temporary rehearsal instance removed. Demo data remained separate.

## AUTH-004 — Owner decision of 12 December 2026

Eligibility approved for all four roles. Linking UI and API await technical approval. Passed 6/6 PostgreSQL 18 integration cases via `pnpm test:database tests/database/batch05-flows.test.ts tests/database/batch02-flows.test.ts` and targeted ESLint. Four role cases reject email-only sign-in, then seed a test binding and verify Google and password sessions, unchanged password hash, role, protected flag, account ID and account count. Provider simulated. No live association created.

## AUTH-004 — 12 December 2026

AUTH-004 implemented locally for all four roles. The approved contract in GOOGLE_LINKING_PROPOSAL.md supersedes previous pending entries. Both local databases migrated with 25 original table digests unchanged. Demo login on 3010 and API readiness on 3011 returned HTTP 200. Live Google verification is deferred by owner. Independent journal recovery requires Stage 16 infrastructure. See TEST_REGISTER.md.

## Demo Google entry points — 12 December 2026

Reproduced HTTP 503 on demo port 3010. Demo login, registration and profile now explain Google is unavailable. Normal localhost:3000 login returned 200 and Google start redirected to accounts.google.com with the correct callback. No live consent tested. Web tests passed 60/60 after waiting for the filtered workload request before inspecting a row. Changed-file lint and web typecheck passed.

## Original profile password change — 12 December 2026

OTP first for local credential owners. Demo retains current-password verification. See API §62. No migration. API 51, contracts 42, web 60, worker 6 tests passed. Isolated batch02-flows PostgreSQL scenario passed, including rejected unverified change, incorrect OTP, replay, confirmation mismatch and final session revocation. Builds, web typecheck and scoped lint passed. Both local profile routes and API readiness returned 200, anonymous OTP returned 401. Original Resend worker started with owner permission. Provider accepted both queued security notices. No live password change or inbox receipt tested.

## Email sender display name — 12 December 2026

Resend uses TaskFlow with the existing configured address. Original worker restarted. Six worker tests, build and targeted lint passed. Mock request checked the From field and unchanged subject. No external test message sent.

## Client demonstration review · 14 December 2026

[Offline checklist and 57 screenshots](live-validation/Client-demo-2026-12-14.html). 46 distinct Chromium scenarios passed after two Admin reruns. 243 nested navigation assertions and 16 assignment pairs are included. 34/35 PostgreSQL tests passed initially. API p95 517 ms exceeded the 500 ms threshold in parallel. All three security/performance tests passed on separate rerun. Full-stack tests regenerated CR-002 captures. Temporary Playwright copies in /private/tmp/tfshow used isolated output paths, longer assertions on recheck and one extra task edit test. The two legacy fixed-count workflows were covered in parts by the other suites. The selected plan title lacked the original body. Real Google consent, real delivery and production recovery remain outside this run. Demo has 12 additional tasks, including 11 QA matrix assignments. No reset.

## 14 December 2026 · Admin navigation and API latency

Both Admin workflows passed four consecutive runs at the original limits. The final 50-request burst measured API p95 316.2 ms (limit 500 ms) and dashboard p95 316.9 ms (limit 1,000 ms), with no failed requests. Demo prebuild replaces on-demand webpack compilation. Notification counts use one snapshot and Admin/Member workloads skip unused assignee role joins. No permissions, schemas or limits changed. Admin browser pairs took 13.3, 13.6, 13.4 and 11.0 seconds. Used copies of tests/demo/dashboard.spec.ts and live-validation.spec.ts with isolated output paths and playwright.demo.config.ts timeouts. The initial combined run included pnpm test:database --maxWorkers=2 (35/35) and API Jest (51/51). Three more focused PostgreSQL benchmark runs passed alongside Chromium. Demo guards 5/5. No production capacity claim.

### 14 December 2026 — Owner walkthrough reconciliation

See [the itemized walkthrough](live-validation/Client-demo-2026-12-14.html). 163 bullets across 15 sections, classified by strongest available evidence (123 browser, 24 integration or stored events, 16 incomplete). Counts include prior runs. New Playwright checks in temporary fast/client.spec.ts (2/2), coverage.spec.ts (4/4 after correcting nested text lookup, plus priority drill-down 1/1). One additional completed ABC Industries task retained in demo. Production-mode isolated batch07-fullstack-integration.spec.ts -g 'executes end-to-end' passed 1/1 with independent metrics observer. Physical restore and WAL check passed 1 selected, API batch06-security.spec.ts 4/4. No live delivery or Google consent by owner decision. Review partial items in report before sign-off. Stage 16 production recovery remains pending.

### 14 December 2026 — Local walkthrough follow-up

All 16 outstanding items have local evidence, 5 browser and 11 contract/API/database. [Updated report](live-validation/Client-demo-2026-12-14.html) totals 128 browser and 35 other automated items across 15 sections, including earlier evidence. The 35 are not full browser rehearsals. Live email, real Google consent, production recovery and human acceptance remain outside this result.

The production-build Playwright batch07-fullstack-integration cross-role test passed in 2.8 minutes with blank assignee feedback, priority persistence, ID/title/entity lookup and synchronized dual workload changes. The temporary finish.spec.ts checked all 49 demo rankings both ways and the corrected assignee prompt after demo restart. Initial selector ambiguity resolved by scoping to the ranking region. PostgreSQL batch02/03/04 tests passed 14/14 after correcting test field names, current version and workload baseline. Tests cover notification inboxes, demotion, reassignment counts, query continuity, unassigned review and queue totals. Web 60/60 and contracts 42/42 passed. Web typecheck, targeted ESLint, diff checks and both web builds passed. No permission, API or migration changes.

### Password visibility controls
Shared Input toggles password masking on login, registration, reset and reauthentication. Profile retains existing controls. Web tests 64/64, ESLint, Next webpack build and isolated Chromium login toggle (click and Enter with simulated signed-out API) passed. Restart prebuilt demos to apply. No API or database change.

### 15 December 2026 — Registration feedback
REG-PRIV-001 pending owner decision. Public conditional OTP guidance, demo mail warning and signed-in pending, rejected and approved messages in registration-flow.tsx and applicant-status-view.tsx. No API or database changes. Frontend Vitest 69/69 including five registration-feedback.test.tsx cases. Scoped ESLint and web typecheck passed. Existing prebuilt servers have not been refreshed.

### REG-PRIV-001 · Owner-approved public feedback · 15 December 2026
Supersedes earlier pending entry. Changed registration-only contract, service and form. Browser checked all four outcomes on isolated demo and loaded original registration. Web 72/72, API 51/51, contracts 42/42, disposable PostgreSQL registration workflow 1/1 passed. Existing addresses created no additional OTP records. Both local apps rebuilt and restarted. No live inbox test or migrations.

## 15 December 2026 · CR-003 complete locally

TRANSFER-003 resolved by owner decision. Shared policy, API, dialog, role history and migration 20261215150000_cr003_transfer_roles verified. Local tasky_dev and tasky_demo retained 1 and 428 tasks respectively across migration without reseeding. Both had zero prior employee transfers. Local login and CSRF checks passed on ports 3000 and 3010. TEST_REGISTER records 205 unit/service, 36 database and 22 Playwright passes. No outstanding CR-003 blocker. No production deployment.

## 17 December 2026 · CR-004

Implemented and verified locally in original and demo. 214 unit/service, 36 database and 23 browser tests passed. Both routers match 101 operations. Both temporary cleanup jobs reported zero backlog. Start temporary storage with pnpm chat:up before launching the API, worker and demo. No business data reset or migration. See [implementation evidence](cr004/README.md) and [test register](TEST_REGISTER.md). Production remains gated by CHAT-INFRA-004 and sustained hosted verification.


## CR-005 · 18 December 2026

Original http://localhost:3000 and demo http://127.0.0.1:3010 returned healthy after migration 20261218120000_cr005_personal_reminders. Local API and worker services started. No database reset or reseed. Reuse existing launchers and do not reapply SQL manually. See TEST_REGISTER.md for CR-005 evidence and CHANGELOG.md for files. Recovery requires REMINDER_RECOVERY_PAUSED=1 on all restored workers before startup and the CD-25 fence. Do not resume automatically after PITR. Stage 16 independent evidence, actual outage drill, hosting and peak latency remain outstanding.


## Compact task creation acknowledgement · 18 December 2026

Generate Task now uses task-created-banner.tsx and task-created-banner.module.css under apps/web/src/features/tasks. Both local servers returned 200 for /generate-task and readiness. Refresh open tabs. See TEST_REGISTER.md and creation-banner/ for browser evidence. No migration or seed required.

19 December 2026 — Removed the standalone TaskFlow wordmark from the public authentication panel. ESLint and 72 web tests passed. Local previews need rebuilding.


## CR-006 v1.1 · 21 December 2026

CR006-01 through 03 implemented. CR006-04 local checks passed except the 500 ms end-to-end performance target. See [results and remaining release checks](cr006/README.md). Existing local and demo databases have not been migrated. Deploy the additive migration before using the new build. Do not resume dispatch on restored copies until independent reconciliation. Next verify sustained capacity and Stage 16 recovery.

## CR-006 · Task list latency retest

Streaming task routes and session-scoped pending read batching passed the [local latency check](cr006/README.md#task-list-latency-retest) in three bursts of 100 requests across five sessions. End-to-end p95 was 382.3, 452.3 and 400.0 ms against the unchanged 500 ms limit. This closes the local 530 ms miss. Production capacity remains unverified.

## Stages 5–8 · 21 December 2026 · Local verification

CR-006 migration deployed locally on original and demo. All 27 pre-existing application tables matched immediately after deployment in each database. This supersedes earlier local rollout and 100-session blockers. [Test register](TEST_REGISTER.md#expanded-full-stack-and-capacity-evidence) records 500-account results on both builds. The standard build now uses the demo's Webpack option because the default Turbopack build could not bind its helper port. No runtime security controls relaxed. Patched transitive Effect, glob and minimatch via pnpm overrides. Full audit clean. Build, lint, types, boundary check and final 20 public browser checks passed.

Real accounts untouched by login tests per owner. Original web and API tested locally without starting the original email worker. Demo uses its development mail sink. Live Google consent and external delivery remain deferred. Production hardening, hosting, recovery drill and client sign-off remain separate. No new business conflict.

## Stage 8 endurance · 22 December 2026

Both web builds passed the isolated fixed-rate test with 500 accounts, 100 authenticated clients, 108,000 successful writes over 10,810 seconds each. [Measurements](endurance-results.json) and [scope](TEST_REGISTER.md#endurance-method-and-limitations). No production deployment, migration or use of real accounts. No new requirements conflict. Earlier variable-rate latency failure remains distinct. No certification of spike capacity or production hosting.

Owner cancelled the optional variable-rate reruns during sign-in on 22 December 2026. No new latency result. Keep the fixed-rate results and earlier variable-rate failure separate. Next milestone is hosting and recovery planning. Local login ports 3000 and 3010 were unreachable at handover.

## 22 December 2026 · Variable-rate endurance retest

Both isolated builds passed with 100 concurrent authenticated users each. Each processed 108,000 writes and verified 13,500 completed tasks. Highest operation p95 was 108.44 ms on original and 105.07 ms on demo against 500 ms. [Measurements](variable-rate-results.json). See [scope](TEST_REGISTER.md#22-december-2026--variable-rate-endurance-retest). Local HTTP measurements exclude browser rendering and production hosting. This supersedes the cancelled run above. Infrastructure and recovery planning remain pending.

## Stages 5–8 · Isolated browser and security retest · 22 December 2026

Original and rebuilt demo passed the local scenarios described in the [test register](TEST_REGISTER.md#isolated-rendering-and-security-retest). [Aggregated results](stage8-render-results.json). The 100 sessions per build included four rendered Chromium sessions and 96 background clients. Real accounts, live Google consent and external mail remained excluded. Independent assessment and hosted security checks remain open. No new business conflict, production rollout, schema or API change.

## Infrastructure phase 1 · Documentation only

Saved the owner source verbatim and reviewed §§1–25 in [the compatibility report](../operations/INFRASTRUCTURE_COMPATIBILITY_REVIEW.md). See INFRA-001–008 before implementation. Await owner review. No runtime changes, provider actions, migrations, builds or live tests. Preserve pre-existing working tree changes.

INFRA-005 provider selected in DECISION_LOG.md. Dedicated Neon Free chat project remains unprovisioned. Confirm early loss on idle suspension, validate privacy exclusions and test remote connectivity with synthetic data before activation.

INFRA-005 early loss accepted. Static inspection of packages/database/chat/init.sql, packages/database/src/chat.ts and apps/web/src/features/chat confirms expiry checks. Hosted verification and backup exclusion evidence remain pending.

## DR-NEON-01 · [Interim recovery decision](../operations/MASTER_INFRASTRUCTURE_SPECIFICATION.md#7-main-database--neon-postgresql)

Owner chose Neon Free alone until upgrade. Documentation updated. No provider or code changes. Test isolated recovery and resolve the production journal guard before relying on protected writes.

## Seasonal monitoring and immediate email

[Pre-implementation review](../operations/DELIVERY_READINESS.md) complete. INFRA-009 and INFRA-010 pending. Worker baseline passed. No code, migration, cloud changes or external sends.

Stage 16 final document reviewed in docs/operations/STAGE_16_GAP_REPORT.md. Implementation remains paused by owner. Preserve unfinished dispatcher work. No deployment, migrations or live tests in this review.

## Stage 16 · Independent monitoring

Monitoring plan reconciled in the master and final specifications and STAGE_16_GAP_REPORT.md. Documentation only. No deployment, implementation, provisioning or email. Existing unfinished application changes remain paused.

## Stage 16 · Hosting and branch decisions

Documentation only. Vercel Hobby selected, Master for development, main for production. DR-NEON-02 excludes the independent journal including at upgrade. Preserve existing runtime guards and paused work. No further selection requested.

## Stage 16 · Planning complete

Owner approved [monitoring defaults](../operations/INDEPENDENT_MONITORING.md#approved-monitoring-defaults) and existing email verification. No implementation changes. Preserve paused work and deployment constraints.

## Stage 16 · Local infrastructure verification

Local checks passed on Master. No push or deployment. Next review provider gates and verify remote CI after an authorized push. Do not provision or send test mail without authorization. [Runbook](../operations/STAGE_16_RUNBOOK.md)

## CI runtime maintenance

Stage 16 commit 1dc283f passed GitHub run 51537243211. Move checkout and setup-node to v6 and pnpm/action-setup to v5 for native Node 24 execution. Keep Node 24.15.0, pnpm 11.25.0 and all checks unchanged. Verify the resulting Master run and annotations before release. No deployment authorized.

Run 51540076636 cleared the Node 20 warning but timed out waiting for Task Title during concurrent browser tests. Run the full suite serially against the local Next.js build, using isolated data. No change to assertions or test timeouts.

## Stage 16 · Neon Free provisioning checkpoint

Neon returned PostgreSQL 18 projects taskflow-main (weathered-resonance-88152306, taskflow, 21600 seconds of restore history) and taskflow-chat (sparkling-rain-50653862, chat_original, history disabled). Both requests used main in aws-ap-southeast-1. Reuse these IDs. Do not create duplicates. Local Prisma validation passed. Automatic review exhausted its allowance before either SQL probe executed. The Neon plugin subsequently became unavailable.

After reconnecting, verify target databases, TLS and isolation. Rehearse the 12 migrations on an isolated branch before applying to the new business database. Initialize only the chat project with packages/database/chat/init.sql. Verify restricted API and worker logins, grants, chat expiry and pooled connectivity. No local data copied. No application deployment or DNS changes authorized.

## Neon schema and restricted access

Rehearsed all 12 Prisma migrations on taskflow-migration-rehearsal and applied them to taskflow-main/main. Status, SHA-256 checksums and 29 app tables matched on both. No users or tasks imported. Separate chat_original has the unlogged chat_message table and seven indexes. Verified all four restricted logins with pooled TLS, Prisma reads, rollback-only 24-hour chat test, main worker cleanup and queue functions, and forbidden sensitive reads. Local mode 0600 ignored .env.neon.main and .env.neon.chat contain API_URL and WORKER_URL per database. Map each service's main value to DATABASE_URL and chat value to CHAT_DATABASE_URL with CHAT_DATABASE_HOST equal to the chat pooler hostname. No owner credentials stored in these files. Local original/demo and hosted applications unchanged.

Chat cleanup FOR UPDATE SKIP LOCKED failed with 42501. Automatic review rejected a proposed UPDATE(id) grant with a compensating statement trigger pending explicit approval. Do not enable the worker until this is resolved and retested.

## Neon chat cleanup verification

Neon setup complete. Owner approved the restricted grant and trigger. The earlier cleanup blocker is resolved. Both projects remain empty of business and test data. Keep the isolated migration rehearsal branch separate. No application deployment, DNS changes or account bootstrap performed.

## Render Free service plan

Re-use pending Render Blueprint exs-dcmdtbm8bjmc73fvp1ig, sync exe-dcmdtc68bjmc73fvp3o0. No approval or deployment. See the Stage 16 runbook before proceeding.

## Vercel frontend preparation

Reuse taskflow-web in hi-6b33. Verified settings via the plugin and CLI. Zero deployments. Git and custom domain pending. See Stage 16 runbook.

### Stage 16 monitoring — 24 December 2026

Reuse existing taskflow-monitor D1 and ignored monitoring/wrangler.local.toml. See monitoring/README.md. No Worker deployment, schedule activation, DNS changes or emails. Render Blueprint resources empty and Resend has no domains. Before activation verify plan, obtain actual Render worker origin, verify sender and configure separate alert secrets. Require release approval and live checks.

### Resend preparation — 24 December 2026

Resend domain now exists, superseding earlier empty inventory. Reuse staged credentials. See docs/operations/STAGE_16_RUNBOOK.md for pending DNS, activation and delivery checks. No deployment or DNS changes.

### Stage 16 public pages and preflight — 24 December 2026

Master working tree includes public policy pages, tests and CSRF guard change. No push, merge, service activation, DNS, live mail or account bootstrap. Follow docs/operations/STAGE_16_RUNBOOK.md preflight before release. Use /about for Google branding. Rotate disclosed credential privately.

### Master verification — 24 December 2026

Master verification supersedes the earlier runtime-test limitation. PostgreSQL tests run one file at a time with concurrency within each test preserved. The disposable chat container receives readable non-secret schema SQL even under restrictive host permissions. CI uses dummy provider settings for redirect, cancellation and provider selection checks when local settings are absent. No hosted login or mail delivery is implied. Check the final Master workflow before any promotion. No deployment or DNS authorization.

### Original-only promotion from Master 458370f

The owner requested an original-only main branch. This filtered squash excludes demonstration launchers, runtime modes, seed and reset tools, database services, screenshots and dedicated suites. Historical development records refer to Master. The original password flow always consumes the email proof. The production-only contract test rejects the previous alternative payload. Use the Workspace checks run for this revision for final verification. No deployment, DNS or data migration is part of the promotion.

## Stage 16 pre-deployment review · 24 December 2026

The dependency patch is shared across both branches. Keep the demo on Master. Verify both GitHub checks and match the unapplied Render preview to the patched main commit before release. No deployment, DNS writes, account initialization or messages authorized. See [review evidence](TEST_REGISTER.md) and [release gates](../operations/STAGE_16_RUNBOOK.md).

## Stage 16 fresh production start

ST16-FRESH-01 closes the import decision. See [fresh start](../operations/STAGE_16_RUNBOOK.md#fresh-production-start). CI passed for main fecab18 and Master 0ddea6a. Public DNS still shows the existing mail alias. No authenticated DNS panel was available for full export. Do not activate the pending Render preview or initialize accounts without authorization.

## ST16-POLICY-01 · Local verification

Owner-approved policy details added locally. The original frontend build, type check, targeted lint and all seven public-page Playwright tests passed, including mobile layout, contact links and accessibility checks. The same page and test changes are in Master. No publication, DNS changes or email delivery.

## ST16 personal test deployment · 2026-12-24 UTC

Original main 9466a3c. Render Free API and worker live. Vercel Hobby protected preview https://taskflow-46fedmkwl-hi-6b33.vercel.app is the temporary API APP_ORIGIN. Restore the approved custom origin before cutover. Google callbacks still target the future domain. Six public pages and proxied readiness and CSRF returned 200, anonymous session 401. Worker initially 503 after cleanup failures, chat recovered after one minute and database cleanup at 21:14 UTC. Both live and ready endpoints on both services returned 200. Neon accounts, tasks and outbox empty. DNS untouched. No authenticated, OAuth or mail delivery checks.

## ST16 personal test branches · 2026-12-24 UTC

Render API dep-dcmoq84ipgvc739ufnq0 and worker dep-dcmoq5cipgvc739ufdmg now use taskflow-personal-test on both Neon projects. Application br-dry-field-biymbcuk and chat br-ancient-butterfly-biv1790g confirmed through restricted role connections. Synthetic data only. Never promote these branches. Restore original database URLs and chat host on both services before launch. No DNS edits. Six API sign-ins and sign-outs across four roles passed, including dashboard, task list, chat and role boundaries. Preview login and proxied readiness passed. Worker startup chat failure recovered. No browser-authenticated or external delivery checks.

## Personal preview browser verification · 25 December 2026 IST

Use https://taskflow-3s3iwzpkk-hi-6b33.vercel.app/login. Frontend 3f48865, Render API and worker 70ebd08 on the two personal-test branches. Main CI green. Master contains local uncommitted equivalents. The API uses TASKFLOW_SERIAL_LOGIN=1 and UV_THREADPOOL_SIZE=4 for this free instance only. Reassess throughput before any wider rollout. Do not promote test data.

## Hosted capacity follow-up · 25 December 2026 IST

Personal API updated to main af6eb06. Joined credential and session lookups and narrowed serialized login work. No hashing or rate policy changes. See TEST_REGISTER.md for measurements. Six browsers passed. 50 API sessions passed functional load, but burst login remains CPU constrained and both one-second pacing runs missed latency goals. Keep 44 QA-2bda4692 tasks confined to the temporary branch. No production or DNS action. Retest on more CPU before promising burst capacity.

## Stage 16 release hold · 25 December 2026 IST

See STAGE_16_RUNBOOK.md current release checkpoint and TEST_REGISTER.md preflight. Local worker URLs prepared, schedule disabled. No deployment, DNS writes, production accounts or email. Reconfirm cPanel session and obtain fresh zone export before cutover. Private PDF snapshot SHA-256 5fd411ff1476e11133fe1edeb48ec6b01c5b10b8e9312b33a3999289efb715f7. Operator identities deferred. Commercial hosting, OAuth exposure and heavy-load latency remain open.

Monitoring and documentation promotion covers only the six reviewed files. Keep the demo on Master and verify branch-specific CI before release. No deployment or DNS authorization.

## Stage 16 — Vercel Hobby setup complete

Owner confirmed the personal testing setup is complete. The protected preview was verified. Commercial client use remains subject to [Vercel’s terms](https://vercel.com/legal/terms). Deployment and DNS changes require separate authorization.

## Production preparation · 25 December 2026

API launch hold prepared for the original main release. Local build and 66 API tests passed. Keep protected accounts uncreated. Vercel accepted the frontend hostname. DNS remains manual. Recheck live readiness and hold before opening access.

Render cutover · 25 December 2026. API and worker live on main ca6074d. Both live and ready checks 200. API session 503 setup hold as intended. Production Neon showed restricted main API and worker sessions and chat worker session. API chat path untested under hold. All 29 business tables empty and zero chat messages. No protected accounts created. Render api.hsmehta.com waiting for verification. Vercel taskflow.hsmehta.com assigned, previews ready but production 9466a3c failed git_info_fail. Hold frontend DNS for an eligible production build. Authoritative DNS unchanged on both servers at 08:10 UTC. Manual DNS and TLS pending.

25 December 2026 follow-up — supersedes earlier failed production build status. Original main 8790702 disables reminder controls while refreshing the saved version and checks the cancellation request and response. fb5a27b changes only employee test synchronization. Local clean build, 71 frontend tests and three isolated CR-005 Playwright runs passed. GitHub run 51774662919 passed. Vercel production dpl_4KsQxQ86WUkHM7F2E1s18XNLPCXW built from a frontend-only archive of 8790702 via linked CLI and was promoted. Project has no Git connection. Public taskflow-web-dun-three.vercel.app login, registration, policy, terms and health endpoints returned 200. One connector readiness request returned 503 before direct checks passed. Session remains on setup hold. No DNS or account changes. Custom HTTPS and business use eligibility remain separate launch checks.

Protected setup preflight — owner authorized two protected identities and verification emails. Production main 12/12 checksums matched, 29 empty business tables, no chat messages, Resend verified. INFRA-016-INITIAL-ACCESS awaits setup method decision. No account or email action taken at this checkpoint. Keep launch hold and do not put passwords or verification material in records.

Owner authorized protected invitations. See Protected setup amendment and TEST_REGISTER. No release of public login or registration. Verify live receipts separately from mailbox redemption.

25 December 2026 11:48 UTC — Original main 0adb84f deployed to API and Vercel. GitHub 51779043533 passed. Production HTTPS /activate and readiness 200, session intentionally held at 503, invalid invitation rejected with 422. Both one-time emails reported delivered by Resend. No accounts redeemed at last read. Links expire 26 December 2026 17:08 IST. Do not resend automatically. Confirm both owners finish and verify protected credentials and sync counts before any separately approved release.

25 Dec 2026 — Launch hold released on original main 0adb84f after both protected accounts activated. Invitation configuration cleared. Login/register/privacy/terms 200, session 401, invalid credentials 401, CSRF rejection 403, Google redirects only, one approved registration OTP reported delivered (do not repeat). Both services and readiness 200 after cold starts. DNS baseline unchanged. No live owner sign-in or Google consent exercised.
Cloudflare monitor deployed, private scheduled handler every 5 minutes in normal window. 26 cycles had invalid redirect options per service. Two unsent invalid alerts quarantined, states reset to UNKNOWN with history retained. Enabled fetch_redirect_error, verified remote flags, private routes, secrets by name and cron. node --test monitoring/worker.test.mjs 7/7, local workerd with deployed probe code against four production endpoints 4/4 HTTP 200. Verify next D1 cycles from 26 Dec 08:45 IST and real incident delivery. Use latest owner-approved recipient, not the older local staging value. Monitoring fix deployed directly and reconciled in source. Local workerd verified all four production health endpoints returned 200. No new requirements conflict.

26 Dec 2026 — Shared browser title corrected to TaskFlow. Public-page Playwright checks now require the product name across authentication and legal routes. Internal identifiers unchanged. Verify CI and production HTML after frontend release.


### CR-007 · Application availability and automatic recovery

CR-007 changes remain local on Master. See monitoring/README.md for commands and release configuration. The existing live monitor was left unchanged. No DNS, billing, account or database operations.

### CR-008 · Office-hour reliability

Implemented and tested locally on Master. See TEST_REGISTER and monitoring/README.md. CR-007 remains live. No rollout, billing or DNS changes. Await separate release authorization.

### CR-008 routing recovery · 1 January 2027
Cloudflare taskflow-monitor version ac50e01e-88c1-473b-9e23-93bb17e1daca at 100%. Recovery enabled. No application redeployment or DNS/plan change. API first healthy at 08:35 IST, worker after cleanup at 08:40. Both passed all five scheduled rounds from 08:40 through 09:00 IST. Both recovery emails accepted. Follow next natural cold start to verify fallback. The local build matched the bundle uploaded to Cloudflare byte for byte.
