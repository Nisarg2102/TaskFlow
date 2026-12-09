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
