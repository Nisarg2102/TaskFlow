# Development analysis changelog

08 December 2026 — Started CD-00 under the owner's supplied execution assignment. Preserved assignment; established initial document/requirement/conflict/decision/API/database/security/test/risk/backlog/status registers and read-only environment evidence. No source requirements overwritten. No implementation or runtime tests executed.

08 December 2026 — Continuation: verified all174 source hashes unchanged; completed SEC-DES-001 reading and remaining11 Task Document PNG inspections; inspected five business RTF sources, recorded incomplete profile source, traced OPS-03 authorization/purpose and setup dependencies. Runtime tests remain NOT_RUN. Full CD-00 remains IN_PROGRESS.

08 December 2026 — Further continuation: added7 conflicts (17 total interim),20 clause-level requirements and completed3 additional notification/query source reads (8 business sources in continuation). Updated checkpoint/status/handover with precise remaining scope.

- 08 December 2026: recorded fourteen further business text reviews plus full NFR review; added five conflicts and corrected premature exclusion of secure linking. Preserved all original source documents.

- 08 December 2026: finished original HLD/LLD/technology/project-structure text; inspected full project-structure v1.1 normalized diff; added business/NFR acceptance mappings and six concrete remaining analysis slices. No source original or application changes.

- 08 December 2026: inspected conceptual ERD and standalone history flow; recorded VIS-001 and schema amendment invariant cross-check. Updated current remaining-work list to avoid restarting completed readings.

- Added automated API operation and dictionary table source locators; four endpoint references require manual mapping. No runtime testing or implementation.

- Manually located four API registry entries previously missing exact method/path text matches; recorded unresolved wire-contract gaps.

## CD-01 completion — 09 December 2026

CD-01 foundation complete within the progressive verification amendment: Git/pnpm workspace, three application foundations, four shared packages, TypeScript/lint/format, local PostgreSQL 18 Compose and health/volume, environment validation foundation, Prisma 7.10.1 CLI/client and typed configuration, CI, and foundation test tooling. Successful evidence: frozen install; workspace build/typecheck/lint/format; 11 unit/foundation tests; 1 isolated PostgreSQL Testcontainers test; 2 Playwright tests including axe; and one-request k6 localhost smoke test. The k6 binary was built in a temporary directory and the server was bound only to 127.0.0.1; temporary server stopped. The one-request check is not performance certification. CI configuration has not been run remotely.

Prisma config references a future schema path; no schema, generated client or migrations exist. CD-03 reconciliation is a prerequisite before creating them. Current applications do not connect to the database, use placeholder UI and have no business endpoints. Environment checks cover NODE_ENV and a supplied DATABASE_URL, not future service-specific secrets. Full authorization, security, recovery, performance, accessibility and business acceptance are later gates. AUTH-004 remains open for affected work. The earlier automated permission rejection concerned a 0.0.0.0 binding; the executed smoke test used the expressly safer localhost binding. No production changes, commits or pushes.

## BATCH-01 transition and CD-02 starting slice

Owner approved BATCH-01 spanning relevant outstanding CD-00 verification and CD-01 through CD-04 without internal phase stops. AGENTS.md and IMPLEMENTATION_PLAN.md updated; no other batch scopes were supplied. CD-01 remains complete at foundation scope. On inspection CD-02 contracts were empty; implemented preliminary shared Zod schemas for API-DES-001 v1.1 §§14–19: UUID resource ID, decimal-string revision, date/timestamp, documented enums and success/error envelopes. These are not all shared contracts and not yet integrated into API/frontend. `pnpm test` passed 15 tests (4 new contract tests), typecheck/lint/build passed. Relevant source and exact semantics must be rechecked before integration; CD-02 remains in progress. CD-03 physical 25-table reconciliation and schema/migrations not started; CD-04 implementation not started. No database changes or business endpoints. AUTH-004 remains open. Next: finish CD-02 pagination/validation/identifier and other approved contracts and tests, reconcile database physical catalog before migrations, then CD-04 transactional infrastructure.


## BATCH-01 completion — 09 December 2026

Implemented `CD-02` shared contracts/utils/config (`10 + 12 + 26` tests), `CD-03` 25-table/25-enum Prisma schema + 4 SQL migrations + idempotent Argon2id system bootstrap seed + PostgreSQL 18 Testcontainers verification (`6` DB tests), `CD-04` NestJS backend core infrastructure (`OPS-01`, `OPS-02`, security guards, transactions, idempotency `DEC-008`, rate limiting, notifications, outbox, sync revisions, recovery journal, `12` Jest/Supertest tests + `3` DB infra tests), `CD-04` standalone email worker (`2` tests), and `CD-04` Next.js 16 + Tailwind v4 frontend foundation (`ApiClient`, `SessionProvider`, `SynchronizationProvider` polling `/api/v1/synchronization`, accessible UI primitives, `ConfirmationDialog`, `RoleNavigation`, `AppShell`, `@tanstack/react-table` v9 `DataTable`, `(public)`/`(protected)` layouts, `12` Vitest tests + `2` Playwright E2E/axe tests). Updated project registers (`DEC-008`, `DEC-009`, `DEVELOPMENT_STATUS.md`, `CURRENT_TASK.md`, `DATABASE_SCHEMA_REGISTER.md`, `API_CONTRACT_REGISTER.md`, `TEST_REGISTER.md`, `SECURITY_REGISTER.md`, `BLOCKERS.md`, `SESSION_HANDOVER.md`).


## BATCH-02 changelog — 09 December 2026

Implemented `CD-05` through `CD-09` across shared packages (`@tasky/config`, `@tasky/contracts`), backend (`AuthModule`, `OtpModule`, `RecoveryModule`, `RegistrationModule`, `ProfileModule`, `EmployeesModule`, `WorkflowsModule/EmailChangeCoordinator`), worker (`EmailTemplateRenderer` AES-256-GCM decryption + `ResendEmailProvider`), and frontend (`/login`, `/register`, `/forgot-password`, `/registration-status`, `/dashboard`, `/request-log`, `/profile`, `/employee-management`, `ReauthenticationDialog`, `ProtectedRouteShell`). Added policy specs, end-to-end PostgreSQL 18 + Supertest HTTP workflow suite, React Testing Library component tests, and Playwright Chromium WCAG 2.1 AA E2E tests.


## BATCH-03 changelog — 09 December 2026

Implemented `CD-10` through `CD-16` across `@tasky/contracts`, `apps/api` (`TasksModule`, `CompletionsModule`, `QueriesModule`, `CompletedCursorService`, `task-business.error.ts`), and `apps/web` (`tasks.api.ts`, `queries.api.ts`, `GenerateTaskForm`, `MyTasksView`, `TaskLogView`, `TaskDetailView`, `PrivateQueriesPanel`, updated `RoleNavigation` Admin `/generate-task` parity per `PRJ-STR-001 §25`, and routes `/generate-task`, `/my-tasks`, `/task-log`, `/tasks/[taskId]`). Fixed transactional uncommitted-read bugs in `TasksService.reassignTask` / `recoverTask` (`findTaskWithHistoryById(..., ctx.tx)`) and aligned frontend `acceptCompletion` / `rejectCompletion` schemas to `CompletionSubmissionItem`. Verified via `batch03-policies.spec.ts`, `batch03.test.tsx`, `tests/database/batch03-flows.test.ts` on PostgreSQL 18, and `tests/e2e/batch03-task-pages.spec.ts`.

### Added / Changed (BATCH-04 — CD-17..20, 09 December 2026)

Implemented `EMP-05..09`, `TASK-12`, `OPS-03`, `NOT-01..08`, and `SYNC-01` across `@tasky/contracts` (`employee.schema.ts`, `notification.schema.ts`, `batch04.test.ts`), `apps/api` (`EmployeePreviewTokenService`, `RoleChangeCoordinator`, `EmployeeDeletionCoordinator`, `TaskDeletionCoordinator`, `OperationsModule`, `NotificationCenterModule`, `SynchronizationFeatureModule`, non-extending `/api/v1/operations/` middleware exclusion, and `QueriesPolicy` export fix in `QueriesModule`), and `apps/web` (`SynchronizationProvider` domain + task query invalidation, `NotificationBell` live unread badge in `ProtectedRouteShell`, `NotificationsView` + `/notifications`, role-change & deletion preview/transfer/without-transfer UI in `EmployeeManagementView`, and unfinished task deletion in `TaskDetailView`). Verified via `batch04-policies.spec.ts`, `batch04.test.tsx`, `tests/database/batch04-flows.test.ts` on PostgreSQL 18, and `tests/e2e/batch04-pages.spec.ts`.

### Added / Changed (BATCH-05 — CD-21..23, 09 December 2026)

Implemented `DASH-01..13` and `WORK-01..02` across `@tasky/contracts` (`dashboard.schema.ts`, `workload.schema.ts`, `batch05.test.ts`), `apps/api` (`DashboardModule`, `WorkloadModule`, registered in `AppModule`), and `apps/web` (`dashboard.api.ts`, `RoleDashboardView`, updated `app/(protected)/dashboard/page.tsx`, `SynchronizationProvider` dashboard cache invalidation, and `globals.css` responsive container-query/containment tokens). Verified via `batch05-policies.spec.ts`, `batch05.test.tsx`, `tests/database/batch05-flows.test.ts` on PostgreSQL 18, and `tests/e2e/batch05-pages.spec.ts`.

### Added / Changed (BATCH-06 — CD-24..25, 09 December 2026)

Implemented security headers (`next.config.mjs` CSP/X-Frame-Options/Referrer-Policy/Permissions-Policy and API `request-id.middleware.ts`), fail-closed production guard in `RecoveryJournalCoordinator`, extended `log-redaction.ts`, security & DB role isolation tests (`batch06-security.spec.ts`, `batch06-security-and-perf.test.ts`, `batch06-security-headers.spec.ts`), `k6` load script (`tests/performance/batch06-load-mix.js`), and Stage 16-ready operational docs (`docs/operations/DEPLOYMENT_AND_INFRASTRUCTURE.md`, `BACKUP_AND_DISASTER_RECOVERY.md`, `scripts/ops/reconciliation-healthcheck.sql`).

## BATCH-07 local verification, 9 December 2026

Corrected browser workflow assertions, accessible notification count naming, mobile header wrapping, CI build order and the expired-session recovery diagnostic. Added a database regression for the complete diagnostic script. Added the client acceptance worksheet and updated the implementation, schema, API and test records.

### BATCH-07 Final Integration, Live External Config & SEC-REC-02 Completion — 09 December 2026

- Fixed runtime API proxy across Next.js builds via `apps/web/app/api/v1/[...path]/route.ts` (replacing static `rewrites()` in `apps/web/next.config.mjs`).
- Added concurrency-bounded managed polling and shutdown draining (`EmailOutboxProcessor.startPolling()`/`stopPolling()`) in `apps/worker/src/jobs/email-delivery/email-outbox.processor.ts` and `apps/worker/src/main.ts` with unit coverage (`email-outbox.processor.test.ts`), plus `--env-file-if-exists=../../.env` in `apps/api/package.json` and `apps/worker/package.json`.
- Added clean Google OAuth cancellation/error redirects (`/login?error=oauth_cancelled|oauth_failed`, `/dashboard?reauth=cancelled|failed`) and automatic `ReauthenticationDialog` prompting in `EmployeeManagementView` on `REAUTHENTICATION_REQUIRED`.
- Closed `SEC-REC-02`: integrated `RecoveryJournalCoordinator.executeProtectedOperation` (`SECURITY_STATE_CHANGE`) into `ProfileService.changeOwnPassword` (`PRO-03`) and `RecoveryService.resetPassword` (`REC-03`) with unit verification in `apps/api/test/batch06-security.spec.ts`.
- Validated live `.env` Google OAuth & Resend endpoints cleanly without exposing secrets, authored `tests/e2e/batch07-fullstack-integration.spec.ts`, and verified the entire workspace regression matrix (`88` Vitest + `28` API Jest + `22` PostgreSQL 18 Testcontainers + `14` Playwright Chromium E2E = `152` passing checks, `0` failed, `0` skipped).

### Added / Changed (Dashboard Analytics 8-Chart Visual Enhancement — 10 December 2026)

- Added `recharts@3.11.3` to `apps/web/package.json` (`pnpm-lock.yaml`).
- Extended `packages/contracts/src/dashboard/dashboard.schema.ts` and `apps/api/src/modules/dashboard/dashboard.service.ts` with optional backwards-compatible `statusPriorityDistribution` (`DASH-03`) and entity active breakdown fields (`DASH-13`) inside existing single-query handlers.
- Implemented 8 interactive, accessible, theme-consistent chart components and shared primitives under `apps/web/src/features/dashboard/charts/` (`chart-theme.ts`, `dashboard-chart-chrome.tsx`, `task-generation-trend-chart.tsx`, `active-task-donut-chart.tsx`, `task-priority-distribution-chart.tsx`, `entity-distribution-treemap.tsx`, `unfinished-task-age-chart.tsx`, `employee-workload-bubble-chart.tsx`, `task-status-priority-chart.tsx`, `employee-workload-ranking-chart.tsx`).
- Integrated all 8 visualizations into `apps/web/src/features/dashboard/role-dashboard-view.tsx` per CR-001 and role visibility rules (Admin, Head, HOD, Member), and updated `apps/web/src/features/tasks/task-log-view.tsx` to initialize URL drill-down query parameters (`entityName`, `status`, `priority`, `dateType`, `dateFrom`, `dateTo`).
- Expanded automated tests in `apps/api/test/batch05-policies.spec.ts`, `apps/web/src/features/batch05.test.tsx`, and `tests/database/batch05-flows.test.ts`, and verified visuals & WCAG 2.1 AA (`0` Axe violations) in Chromium.

### Added / Changed (Tab-Based Dashboard Layout Optimization — 10 December 2026)

- Reorganized `apps/web/src/features/dashboard/role-dashboard-view.tsx` into a compact Persistent Dashboard Section (header, action buttons, Entity/Priority/Date filters, 6 KPI summary cards) + accessible horizontal WAI-ARIA tablist (`Overview` default tab, `Analytics`, management-only `Workload`) with ArrowLeft/Right/Home/End keyboard navigation, filter preservation across tabs, tab-scoped query `enabled` gating, and a centered accessible modal for `Individual Workload Details` (`Escape` & backdrop dismissible).
- Updated `apps/web/src/components/layout/protected-route-shell.tsx` (`containerClassName` prop) and `apps/web/app/(protected)/dashboard/page.tsx` (`max-w-[1600px] py-3 sm:py-3.5`) to optimize horizontal and vertical desktop space cleanly for 3-column × 2-row Analytics without affecting other pages.
- Refined chart container sizing, chrome density, axis ticks (`interval={0}` on `TaskStatusPriorityChart`), non-truncating 2-line age legend tiles (`UnfinishedTaskAgeChart`), immediate Recharts geometry (`isAnimationActive={false}`), and bounded internal scrolling on `EmployeeWorkloadRankingChart` across `apps/web/src/features/dashboard/charts/*`.
- Recorded Section 12 data consistency findings (`Total Active Tasks` vs `Employee Workload Active Assignments` due to unassigned/filtered tasks & peer-HOD `WORK-01` isolation on backend, plus the previous `70` vs `60` test-fixture mismatch) and updated `EmployeeWorkloadBubbleChart` subtitle for clarity.
- Updated `apps/web/src/features/batch05.test.tsx` for tabbed navigation assertions (`Overview`, `Analytics`, `Workload`, keyboard switching, filter persistence, and `MEMBER` Workload tab exclusion).

## 11 December 2026 — CR-002 local verification

Clarified shared-query visibility and transfer confirmation, refreshed protected data at the first synchronization baseline and added regression coverage for changes made before polling starts. Added production-build browser verification, a four-role dashboard matrix, responsive workflow captures and a historical requirements crosswalk. See [test evidence](TEST_REGISTER.md) and [visual references](../../stitch_tasky/CURRENT_REQUIREMENTS.md).

## 12 December 2026 · Personal dashboard and Organization Tasks

Implemented DASH-20261212-01. Dashboard counts active tasks involving the current account once. The active Task Log shows status and priority totals across all filtered pages. Existing role permissions govern both views. No database migration. See [dashboard screenshots](demo-screenshots/) and [API changes](API_CONTRACT_REGISTER.md).

## AUTH-004 — 12 December 2026 · Approved amendment

Admin, HOD (Head), HOD and Member may link their own verified Google identity from My Profile → Account Security → Sign-in Methods. Preserve password login, account identity, approval, protections, history and tasks. No delegated linking, automatic email-based linking, unlinking or access elevation. Migration 20261212164000_auth004_google_link adds google_link_attempts, a unique nullable link_operation_id on google_identities and GOOGLE_ACCOUNT_LINKED. Both local databases passed all seven migration checksum checks and retained identical digests for the 25 original tables across their existing columns.

## Original profile password change — 12 December 2026

OTP first for local credential owners. Demo retains current-password verification. See API §62. No migration. API 51, contracts 42, web 60, worker 6 tests passed. Isolated batch02-flows PostgreSQL scenario passed, including rejected unverified change, incorrect OTP, replay, confirmation mismatch and final session revocation. Builds, web typecheck and scoped lint passed. Both local profile routes and API readiness returned 200, anonymous OTP returned 401. Original Resend worker started with owner permission. Provider accepted both queued security notices. No live password change or inbox receipt tested.

## 14 December 2026 · Admin navigation and API latency

Both Admin workflows passed four consecutive runs at the original limits. The final 50-request burst measured API p95 316.2 ms (limit 500 ms) and dashboard p95 316.9 ms (limit 1,000 ms), with no failed requests. Demo prebuild replaces on-demand webpack compilation. Notification counts use one snapshot and Admin/Member workloads skip unused assignee role joins. No permissions, schemas or limits changed. Admin browser pairs took 13.3, 13.6, 13.4 and 11.0 seconds. Used copies of tests/demo/dashboard.spec.ts and live-validation.spec.ts with isolated output paths and playwright.demo.config.ts timeouts. The initial combined run included pnpm test:database --maxWorkers=2 (35/35) and API Jest (51/51). Three more focused PostgreSQL benchmark runs passed alongside Chromium. Demo guards 5/5. No production capacity claim.

## 15 December 2026 · CR-003

Extended direct task transfers to Head and HOD. The existing dialog supports searching eligible employees and shows their roles. The candidate query and locked write use the shared transfer policy. The history constraint now accepts the approved role pairs and requires the actor's actual role. No new endpoint, reason, approval step or change to manager reassignment.

## CR-004 · 17 December 2026

Private, temporary employee chat added for all four active roles. Six endpoints, unread sidebar badge, grouped in-app notices, responsive UI and separate cleanup worker job. No changes to task permissions, query access, business retention or email events.


## CR-005 · Personal task reminders · 18 December 2026

Added private one-time task reminders for current eligible assignees, lifecycle cancellation, due delivery, My Tasks and Task Details controls and latest-five notification preview. No task status, transfer scope, task generation fields or chat retention changes.


## CR-005 · 18 December 2026

File inventory for this change, independent of other pending workspace edits

- packages/contracts/src/{index.ts,enums/index.ts,foundation.test.ts,reminders.ts,reminders.test.ts}
- packages/database/{src/database.types.ts,prisma/schema.prisma,prisma/migrations/20261218120000_cr005_personal_reminders/migration.sql}
- apps/api/src/{app.module.ts,modules/reminders/reminders.module.ts,modules/reminders/reminders.service.ts,modules/notifications/notifications.service.ts}
- apps/worker/src/{worker.module.ts,jobs/personal-reminders.ts,jobs/personal-reminders.test.ts}
- apps/web/src/features/tasks/{personal-reminder.tsx,my-tasks-view.tsx,task-detail-view.tsx,task-transfer.test.tsx}
- apps/web/src/features/notifications/{notification-bell.tsx,notifications-view.tsx}
- tests/database/{postgres.test.ts,restore-point.sh} and tests/e2e/{auth004.spec.ts,reminder-checks.ts,reminder-capacity.ts}
- Task Document/CR-005 Personal Task Reminders.md and CURRENT_REQUIREMENTS.md in Task Document, System Architecture(HLD), System Architecture(LLD), API Documentation, Security Architecture and Design, Non functional Requirements
- API Documentation/v1.1/{CR-005.openapi.json,ENDPOINT_REGISTRY.json}, Database design/README.md and docs/operations/BACKUP_AND_DISASTER_RECOVERY.md
- docs/development/{DOCUMENT_INDEX,REQUIREMENTS_MATRIX,CONFLICT_REGISTER,DECISION_LOG,IMPLEMENTATION_PLAN,DEVELOPMENT_STATUS,CURRENT_TASK,API_CONTRACT_REGISTER,DATABASE_SCHEMA_REGISTER,TEST_REGISTER,SECURITY_REGISTER,RISK_REGISTER,BLOCKERS,CHANGELOG,SESSION_HANDOVER}.md and docs/development/cr005/{head,hod,member2}.png


## Compact task creation acknowledgement · 18 December 2026

Replaced the nested Generate Task confirmation with one shared TaskCreatedBanner. Only the form acknowledgement, scoped CSS and browser tests changed in the application and test code. Existing authorization, identifiers, task mutations, notifications and routes are preserved.


## CR-006 v1.1 · 21 December 2026

Optional IST deadlines, current-assigner edits, read-only transfer, optional reassignment replacement, expired rejection, snapshot evidence, list filters and three in-app deadline events. Updated demo cleanup allowlist for reminders and deadlines. No cleanup executed.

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

## Stage 16 · Local infrastructure verification

Added service blueprint, worker probes, cleanup, PostgreSQL operation receipts, isolated remote chat configuration, immediate email safeguards and scheduled Cloudflare monitoring. [Runbook](../operations/STAGE_16_RUNBOOK.md)


### CR-007 · Application availability and automatic recovery

CR-007 local frontend readiness and reconnect handling, Google outage fallback, worker delay notice, monitoring escalations and Render Free forecast. No deployment or DNS changes.

### CR-008 · Office-hour reliability

Added office monitoring, conditional restart claims, usage warnings, closing report and worker backlog detection.
