# TASKFLOW — MASTER INFRASTRUCTURE, HOSTING & PRODUCTION DEPLOYMENT SPECIFICATION

**Local implementation update** — See the [release runbook and test evidence](STAGE_16_RUNBOOK.md). Earlier gap descriptions and implementation pauses below describe the planning baseline. Hosting and external verification remain pending.

**Document purpose:** This is the master reference for Codex to understand, configure, test and deploy TaskFlow infrastructure.

**Deployment approach:** Cost-minimizing, independently deployable services, upgrade-ready architecture.

**Deployment status:** Infrastructure implementation and production verification must be completed against this specification. Do not assume that a planned configuration has already been deployed or tested.

---

# 1. FINALIZED INFRASTRUCTURE DECISIONS

The following is the selected initial hosting architecture.

| Component | Technology / Provider | Selected plan |
|---|---|---|
| Frontend | Next.js + TypeScript | Vercel Hobby |
| Backend API | NestJS + Node.js | Render Free Web Service |
| Background Worker | NestJS + Node.js | Separate Render Free Web Service |
| Main database | PostgreSQL | Neon Free |
| Chat storage | Existing isolated chat store | Preserve current configuration |
| Email delivery | Resend | Applicable account plan |
| External monitoring | Cloudflare Workers, Cron Triggers, D1 and Resend | Free tiers |
| Source control | GitHub | Existing repository |
| Package manager | pnpm | Existing monorepo configuration |
| ORM | Prisma | Existing implementation |

## Important hosting eligibility condition

The Vercel Hobby plan is restricted to personal, non-commercial use.

TaskFlow is intended for client/business usage. Therefore, verify the applicable Vercel plan and commercial-use eligibility before production deployment.

Do not deploy a commercial client application on Vercel Hobby without confirming that the usage is permitted.

For Render and Neon, the selected Free plans are intended as the initial cost-saving deployment configuration. They do not provide guaranteed production-grade availability.

The application architecture must remain upgrade-ready.

---

# 2. HIGH-LEVEL SYSTEM ARCHITECTURE

The application must maintain three independently deployable application components:

1. Frontend
2. Backend API
3. Background Worker

The API and worker are separate processes and separate Render services.

They share the main PostgreSQL database but must use separate database credentials.

The existing isolated chat store must remain separate.

## Architecture diagram

```text
                         USERS
                           |
                           |
                    HTTPS / Browser
                           |
                           v
                 VERCEL - FRONTEND
                    Next.js + TS
                           |
                           |
                    Existing API Proxy
                           |
                           v
                 RENDER - API SERVICE
                    NestJS / Node.js
                    Free Web Service
                           |
                  -------------------
                  |                 |
                  v                 v
             MAIN DATABASE     CHAT STORE
                NEON           Existing isolated
             PostgreSQL        chat storage
                  |
                  |
             Database-backed
              job records
                  |
                  v
             RENDER - WORKER
              NestJS / Node.js
              Free Web Service
                  |
          ---------------------
          |         |         |
          v         v         v
        Email    Reminders  Cleanup
        Jobs     Deadlines  Jobs

                  |
                  v
                RESEND
             Email Provider
```

External uptime monitoring independently checks the API and worker health endpoints during the seasonal windows in §10.

## Architecture rules

- Frontend must never connect directly to PostgreSQL.
- Backend API owns business operations.
- Worker owns background processing.
- API and worker must not depend on each other's HTTP availability for normal operation.
- Database-backed jobs must survive worker restarts.
- Chat messaging must not depend on the worker being online.
- No unnecessary third Render service should be introduced.
- No Redis or new generic queue should be introduced without a demonstrated requirement.

---

# 3. EXISTING REPOSITORY STRUCTURE

The current repository is a pnpm monorepo.

Expected structure:

```text
TaskFlow/
│
├── apps/
│   ├── web/
│   │   └── Next.js frontend
│   │
│   ├── api/
│   │   └── NestJS backend API
│   │
│   └── worker/
│       └── NestJS background processor
│
├── packages/
│   ├── database/
│   ├── contracts/
│   ├── config/
│   └── utils/
│
├── pnpm-workspace.yaml
├── package.json
├── pnpm-lock.yaml
└── .env.example
```

Codex must inspect the actual repository before making assumptions about package names, scripts or paths.

The existing architecture should be preserved.

Do not rebuild the monorepo or introduce another application structure.

---

# 4. FRONTEND HOSTING — VERCEL

**Application:** `apps/web`

**Framework:** Next.js + TypeScript

**Hosting:** Vercel Hobby

## Responsibilities

- Serve the TaskFlow user interface.
- Render server-side pages.
- Handle static generation and client-side interactions.
- Handle the existing frontend authentication experience.
- Communicate with the backend through existing API proxy routes.
- Display task information, dashboards, notifications and chat.

## Deployment configuration

- Connect the existing GitHub repository.
- Configure the monorepo root directory according to the actual Vercel project configuration.
- Deploy production from `main`.
- Use the existing build scripts.
- Configure production environment variables.
- Configure the backend API origin.
- Enable HTTPS.
- Verify the production domain.

## Existing API proxy architecture

Preserve the existing proxy routes, including:

- `/api/v1/[...path]`
- `/api/v1/tasks`
- `/api/v1/tasks/my`

Do not replace the current API proxy design with a different architecture without a demonstrated reason.

## Frontend security requirements

- No database credentials in frontend environment variables.
- No Google Client Secret in frontend code.
- No session secrets exposed to the browser.
- No direct database connections.
- Preserve existing authentication and authorization logic.
- Preserve secure cookie handling.

---

# 5. BACKEND API HOSTING — RENDER FREE

**Render service name:** `taskflow-api`

**Service type:** Web Service

**Plan:** Free

**Application:** `apps/api`

**Runtime:** Node.js

## Responsibilities

The API handles:

- Authentication.
- Login and logout.
- Registration.
- Account approval.
- Password reset.
- Google account linking.
- Google login.
- Role and permission checks.
- Task creation and assignment.
- Task editing and status changes.
- Task history.
- Dashboard data.
- User management.
- In-app notifications.
- Chat messaging and retrieval.
- All existing business APIs.

The API must remain independently deployable from the worker.

## Render service configuration

| Setting | Configuration |
|---|---|
| Service name | `taskflow-api` |
| Service type | Web Service |
| Runtime | Node.js |
| Plan | Free |
| Host | `0.0.0.0` |
| Port | Render-provided `PORT` |
| Health check | `/api/v1/health/ready` |
| Repository | Existing GitHub repository |
| Production branch | `main` |
| Root directory | Repository root, subject to monorepo configuration |

## Existing API health endpoints

Reuse the existing endpoints:

- `/api/v1/health/live`
- `/api/v1/health/ready`

Do not create duplicate health endpoints.

The readiness endpoint must verify that the API can safely serve requests, including required database dependencies.

The liveness endpoint must remain lightweight.

---

# 6. BACKGROUND WORKER HOSTING — SEPARATE RENDER FREE SERVICE

**Render service name:** `taskflow-processor`

**Service type:** Web Service

**Plan:** Free

**Application:** `apps/worker`

**Runtime:** Node.js

## Responsibilities

The worker handles:

1. Email outbox processing.
2. OTP email delivery.
3. Email retry processing.
4. Expired email lease recovery.
5. Personal task reminders.
6. Task deadline processing.
7. Overdue task notifications.
8. Temporary chat cleanup.
9. Deleted employee chat cleanup.
10. Expired session cleanup.
11. Other existing scheduled database cleanup jobs.

The worker must run independently of the API.

## Important existing bootstrap issue

The existing worker starts using:

`NestFactory.createApplicationContext(WorkerModule)`

This does not create an HTTP listener.

Render Web Services require an HTTP server that listens on the port supplied through `PORT`.

Modify the worker bootstrap to create a minimal HTTP-enabled NestJS application.

Preserve the existing job-processing architecture.

Do not replace existing processors.

## Required worker health endpoints

Create:

- `/health/live`
- `/health/ready`

### Liveness endpoint

Must:
- Confirm that the worker process is running.
- Return a lightweight response.
- Avoid expensive database operations.

### Readiness endpoint

Must:
- Confirm successful worker initialization.
- Check required database connectivity.
- Confirm that essential processing dependencies are available.
- Return an appropriate unsuccessful status if the worker cannot safely process jobs.

Do not expose sensitive worker functionality through HTTP.

Never create public endpoints to:
- Send arbitrary emails.
- Read OTP values.
- Execute arbitrary jobs.
- Access queue records.
- Manually trigger cleanup.
- Modify tasks.
- Retrieve employee information.

## Worker shutdown

Implement graceful shutdown.

When Render stops or restarts the worker:

- Stop accepting new job claims.
- Allow active jobs to finish within the available shutdown period.
- Release or allow recovery of incomplete leases safely.
- Close database connections.
- Avoid losing persisted jobs.
- Recover expired leases after restart.

---

# 7. MAIN DATABASE — NEON POSTGRESQL

**Provider:** Neon

**Plan:** Free

The main TaskFlow database is PostgreSQL.

The API and worker share this database.

However, they must use separate database credentials and permissions.

## Database access

Use the existing database roles:

- `app_api`
- `app_worker`

Verify their actual permissions before deployment.

Requirements:

- API uses the API database role.
- Worker uses the worker database role.
- Runtime applications must not use database owner credentials.
- Migration execution must use a separately authorized migration connection.
- Never expose database URLs to the frontend.

## Prisma

Preserve the existing Prisma schema:

`packages/database/prisma/schema.prisma`

Do not recreate the schema.

Do not modify existing migrations that have already been applied.

Use additive forward-only migrations for approved schema changes.

## Connection configuration

Use the appropriate Neon connection strings:

- Pooled connection URL for normal application traffic where appropriate.
- Direct connection URL for migrations when required by Prisma and Neon.

Verify connection pool limits and database connection behaviour for both services.

## Existing database-backed job infrastructure

Preserve existing tables, including:

- `email_outbox`
- `email_delivery_attempts`
- `otp_challenges`
- `notifications`
- `notification_event_receipts`
- `notification_effect_tasks`
- `personal_task_reminders`
- `deadline_jobs`
- `synchronization_revisions`
- `idempotency_records`
- `rate_limit_counters`
- `sessions`
- `email_change_requests`

Preserve existing atomic claiming, leases, retry and recovery logic.

Existing database functions include:

- `claim_email_outbox_events`
- `renew_email_outbox_lease`
- `reserve_email_delivery_attempt`
- `finalize_email_outbox_accepted`
- `finalize_email_outbox_retry_or_fail`
- `cancel_email_outbox_event`
- `recover_expired_email_leases`
- `dispatch_due_reminders`
- `dispatch_due_deadlines`

Do not introduce Redis or another queue system.

## Database backup and recovery

**DR-NEON-02 · Owner decision** — Use Neon Free for business recovery. Exclude independent recovery journals from the current architecture and future upgrade requirements. This supersedes DR-NEON-01 only on journal scope. The 30-day business backup target remains deferred until upgrade. Preserve existing data and safeguards. Production code still requires a durable journal for some operations and may return HTTP 503. Reconcile and test those operations before release.

[Neon Free instant restore](https://neon.com/docs/introduction/plans) provides up to six hours of history, limited to 1 GB of changes per project. Heavy writes can shorten that window. Data outside the available history may be unrecoverable. There is no independent copy if the project becomes unavailable.

The one-hour recovery point and four-hour recovery time remain unverified objectives. Keep chat out of business recovery. Do not bypass runtime safety checks. Follow the [interim recovery runbook](BACKUP_AND_DISASTER_RECOVERY.md) before reopening traffic.

**At upgrade** reinstate 30-day encrypted backup retention. Verify the selected plan, reconcile restored state and run a timed recovery drill. A plan change alone does not establish compliance.

---

# 8. CHAT FEATURE — PRESERVE EXISTING ARCHITECTURE

Chat is an existing TaskFlow feature.

Do not create a third Render service for chat.

Do not redesign the chat architecture just for deployment.

## Chat responsibilities

The existing API handles:

- Sending messages.
- Retrieving messages.
- Authentication and authorization.
- Chat-related business rules.
- Existing chat access permissions.

The existing isolated chat store remains responsible for chat storage.

The worker handles:

- Temporary chat cleanup.
- Deleted employee chat cleanup.
- Immediate chat purge on employee deletion where already implemented.

## Chat deployment requirements

1. Preserve the existing isolated chat store.
2. Preserve its existing connection configuration.
3. Preserve chat privacy and retention rules.
4. Keep normal chat messaging independent of worker availability.
5. Keep cleanup processing in the worker.
6. Ensure cleanup resumes after worker restarts.
7. Do not move chat data into the main database without approval.
8. Do not modify existing chat permissions or business rules.

## Chat transport verification

Inspect whether the existing chat uses:

- WebSockets.
- HTTP polling.
- Another communication mechanism.

Document its behaviour on Render Free.

Test:
- API sleep and wake-up.
- API restart.
- Client reconnection.
- Message retrieval after reconnection.
- Worker downtime.
- Isolated chat store downtime.

If the existing real-time connection requires changes for deployment, explain the issue and propose the smallest safe solution.

Do not introduce a new transport mechanism without approval.

---

# 9. BACKGROUND PROCESSING AND JOB RELIABILITY

The worker must continue using the existing database-backed job architecture.

Existing processing intervals identified in the repository include:

| Processing responsibility | Existing interval |
|---|---:|
| Email outbox polling | 1 second |
| Personal reminders | 1 second |
| Task deadlines | 1 second |
| Temporary chat cleanup | 60 seconds |
| Deleted employee chat cleanup | 60 seconds |

Preserve these intervals unless there is a demonstrated reason to change them.

## Reliability requirements

The worker must:

- Recover after unexpected restarts.
- Process pending jobs after waking up.
- Recover expired email leases.
- Avoid duplicate processing.
- Respect idempotency.
- Preserve retry history.
- Avoid losing jobs when API is offline.
- Avoid losing jobs when worker is offline.
- Log processing failures.
- Use existing bounded batch-processing mechanisms.

The database is the durable source of pending job records.

Do not rely only on in-memory queues.

## OTP email priority

OTP delivery is important for login and account operations.

Inspect the existing email outbox.

The current implementation shares the email outbox between OTP and normal emails.

Implement or finalize priority-aware OTP processing using the existing infrastructure.

Requirements:

- OTP messages should not unnecessarily wait behind ordinary email backlogs.
- Validate the associated OTP challenge before delivery.
- Cancel expired, consumed, superseded or invalidated OTP delivery jobs.
- Preserve existing retry and idempotency mechanisms.
- Do not create a separate OTP queue.

[Final delivery specification](MONITORING_AND_IMMEDIATE_EMAIL.md) §§5–9 requires immediate API dispatch of all newly committed outgoing email through the shared outbox. The worker remains the recovery and retry processor. Existing in-app notifications stay transactional.

# 10. RENDER FREE SERVICE SLEEP AND MONITORING STRATEGY

The [Independent monitoring specification](INDEPENDENT_MONITORING.md) governs monitoring and acceptance. Run the monitor separately from both Render processes, the frontend and Neon. Use Cloudflare Workers Free, one Cron Trigger, dedicated D1 Free storage and Resend Free for administrator-only alert delivery. Retain monitoring history for 30 days and automatically remove older history. Keep the recipient private and the API key in Worker secrets. No changes to TaskFlow mail processing.

Probe API /api/v1/health/live and /api/v1/health/ready plus worker /health/live and /health/ready independently every five minutes during the active window. CR-008 supersedes both seasonal windows. Monday–Saturday IST, probe both services every five minutes from 08:15 through 20:30 inclusive. Office target 08:30–20:30. Sunday closed for monitoring. User access remains unrestricted by time. Never gate access by time. Health checks do not process jobs. Verify worker readiness before 09:00 IST deadline processing. Expect possible cold starts and delayed retry after sleep.

Set MONITORING_SEASON to normal or peak. Use a 30-second timeout per health request, a 10-second retry delay and a 90-second cold-start grace period. Switch seasons manually. Confirm downtime after two consecutive failed cycles per service and recovery after one successful cycle. Suppress duplicate downtime alerts throughout each continuous outage. Outside the selected window skip health requests and downtime alerts. Retry transient failures, allow for cold starts and require two consecutive confirmed failures per service. Send one initial downtime message, one follow-up each at 15 and 30 minutes if still down and one on recovery. Persist state and deduplication in D1. Record failed deliveries for retry and report monitor errors. Verify the real Render worker hostname and sender before activation. Live receipt and deployment evidence remain pending.

# 11. MONTHLY RENDER FREE USAGE CALCULATION

Allowing 15 idle minutes after closing, 27 working days use an estimated 675 combined hours, leaving 75 of 750 before other traffic or services. See [capacity](DELIVERY_READINESS.md).

# 12. EMAIL DELIVERY — RESEND

**Provider:** Resend

The existing email provider integration must be preserved.

API and worker share the sender and lease protocol. Track provider acceptance separately from recipient-server delivery.

Configure:

- Resend API key.
- Verified sender domain.
- Sender email address.
- Production email configuration.
- Appropriate retry and error handling.

Requirements:

- Do not expose Resend API credentials to the frontend.
- Do not log sensitive email contents.
- Preserve existing delivery attempt history.
- Preserve idempotency.
- Handle provider outages safely.
- Verify sender-domain DNS records.
- Test actual delivery using production-like configuration.

Do not claim exactly-once external email delivery. Use the existing idempotency and reconciliation mechanisms to reduce duplicate delivery risk.

---

# 13. GOOGLE OAUTH — AUTH-004

Google account linking is implemented.

Existing functionality includes:

- Google linking for Admin.
- Google linking for HOD (Head).
- Google linking for HOD.
- Google linking for Member.
- Local password verification before linking.
- Explicit linking confirmation.
- Preservation of existing password and account identity.
- Duplicate linking prevention.
- Security notification and email.

Isolated positive and negative browser tests have passed.

Live Google linking has been tested with one email account. Do not assume all four roles have passed live testing unless evidence is available.

## Production Google OAuth configuration

Use the existing Google OAuth implementation.

Before production deployment:

1. Inspect the actual OAuth callback route.
2. Identify the exact production redirect URI.
3. Identify the authorized JavaScript origin if required.
4. Configure the Google Cloud OAuth client.
5. Configure the production OAuth environment variables in Render.
6. Configure the final frontend domain.
7. Verify consent screen and required scopes.
8. Verify the production OAuth application configuration and publishing requirements.

Do not invent redirect paths.

The exact callback URL must come from the current implementation.

## Security requirements

- Google Client Secret stays on the backend.
- Never commit OAuth credentials.
- Preserve OAuth state validation.
- Preserve account identity matching.
- Preserve duplicate linking prevention.
- Preserve the original password login.
- Preserve existing account IDs and roles.

## Live verification

Complete live tests for all four roles when the required test accounts are available.

For each role:
- Link Google.
- Complete interactive consent.
- Verify successful linking.
- Log out.
- Log in through Google.
- Log out.
- Log in using the existing password.
- Verify that the same TaskFlow account and role are retained.

Also test duplicate Google identity linking and cancelled consent.

---

# 14. ENVIRONMENT VARIABLES AND SECRET MANAGEMENT

Inspect the actual codebase before finalizing variable names.

Reuse existing environment variable names.

Do not invent replacements unnecessarily.

## API service variables

For immediate delivery also configure server-only EMAIL_PROVIDER, RESEND_API_KEY and RESEND_FROM_EMAIL as specified in the delivery review.

Expected configuration categories:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Production |
| `HOST` | `0.0.0.0` |
| `PORT` | Render-provided port |
| `APP_ORIGIN` | Production frontend origin |
| `DATABASE_URL` | API database connection |
| `CHAT_DATABASE_URL` | Isolated chat connection |
| `SESSION_SECRET` | Session security |
| `OUTBOX_ENCRYPTION_KEY` | Outbox encryption |
| `COOKIE_SECURE` | `true` |
| Google OAuth configuration | Existing OAuth credentials |
| HIBP configuration | Existing password breach-check configuration |
| `LOG_LEVEL` | Production logging |

## Worker service variables

Expected configuration categories:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Production |
| `HOST` | `0.0.0.0` |
| `PORT` | Render-provided port |
| `DATABASE_URL` | Worker database connection |
| `CHAT_DATABASE_URL` | Isolated chat connection |
| `OUTBOX_ENCRYPTION_KEY` | Outbox encryption |
| `WORKER_ID` | Unique worker identity |
| `WORKER_POLL_INTERVAL_MS` | `1000` |
| `WORKER_BATCH_SIZE` | `20` |
| `WORKER_CONCURRENCY` | `5` |
| `EMAIL_PROVIDER` | `resend` |
| `RESEND_API_KEY` | Resend credential |
| `RESEND_FROM_EMAIL` | Verified sender |
| `REMINDER_RECOVERY_PAUSED` | `0` |
| `DEADLINE_RECOVERY_PAUSED` | `0` |

These are expected configuration categories and values, not permission to invent variable names.

Verify every variable against the actual repository.

Update `.env.example` using safe placeholder values only.

## Secret handling

Never:
- Commit credentials.
- Print secrets in logs.
- Put secrets in frontend variables.
- Hardcode production database URLs.
- Expose encryption keys.
- Share production OAuth secrets in source code.

Keep development, staging and production secrets separate.

---

# 15. BUILD AND START COMMANDS

The repository uses pnpm.

Inspect the actual package scripts before finalizing Render commands.

The following are proposed commands based on the existing repository structure.

## API

Build:

`pnpm install --frozen-lockfile && pnpm --filter "@tasky/api..." run build`

Start:

`pnpm --filter @tasky/api start`

## Worker

Build:

`pnpm install --frozen-lockfile && pnpm --filter "@tasky/worker..." run build`

Start:

`pnpm --filter @tasky/worker start`

Verify:
- Actual workspace package names.
- Actual build scripts.
- Actual production start scripts.
- Node version compatibility.
- pnpm version compatibility.

Do not change package names simply to match these examples.

Both Render services use the same GitHub repository but separate build and start commands.

---

# 16. DATABASE MIGRATION AND DEPLOYMENT SAFETY

Production database migrations must be controlled.

Do not allow the API and worker to independently execute migrations every time they start.

Requirements:

1. Run migrations through one controlled deployment/release step.
2. Use the appropriate direct database connection where required.
3. Prevent simultaneous migration execution.
4. Preserve existing applied migrations.
5. Use additive forward-only SQL migrations.
6. Inspect generated migration SQL before execution.
7. Do not drop or recreate production tables.
8. Do not alter existing database permissions without approval.
9. Do not make destructive data changes without explicit approval.

Any migration that deletes, transforms or potentially invalidates existing data must be explained before execution.

---

# 17. GITHUB BRANCH AND DEPLOYMENT STRATEGY

The repository has two primary branches.

## `Master` — Development

All development work must be pushed to `Master`.

Examples:
- New features.
- Bug fixes.
- Infrastructure implementation.
- Deployment changes.
- Testing and fixes.
- Documentation.

## `main` — Production

`main` is the production branch.

Only tested and approved changes should be merged from `Master` into `main`.

## Deployment rules

| Service | Production branch |
|---|---|
| Vercel frontend | `main` |
| Render API | `main` |
| Render worker | `main` |

Never push untested development code directly to `main`.

Do not automatically merge branches.

Do not deploy production without approval.

Recommended:
- Protect `main`.
- Require successful checks before merging.
- Keep production and staging secrets separate.
- Use a staging deployment for infrastructure testing when practical.

---

# 18. MISSING DATABASE CLEANUP SCHEDULING

The repository analysis identified existing cleanup functions that are not currently scheduled by the worker:

- `cleanup_expired_sessions`
- `cleanup_terminal_email_events`
- `cleanup_terminal_otp_challenges`
- `cleanup_expired_idempotency`
- `cleanup_expired_rate_limits`

Inspect their existing definitions and retention requirements.

Implement a controlled cleanup scheduler.

Requirements:
- Bounded batches.
- No unbounded database cleanup.
- No overlapping executions.
- Appropriate scheduling intervals.
- Safe recovery after worker restarts.
- Structured logs.
- Preserve existing retention policies.

Do not schedule all cleanup functions every second.

Do not invent new retention periods.

---

# 19. SECURITY AND PRODUCTION CONFIGURATION

Before production launch, verify:

## Authentication and sessions
- HTTPS enforced.
- Secure session cookies.
- Appropriate HttpOnly and SameSite settings.
- Correct session expiration.
- Session invalidation works.
- Password login remains available.
- Google login remains available after linking.

## API security
- Correct CORS allowlist.
- Correct frontend origin.
- Input validation.
- Existing rate limits.
- Correct role-based access control.
- No public worker job execution endpoints.

## Database security
- Separate runtime database roles.
- No owner credentials in application runtime.
- Encrypted connections where supported.
- No database credentials in logs.

## Application secrets
- Environment-based configuration.
- No committed secrets.
- Production secrets separated from development.

## Monitoring
- API health monitoring.
- Worker health monitoring.
- Database connection monitoring.
- Email failure monitoring.
- Error logging.
- Resource and monthly usage monitoring.

---

# 20. TESTING BEFORE PRODUCTION DEPLOYMENT

Do not consider deployment complete merely because the services show a successful deployment status.

Perform the following tests.

## A. Frontend tests

- Frontend loads over HTTPS.
- Frontend connects to the API.
- Login works.
- Registration works.
- Dashboard loads.
- Task operations work.
- Chat loads and sends messages.
- Logout works.
- Protected routes remain protected.

## B. API tests

- API startup.
- API liveness.
- API readiness.
- Database connectivity.
- Authentication.
- Google OAuth callbacks.
- Session persistence.
- Role permissions.
- Task creation.
- Task assignment.
- Task status updates.
- Task history.
- Notification creation.
- Chat APIs.

## C. Worker tests

- Worker starts with HTTP listener.
- Worker liveness works.
- Worker readiness works.
- Database connectivity works.
- Email processing works.
- OTP processing works.
- Email retries work.
- Reminder processing works.
- Deadline processing works.
- Chat cleanup works.
- Database cleanup works.
- Graceful shutdown works.

## D. Failure and recovery tests

Simulate:

1. API online, worker offline.
2. Worker online, API offline.
3. Worker restart with pending jobs.
4. Database temporarily unavailable.
5. Email provider temporarily unavailable.
6. Expired email lease.
7. API sleep and wake-up.
8. Worker sleep and wake-up.
9. Monitoring failure.
10. Chat reconnection after API restart.

Verify that persisted jobs are recovered safely.

## E. Real-world feature verification

- Login with password.
- Login with Google.
- Google linking.
- Task assignment across roles.
- Notifications.
- Email delivery.
- Reminders.
- Deadline notifications.
- Chat sending and retrieval.
- Account deletion and chat cleanup.

---

# 21. PRODUCTION DEPLOYMENT SEQUENCE

Follow this order.

## Phase 1 — Repository inspection

Inspect:
- Existing monorepo.
- Package scripts.
- Environment variable definitions.
- API health endpoints.
- Worker bootstrap.
- Prisma schema and migrations.
- Database roles.
- Chat storage.
- Google OAuth implementation.
- Email provider integration.
- Existing cleanup jobs.

Produce a compatibility report.

## Phase 2 — Infrastructure preparation

Prepare:
- Vercel project.
- Render API service.
- Render worker service.
- Neon database.
- Separate database credentials.
- Resend configuration.
- External monitoring.
- Google OAuth configuration.

## Phase 3 — Infrastructure implementation

Implement only required changes.

Priority:
1. Worker HTTP bootstrap.
2. Worker health endpoints.
3. Graceful shutdown.
4. Worker recovery verification.
5. Missing cleanup scheduling.
6. OTP processing priority.
7. Deployment configuration.
8. Environment documentation.

Do not unnecessarily modify frontend or business logic.

## Phase 4 — Staging deployment

Deploy and test:
- Frontend.
- API.
- Worker.
- Main database.
- Chat store.
- Email provider.
- Google OAuth.

Perform end-to-end tests.

## Phase 5 — Production preparation

- Finalize domain.
- Verify hosting plan eligibility.
- Configure production OAuth URLs.
- Configure production secrets.
- Verify database migration.
- Verify the actual Neon Free restore window and rehearse isolated recovery under DR-NEON-01.
- Confirm monitoring.
- Verify production branch.

## Phase 6 — Production deployment

Only after approval:

1. Merge tested changes from `Master` into `main`.
2. Deploy frontend.
3. Deploy API.
4. Deploy worker.
5. Run approved database migrations once.
6. Verify health endpoints.
7. Verify login and core task workflows.
8. Verify email delivery.
9. Verify chat.
10. Verify monitoring.

---

# 22. UPGRADE STRATEGY

The architecture must support upgrading individual components independently.

## Initial hosting

| Component | Initial plan |
|---|---|
| Frontend | Vercel Hobby |
| API | Render Free |
| Worker | Render Free |
| Main database | Neon Free |
| Monitoring | Cloudflare Workers, Cron Triggers and D1 Free with Resend Free |
| Email | Resend applicable plan |

## Upgrade scenarios

### Scenario A — Worker delays

If background jobs are delayed because of sleeping or unreliable processing:

Upgrade only:

`taskflow-processor`

Keep the API on its existing plan if it performs adequately.

### Scenario B — API availability issues

If the API's availability or response performance becomes unacceptable:

Upgrade only:

`taskflow-api`

### Scenario C — Database limitations

If database capacity, compute, storage, connection limits or backup requirements become insufficient:

Upgrade Neon.

### Scenario D — Frontend plan restrictions

Vercel Hobby is selected. No automatic plan change is authorized. The provider’s commercial-use restriction remains a release constraint.

Do not redesign the application architecture just to upgrade hosting plans.

---

# 23. IMPLEMENTATION RESTRICTIONS

Codex must follow these rules:

1. Preserve the existing TaskFlow architecture.
2. Do not introduce unnecessary services.
3. Do not introduce Redis.
4. Do not replace PostgreSQL-backed sessions with JWT.
5. Do not modify task business rules.
6. Do not modify account approval or role permissions.
7. Do not modify chat business rules.
8. Do not move in-app notification creation out of existing business transactions.
9. Do not remove existing retry or recovery mechanisms.
10. Do not expose sensitive worker endpoints.
11. Do not commit secrets.
12. Do not execute migrations automatically from both services.
13. Do not modify previously applied migrations.
14. Do not delete existing production data.
15. Do not push directly to `main`.
16. Do not automatically deploy production.
17. Do not mark untested functionality as verified.
18. Do not claim uptime, backup or recovery guarantees that the selected hosting plans do not provide.

---

# 24. REQUIRED CODEX DELIVERABLES

Codex must create or update the following documentation where appropriate:

1. `docs/infrastructure/INFRASTRUCTURE_OVERVIEW.md`
2. `docs/infrastructure/DEPLOYMENT_GUIDE.md`
3. `docs/infrastructure/ENVIRONMENT_VARIABLES.md`
4. `docs/infrastructure/DATABASE_DEPLOYMENT.md`
5. `docs/infrastructure/WORKER_OPERATIONS.md`
6. `docs/infrastructure/MONITORING_AND_RECOVERY.md`
7. `docs/infrastructure/PRODUCTION_CHECKLIST.md`
8. `docs/infrastructure/ROLLBACK_GUIDE.md`
9. `render.yaml` if it accurately represents the two Render services and actual repository configuration.

These are suggested documentation paths. Inspect existing documentation and avoid unnecessary duplication.

Also provide:

- Exact Vercel configuration.
- Exact Render API configuration.
- Exact Render worker configuration.
- Exact database connection requirements.
- Exact OAuth redirect URLs.
- Exact environment variable names.
- Monitoring schedule.
- Deployment commands.
- Migration procedure.
- Testing results.
- Known limitations.
- Upgrade instructions.

---

# 25. FINAL INSTRUCTIONS TO CODEX

Treat this document as the master infrastructure reference for TaskFlow.

First, inspect the complete current repository and compare the existing implementation against this document.

Do not immediately start rewriting or modifying application code.

Return an implementation readiness report containing:

1. What is already implemented.
2. What needs modification.
3. What is missing.
4. Any conflicts between this document and the existing repository.
5. Exact environment variables.
6. Exact deployment commands.
7. Any unresolved hosting or provider limitations.
8. Any security concerns.
9. Any migration requirements.
10. A step-by-step implementation plan.

Then wait for approval before implementing significant changes.

After approval:

- Make only the required changes.
- Preserve existing functionality.
- Run relevant automated tests.
- Run deployment validation.
- Update documentation.
- Commit changes to `Master`.
- Do not merge into `main`.
- Do not deploy production without explicit approval.

**Final objective:** Deploy TaskFlow with separate frontend, API and worker services; preserve the existing database-backed job architecture and isolated chat store; configure Google OAuth and email delivery; minimize initial hosting costs; and ensure the system can be upgraded independently without architectural rework.
