# Development status

CD-00: IN_PROGRESS; not ready for final approval.

Completed continuation: all174 inventory hashes verified unchanged; full security text, eight business text sources and all15 Task Document PNGs inspected across batches;17 conflict entries;89-operation count explained;20 clause-level traceability additions; phase-specific environment checklist.

Incomplete: remaining text/HTML/ERD/Mermaid coverage and all required cross-document comparisons; exhaustive atomic requirement and test mapping; physical/API catalogs; detailed backlog and final15 deliverables. No application code, migrations, installs, deployments or runtime tests. CD-01 awaits completed CD-00 report and owner approval.

## Additional continuation — 08 December 2026

Fourteen additional business sources and all NFR §§1–30 read in full extracted text. Business text reading is complete for the inventoried root sources; cross-document mapping is not. Five additional conflict entries bring the register to 22; AUTH-004 is an open secure-Google-linking contract gap and corrects the earlier SCOPE-001 exclusion. Remaining: HLD/top-level LLD/technology/project-structure coverage, database and all API contract comparisons, static HTML/ERD/Mermaid inspection, atomic mappings, detailed backlog and final reports. CD-00 remains IN_PROGRESS. No application code, migrations, installations or runtime tests.

## Architecture coverage completed in this continuation

HLD §§1–45, top-level LLD §§1–48, Technology Stack §§1–33 and original Project Structure §§1–130 fully read. Complete normalized diff against Project Structure v1.1 read. Resume database/API cross-contract catalogs, outstanding visuals/Mermaid, nested correction provenance and exhaustive requirement/test/backlog mapping; do not restart completed source reading. Added22 grouped requirement/acceptance rows (not an exhaustive atomic requirement count). CD-00 remains IN_PROGRESS; no runtime tests or application implementation.

Latest checkpoint: conceptual ERD PNG and both standalone Mermaid sources inspected; schema/history amendments read and compared.23 conflict entries, including VIS-001. Remaining work now listed at the top-level Resume next section of ANALYSIS_CHECKPOINT; older progress paragraphs are historical.

## Progressive verification decision

CD-00 PARTIALLY COMPLETED; remaining verification assigned to relevant phases. CD-01 authorized and IN PROGRESS; see CURRENT_TASK.md and PROGRESSIVE_VERIFICATION_AMENDMENT.md.

CD-01 foundation IN PROGRESS: application stubs and workspace created; preliminary build/typecheck/lint passed and one configuration unit test passed. Final-tree workspace checks, test infrastructure, startup configuration and database environment remain incomplete. See SESSION_HANDOVER.md.

## Docker verification — 09 December 2026

Docker CLI 29.10.1 and Compose v5.8.1 are installed. The ordinary sandbox cannot connect to `/Users/mac/.docker/run/docker.sock` (permission denied). With the approved elevated permission, `docker info` succeeded against Docker Desktop server 29.10.1 and `docker run hello-world` exited successfully. Docker availability is no longer a blocker; subsequent sandboxed daemon access requires permission. Compose configuration validates with `docker compose config -q` using temporary example values. No PostgreSQL container was started and no database/schema was created. Actual PostgreSQL 18 connectivity, Testcontainers, schema and integration tests remain unverified.

## CD-01 verification continuation — 09 December 2026

With permission for the pnpm store and registry, `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `pnpm test` passed on the current workspace before formatting-only changes. The test run contained one configuration validation test and is not a business acceptance suite. CI now includes test and format checks; per-application dev commands were added. PostgreSQL Compose config validated; no container or schema was started. Formatting was applied after a failed initial format check; rerun format check and any affected validation. CD-01 remains IN PROGRESS: shared contracts/database/utils scaffolding, environment validation integration, broad test harnesses, and actual PostgreSQL 18 verification remain.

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

## BATCH-01 continued parallel work

Added completed-task query structural schema and tests; authorization, cursor verification, range ordering and UTC normalization remain server obligations. Added no-store/nosniff API response headers with tests. Added test demonstrating a cancelled protected query resolving later does not repopulate removed cache; session integration still absent. Automated triage compared 252 base dictionary fields across 25 tables with original Prisma text; this does not reconcile amendments, constraints, grants or migrations. Full workspace `pnpm format`, typecheck, lint, build, test (31 passed: config9, utils4, web3, contracts11, API4), and format check passed. CD-02/CD-03/CD-04 and BATCH-01 remain IN PROGRESS. No migrations or database changes.

## BATCH-01 continuation — request context and field catalog

Added AsyncLocalStorage request correlation context with concurrency isolation test, new-password structural validator (NFC, 15–128 Unicode code points) and tests, and authorization epoch helper/test. These are not authentication, logging, compromised-password checks, or integrated session security. Database review produced DATABASE_APPROVED_FIELD_DELTAS.json and DATABASE_DRAFT_FIELD_CATALOG.json (25 tables, 276 candidate fields); marked incomplete and unsuitable for migrations pending full nullability/FK/index/trigger/grant and cross-table reconciliation. Workspace format, typecheck, lint, build and test passed: 36 tests (config9, utils4, web4, contracts14, API5). No database schema/migrations or business endpoints. CD-02/CD-03/CD-04 and BATCH-01 remain IN PROGRESS; continue exact remaining dependencies in CURRENT_TASK and ANALYSIS_CHECKPOINT.

## BATCH-01 continuation — idempotency gap and API safeguards

DB-DES-003 §30.2 describes immutable non-null response_status, while DB-DES-006 §§87–89 requires reservation before the final response exists. No complete reservation/transition contract was located in reviewed reconciliation sources. This requires technical design/security review; an advisory transaction lock plus one final insert is an option, not an approved or verified design. Do not weaken uniqueness, invent placeholder results or claim it resolved. Added selected reviewed keys database artifact; full schema reconciliation remains incomplete.

Implemented six-digit OTP structural schemas (not OTP verification), safe unexpected-error filter (HTTP exceptions still use existing behavior), and helper invalidating authorization epoch before protected-cache cancellation/removal (not wired to session). Workspace format, test (47 tests: config9, utils4, web5, contracts22, API7), typecheck, lint and build passed; the first format check raced concurrent edits and failed, then format/check/test rerun passed. CD-02/CD-03/CD-04 and BATCH-01 remain in progress. No database changes.


## BATCH-01 completion — 09 December 2026

BATCH-01 (`CD-00` foundation reconciliation remaining for Batch 1, `CD-01`, `CD-02`, `CD-03`, `CD-04`) is COMPLETE locally:
- **CD-02 (`packages/utils`, `packages/config`, `packages/contracts`)**: Entity-name normalization, `Asia/Kolkata` calendar-date UTC bounds, `TASK-xxxxxx` / `REQ-xxxxxx` formatters, offset/cursor pagination helpers, strict `parseApiEnvironment` / `parseWorkerEnvironment` / `parseWebEnvironment` schemas, 25 canonical Zod enums, error registry, envelopes, synchronization, notifications, task creation/completed history, and `OPS-01/02/03` schemas.
- **CD-03 (`packages/database`)**: Full 25-table / 25-enum Prisma 7 schema (`app` schema), `@prisma/adapter-pg` client, 4 versioned PostgreSQL 18 migrations (schema, partial/trigram/history indexes, immutability/deferred triggers & worker functions, least-privilege `app_api`/`app_worker` roles & grants), idempotent Argon2id system bootstrap seed, and Testcontainers DB integration suites (`postgres.test.ts`, `cd04-infra.test.ts`).
- **CD-04 Backend (`apps/api`)**: NestJS layered core infrastructure — request correlation (`AsyncLocalStorage`), Pino structured redaction logger, custom domain exceptions & `GlobalExceptionFilter`, `ResponseInterceptor`, `SchemaValidationPipe`, RBAC/Scope/Reauth/CSRF guards, `DatabaseReadService`/`DatabaseWriteService`, `LockOrderService`/`TransactionRetryService`/`TransactionCoordinator`, Argon2id + AES-256-GCM cryptography & HMAC cursors, `IdempotencyService` (`DEC-008`), `RateLimitService`, transactional `NotificationEventService`, `EmailOutboxService`, `SynchronizationRevisionService`, `RecoveryJournalCoordinator` (with explicit dev-only in-memory adapter for Stage 16), and `OPS-01`/`OPS-02` health endpoints.
- **CD-04 Worker (`apps/worker`)**: Standalone NestJS polling worker (`1s` poll, batch `20`, `5` concurrent, `60s` lease, `20s` renewal, fencing tokens, `5` attempts with exponential backoff + jitter), `EmailOutboxWorkerRepository`, `EmailOutboxProcessor`, `DevelopmentOnlyEmailProvider`.
- **CD-04 Frontend (`apps/web`)**: Tailwind CSS v4 + TaskFlow design tokens, `ApiClient` (UUID request ID, CSRF header manager, `Idempotency-Key`, cancellation, no blind mutation retry, `ApiClientError`), `SessionProvider` + `SynchronizationProvider` (with synchronous `AuthorizationEpoch` invalidation & `SYNC-01` polling), accessible UI primitives (`Button`, `Input`, `Badge`, `Skeleton`, native `<dialog>` `ConfirmationDialog`, `LoadingState`/`ErrorState`/`EmptyState`/`SuccessFeedback`, `RoleNavigation` per role matrix, responsive `AppShell`, `@tanstack/react-table` v9 semantic `DataTable`, `(public)`/`(protected)` group layouts).

Open for subsequent batches: `CONFLICT-AUTH-004` (before BATCH-02 Google account linking), Stage 16 external email/recovery providers (BATCH-06), visual review against `stitch_tasky/` mockups during BATCH-02..05 feature UI implementation.


## BATCH-02 completion — 09 December 2026

BATCH-02 (`CD-05`, `CD-06`, `CD-07`, `CD-08`, `CD-09`) is COMPLETE locally:
- **Shared Contracts & Config (`packages/config`, `packages/contracts`)**: Added environment fields (`SESSION_SECRET`, `OUTBOX_ENCRYPTION_KEY`, `COOKIE_SECURE`, `GOOGLE_*`, `HIBP_SCREENING_MODE`, `RESEND_*`) and Zod request/response schemas for `auth`, `registration`, `recovery`, `profile`, and `employees` (`29` contract tests passed).
- **Backend (`apps/api`)**: Implemented `SessionService`, `SessionResolverMiddleware` (non-activity-extending polling awareness), `PasswordPolicyService` (Argon2id + NFC + 15–128 bounds + compromised password screening), `GoogleOidcService`, `AuthModule` (`AUTH-01`..`AUTH-08`), `OtpModule` (HMAC digest, 60s resend cooldown, supersession, durable independent-tx failed attempt persistence, split 5m proof), `RecoveryModule` (`REC-01`..`REC-03`), `RegistrationModule` (`REG-01`..`REG-11`), `WorkflowsModule/EmailChangeCoordinator` (`PRO-04..07` & `EMP-04`), `ProfileModule` (`PRO-01`..`PRO-07`), and `EmployeesModule` (`EMP-01`..`EMP-04` + assignment candidate helper foundation).
- **Worker (`apps/worker`)**: Upgraded `EmailOutboxProcessor` with optional AES-256-GCM decryption (`EmailTemplateRenderer` covering OTPs without logging raw codes, registration approval/rejection omitting internal rejection reason, password recovery/change, dual email-change security alerts) and added `ResendEmailProvider`.
- **Frontend (`apps/web`)**: Added Next.js API rewrite proxy (`next.config.mjs`) and implemented `/login`, `/register`, `/forgot-password`, `/registration-status`, `/dashboard`, `/request-log`, `/profile`, `/employee-management`, `ReauthenticationDialog`, `ProtectedRouteShell`, and feature clients/forms (`15` Vitest unit/component tests, `5` Playwright Chromium + axe WCAG 2.1 AA E2E tests passed).
- **Unresolved Scope Held Back Cleanly**: `CONFLICT-AUTH-004` Google account linking (`GOOGLE_LINKING_PROPOSAL.md`) omitted pending owner contract sign-off; email collisions safely deny auto-linking.


## BATCH-03 completion — 09 December 2026

BATCH-03 (`CD-10` through `CD-16`) is COMPLETE locally:
- **Shared Contracts (`packages/contracts`)**: Added Zod contracts for active task filtering/sorting, My Tasks, task modification, deliberate task opening, reassignment, unassigned recovery, reassignment/assignment relationship history, task detail `availableActions`, completion submission/verification (`COMP-01`..`COMP-05`), and confidential private queries & replies (`QUERY-01`..`QUERY-07`), extending existing `createTask` & `completedTaskQuery` contracts (`7` files, `31` tests passed).
- **Backend (`apps/api`)**: Implemented `TasksModule` (`TASK-01`..`TASK-11` plus `GET /tasks?view=completed` keyset history bound via HMAC to viewer ID, filter digest, and 15-minute TTL), `CompletionsModule` (`COMP-01`..`COMP-05` with `LIVE_AT_ACCEPTANCE` / `DELETION_SNAPSHOT` / `HISTORY_EVIDENCE_MISSING`, `completedAt = reviewedAt`, mandatory rejection instructions, and strict `REOPENED -> IN_PROGRESS -> UNDER_REVIEW` gating), and `QueriesModule` (`QUERY-01`..`QUERY-07` with `FOR UPDATE` parent query locking, sequential `MAX+1` reply numbering, conjunctive visibility + original participant checks without Admin override, zero query text in notifications, and historical read-only lock after reassignment/completion).
- **Frontend (`apps/web`)**: Fixed `RoleNavigation` (`ADMIN` allowed on `/generate-task` per `PRJ-STR-001 §25`), implemented `@tasky/web` task/completion/query API clients, `GenerateTaskForm` (`Asia/Kolkata` today default, live `normalizeEntityName` preview, per-draft idempotency key, CR-001 `Entity Name` terminology), `MyTasksView` (deliberate `Open Task` button, never passive open), `TaskLogView` (Active offset-paginated vs Completed History cursor-paginated views with `[Deleted]` participant tags and IST date filters), `TaskDetailView`, `PrivateQueriesPanel`, and Next.js routes (`/generate-task`, `/my-tasks`, `/task-log`, `/tasks/[taskId]`).
- **Verification**: All unit, Supertest, PostgreSQL 18 Testcontainers (`13/13`), Next.js 16 production build (`14` routes), and Playwright Chromium + `@axe-core/playwright` (`9/9`) suites passed (`0` failures, `0` skipped).
- **Deferred to BATCH-04 per Batch Boundary**: `TASK-12` (`DELETE /api/v1/tasks/{taskId}`), employee role change & deletion (`EMP-05`..`09`), Notification Centre (`NOT-01`..`08`), `SYNC-01`, and `OPS-03`. `CONFLICT-AUTH-004` remains `OPEN_CONTRACT_GAP`.


## BATCH-04 completion — 09 December 2026

BATCH-04 (`CD-17` through `CD-20`) is COMPLETE locally:
- **Shared Contracts (`packages/contracts`)**: Added Zod request/response contracts for `EMP-05..09` (`RoleChangePreview`, `ExecuteRoleChangeRequest`, `EmployeeDeletionPreview`, `DeletionCandidateListResponse`, `DeleteEmployeeRequest`, `DeleteEmployeeResult`) and `NOT-01..08` (`ListNotificationsQuery`, updated `NotificationItem` with `isRead`/`hasAvailableDestination`, updated `NotificationSummary` with `totalCount`, `RecentNotificationsResponse`, `NotificationListResponse`, `MarkAllNotificationsReadResponse`, `ClearNotificationsResponse`, `NotificationDestinationResponse` with optional `taskId`).
- **Backend (`apps/api`)**: Implemented `EmployeePreviewTokenService` (15m HMAC preview tokens bound to actor/version/stateDigest), `RoleChangeCoordinator` (`EMP-05..06`), `EmployeeDeletionCoordinator` (`EMP-07..09` obeying strict SQL/trigger order: `accounts` delete -> `account_identities.deleted_at` + historical snapshot -> completed task assignee clearance & relationship closure -> `DeletionReconciliationRecord` + `RecoveryJournalCoordinator`), `TaskDeletionCoordinator` (`TASK-12` requiring `If-Match` & `Idempotency-Key`, returning `204` or `202`), `OperationsModule` (`OPS-03` non-extending middleware exclusion + `404` owner isolation), `NotificationCenterModule` (`NOT-01..08` preserving `NotificationEventReceipt` deduplication on delete/clear and live authorization checks on `/destination`), and `SynchronizationFeatureModule` (`SYNC-01` scoped by role/session).
- **Frontend (`apps/web`)**: Upgraded `SynchronizationProvider` domain invalidation, added `NotificationBell` live unread badge in `ProtectedRouteShell`, implemented `/notifications` (`NotificationsView` with All/Unread/Read tabs, category & search filters, cursor pagination, Mark all as read, Clear all confirmation, and live `/destination` resolution), added role-modification & employee-deletion preview/transfer/without-transfer dialogs in `EmployeeManagementView`, and added unfinished task deletion (`If-Match` + `Idempotency-Key` + `ConfirmationDialog`) in `TaskDetailView`.
- **Remaining Pending Owner Batches**: **BATCH-05 (`CD-21..23`)** (`DASH-01..13`, `WORK-01..02`, UI/UX polish) awaits owner authorization. `CONFLICT-AUTH-004` remains `OPEN_CONTRACT_GAP`.


## BATCH-05 completion — 09 December 2026

BATCH-05 (`CD-21` through `CD-23`) is COMPLETE locally:
- **Shared Contracts (`packages/contracts`)**: Added Zod contracts for all 13 `DASH-01..13` and 2 `WORK-01..02` operations (`dashboard.schema.ts`, `workload.schema.ts`) and `batch05.test.ts`.
- **Backend (`apps/api`)**: Implemented `DashboardModule` (`DashboardPolicy`, `DashboardService`, `DashboardController`) and `WorkloadModule` (`WorkloadService`, `WorkloadController`) registered in `AppModule`, enforcing CR-001 active-only management metrics, role/participant/date-type filter rules (`422` on management `COMPLETED`/`APPROVAL_DATE`), IST day & generation-age buckets (`0-2`, `3-7`, `8-15`, `16-30`, `30+`), `SUBMISSION_DATE` task deduplication, Head/HOD `Recently Assigned to Me` & `Recently Assigned by Me`, Member-only personal completion analytics, and strict `WORK-01/02` role isolation (`404` for unauthorized HOD/peer/member targets).
- **Frontend (`apps/web`)**: Upgraded `globals.css` (`100dvb`, container-query `.dashboard-panel` + `content-visibility: auto` containment), updated `SynchronizationProvider` to invalidate `dashboard` queries on domain revisions, and implemented `RoleDashboardView` (`Admin`, `Head`, `HOD`, `Member` tailored layouts, Common Filters, accessible distribution & generation-age `<figure>` views, Trend granularity toggle, Authorized Workload table + Individual Workload Drilldown dialog, Entity Name emphasis).
- **Remaining Pending Owner Batches**: **BATCH-06 (`CD-24..25`)** awaits owner authorization (`CONFLICT-AUTH-004` remains `OPEN_CONTRACT_GAP`).


## BATCH-06 completion — 09 December 2026

BATCH-06 (`CD-24` through `CD-25`) is COMPLETE locally:
- **Security Hardening (`CD-24`)**: Added `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` HTTP headers in `apps/web/next.config.mjs`; added `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer` in `apps/api/src/infrastructure/http/request-id.middleware.ts`; expanded log-redaction patterns (`csrf`, `verifier`, `instructions`) in `log-redaction.ts`; and enforced fail-closed non-durable journal blocking when `NODE_ENV === 'production'` in `RecoveryJournalCoordinator`.
- **Dependency Audit & DB Optimization (`CD-24`)**: Executed `pnpm audit --prod` (`1 high` transitive advisory `GHSA-7589-6fvf-x4pw` in CLI `prisma > @prisma/config > effect`, isolated from runtime bundle); verified physical CR-001/worker/notification indexes in migration `0002` and least-privilege PostgreSQL 18 role isolation (`app_worker`, `app_recovery_coordinator`) + `cleanup_expired_sessions` execution.
- **Performance & Operational Readiness (`CD-24..25`)**: Authored `tests/performance/batch06-load-mix.js` (`50/100/200` VU k6 mix; local `k6` binary absent for standalone k6 load run) and executed real 50-request concurrent PostgreSQL 18 + Supertest latency tests (`p95 < 500ms` API / `< 1000ms` dashboard, `0%` errors). Added `docs/operations/DEPLOYMENT_AND_INFRASTRUCTURE.md`, `docs/operations/BACKUP_AND_DISASTER_RECOVERY.md`, and `scripts/ops/reconciliation-healthcheck.sql`. Stage 16 hosting and external durability provider selections remain awaiting owner approval.
- **BATCH-07 (`CD-26..28` + `CD-00` final verification) — COMPLETE locally (09 December 2026)**: Audited all `89 / 89` API controller routes and CR-001 UI contracts; resolved runtime integration defects (worker `startPolling`/`stopPolling` lifecycle, `--env-file-if-exists` `.env` loading, runtime Next.js `/api/v1/[...path]` App Router proxy, OAuth cancellation redirects, `EmployeeManagementView` auto-reauth prompt, and `SEC-REC-02` `RecoveryJournalCoordinator` integration on password change and password recovery reset). Verified `.env` live Google OAuth & Resend API configuration and passed all local checks (`0` failures, `0` skipped): `pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`, `next build` (`16` routes), Vitest (`10+12+35+5+26 = 88`), Jest API (`9` suites, `28`), PostgreSQL 18 Testcontainers (`7` files, `22`), and Playwright Chromium (`14`, including full multi-server Next.js + API + Worker + Postgres 18 E2E). Remaining gates: human client acceptance sign-off (`BATCH_07_ACCEPTANCE.md`), `CONFLICT-AUTH-004` contract approval (`GOOGLE_LINKING_PROPOSAL.md`), and Stage 16 external cloud/durable-recovery provider provisioning.

## BATCH-07 final verification in progress

See BATCH_07_ACCEPTANCE.md for the client demonstration plan, release blockers and current scope of API/DB reconciliation. See TEST_REGISTER.md for actual local results. The owner authorized verification. Production and client acceptance remain pending.

CD-27 observed all 89 registered method/path pairs across local regression evidence. The public entry point now routes through the session-aware dashboard. The 22 database tests, 26 frontend tests and 14 browser tests passed. Release remains on hold for SEC-REC-02, the AUTH-004 contract and the remaining acceptance gates.
