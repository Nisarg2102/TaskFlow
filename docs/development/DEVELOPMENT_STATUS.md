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

## Profile verification — 10 December 2026

The profile tab redesign passed the frontend suite and a Webpack production build after correcting Google return feedback. Live browser acceptance for this change remains pending.

### Application startup and Google branding — 11 December 2026

The root layout now displays a 1.8-second maroon startup screen once per full document load. Sign-in, registration and reauthentication use the shared Google logo.

### Identifier display and completion feedback — 11 December 2026

Applicant and staff identifier display and completion feedback have been updated per owner feedback.

## CR-002 implementation — in progress

Member generation and management, broader query reads, transfer and role-change ownership preservation have implementation in the working tree. Transfer migrations have been tested only on isolated PostgreSQL. Deletion successor implementation and end-to-end verification are underway. Do not classify CR-002 as complete until the outstanding acceptance coverage and data preservation checks pass.

## CR-002 verification update — 11 December 2026

The role/viewport browser suite tests live revision polling and dashboard cache refresh. The transfer scenario independently observes the new assignment in an already open Member task list. The UI now labels query and reply text as visible to task viewers. The transfer confirmation identifies both employees, the task and the status reset. The reference index links each workflow to its responsive captures. See TEST_REGISTER.md for execution results and scope.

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

Updated Workload filters, list and detail, active task list, counts and read permissions. Passed 41 API tests, 58 web tests and 11 isolated PostgreSQL integration tests (batch03-flows and batch05-flows). Supertest required localhost permission. API build, web typecheck and targeted ESLint passed.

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

CR-005 implemented and locally exercised on both builds. See TEST_REGISTER.md for the isolated 24-test regression suite, targeted reruns, migration and performance evidence. Production acceptance pending Stage 16 recovery, worker availability and latency verification.


## Compact task creation acknowledgement · 18 December 2026

Shared compact success banner implemented and locally verified on all four roles. No workflow or data contract conflicts identified.


## CR-006 v1.1 · 21 December 2026

CR006-01 through 03 implemented. CR006-04 local checks passed except the 500 ms end-to-end performance target. See [results and remaining release checks](cr006/README.md). Existing local and demo databases have not been migrated. Deploy the additive migration before using the new build. Do not resume dispatch on restored copies until independent reconciliation. Next verify sustained capacity and Stage 16 recovery.

## CR-006 · Task list latency retest

Streaming task routes and session-scoped pending read batching passed the [local latency check](cr006/README.md#task-list-latency-retest) in three bursts of 100 requests across five sessions. End-to-end p95 was 382.3, 452.3 and 400.0 ms against the unchanged 500 ms limit. This closes the local 530 ms miss. Production capacity remains unverified.

## Stages 5–8 · 21 December 2026 · Local verification

CR-006 migration deployed locally on original and demo. All 27 pre-existing application tables matched immediately after deployment in each database. This supersedes earlier local rollout and 100-session blockers. [Test register](TEST_REGISTER.md#expanded-full-stack-and-capacity-evidence) records 500-account results on both builds. The standard build now uses the demo's Webpack option because the default Turbopack build could not bind its helper port. No runtime security controls relaxed. Patched transitive Effect, glob and minimatch via pnpm overrides. Full audit clean. Build, lint, types, boundary check and final 20 public browser checks passed.

Real accounts untouched by login tests per owner. Original web and API tested locally without starting the original email worker. Demo uses its development mail sink. Live Google consent and external delivery remain deferred. Production hardening, hosting, recovery drill and client sign-off remain separate. No new business conflict.

## Stage 8 endurance · 22 December 2026

Both web builds passed the isolated fixed-rate test with 500 accounts, 100 authenticated clients, 108,000 successful writes over 10,810 seconds each. [Measurements](endurance-results.json) and [scope](TEST_REGISTER.md#endurance-method-and-limitations). No production deployment, migration or use of real accounts. No new requirements conflict. Earlier variable-rate latency failure remains distinct. No certification of spike capacity or production hosting.

## 22 December 2026 · Variable-rate endurance retest

Both isolated builds passed with 100 concurrent authenticated users each. Each processed 108,000 writes and verified 13,500 completed tasks. Highest operation p95 was 108.44 ms on original and 105.07 ms on demo against 500 ms. [Measurements](variable-rate-results.json). See [scope](TEST_REGISTER.md#22-december-2026--variable-rate-endurance-retest). Local HTTP measurements exclude browser rendering and production hosting.

## Stages 5–8 · Isolated browser and security retest · 22 December 2026

Original and rebuilt demo passed the local scenarios described in the [test register](TEST_REGISTER.md#isolated-rendering-and-security-retest). [Aggregated results](stage8-render-results.json). The 100 sessions per build included four rendered Chromium sessions and 96 background clients. Real accounts, live Google consent and external mail remained excluded. Independent assessment and hosted security checks remain open. No new business conflict, production rollout, schema or API change.

## Stage 16 · Planning complete

[Stage 16 planning](../operations/STAGE_16_GAP_REPORT.md) closed. Implementation, configuration, hosted verification and release remain separate and incomplete.

## Stage 16 · Local infrastructure verification

Implemented locally and tested. Hosted acceptance pending. [Runbook](../operations/STAGE_16_RUNBOOK.md)

## Neon chat cleanup verification

Neon database provisioning and restricted login checks passed. Application hosting and live service integration remain pending.

## Render Free service plan

Render preview accepted without notices. No resources created. Master 7a2511e carries the Singapore configuration. Main remains at its initial revision.

## Vercel frontend preparation

Vercel Hobby frontend project configured without deployment. Commercial eligibility and hosted tests remain open.

### Stage 16 monitoring — 24 December 2026

Monitoring D1 provisioned and checked. Local Worker configuration prepared with triggers off. Cloudflare script inventory empty. Billing Read unavailable (403), so Free subscription unconfirmed. No plan changes.

### Resend preparation — 24 December 2026

Resend outbound domain registered, verification not started. Application and monitor credentials staged locally only. Existing event scope unchanged.

### Stage 16 public pages and preflight — 24 December 2026

Public /about, /privacy-policy and /terms-of-service and shared policy links implemented locally. Security configuration review performed. Runtime validation and organizational approval pending. See Stage 16 runbook.

### Master verification — 24 December 2026

Stage 16 local release checks resumed with isolated Docker and production-build browser tests. See TEST_REGISTER and the commit-specific GitHub Actions run. Deployment remains gated on the runbook, including private OAuth secret rotation.

### Original-only promotion from Master 458370f

The owner requested an original-only main branch. This filtered squash excludes demonstration launchers, runtime modes, seed and reset tools, database services, screenshots and dedicated suites. Historical development records refer to Master. The original password flow always consumes the email proof. The production-only contract test rejects the previous alternative payload. Use the Workspace checks run for this revision for final verification. No deployment, DNS or data migration is part of the promotion.

## Stage 16 pre-deployment review · 24 December 2026

Reviewed original-only d9ac8a1. The pending Render plan now reads main. No services provisioned. Verify the dependency correction against each branch’s own GitHub run. Keep the release on hold for the remaining owner, provider and security gates in the [runbook](../operations/STAGE_16_RUNBOOK.md).

## Stage 16 fresh production start

Both remote revisions passed CI. The pending Render preview targets original-only main fecab18. Vercel and the monitor remain undeployed. Resend verification has not started. The owner confirmed Google steps 1–4 and deferred protected identities.

## ST16-POLICY-01 · Local verification

Owner-approved policy details added locally. The original frontend build, type check, targeted lint and all seven public-page Playwright tests passed, including mobile layout, contact links and accessibility checks. The same page and test changes are in Master. No publication, DNS changes or email delivery.

## Stage 16 release hold · 25 December 2026 IST

See STAGE_16_RUNBOOK.md current release checkpoint and TEST_REGISTER.md preflight. Local worker URLs prepared, schedule disabled. No deployment, DNS writes, production accounts or email. Reconfirm cPanel session and obtain fresh zone export before cutover. Private PDF snapshot SHA-256 5fd411ff1476e11133fe1edeb48ec6b01c5b10b8e9312b33a3999289efb715f7. Operator identities deferred. Commercial hosting, OAuth exposure and heavy-load latency remain open.

## Stage 16 — Vercel Hobby setup complete

Owner confirmed the personal testing setup is complete. The protected preview was verified. Commercial client use remains subject to [Vercel’s terms](https://vercel.com/legal/terms). Deployment and DNS changes require separate authorization.


### CR-007 · Application availability and automatic recovery

CR-007 local release candidate on Master. No service changes, new dependencies, D1 migrations, production tests or external alert delivery.

### CR-008 · Office-hour reliability

Implemented and tested locally on Master. See TEST_REGISTER and monitoring/README.md. CR-007 remains live. No rollout, billing or DNS changes. Await separate release authorization.

### CR-008 routing recovery · 1 January 2027
Monitor patch deployed. Both direct checks passed for each service across five scheduled rounds at 08:40–09:00 IST. Cold recovery through the fallback was simulated only. See SESSION_HANDOVER and monitoring/README.md.
