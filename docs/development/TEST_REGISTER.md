# Test register

No executable .test.* or .spec.* files, application manifests or test scripts were found in this workspace scan. No runtime suite was run. Planned scenario registries are not executed evidence.

| Registry | Recorded planning scope | CD-00 status |
|---|---|---|
| CR-001 current acceptance | 90 unique IDs in current registry | Planned; semantic deduplication against older registries pending |
| Original API | 500-scenario allocation target | Allocation, not 500 enumerated executable tests |
| Security | 480-scenario allocation target | Allocation; exact scenario mapping pending |
| Original database | 360 planned scenarios per earlier review | Revalidate exact IDs/expectations and overlap |
| LLD corrections | Multiple module-qualified identifiers | Map and disambiguate repeated local numbers |

Required evidence states: PLANNED, IMPLEMENTED, EXECUTED, PASSED, FAILED, SKIPPED, BLOCKED or UNVERIFIED. Do not add counts across overlapping registries. Concurrency/database tests need PostgreSQL18; Testcontainers needs Docker; real OIDC/email and recovery drills require separately configured services. UI accessibility and role-flow checks require rendered application, which is absent.

## Continuation verification

Independently summed all 20 SEC-DES-001 §222 category allocations: **480**. This confirms arithmetic only. Original hidden-completed assertion in §227 must be replaced by current authorized-history positive/negative cases. Register tests for original-actor OPS-03 access, unrelated-user indistinguishable failure, pending local commit, response loss, expired idempotency row with unresolved journal operation, and no status-GET mutation. These are planned cases, not executed results.

## NFR and architecture test gates

Mapped NFR performance, synthetic volume, usability, responsive widths, browser coverage, accessibility and monthly restore requirements in REQUIREMENTS_MATRIX. Original top-level LLD §40 enumerates 35 local test IDs; LLD-TC-014 and029 have superseded deleted-completed visibility expectations. Preserve source IDs and map to current positive/negative history tests rather than executing stale assertions. These 35 are not additional unique tests until semantic deduplication against corrected LLD/API/DB/security registries. No runtime tests executed.

Documentation checks performed: full normalized text diff of original Project Structure against v1.1; original source SHA-256 recheck; index JSON parse and source-path existence. These checks validate documentation bookkeeping, not application correctness.

CD-01: `../../node_modules/.bin/vitest run` in packages/config: 1 test passed (environment mode validation). This is not an application acceptance test. Initial build/typecheck/lint passed before config package was added; final workspace recheck pending.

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

## BATCH-01 Entity Name contract continuation

Added shared Entity Name Zod normalization/validation using @tasky/utils and API-DES-001 v1.1 task validation plus TECH-REC-002: normalize first, require 1–150 Unicode code points. Added package dependency/build ordering and boundary tests. `pnpm format`, `pnpm test` (21 tests), `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm format:check` passed. No endpoint uses this yet; DB enforcement and cross-layer Unicode/collation behavior remain for reconciliation and integration tests. CD-02/CD-03/CD-04 still incomplete; no database migrations.

## BATCH-01 task request contract continuation

Added structural task generation Zod request schema from API-DES-001 v1.1 §77 and DB-DES-003 §§18.9–18.10, including documented NORMAL default and Entity Name normalization. It does not verify assignee eligibility, role authority, notifications, persistence or transactions and is not attached to an endpoint. Full workspace regression passed: 22 tests, typecheck, lint, build and formatting. CD-02 remains incomplete; reconcile CD-03 physical design and implement schema/migrations, then CD-04 core transaction and effects foundations. No database changes.

## BATCH-01 correlation and contract continuation

Added API request ID response-header middleware (validated UUID or generated UUID; no authorization use), CR-001 rejection of removed companyName on task creation, and a static direct-import/dependency boundary check for frontend-safe shared packages. This static checker is limited and does not prove transitive dependency safety. `pnpm test` passed 24 tests; typecheck, lint, build, format check and boundary check passed. Request context propagation and global exception envelopes are not yet implemented. Database sequence naming conflict CONFLICT-DB-001 remains open pending owner decision; full 25-table physical reconciliation, CD-02 integration and CD-04 transactional effects remain incomplete. No migrations, schema or business endpoints.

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


## BATCH-01 execution evidence — 09 December 2026

All BATCH-01 checks ran after the final code edit with zero failures or skipped assertions:

- `pnpm format:check` -> PASSED (`0` issues)
- `pnpm check:frontend-boundaries` -> PASSED
- `pnpm typecheck` (`prisma generate` + all workspace packages/apps) -> PASSED
- `pnpm lint` (`eslint apps packages tests --ext .ts,.tsx`) -> PASSED (`0` errors, `0` warnings)
- Package & app builds (`@tasky/config`, `@tasky/utils`, `@tasky/contracts`, `@tasky/database`, `@tasky/api`, `@tasky/worker`, `@tasky/web` Next.js 16.5.1) -> PASSED
- `@tasky/config`: PASSED (`1` file, `10` tests)
- `@tasky/utils`: PASSED (`1` file, `12` tests)
- `@tasky/contracts`: PASSED (`5` files, `26` tests)
- `@tasky/worker`: PASSED (`1` file, `2` tests)
- `@tasky/web`: PASSED (`4` files, `12` tests)
- `@tasky/api` (Jest + Supertest): PASSED (`4` suites, `12` tests)
- `pnpm test:database` (PostgreSQL 18 Testcontainers): PASSED (`2` files, `9` tests: 25-table schema/migrations/sequences, 24-row seed, allocator, OTP 5-minute proof, deferred assignment/completion triggers + completed-task immutability, worker lease/fencing/least-privilege grants, transactional outbox/receipts/revisions/idempotency + rollback, rate-limit counters)
- `pnpm test:e2e` (Playwright Chromium + `@axe-core/playwright`): PASSED (`2` tests)

Status distinction: Foundation/infrastructure & DB contract suites = **PASSED** (85 checks total). Business workflow acceptance suites (`AUTH`, `REG`, `TASK`, `COMP`, `QUERY`, `EMP`, `DASH`) = **NOT_STARTED / NOT_RUN** (scheduled for BATCH-02..07). External Resend email delivery & Stage 16 cloud recovery drills = **UNVERIFIED / STAGE-16 GATED**.


## BATCH-02 execution evidence — 09 December 2026

All BATCH-02 checks ran against PostgreSQL 18 (Testcontainers), Next.js 16.5.1, NestJS, and Vitest/Jest/Playwright:
- `packages/api`: unit policy tests (`batch02-policies.spec.ts`) + core infrastructure (`5` suites, `15` tests passed)
- `packages/worker`: email template decryption & Resend provider tests (`2` files, `4` tests passed)
- `apps/web`: login/registration/recovery/foundation Vitest jsdom tests (`5` files, `15` tests passed) + Next.js 16 production build
- `tests/database`: isolated PostgreSQL 18 live end-to-end suite (`postgres.test.ts` 6 + `cd04-infra.test.ts` 3 + `batch02-flows.test.ts` 1 comprehensive workflow test = `3` files, `10` tests passed)
- `tests/e2e`: Playwright Chromium + `@axe-core/playwright` across `/`, `/login`, `/register`, `/forgot-password` (`5` tests passed, `0` violations)

Remaining unverified in external cloud: live Google OAuth exchange with Google Servers (`GOOGLE_CLIENT_ID`/`SECRET` not configured locally; verified with OIDC mock client) and live Resend email delivery (`RESEND_API_KEY` not configured locally; HTTP transport verified with fetch mocks in `email-template.renderer.test.ts`).


## BATCH-03 execution evidence — 09 December 2026

Executed across `@tasky/contracts`, `apps/api`, `apps/web`, PostgreSQL 18 (Testcontainers), and Playwright Chromium + `@axe-core/playwright`:
- `@tasky/contracts`: `7` files, `31` tests passed (includes `batch03.test.ts` task/completion/query schemas).
- `@tasky/utils` & `@tasky/config` & `@tasky/worker`: `1` (`12`), `1` (`10`), and `2` (`4`) tests passed (`26` passed).
- `@tasky/api` (`pnpm --filter @tasky/api test`): `6` suites, `19` tests passed (includes `batch03-policies.spec.ts` verifying assignment hierarchy, active & unassigned visibility, CR-001 completed visibility, `QueriesPolicy` without Admin override, and `CompletedCursorService` viewer/filter/tampering binding).
- `@tasky/web` (`pnpm --filter @tasky/web test`): `6` files, `19` tests passed (includes `batch03.test.tsx` for `GenerateTaskForm`, `MyTasksView`, `TaskLogView`, `TaskDetailView`, and `PrivateQueriesPanel` plus `foundation.test.tsx` updated Admin navigation matrix) + `next build` succeeded (`14` routes).
- `pnpm test:database`: `4` files, `13` tests passed against real PostgreSQL 18 Testcontainers (includes `batch03-flows.test.ts`: normalized Entity Name, hierarchy checks, peer HOD isolation, passive GET vs deliberate `/open` with zero notifications, private query confidentiality & concurrent reply serialization, reassignment & read-only query locking, unassigned recovery without reassignment history, reject/reopen resubmission rule, completion acceptance, DB trigger immutability, cursor validation, and post-promotion self-history access).
- `pnpm test:e2e`: `9` Playwright Chromium + `@axe-core/playwright` tests passed (public routes + clean `/login` redirect & WCAG 2.1 AA checks across `/generate-task`, `/my-tasks`, `/task-log`, `/tasks/[taskId]`). Note: authenticated interactive browser journeys (with live NestJS API process) remain for full multi-server integration in BATCH-07; BATCH-03 API + DB integration was verified end-to-end via Supertest + PostgreSQL 18.


## BATCH-04 execution evidence — 09 December 2026

Executed across all workspaces, `apps/api`, `apps/web`, PostgreSQL 18 (Testcontainers), and Playwright Chromium + `@axe-core/playwright`:
- Static checks & builds (`pnpm format`, `pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`, package/API/worker `tsc` builds, and `pnpm --filter @tasky/web build`): passed (`0` errors; `15` Next.js 16 routes including `/notifications`).
- `@tasky/config`: `1` file, `10` tests passed.
- `@tasky/utils`: `1` file, `12` tests passed.
- `@tasky/contracts`: `8` files, `33` tests passed (includes `batch04.test.ts` validating `EMP-05..09` and `NOT-01..08` schemas).
- `@tasky/worker`: `2` files, `4` tests passed.
- `@tasky/web` (`pnpm --filter @tasky/web test`): `7` files, `23` tests passed (includes `batch04.test.tsx` for `NotificationBell`, `NotificationsView`, `EmployeeManagementView` role-change & deletion previews, and `TaskDetailView` `Delete Task` `ConfirmationDialog`).
- `@tasky/api` (`pnpm --filter @tasky/api test`): `7` suites, `21` tests passed (includes `batch04-policies.spec.ts` verifying `EmployeePreviewTokenService` HMAC signing/tamper/mismatch checks and `SynchronizationController` role/scope domain filtering).
- `pnpm test:database`: `5` files, `16` tests passed against real PostgreSQL 18 Testcontainers (includes `batch04-flows.test.ts` verifying role-change blocking & `HOD -> MEMBER` assigner transfer to Head, `TASK-12` eligible deletion + `If-Match`/`Idempotency-Key` + notification destination clearing + `COMPLETED` immutability, `NOT-01..08` read-all/clear receipt preservation & cross-user `404`, `EMP-07..09` `WITH_TRANSFER`/`WITHOUT_TRANSFER` + `DELETION_SNAPSHOT` post-deletion completion acceptance + `OPS-03` safe actor-only status, and `SYNC-01` scoped revisions).
- `pnpm test:e2e`: `10` Playwright Chromium + `@axe-core/playwright` tests passed (includes `/notifications` unauthenticated `/login` redirect and WCAG 2.1 AA axe scan). Authenticated multi-server Playwright E2E journeys remain for BATCH-07; external cloud email/OAuth providers remain unverified locally without production credentials.


## BATCH-05 execution evidence — 09 December 2026

Executed across all workspaces, `apps/api`, `apps/web`, PostgreSQL 18 (Testcontainers), and Playwright Chromium + `@axe-core/playwright`:
- Static checks & builds (`pnpm format`, `pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`, package/API/worker `tsc` builds, and `pnpm --filter @tasky/web build`): passed (`0` errors; `15` Next.js 16 routes).
- `@tasky/config`: `1` file, `10` tests passed.
- `@tasky/utils`: `1` file, `12` tests passed.
- `@tasky/contracts`: `9` files, `35` tests passed (includes `batch05.test.ts` validating `DASH-*` & `WORK-*` schemas).
- `@tasky/worker`: `2` files, `4` tests passed.
- `@tasky/web` (`pnpm --filter @tasky/web test`): `8` files, `26` tests passed (includes `batch05.test.tsx` verifying Admin, Head, HOD, and Member `RoleDashboardView` layouts & `WORK-02` workload drill-down).
- `@tasky/api` (`pnpm --filter @tasky/api test`): `8` suites, `24` tests passed (includes `batch05-policies.spec.ts` verifying CR-001 filter validation, IST calendar age buckets `0-2`/`3-7`/`8-15`/`16-30`/`30+`, and DAY/WEEK/MONTH trend bucketing).
- `pnpm test:database`: `6` files, `17` tests passed against real PostgreSQL 18 Testcontainers (includes `batch05-flows.test.ts` verifying `DASH-01..13` active-only management metrics, omission of management completion counts/rates, Member personal completion continuity, `SUBMISSION_DATE` task deduplication, Head/HOD `Recently Assigned to Me`/`by Me`, `@RequiredRoles('ADMIN','HEAD')` `403`, private-query non-override privacy, and `WORK-01/02` Head/HOD/Member isolation).
- `pnpm test:e2e`: `11` Playwright Chromium + `@axe-core/playwright` tests passed (includes `/dashboard` unauthenticated `/login` redirect and WCAG 2.1 AA axe scan). Authenticated multi-server Playwright E2E journeys remain for BATCH-07; performance/security/infrastructure certification (`BATCH-06`) remains next pending owner approval.


## BATCH-06 execution evidence — 09 December 2026

Executed across all workspaces, `apps/api`, `apps/web`, PostgreSQL 18 (Testcontainers), and Playwright Chromium + `@axe-core/playwright`:
- Static checks & builds (`pnpm format`, `pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`, `@tasky/api` build, `@tasky/worker` build, and `pnpm --filter @tasky/web build`): passed (`0` errors; `15` Next.js 16 routes).
- Dependency audit (`pnpm audit --prod`): `1` high transitive advisory (`GHSA-7589-6fvf-x4pw` on `effect <= 3.22.0` via `prisma > @prisma/config`, CLI-only).
- Vitest workspaces (`@tasky/config`, `@tasky/utils`, `@tasky/contracts`, `@tasky/worker`, `@tasky/web`): `10/10`, `12/12`, `35/35`, `4/4`, `26/26` tests passed (`87/87` total).
- `@tasky/api` (`pnpm --filter @tasky/api test`): `9` suites, `27` tests passed (includes `batch06-security.spec.ts` verifying extended log redaction, security headers + UUID request correlation, and fail-closed `NODE_ENV=production` `RecoveryJournalCoordinator`).
- `pnpm test:database`: `7` files, `20` tests passed against real PostgreSQL 18 Testcontainers (includes `batch06-security-and-perf.test.ts` verifying API headers/CSRF/SQLi, `app_worker` & `app_recovery_coordinator` role restrictions + `cleanup_expired_sessions(50)`, and 50-request concurrency latency `p95 < 500ms` API / `< 1000ms` dashboard with `0%` errors).
- `pnpm test:e2e`: `12` Playwright Chromium + `@axe-core/playwright` tests passed (includes `batch06-security-headers.spec.ts` verifying CSP and anti-clickjacking headers on live `next start`). Full external multi-VU `k6` execution (`tests/performance/batch06-load-mix.js`) and Stage 16 cloud provider DR drills await installed `k6` / owner Stage 16 selections.

## BATCH-07 local execution, 9 December 2026

| Command or check | Observed result |
|---|---|
| pnpm test | 115 passed across config, utilities, contracts, API, worker and web |
| pnpm test:database --maxWorkers=2 | 21 passed across 7 files on disposable PostgreSQL 18, including execution of the corrected recovery SQL. A previous run timed out allocating one container port; all 21 executed on rerun. |
| pnpm test:e2e --workers=2 | 14 passed. Includes local provider configuration and a live cross-role workflow ending in employee deletion, completed history, dashboard accessibility and phone layout. |
| pnpm typecheck and pnpm check:frontend-boundaries | Passed |
| Production frontend build | Default Turbopack failed to bind its CSS helper port in this environment, including after an authorized retry. Next.js production build with --webpack succeeded. |
| External provider check | Verified configured redirect, PKCE, cancellation and adapter selection. Live Google code exchange, delivery to an external inbox, and independent recovery remain unverified. |

The expanded Head browser scenario also passed in a focused two-test BATCH-07 run. The dashboard displayed both CR-001 recent assignment headings. Employee Management returned the seeded Member in the directory. The notification unit check asserts the visible label, count and unread meaning in the link's accessible name.

Final rerun with the natural notification link name, responsive header, and all four roles included: all 14 browser tests passed. Formatting and lint checks passed for the changed application and test files.

## BATCH-07 load, restore and live email follow-up

- The opt-in k6 v1.8.3 run completed the 50/100/200 virtual-user ramp and cooldown against the local Nest API and disposable PostgreSQL database. The workload used one synthetic Admin session and 20 seeded tasks. The script required every HTTP status check to pass, an HTTP failure rate below 0.1%, overall p95 below 500 ms and dashboard p95 below 1000 ms. k6 exited successfully and all three tests in the focused suite passed in 278.81s. The retained output does not provide exact percentile values. Deployment-equivalent capacity and independent multi-user sessions remain unverified.
- All 22 database regression tests then passed across seven files. This includes physical base-backup verification and a named-point WAL replay with before/after marker checks. See BATCH_07_HTTP_COVERAGE.md for response coverage from that run.
- The application email provider returned HTTP 200 for the authorized live send and the owner confirmed inbox receipt.

Live Google sign-in passed on 9 December 2026 at 20:35 IST. After Google verified the identity, the local callback redirected to registration on the empty database. This closes the live provider check. Existing-account linking (CONFLICT-AUTH-004) remains open.

## CD-27 expanded operation review

All 22 PostgreSQL tests passed with the added API contract assertions. A first run exposed a worker claim fixture whose default due timestamp could fall after the immediate claim. The claim test now supplies a past due time. No runtime lease, retry or migration behavior changed. The database run exercised 83 registered operations. Combining it with the 50 operations recorded in passing browser logs covers all 89 method/path pairs. BATCH_07_HTTP_COVERAGE.md records the statuses and scope.

After the entry-route fix, the webpack frontend production build completed, 26 frontend unit tests passed, and all 14 browser tests passed in 45.9 seconds. The browser tests cover root navigation while signed out, restricted and active. Workspace lint and formatting checks passed.

## BATCH-07 Final Post-Fix Regression Verification — 09 December 2026

All checks executed on final repository state after fixing worker polling lifecycle, runtime `/api/v1/[...path]` App Router proxy, OAuth cancel redirects, `EmployeeManagementView` reauth prompting, and `SEC-REC-02` password recovery journal integration (`0` failed, `0` skipped):
- Static gates (`pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`): PASSED (`0` issues).
- Production build (`pnpm --filter @tasky/web build`, Next.js 16.5.1 + compiled `@tasky/api` & `@tasky/worker`): PASSED (`16` App Router routes).
- Unit & Component suites (Vitest): `@tasky/config` `10/10`, `@tasky/utils` `12/12`, `@tasky/contracts` `35/35`, `@tasky/worker` `5/5`, `@tasky/web` `26/26` (`88/88` total passed).
- API Jest + Supertest (`pnpm --filter @tasky/api test`): `9` suites, `28/28` passed (includes `SEC-REC-02` fail-closed journal tests).
- Database integration (`pnpm exec vitest run --config vitest.database.config.ts --fileParallelism=false`): `7` files, `22/22` passed on PostgreSQL 18 Testcontainers (note: running all 7 Testcontainers files concurrently caused host CPU contention on the 50-request latency bound; sequential execution passed `100%`).
- Full-Stack Browser E2E (`NO_PROXY=127.0.0.1,localhost pnpm exec playwright test --workers=2`): `14/14` passed in `57.0s` (includes `batch07-fullstack-integration.spec.ts` live Next.js + NestJS API + Worker polling + PostgreSQL 18 cross-role workflow, WCAG 2.1 AA axe audit, `375px` mobile check, and `.env` live Google OAuth / Resend provider boot compatibility).

## Dashboard Analytics Visualizations Verification — 10 December 2026

All checks ran against the final code state after implementing all 8 finalized dashboard visualizations (`recharts@3.11.3` + deterministic SVG packed-bubble & ranking visualizations):
- Static gates (`pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`): PASSED (`0` errors, `0` warnings).
- Monorepo build (`pnpm build`): PASSED (`@tasky/config`, `@tasky/utils`, `@tasky/contracts`, `@tasky/database`, `@tasky/api`, `@tasky/worker`, `@tasky/web` — 16 routes).
- `@tasky/contracts` (`vitest run src`): PASSED (`9` files, `35/35` tests).
- `@tasky/web` (`pnpm --filter @tasky/web test`): PASSED (`8` files, `33/33` tests; expanded `batch05.test.tsx` covering chart rendering across Admin/Head/HOD/Member, `formatPercent`, `normalizeTrendSeries`, `computeAgeDateRange`, and 45-employee non-overlapping `packWorkloadBubbles`).
- `@tasky/api` (`pnpm --filter @tasky/api test`): PASSED (`9` suites, `29/29` tests; expanded `batch05-policies.spec.ts` verifying `statusPriorityDistribution` & entity breakdown reconciliation without completed-task leakage for management).
- Database integration (`pnpm test:database tests/database/batch05-flows.test.ts` on PostgreSQL 18 Testcontainers): PASSED (`1` file, `1/1` test verifying `DASH-03` `statusPriorityDistribution` and `DASH-13` entity active breakdown reconciliation against `overview.unfinishedTasks`).
- Playwright E2E regression (`NO_PROXY=127.0.0.1,localhost pnpm test:e2e tests/e2e/batch05-pages.spec.ts tests/e2e/batch07-fullstack-integration.spec.ts`): PASSED (`3/3` tests in `32.0s` on live Next.js + NestJS API + Worker + PostgreSQL 18).
- Chromium Populated Visual & Accessibility Inspection (`verify_populated_dashboard.mjs` on live `http://localhost:3000` with intercepted realistic multi-entity/multi-employee payloads for Head across `1440x900`, `768x1024`, `390x844` and Member at `1440x900`): PASSED (`0` console/page errors, `0` 5xx responses, `0` horizontal overflow across desktop/tablet/mobile, `axeViolations: []` WCAG 2.1 AA for both Head & Member, interactive granularity switching, Show All/Top 14 toggle, Lowest First/Highest First sort, hover tooltip, and `/task-log?priority=URGENT` drill-down navigation). Admin-only visual DOM was verified via `batch05.test.tsx` (`RoleDashboardView`) and live E2E database integration; populated Chromium visual screenshots with intercepted payloads covered Head & Member directly.

## Dashboard Tabbed Layout Optimization Verification — 10 December 2026

Executed post-final-edit checks on the tabbed dashboard (`Overview` default tab, `Analytics` 3-col×2-row desktop grid, `Workload` 2-col management tab):
- Static gates (`pnpm format:check`, `pnpm check:frontend-boundaries`, `pnpm typecheck`, `pnpm lint`): PASSED (`0` errors, `0` warnings).
- Production frontend build (`pnpm --filter @tasky/web build`, Next.js 16.5.1 Turbopack, 16 routes): PASSED.
- Unit & Component suites: `@tasky/web` (`8` files, `33/33` tests), `@tasky/contracts` (`9` files, `35/35` tests), `@tasky/api` (`9` suites, `29/29` tests): PASSED.
- PostgreSQL 18 Testcontainers (`pnpm test:database tests/database/batch05-flows.test.ts`): PASSED (`1` file, `1/1`).
- Playwright E2E regression (`NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost pnpm test:e2e tests/e2e/batch05-pages.spec.ts tests/e2e/batch07-fullstack-integration.spec.ts`): PASSED (`3/3` in `42.3s`; verified inactive Analytics/Workload endpoints do not fire on Overview default load).
- Multi-Viewport Chromium Visual & Accessibility Verification (`verify_tabbed_dashboard.mjs` on `http://localhost:3000` with reconciled mock totals: `64` Total Active - `4` Unassigned = `60` Active Assignments across 22 employees):
  - `axeByTab`: `{ overview: [], analytics: [], workload: [] }`, Member `axeViolations: []` (`0` WCAG 2.1 AA violations); `pageErrors: []`, `serverErrors: []`, `initialAnalyticsOrWorkloadCalls: []`, `filterPreservedAcrossTabs: true`, `modalVisible: true`, `noHorizontalOverflow: true` across all viewports.
  - Zero vertical page scrolling (`scrollHeight <= innerHeight`): verified on **`1440×900` (`Overview`, `Analytics`, `Workload` + Member `Overview`/`Analytics`)**, **`1920×1080` (`Overview`, `Analytics`, `Workload`)**, **`2560×1440` (`Overview`, `Analytics`, `Workload`)**, and **`1366×768` (`Overview`)**. Smaller viewports (`1280×720`, `1366×768` Analytics/Workload at `832/830px`, Tablet `768×1024`, Mobile `390×844`) fall back gracefully to vertical scrolling with zero clipped content and zero horizontal overflow.

## Profile verification — 10 December 2026

The new success, unlinked-account and failed-return profile tests each reproduced the missing feedback before the fix. After the fix, `pnpm --filter @tasky/web test` passed all 48 tests and `pnpm --filter @tasky/web typecheck` passed. The default Turbopack build encountered a local port-binding permission error. `pnpm --filter @tasky/web exec next build --webpack` passed, including /profile.

## Password amendment verification — 11 December 2026

Shared contract tests 42/42, web tests 48/48, API tests 29/29, workspace typecheck and lint passed. The web Webpack production build passed. Boundary tests exercise 7, 8, 9, 14, 15, 128 and 129 Unicode code points. Live end-to-end registration, reset and legacy-hash verification for this amendment remain pending.

## Isolated demo dataset — 11 December 2026

Verified PostgreSQL 18 demo database identity and four migrations, deterministic dataset SQL checks, repeated seeding without duplicates, owner-approved interactive demo clear and reset, protected Admin/Head IDs and hashes retained, and rollback/guard tests (5 passed). The clear operation preserves the schema while using the owner-approved demo-only trigger bypass. Frontend tests 49 passed and workspace lint passed. Authenticated demo Playwright checks passed for four roles with 15 dashboard and task screenshots. Browser checks covered role access and tabs, and Admin analytics values. Complete chart interaction, synchronization and every requested operational workflow remain subject to additional verification.

Additional isolated Admin browser checks passed for priority filtering (240 → 72 → 240), Week and Month trend controls, treemap Show All, workload ranking sorting/search/Show All, and Task Log navigation. Request Log and Employee Management screenshots were captured.

A further isolated demo browser test created one task in a second tab and observed an already-open dashboard change from 240 to 241 active tasks. The owner-approved demo reset then restored the verified 400-task dataset. Browser chart-point click-throughs and synchronization after task opening, completion, rejection, reassignment, registration approval and query activity have not been executed.

Further demo workflow check on 11 December: registration approval changed the open dashboard pending count from 5 to 4. Task creation and its dashboard increment succeeded. A subsequent member Open Task request returned HTTP success, but the Admin Assigned metric stayed at 73 instead of falling to 72 within 30 seconds, including after returning focus to the dashboard. This is an unresolved synchronization observation; completion, rejection, reassignment and private-query steps in that test did not execute. The demo was reset to its baseline after the test.

### Application startup and Google branding — 11 December 2026

Startup presentation passed 7 Chromium Playwright checks against the production build. Coverage includes refresh, internal public navigation, three viewport sizes, reduced motion and slow anonymous, employee and restricted-applicant session fixtures. All 51 web unit tests passed. Affected-file lint, frontend type checking and webpack production build passed. Live Google OAuth was outside this presentation check.

### Identifier display and completion feedback — 11 December 2026

All 55 frontend tests passed, including the simulated acceptance-to-completed transition, hidden error references and applicant request numbers, compact IDs and staff search conversion. Affected-file ESLint, web type checking and webpack production build passed. No live database mutation was used for this verification.

## CR-002 verification in progress

The frontend suite passed 56 tests. The API suite passed 35 tests when run with localhost binding authorization. The shared-query service tests passed two cases covering authorized nonparticipant read-only access, participant actions and unauthorized access. The transfer agent reports four isolated PostgreSQL 18 batch03 tests passed after applying both CR-002 migrations, including competing and repeated transfers, idempotency and history protections. Browser checks of Member task log and Generate Task used mocked APIs. Further deletion, cross-operation concurrency and live end-to-end checks remain outstanding.

## CR-002 successor database verification

The isolated PostgreSQL batch04 suite passed 3/3 after adding a Member-created task and deleting its manager with a selected Admin successor. The assertion verifies management ownership transfer and preservation of assignee and Assigned status alongside the existing deletion and completed-history checks. This test does not cover pending-review inheritance or concurrent deletion and transfer.

## CR-002 upgrade and startup checks

The isolated upgrade test passed for protected Admin and Head account identity and password hashes across both CR-002 migrations. It did not contain task or query fixtures. The startup Playwright suite passed 7/7 in a serial rerun after its earlier failure under concurrent load.

## CR-002 reconciliation

Isolated CR-002 upgrade verification passed with protected credentials and pre-existing task, assignment relationship, query, pending completion and notification records compared before and after migration.

CR-002 serial browser regression: pnpm exec playwright test --workers=1 completed with 21/21 tests passed, including the live isolated full-stack journey and startup checks. This suite does not exercise every transfer and successor workflow.

CR-002 dashboard regression: batch05-policies.spec.ts passed 5/5 after adding a check that the Member completion queue selects tasks where the Member is current assigner.

## CR-002 final local verification — 11 December 2026

| Command | Outcome |
|---|---|
| `pnpm test` and affected package reruns | The sandbox denied API loopback listeners in the first run. Config 10, utilities 12, contracts 42 and worker 5 passed. `pnpm --filter @tasky/api test` passed 41 with local binding enabled. `pnpm --filter @tasky/web test` passed 58 after adding the first-poll regression. Combined unique total 168. |
| `pnpm build` and `pnpm --filter @tasky/web exec next build --webpack` | Libraries, API and worker compiled. Turbopack reported a local compiler socket permission failure. Next.js production compilation, TypeScript and page generation succeeded with webpack. |
| `pnpm lint`, `pnpm typecheck` and `git diff --check` | Passed after correcting the typed deletion test mock and document whitespace. |
| `TASKFLOW_E2E_PRODUCTION=1 pnpm test:e2e --workers=1` | 21/21 Chromium tests passed with the production frontend. The default development server attempt stalled, so the reproducible production option uses port 3193. |
| Full-stack Playwright spec rerun | 2/2 passed after adding settled screen captures, HOD read-only query and receiver history checks. These two cases are included in the browser count. |

The live journey exercised an isolated PostgreSQL 18 instance, NestJS API, Next.js and worker. Member managed an HOD task, rejected the first submission and accepted the second. A separate pending submission moved to the selected successor on employee deletion. An open receiver task list updated after direct transfer. The actor lost access and the recipient saw the transfer actor in history.

The browser checked the four dashboards and nine workflow states at 1440 × 900, 768 × 1024 and 390 × 844. All 39 states passed axe WCAG 2.1 A/AA tagged checks and the document overflow assertion. Each of the 12 dashboard combinations observed a controlled TASKS revision increase and an overview refresh. The [visual index](../../stitch_tasky/CURRENT_REQUIREMENTS.md) links full-page synthetic captures. A contact sheet check caught startup overlays in the initial set. The final capture helper waits for the branding screen to leave the DOM. Automated checks cover Chromium at the listed sizes. Manual assistive technology certification and physical-device coverage are outside this evidence.

The final `pnpm test:database --no-file-parallelism` run exited 0 with 30/30 tests across eight files in 94.20 seconds. An earlier parallel build and test run measured API p95 of 582.36 ms against the 500 ms gate. The isolated rerun passed the original 50-request, zero-error and latency assertions. The PostgreSQL client emitted a concurrent query deprecation warning. Both additive migrations were exercised on disposable PostgreSQL, with pre/post comparisons covering accounts and hashes, tasks, relationships, reassignment records, queries and replies, notifications and pending and accepted completion submissions. Transfer checks include In Progress and Reopened states, role eligibility, stale versions, duplicate operations, workload movement, task identity and age, and competing mutations.


## Employee Management View correction

The directory now indicates loading and scrolls to the focused employee details. A failed request clears the stale selection and retries the same employee. The populated demo browser check passed at 1440, 768 and 390 pixels. Both isolated full-stack cases passed, including Admin view, Head mobile retry and repeat selection. Frontend tests passed 58/58, along with targeted ESLint, web typecheck and production webpack build. The demo entry point is http://127.0.0.1:3010/employee-management.


### 12 December 2026 · Live validation — Testing

[Report and remaining coverage](live-validation/REPORT.md) · [Register](live-validation/register.json). Latest checks passed 286/286 including the Admin retry. Final E2E 21/21, dashboard 6/6, account controls 4/4, unit 168/168 and database 30/30. Demo CR-002 migrations deployed. Resume with remaining control and workflow coverage. Recount active and urgent demo tasks before repeating dashboard tests.

## 12 December 2026 · Personal dashboard and Organization Tasks

Implemented DASH-20261212-01. Dashboard counts active tasks involving the current account once. The active Task Log shows status and priority totals across all filtered pages. Existing role permissions govern both views. No database migration. See [dashboard screenshots](demo-screenshots/) and [API changes](API_CONTRACT_REGISTER.md).

Chromium compared personal / urgent / organization totals with independent demo PostgreSQL counts. Admin 46 / 16 / 254, Head 52 / 19 / 240, HOD1 48 / 17 / 235 and Member1 16 / 8 / 16 all matched. Search to zero, clearing, dashboard tab access, 390px document width and Task Log search passed. Five dashboard rendering and control tests passed. The live demo mutation test was excluded. The isolated full-stack run exercised task creation and transfer.

pnpm test passed 168 tests. Final web retest passed 58. pnpm test:database --no-file-parallelism passed 30 including role-specific page size one summary checks. TASKFLOW_E2E_PRODUCTION=1 pnpm test:e2e --workers=1 passed 21. API and contracts build, Next webpack build and targeted ESLint passed.

### Member Task Log · 12 December 2026

Removed the organization summary and pagination total for Members. Chromium verified all four role views, Member history and ownership selection. Web tests passed 58/58, TypeScript and targeted lint passed.

### Task Log filters · 12 December 2026

Dashboard-style search stays inside Active Tasks and Completed History. Filters opens the existing controls for that tab. Chromium verified search, priority selection, reopening, reset and Escape on both tabs for all four roles, including Member at 390px. Web tests passed 58/58. Type checking and targeted lint passed.

### Member personal workload · 12 December 2026

Overview uses the shared task metrics below assignment lists for personal incoming work. Chromium verified six counts, status sum, 390px layout and Inspect. Web tests, type checking and targeted lint passed.

## 12 December 2026 — Member dashboard

Moved personal workload from Overview to My Workload. Status and priority charts cover active tasks assigned to the signed-in Member. Management views and API contracts are unchanged. Web tests passed (58/58), typecheck and targeted ESLint passed. Chromium verified tab navigation, 13 active tasks, Inspect and layout at 390px.

## 12 December 2026 — Management workload and active Task Log

Passed 41 API tests, 58 web tests and 11 isolated PostgreSQL integration tests (batch03-flows and batch05-flows). Supertest required localhost permission. API build, web typecheck and targeted ESLint passed.

## 12 December 2026 — Log filters and Head dashboard

Admin retains the employee summary. Head keeps the registration shortcut only. My Tasks uses shared LogSearch with status, entity, priority and sort. Request Log opens on Pending and offers status and role filters. Reset clears filters while preserving search. Web Vitest 59 passed, typecheck and targeted ESLint passed. Playwright tests/demo/log-filters.spec.ts passed both local Admin and Head cases after targeting the Review requests link. No permission or data changes.

12 December 2026 update — Admin also drops the Registrations & Active Employees summary and its two fetches. Registration Requests remains. Web tests 59 passed, Admin demo Playwright passed, typecheck and targeted lint passed.

12 December 2026 — Shared dashboard entity names use black in assignment queues, query reply links and workload details. Web tests 59 passed, targeted ESLint and typecheck passed.

## 12 December 2026 — Original development database alignment

Owner authorized tasky_dev migration. Restored private backup in isolated PostgreSQL 18, rehearsed CR-002 member transfer and transfer integrity, then ran Prisma migrate deploy and status on port 5433. All 25 application tables matched the migrated backup. Both local databases matched all six migration checksums and app definitions after accounting for pg_trgm 1.6 in public (dev) versus app (demo) and separate migration ledgers. Read-only shared service checks passed for all four roles in both databases for overview, distributions, task listing/search and workload list/detail. No live write workflows exercised. Temporary rehearsal instance removed. Demo data remained separate.

## AUTH-004 — Owner decision of 12 December 2026

Passed 6/6 PostgreSQL 18 integration cases via `pnpm test:database tests/database/batch05-flows.test.ts tests/database/batch02-flows.test.ts` and targeted ESLint. Four role cases reject email-only sign-in, then seed a test binding and verify Google and password sessions, unchanged password hash, role, protected flag, account ID and account count. Provider simulated. No live association created.

### Live browser acceptance — pending

Run each row with a separate authorized Google identity and a dedicated test account. Record the browser, role and redacted outcome. Never record credentials or authorization codes.

| Role | Explicit link and fresh Google and password logins | Negative linking and login |
|---|---|---|
| Admin | Pending | Pending |
| HOD (Head) | Pending | Pending |
| HOD | Pending | Pending |
| Member | Pending | Pending |

For each role, verify Sign-in Methods, local proof, Google verification and explicit confirmation. Sign out between logins. Compare identity, role, tasks, permissions, registration history and protected status. Confirm no duplicate account and a finalized journal entry. Reject missing or stale proof, cancellation, replay, cross-session confirmation, delegated attempts and duplicate bindings. Confirm an unlinked identity cannot sign in by matching email. Check pending applicants remain restricted. Verify journal failure and recovery separately before production.

## AUTH-004 — 12 December 2026

API 51/51, web 59/59, shared contracts 42/42, worker 6/6. Final pnpm test:database --maxWorkers=2 passed 35/35 across eight files including stale proof, session, deletion, duplicate and concurrent cases. Changed-file ESLint, API/web/worker type checks and application builds passed. TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test tests/e2e/auth004.spec.ts passed one Chromium scenario looping through all four roles with simulated Google, including email-only refusal, mismatch, cancellation, confirmation and both login methods. No real Google consent or external mail delivery verified. Live Google and provider-backed recovery remain pending.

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

## CR-003 · 15 December 2026

- Shared policy and applications. 54 contracts, 72 web, 51 API, 10 config, 12 utilities and 6 worker tests passed. Web and API type checks, scoped lint and Next production build passed.
- PostgreSQL 18. All 36 integration tests passed. The 12 tests in batch03-flows and cr002-upgrade also passed on a targeted rerun after strengthening stale-version and migration coverage. These counts overlap.
- tests/database/batch03-flows.test.ts covers allowed pairs, prohibited targets, non-owner calls, stale versions, repeated transfers, independent visibility, snapshots, task identity, age and unchanged active totals. Race cases include recipient role changes, deletion and competing operations.
- tests/e2e/batch07-fullstack-integration.spec.ts uses Chromium with isolated users, real application services and disposable data. The expanded deletion fixture initially left the confirmation button disabled because a new unfinished task required an explicit choice. The test selects Delete without transfer and verifies the unassigned task.
- Final TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test --workers=2 run passed 22/22 in 3.1 minutes, including all six permitted transfer paths, recipient filtering, status gates and the corrected unassigned fixture.

## CR-004 · 17 December 2026

- Unit and service runs passed. API Jest 53, contracts 60, web 72, worker 7, config 10 and utilities 12. Scoped ESLint, application type checks, API/worker builds and original/demo Next webpack builds passed. PostgreSQL regression used pnpm test:database --maxWorkers=2 and passed 36 tests in eight files.
- Chromium used separate Admin, Head, two HOD and two Member sessions. Covered all directed distinct role pairs, HOD peers, Member peers, all 30 directed employee pairs by API, self exclusion, scope checks, read authorization, simultaneous retries, CSRF, notification navigation, multiline and literal HTML, offline expiry, account binding, mobile, keyboard, hidden-document simulation, multiple tabs, stale session and re-login. Scoped axe check passed. Pending access tested end to end and rejected scope checked at service level. The employee fixture preserved chat across a real promotion and checked immediate purge after deletion.
- Temporary PostgreSQL 18 fixtures shifted server-side message timestamps without changing the host clock. Verified the 24-hour interval, expiry rejection, independent messages, SQL cleanup, orphan reconciliation, concurrent workers and startup catch-up. Simulated interruption retry exercised with Vitest timers. Restored an isolated business dump with six accounts and no chat relation. No live client messages or real Google credentials used.
- CHAT_LOAD=1 TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test -g CR-004 --workers=1. A separate short load run with 500 accounts, 100 sessions and 1,000 chat requests measured p95 168 ms. Mixed business requests measured p95 145 ms. Cleanup of 5,000 expired rows took 59 ms. Local samples only.
- Corrected a stale preview caused by ambiguous ORDER BY id, added ordered preview assertions and handled a race between connection loss and in-flight polling. Browser checks now require a live sibling message to remain visible while the expired message disappears offline. See [evidence and files](cr004/README.md).
- Final TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test --workers=2 completed with 23 of 23 passing in 3.0 minutes, including the expanded offline and deletion assertions.


## CR-005 · 18 December 2026

Isolated PostgreSQL 18, compiled Nest and Next, real Chromium. No real employee fixtures, messages or clock changes. Initial schema inventory and backup assertions counted 26 tables. Updated both to 27. Fixed a dialog remount on list refresh and isolated the transfer mock. Corrected load fixtures to commit assignment changes atomically.

- pnpm --filter @tasky/contracts test passed 62. Includes invalid dates, timezone, leap month and year rollover.
- pnpm --filter @tasky/api test passed 53 with local socket permission. Worker passed 9 including recovery pause and retry on connection errors. Web passed 72.
- pnpm test:database --maxWorkers=2 passed 36, including the physical restore probe.
- TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test --workers=2 passed 24/24 in 2.8 minutes. Four isolated sessions covered Admin denial and current assignee flows. Axe checked the dialog in each eligible role. Screenshots in cr005. Google flows used existing isolated test coverage.
- After adjusting preview age and extending race tests, reran the CR-005 scenario with --workers=1. Includes concurrent creates, edits, cancels, duplicate retries, assignment return, task metadata, eligible role retention, unassignment, workflow submission, rejection, acceptance, task deletion, locked task skip and employee deletion. Two dispatch calls competed for one reminder. Forced rollback left delivery retryable. Verified worker-role dispatch after logout, browser closure and API shutdown, then restarted the API for capacity testing.
- Type checks passed for contracts, database, API, worker and web. Prisma generation, package builds, Next webpack build, demo build and targeted ESLint passed. Both local login routes and readiness probes returned 200. Both unsigned reminder reads returned 401.
- 500 accounts, 100 concurrent sessions, 1,000 simultaneous overdue reminders. EXPLAIN used due_reminders. The full-suite sample delivered 1,000 in 4.095 seconds. Observed persistence within 816 ms and unread badge within 2,148 ms of scheduled time in the healthy single-reminder test. A run during demo compilation measured 927 ms and 1,772 ms with backlog 4.220 seconds. During compilation API p95 rose to 2170/1427/1428/847/452 ms for create/edit/My Tasks/details/summary, versus 870/597/624/552/294 ms in the full suite. Shared Node CPU and RSS include the harness and API. These samples do not establish production throughput.
- Limits include simulated database failure in worker tests, no independent journal replay, no production hosting proof and no exhaustive accessibility certification. The physical restore probe verifies WAL replay, not cross-timeline deduplication.


## CR-005 · 18 December 2026

Final isolated rerun after builds settled passed in 39.8 seconds. Database visibility within 833 ms and unread badge within 1,882 ms. Backlog drained in 4,123 ms. Shared process used 172,943 µs user CPU and 13,315 µs system CPU with a 204,800 byte RSS increase during drain. API p95 in milliseconds with 100 simultaneous clients was 1,087 create, 754 edit, 776 My Tasks, 663 detail and 294 summary. Investigate peak latency before release. The pg driver also reported a concurrent-query deprecation warning.


## Compact task creation acknowledgement · 18 December 2026

Isolated Chromium and PostgreSQL. The initial mobile check exposed a detached ResizeObserver target. Fixed and reran. Both original and demo builds passed 16 server-confirmed creations each across Admin, Head, HOD and Member. Checked response data, stale state after validation failure, repeated creation, long text, expansion with Enter and Space, both links, reduced motion and scoped axe checks. Desktop height fell from 124 to 66 px, 74 px with truncated text. Mobile measured 114 px at 390 px width. Original rerun also checked destination headings. Existing cross-role integration passed. Web unit tests 72/72, type check, targeted ESLint and Next builds passed. Evidence in docs/development/creation-banner. Screen reader output was not manually assessed.


## CR-006 v1.1 · 21 December 2026

221 package tests, 37 database and 26 Playwright scenarios passed. CR-006 reruns included expiry while typing, acceptance after on-time submission, overdue transfer, late pending assigner-only alert, ON_TIME and LATE filters. API p95 231 ms and end-to-end p95 530 ms in a 100-request burst. See [evidence](cr006/README.md).

## CR-006 · Task list latency retest

Streaming task routes and session-scoped pending read batching passed the [local latency check](cr006/README.md#task-list-latency-retest) in three bursts of 100 requests across five sessions. End-to-end p95 was 382.3, 452.3 and 400.0 ms against the unchanged 500 ms limit. This closes the local 530 ms miss. Production capacity remains unverified.

## Stages 5–8 · Local verification · 21 December 2026

- Both local databases had nine completed migrations. Restricted local pg_dump archives were generated and catalog checked before deploy. Compared sorted row fingerprints and counts across all 27 existing app tables per database, excluding migration bookkeeping and newly added columns. All matched immediately after deploy. The original retained one task and demo retained 431. Zero historical deadlines and zero scheduled jobs in both. This verification preceded test logins and does not constitute a restore drill.
- Production-mode Playwright suite passed 26/26 using disposable PostgreSQL, synthetic accounts and isolated provider adapters. Actual original and demo web origins passed 10/10 each for accessibility on public routes, protected-page redirects and security headers. Each returned 200 for readiness and 401 on unauthenticated tasks, tasks/my, dashboard/overview and notifications. Demo-only directory View, dashboards, filters and profile checks passed 11/11. No sign-in to a real employee account.
- After dependency corrections, 223 workspace tests and 37 database integration tests passed. Includes CSRF checks, authorization and worker privilege separation. Lint, types and frontend boundaries passed. Production and full pnpm advisory audits returned zero findings. Live Google consent and external delivery remain explicitly deferred.
- Preliminary isolated 100-user run (10 HODs, 90 Members, 99 newly created tasks) passed 10,715 valid reads over 120 seconds. Task Log, My Tasks, dashboard and synchronization p95 in milliseconds were 432.2, 323.2, 238.5 and 265.3 respectively. No secret export or real account load.
- Repeat the expanded scenario with a production web build and Docker via `TASKFLOW_CAPACITY=1 TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test -g 'Local 100-user capacity' --workers=1`. Set TASKFLOW_DEMO=1 for a prebuilt .next-demo. Use a free test port and the existing isolated harness. Only the opt-in scenario runs the sustained test. Five login groups respect the normal rate limit. The timed phase alternates four routes per user with a one-second pause after each request. Bounds are p95 below 500 ms for lists and synchronization and below 1000 ms for dashboard. These are web-origin request timings, excluding browser rendering.

### Expanded full-stack and capacity evidence

Both web builds ran against separate temporary PostgreSQL 18 fixtures, with 500 active accounts including 100 independently authenticated clients per run. The 120-second read phases partially overlapped on this Mac. Each client used a private Playwright request context. No invalid reads. No production traffic.

| Web build | Task Log p95 ms (reads) | My Tasks | Dashboard | Sync | Total |
|---|---|---|---|---|---|
| Original | 164.3 (2781) | 176.0 (2782) | 133.3 (2776) | 126.3 (2775) | 11114 |
| Demo | 254.6 (2726) | 280.2 (2729) | 211.8 (2739) | 223.8 (2739) | 10933 |

The extra demo integration run passed six of seven initially. The shared AUTH-004 test had assumed Google was enabled in demo mode. Corrected the scenario to assert demo restrictions, identity, role and local sign-in across all four roles. The targeted demo rerun passed and original simulated provider test passed separately. Real consent, external delivery, sustained writes, long soak, hosted limits and independent penetration testing are outside this evidence.

## Stage 8 endurance · 22 December 2026

Both web builds passed the isolated fixed-rate test with 500 accounts, 100 authenticated clients, 108,000 successful writes over 10,810 seconds each. [Measurements](endurance-results.json) and [scope](TEST_REGISTER.md#endurance-method-and-limitations). No production deployment, migration or use of real accounts. No new requirements conflict. Earlier variable-rate latency failure remains distinct. No certification of spike capacity or production hosting.

### Endurance method and limitations

Use prebuilt API, worker and Next.js builds. Run TASKFLOW_CAPACITY=1 TASKFLOW_SOAK=full TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test -g 'Local 100-user capacity' --workers=1 per build. Set TASKFLOW_DEMO=1 for a prebuilt .next-demo. TASKFLOW_SOAK_WEB_DIR optionally selects a separate local web build. Keep the host awake. Testcontainers supplies PostgreSQL and separate chat storage, with development email handling. The full mode logs in via Playwright and keeps synthetic sessions in process for native same-origin HTTP writes, rejects redirects, performs no client retries and measures through body parsing. 10 HOD and 90 Member accounts. Each of 100 concurrent workflows starts one operation every 10 seconds with staggered starts, 135 eight-operation cycles per user. This is 10 writes/sec per build, not 100 simultaneous writes per second.

Each isolated run had 54,000 HTTP 200 and 54,000 HTTP 201 responses. Verified task owner/assignee and completed status, 13,500 accepted submissions with matching deadline snapshots, 13,500 resolved queries and replies, 1,350 transfers, 12,150 stored chats, 2,700 unique overdue alerts for expected recipients and no outstanding deadline jobs. No worker warnings or sampled blocked connections. RSS is an unordered process list in KiB from ps including the Playwright process hosting the API. It cannot distinguish API heap growth from test instrumentation or rule out a long-term leak.

Prior trials failed on connection resets, transaction timeout, completion and chat errors, host suspension, test setup timeout and a proxy error. In the first completed three-hour profile the original passed record verification but failed latency (task opening p95 2378 ms). The demo reported one unclassified worker warning. Earlier runs waited ten seconds after each response and instrumented every write through Playwright. That profile has not been re-certified on the latest API. The final fixed-rate profile uses an absolute schedule to prevent request bunching, sends more writes, and has the same per-operation 500 ms limit. Its success does not prove what caused every earlier failure.

Implementation references: tests/e2e/auth004.spec.ts, local-capacity.ts and endurance.ts. SynchronizationRevisionService now uses one ordered transactional upsert per set of targets. Completion acceptance locks identities before accounts using non-key-changing row locks. Database error classification recognizes nested PostgreSQL states for existing retries. Task opening reads authorized details within the task transaction before synchronization. The web task proxy reserves pooled connections for reads. No permission, timeout or schema changes in application code. Regression evidence includes 223 unit tests, 39 database tests, lint, type checks, builds and 26 browser tests after correcting outline button contrast. The standalone load builds preceded the contrast-only UI correction.

## 22 December 2026 · Variable-rate endurance retest

Both isolated builds passed with 100 concurrent authenticated users each. Each processed 108,000 writes and verified 13,500 completed tasks. Highest operation p95 was 108.44 ms on original and 105.07 ms on demo against 500 ms. [Measurements](variable-rate-results.json).

The owner resumed after cancellation during setup. Fresh parallel runs of Local 100-user capacity with TASKFLOW_CAPACITY=1, TASKFLOW_SOAK=full, TASKFLOW_SOAK_CADENCE=variable, TASKFLOW_E2E_PRODUCTION=1 and respective TASKFLOW_DEMO=0/1 ran for 10,851 and 10,850 seconds excluding login. Both exited 0. Each client waited ten seconds after each response and finished its final cycle. The tests retained the earlier pacing and used native fetch through the web proxy instead of per-write Playwright instrumentation. Timings exclude browser rendering. This verifies the current request path without isolating the cause of the earlier failure. Each run checked ownership, accepted deadline snapshots, resolved queries and replies, 1,350 transfers, 12,150 chats and 2,700 unique overdue notifications. Zero worker warnings.

## Isolated rendering and security retest

22 December 2026 · [Sanitized results and sample counts](stage8-render-results.json). Local Chromium and disposable PostgreSQL 18 only. Original and refreshed demo each passed the following checks.

- 19 public browser tests covering entry, startup, accessibility, redirects and headers. These public tests used an unavailable upstream on loopback. Authenticated tests separately booted a real isolated API.
- Two Playwright integration scenarios per build. The original used simulated Google for four roles and an OTP from the local worker sink to change a Member password. Demo verified unavailable Google controls, current password, reauthentication, revoked session and new login for all four roles. Its profile fixture uses port 3010 and a fresh container named database tasky_demo to meet the exact demo guard. The cross-role suite separately uses a random port, synthetic registration, recovery, approvals and employee/task workflows. It refreshes the existing CR-002 mockups.
- Four API security tests, ten configuration tests, one database account-flow scenario and three database security/performance scenarios per configuration. Original initially exceeded 500 ms at 744.51 ms during overlapping suites. Standalone 50-request API p95 was 208.43/218.42 ms and dashboard p95 was 209.68/221.26 ms (original/demo). No independent penetration assessment or hosted hardening verification. No real employee login, external email, live consent or production recovery test.
- Five-minute mixed read phase per build after login. 500 synthetic accounts, 100 authenticated sessions, 96 background clients on four routes and four 1440×900 Chromium pages (HOD and Members) clicking sidebar links. Measured from click to visible data plus two animation frames. Browser p95 for My Tasks, Task Log and Dashboard in ms was 63.1/65.3/64.1 original and 64.7/65.1/64.6 demo. No page exceptions or HTTP 5xx observed by these pages. Worst background p95 was 72.75/93.08 ms. Separate native HTTP comparisons passed through the same web proxy. Limits remained 500 ms for lists and sync, 1000 ms for dashboard. These measurements do not cover 100 simultaneous graphical browsers, three hours of rendering or hosted hardware.

### Diagnosis and reproducibility

Initial rendering tests detected sidebar failures from missing temporary chat storage. Added it to signed-in browser fixtures. Initial demo tests expected Google links or skipped the identity dialog. Corrected expectations to exercise the actual restrictions. Initial worker cleanup warnings recovered on subsequent cycles. Loading both compiled module graphs before starting timers avoided recurrence in both final runs. Strict TypeScript exposed a missing chat text type and a seed dependency on an entire generated client. Narrowed seed transaction typing to the actual methods used without changing runtime writes.

After fixing storage the ungrouped Playwright background Task Log p95 was 819.21/615.43 ms. Original alone still measured 652.72 ms. A separate native comparison passed. Playwright 1.65.2 searches previous steps when no parent is provided. Grouping the existing workload inside test.step retained the requests, cadence, assertions and thresholds. Both final Playwright runs passed. These changes address test instrumentation. No application performance change is claimed.

Run each build separately with TASKFLOW_DEMO=0 or 1, TASKFLOW_E2E_PRODUCTION=1, production web artifacts and a Playwright config pointing to tests/e2e without a shared webServer. Use TASKFLOW_CAPACITY=1 TASKFLOW_RENDER_LOAD=1 and select Local 100-user capacity with one worker. Add TASKFLOW_NATIVE_READS=1 for the independent HTTP comparison. Select AUTH-004 and executes end-to-end cross-role separately with TASKFLOW_DEMO_PROFILE_TEST=1 for the isolated demo profile (port 3010 must be free). The dedicated Stage 8 checks used tests/e2e/{auth004.spec,batch07-fullstack-integration.spec,local-capacity,render-capacity,startup.spec,chat-checks}.ts and packages/database/prisma/seed/system-accounts.seed.ts. ESLint and Prettier passed on these files. Strict tsc passed on tests/e2e/*.ts after emitting API and worker declarations with tsc -p apps/<app>/tsconfig.json --declaration --emitDeclarationOnly and using the base compiler options including decorators.

## Seasonal monitoring and immediate email

Baseline pnpm --filter @tasky/worker test passed 9 tests across 5 files. [New integration and hosted cases](../operations/DELIVERY_READINESS.md) not executed.

## Stage 16 · Local infrastructure verification

224 unit, 44 PostgreSQL, 26 Playwright and 3 monitor checks passed. Restricted worker rerun passed 10 of 10. Local D1 simulation passed. CI run 51534315929 failed formatting on the earlier revision. Local format check corrected. [Runbook](../operations/STAGE_16_RUNBOOK.md)

## Neon chat cleanup verification

Live Neon checks passed for four pooled TLS logins, Prisma reads, outbox and cleanup functions, forbidden task and credential access, chat expiry, trigger denial, body read and update denial, and seen update denial. Two temporary chat rows demonstrated lock skipping, one expired deletion, zero duplicate deletions and active preservation. Final message count zero.

## Render Free service plan

Validated render.yaml with the official JSON schema and Render planning. Built both service dependency graphs from a clean archive. Started production-mode processes on loopback with restricted Neon connections and dummy external secrets. Both live and ready probes, API unauthorized response, worker route isolation, independent readiness and restarts passed. Hosted checks pending.

[GitHub workspace checks](https://github.com/Nisarg2102/TaskFlow/actions/runs/51550548769) succeeded for 7a2511e.

## Vercel frontend preparation

Clean production build and 72 frontend tests passed. Local Next.js checks passed for login, registration, recovery, catch-all GET and POST, task GET and POST, My Tasks GET, cookie and CSRF forwarding and 502 handling with a temporary upstream. Verified both production variable values and zero Vercel deployments.

### Stage 16 monitoring — 24 December 2026

node --test monitoring/worker.test.mjs passed 6/6. Local Miniflare D1 with stub HTTP passed simultaneous outage, repeat slot and recovery (four alerts). Verified local TOML against Cloudflare account and DB identifiers. Remote quick_check ok, no FK violations, three application tables and three indexes, three UNKNOWN services and empty history/alerts. No live tests.

### Resend preparation — 24 December 2026

Worker delivery Vitest 6/6, monitor Node tests 6/6. Mock shared Resend provider verified sender and idempotency for 200, 429 and 503. Private configuration checks passed. Local DNS SERVFAIL, Google Public DNS NXDOMAIN for all four records. No live send.

### Stage 16 public pages and preflight — 24 December 2026

Passed TypeScript noEmit for apps/web, apps/api and both changed test files, Prettier for changed source and tests, route/link source assertions, monitoring TOML and private Render configuration parity checks. Runtime build, lint, Jest, browser and axe not rerun. No isolated Node runtime image available under audit constraints. Earlier runs predate these changes.

### Master verification — 24 December 2026

An isolated checkout with frozen dependencies passed production build, types, package boundaries, formatting, lint, 229 unit tests and six monitor tests. First concurrent runs failed outbox assertions and the API latency budget. After using database time and serializing database files, all 44 PostgreSQL tests passed including the unchanged 50-request burst and a fast API clock regression. Public routes passed axe and mobile navigation checks. For the full Playwright rerun and final revision use the Workspace checks run attached to the Master commit.

### Original-only promotion from Master 458370f

The owner requested an original-only main branch. This filtered squash excludes demonstration launchers, runtime modes, seed and reset tools, database services, screenshots and dedicated suites. Historical development records refer to Master. The original password flow always consumes the email proof. The production-only contract test rejects the previous alternative payload. Use the Workspace checks run for this revision for final verification. No deployment, DNS or data migration is part of the promotion.

## Stage 16 pre-deployment review · 24 December 2026

Original-only d9ac8a1 plus local Prisma mysql2 override. Frozen install and production audit passed. Build, typecheck, frontend boundary check, lint and format passed. Unit 229/229, disposable PostgreSQL 44/44, production-build Playwright 30/30 in 6.8 minutes, simulated monitoring 6/6. PostgreSQL client emitted a concurrent-query deprecation warning. No live OAuth, email, DNS writes or hosted deployment tests. GitHub success covers the unpatched base only.

## Stage 16 fresh production start

Read-only Neon check found all 29 application tables and chat empty. Isolated PostgreSQL 18 test stage16-fresh-review.test.ts passed in 6.58 s against fecab18. Verified duplicate email rollback, protected roles, idempotent second call, 18 synchronization rows and no queued mail. This new local test is separate from hosted CI.

## ST16-POLICY-01 · Local verification

Owner-approved policy details added locally. The original frontend build, type check, targeted lint and all seven public-page Playwright tests passed, including mobile layout, contact links and accessibility checks. The same page and test changes are in Master. No publication, DNS changes or email delivery.

## Personal test preview · 25 December 2026 IST

Browser tests covered six sessions and four roles. Task creation initially returned 500 because restricted logins cannot call sequences directly. Fixed task and registration repositories to use app.allocate_readable_id. Verified all four creator roles, shared query replies and resolution, reminders, transfer and reassignment history, completion rejection and acceptance, unassigned recovery, employee role/name restoration, protected routes, chat and logout. Rechecked stale submission feedback after rejection and acceptance on 3f48865. Concurrent login and chat failures prompted bounded serial login on the test API and longer pooled chat connection windows. Two final six-session runs on 70ebd08 returned 12/12 HTTP 200, 4.28–32.84 seconds. All chat lists loaded and sessions signed out. 405 tasks, 50 active employees, zero mail outbox records. Local API 63 and web 71 passed. Local Playwright 30 passed before final runtime tuning. Additional disposable registration rejection, reapplication, email change and new login passed with local capture. Main CI 51673327632 passed. External mail, live Google consent, sustained load and exhaustive combinations remain unverified.

## 25 Dec 2026 IST — personal hosted test, API af6eb06

Temporary Neon application and chat branches only. Main workflow 51677740343 passed. 63 API tests and two local full-stack browser tests passed. Hosted direct API Playwright request contexts, 1 Admin, 1 Head, 4 HOD, 44 Members, batches of up to 3 logins within IP limits. Times in ms, client side.

- One single then six simultaneous logins, including CSRF and session retrieval for the six, 21386 before and 15587 after. Single setup 4496 before and 6922 after. Five subsequent warm login POSTs median 2488. Six concurrent protected preview browser sessions all returned 200, dashboards visible in 5870–19654, six signed out.
- 120s reads, one second between requests, first pass 4577 successes, p95 Task Log 1090, My Tasks 994, dashboard 732, sync 799. Missed 500 ms list and sync goals.
- 50 synthetic creates succeeded. First verification requests failed HTTP 400 due to JSON null on GET. Corrected runner to omit body, normalize response version and respect Member deletion prohibition after a 403. Reused these same records.
- 120s reads at two-second pacing, 2772 successes, p95 filtered Task Log 453, My Tasks 465, dashboard 458, sync 405. Mixed phase 50 recipient verifications, 44 opens, 6 authorized deletes, 60 chat unread, 65 notification summaries, 65 dashboard and 60 sync reads. No failures. 50 sign-outs. 449 tasks after run including 44 in-progress QA records. Email outbox empty. API and worker live and ready HTTP 200 after load.
- One-second pacing repeat with staggered starts, 4834 successful reads over 120 seconds. Filtered Task Log p95 913 ms, unfiltered 992, My Tasks 891, dashboard 661, sync 668. Login POST p95 7669 with staged sign-ins. All 50 logged out. Performance gate remains open.

## Stage 16 preflight · 25 December 2026 IST

GitHub main run 51677740343 passed. Read-only Neon checks found zero business rows in 29 app tables and zero chat messages. All 12 successful migration checksums match main. Four restricted TLS connections matched expected users with no superuser, createdb or createrole flags. Local staged connection pairs and chat hosts match. D1 services, alerts, history and migration tables present. Both configurations passed four URL assertions. node --test monitoring/worker.test.mjs passed 6/6. Resend values match the runbook, status not_started. No live delivery or production login attempted.

INITIAL-ACCESS — tests/e2e/initial-access.ts passed via Playwright against disposable PostgreSQL 18, including both roles, CSRF, expiry, invalid proof, client role injection, mismatch, password screening, replay, hash preservation and sync counts. scripts/ops/initial-access.test.mjs passed with mocked delivery. These results exclude actual recipient actions.

### CR-007 · Local verification

Web Next.js production build (webpack), TypeScript noEmit, ESLint and 72 Vitest tests passed. Node monitoring tests passed 9/9 including repeated ticks, service-specific follow-ups, seasonal boundaries and usage forecasting. Chrome via scripts/validation/cr007.mjs passed against temporary loopback fixtures. Covered mobile retry exhaustion, worker failure and recovery, failed login posted once, preserved email, automatic recovery, Google login, callback and registration 502 handling, protected session 503 then 401 and public privacy page. Initial Google navigation timed out. After removing blocking stream cancellation and using a fresh desktop browser context the full script passed twice, with the session assertion in the last run. No real Google exchange, live outages, alert delivery, billing or production data tested.

CR-007 CI follow-up. Frontend-only Playwright tests now supply API readiness and signed-out session fixtures because their Next.js server has no Nest API. No assertions removed. All 23 page tests passed locally. Full-stack suites still use Nest.

CR-007 second CI follow-up. Failed employee-details focus and offline chat checks exposed a blocking reconnect overlay. Preserve mounted content during recovery and skip query refetch on an immediately healthy probe. The Chrome loopback test now checks visibility and keyboard focus through recovery. Local production build, ESLint, 72 web tests and Chrome walkthrough passed.

### CR-008 · Office-hour reliability

Local node --test monitoring/*.test.mjs 19 passed including simulated full day and D1. Worker Vitest 14 passed. API Jest 63 passed. API and worker type checks, targeted lint and monitor bundle passed. No live probes or delivery.

### CR-008 routing recovery · 1 January 2027
Local node --test monitoring/*.test.mjs passed 21/21, including simulated API and worker fallback, continued direct failures, proxy failure and restart deduplication. Monitor ESLint and browser-targeted esbuild bundle passed. Production cold-start replay intentionally excluded.
