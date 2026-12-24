# CR-006 v1.1 · Local verification report

Implementation and local integration tested. Production release remains blocked. Approval source and section-by-section trace are in [Task deadlines](<../../../Task Document/CR-006 Task Deadlines.md>). No change to dashboard metrics, role hierarchy, Task Date, CR-005 reminder ownership or task lifecycle.

| Batch | Local result |
|---|---|
| 01 | Approved Option A replaces conditional transfer authority. CR006-A and CR006-B resolved. |
| 02 | Additive migration, Prisma, Zod, APIs, permissions, completion evidence and indexed in-app delivery implemented. No existing database migrated, cleared or reseeded. |
| 03 | Optional IST inputs, latest change, confirmation for removal, transfer disclosure, reassignment choice, rejection validation, filters, timeliness and task navigation implemented. |
| 04 | Browser, database, build, performance sampling and regression evidence below. Further production validation required. |

## Evidence

- pnpm lint and pnpm typecheck passed. Individual builds passed for contracts, database, API and worker. Next.js production webpack build passed.
- pnpm test passed 221 tests across API 56, worker 9, web 72, contracts 62, config 10 and utilities 12.
- pnpm test:database --maxWorkers=2 passed 37/37 on disposable PostgreSQL 18. Upgrade verified account credentials, tasks, assignment relationships, transfer history, queries, replies, notifications and submissions. Named restore point drill passed with 28 tables. This is not an independent reconciliation drill.
- Controlled SQL clock in Testcontainers verified advance, 09:00 IST, early morning cutoff, no retroactive advance, catch-up, concurrent dispatch, locked update, removal, exact submission equality, suspension and worker execution grant. EXPLAIN chose deadline_due_idx. No machine clock changed.
- TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test --workers=2 passed 26/26 against local production builds. Includes chat, personal reminders, simulated Google, security, protected routes, dashboard, task workflows and compact acknowledgement. The provider-configuration test logged one dispatch error on an unmigrated local connection. Its fixture now uses migrated disposable PostgreSQL. The two affected scenarios passed again without that warning. No provider delivery or live consent test requested.
- Targeted CR-006 Playwright reruns covered all four roles with separate Head, Admin, two HOD and two Member sessions. Creation with and without deadlines, addition, edit, removal, version race, no-op, forged fields, non-owner updates including Admin, read-only transfer, transfers without deadlines and with future and overdue deadlines, transfer back, reassignment rollback and retention, recipient deduplication, worker, bell, notification page, submission, expired rejection, acceptance, history, filters, successor authority and old session denial passed. A further run passed expiry during review with preserved instructions, on-time submission accepted after expiry, assigner-only late notification, and completed late filtering. Desktop and mobile width checks passed. Axe covered the HOD deadline fieldset.
- Earlier fixture issues were corrected. Legacy creation selects only IDs before the migration, the restore probe expects the new table and the browser test selects the actual deadline control. The client library emitted a pg concurrent query deprecation warning. No test failure was attributed to it.

## Local rollout and capacity follow-up

Both original and demo databases now have migration 20261219020000_cr006_deadlines. Preservation checks passed for 27 tables each. Both builds passed separate local 500-account, 100-session sustained read tests. See [measurements](../TEST_REGISTER.md#expanded-full-stack-and-capacity-evidence). This supersedes the earlier local migration and capacity limitations below. Production hosting and recovery gates remain open.

## Task list latency retest

This supersedes the 530 ms burst result below for the optimized build. The production Next.js build uses two fixed Pages API routes with streaming HTTP forwarding and keep-alive pools capped at 100 sockets per origin. POST creation on the shared tasks path still goes to NestJS. Session and authorization checks remain per request. TaskListBatch shares identical pending reads for 8 ms within one principal, session, role, view and validated query. The key expires before the read starts. No results are cached.

Run `CR006_LOAD=1 TASKFLOW_E2E_PRODUCTION=1 pnpm exec playwright test -g 'CR-006' --workers=1` with the disposable PostgreSQL fixture. Repeat with `--repeat-each=2`. Each burst alternates upcoming deadline reads on Task Log and My Tasks through the web origin across five sessions. The test now fails at p95 >= 500 ms or any invalid response. A 24-socket trial missed the target at 505 and 590 ms. The final configuration passed three times at 382.3, 452.3 and 400.0 ms with 100/100 valid responses each. This checks request latency, excluding UI rendering. Sustained 100-user capacity and production hosting remain unverified.

API and web builds passed, as did 58 API and 72 web tests, workspace lint and type checking. No schema, API contract or permission changes.

## Local measurements

One optimized run measured 75–92 ms from clicking Generate Task to receiving a deadline task, 33 ms for an API-only creation without a deadline and 59 ms for the deadline change including version lookup. These are different paths. My Tasks and Task Log each took 18 ms with nine fixture-wide SQL calls sampled during each request, down from eleven before avoiding unused actor joins. Delivery was observed 75 ms after expiry and the opened bell showed the alert at 151 ms. This sample falls within five seconds. Worker and test/API shared one process, so 858,177,536 bytes RSS and 286,935 µs CPU during that interval cannot be attributed to the worker alone.

The 50-request existing database benchmark passed with 186.5 ms API and 187.7 ms dashboard p95. In the CR006_LOAD=1 Playwright burst, 100 requests across five authenticated sessions all succeeded. End-to-end p95 improved from 573 to 530 ms, still above 500 ms. API logs for the last 100 successful task list GETs in each run showed p95 of 274 and 231 ms. This is not a sustained 100-user capacity result. Automatic approval review rejected streaming authenticated cookies to a downloaded k6 image. The actual load test uses only local Playwright contexts.

## Release gates

Keep dispatch paused after point-in-time restore pending independent cycle and receipt reconciliation. No hosted restore drill, standalone worker profiling, sustained 500-account/100-user test, exhaustive endpoint race matrix, every viewport and assistive technology combination or external hosting certification was performed. Simultaneous advance and day-of alerts cannot occur under the fixed IST rules. Existing local installations need the additive migration before starting the new API and worker. No hosting, DNS, SSL, email or production changes.

## Browser captures

[Generate desktop](generate-admin.png) · [Generate mobile](generate-member2.png) · [Admin](admin.png) · [Head](head.png) · [HOD A](hod.png) · [HOD B](peer.png) · [Member A](member2.png) · [Member B](member1.png) · [Transfer](transfer.png) · [Reassignment](reassignment.png) · [Rejection](rejection.png) · [My Tasks](my-tasks.png) · [Task Log](task-log.png) · [Bell](bell.png) · [Notifications](notifications.png)

## File inventory

- Created `apps/api/src/modules/tasks/deadline.ts`
- Updated `apps/api/src/modules/tasks/tasks.repository.ts`
- Updated `apps/api/src/modules/tasks/tasks.service.ts`
- Updated `apps/api/src/modules/tasks/task-transfer.controller.ts`
- Updated `apps/api/src/modules/tasks/task-transfer.service.ts`
- Updated `apps/api/src/modules/completions/completions.service.ts`
- Updated `apps/api/src/modules/notifications/notifications.service.ts`
- Created `apps/api/test/deadline.spec.ts`
- Created `apps/worker/src/jobs/task-deadlines.ts`
- Updated `apps/worker/src/worker.module.ts`
- Updated `apps/web/src/features/notifications/notification-bell.tsx`
- Updated `apps/web/src/features/notifications/notifications-view.tsx`
- Created `apps/web/src/features/tasks/deadline.tsx`
- Updated `apps/web/src/features/tasks/generate-task-form.tsx`
- Updated `apps/web/src/features/tasks/my-tasks-view.tsx`
- Updated `apps/web/src/features/tasks/task-detail-view.tsx`
- Updated `apps/web/src/features/tasks/task-log-view.tsx`
- Updated `apps/web/src/features/tasks/task-helpers.ts`
- Updated `apps/web/src/features/tasks/tasks.api.ts`
- Updated `packages/contracts/src/tasks/task.schema.ts`
- Updated `packages/contracts/src/tasks/completed-task.schema.ts`
- Updated `packages/contracts/src/tasks/create-task.schema.ts`
- Updated `packages/contracts/src/completions/completion.schema.ts`
- Updated `packages/contracts/src/enums/index.ts`
- Updated `packages/contracts/src/foundation.test.ts`
- Updated `packages/database/src/database.types.ts`
- Updated `tests/database/postgres.test.ts`
- Updated `tests/database/cr002-upgrade.test.ts`
- Updated `tests/e2e/auth004.spec.ts`
- Created `tests/e2e/deadline-checks.ts`
- Updated `packages/database/prisma/schema.prisma`
- Created `packages/database/prisma/migrations/20261219020000_cr006_deadlines/migration.sql`
- Created `tests/e2e/deadline-load.ts`
- Updated `tests/e2e/batch07-fullstack-integration.spec.ts`
- Updated `tests/database/restore-point.sh`
- Updated `scripts/demo/clear.mjs`
- Created `Task Document/CR-006 Task Deadlines.md`
- Updated `Task Document/CURRENT_REQUIREMENTS.md`
- Updated `API Documentation/CURRENT_REQUIREMENTS.md`
- Updated `Database design/README.md`
- Updated `docs/development/DOCUMENT_INDEX.md`
- Updated `docs/development/REQUIREMENTS_MATRIX.md`
- Updated `docs/development/CONFLICT_REGISTER.md`
- Updated `docs/development/DECISION_LOG.md`
- Updated `docs/development/IMPLEMENTATION_PLAN.md`
- Updated `docs/development/DEVELOPMENT_STATUS.md`
- Updated `docs/development/CURRENT_TASK.md`
- Updated `docs/development/API_CONTRACT_REGISTER.md`
- Updated `docs/development/DATABASE_SCHEMA_REGISTER.md`
- Updated `docs/development/TEST_REGISTER.md`
- Updated `docs/development/SECURITY_REGISTER.md`
- Updated `docs/development/RISK_REGISTER.md`
- Updated `docs/development/BLOCKERS.md`
- Updated `docs/development/CHANGELOG.md`
- Updated `docs/development/SESSION_HANDOVER.md`
