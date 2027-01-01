# TaskFlow – Final Infrastructure & Deployment Specification

**Local implementation update** — See the [release runbook and test evidence](STAGE_16_RUNBOOK.md). Earlier gap descriptions and implementation pauses below describe the planning baseline. Hosting and external verification remain pending.

## 1. Project Architecture

TaskFlow will use a separate frontend, backend API, and background worker, with PostgreSQL as its primary database.

| Component | Technology | Hosting |
|---|---|---|
| Frontend | Next.js + TypeScript | Vercel Hobby |
| Backend API | NestJS + Node.js | Render Free Web Service |
| Background Worker | NestJS + Node.js | Render Free Web Service |
| Main Database | PostgreSQL + Prisma | Neon Free |
| Transactional Email | Resend | Resend Free tier, subject to limits |
| External Monitoring | Cloudflare Workers, Cron Triggers and D1 Free | Independent monitoring with Resend Free alerts |
| Source Control | GitHub | Master and main branches |

Use the existing pnpm monorepo and preserve the current application architecture.

Do not introduce Redis, a new generic queue, or an unnecessary database.

## 2. Production Domains

Use the following domain structure:

| Purpose | Production Domain |
|---|---|
| Existing company website | https://hsmehta.com |
| TaskFlow frontend | https://taskflow.hsmehta.com |
| Backend API | https://api.hsmehta.com |
| Resend sending domain | mail.hsmehta.com |
| TaskFlow sender address | support@mail.hsmehta.com |

Important:
- Do not replace or disrupt the existing company website.
- The frontend must use taskflow.hsmehta.com.
- The API must use api.hsmehta.com.
- The Resend sending domain is separate from the application domain.
- Verify domain ownership and DNS access before configuring production records.

### DNS Configuration

Configure the appropriate DNS records provided by each hosting provider.

1. Vercel: Configure taskflow.hsmehta.com.
2. Render: Configure api.hsmehta.com.
3. Resend: Configure mail.hsmehta.com.

Do not invent DNS record values. Obtain the exact records from the respective dashboards.

Configure HTTPS and verify SSL certificates for both frontend and API.

## 3. Vercel Frontend Configuration

Hosting plan: Vercel Hobby.

Requirements:
- Deploy the Next.js application.
- Configure taskflow.hsmehta.com as the production domain.
- Connect the GitHub repository.
- Use main as the production branch.
- Keep Master for development.
- Configure all required frontend environment variables.
- Preserve the existing Next.js API proxy architecture.

Existing frontend API routes:
- /api/v1/[...path]
- /api/v1/tasks
- /api/v1/tasks/my

These routes must continue forwarding requests to the NestJS backend.

Do not expose private backend secrets or database credentials in frontend variables.

Important plan restriction:
Vercel Hobby is the selected plan. Do not upgrade to a paid plan or incur charges without explicit approval. Because TaskFlow is intended for business use, verify that the applicable Vercel terms permit the intended usage before commercial production deployment. Report any restriction rather than silently changing plans.

## 4. Render Backend API

Deploy the NestJS API as a separate Render Web Service.

Configuration:
- Runtime: Node.js
- Host: 0.0.0.0
- Port: Use the PORT environment variable.
- Production domain: api.hsmehta.com
- Health endpoint: /api/v1/health/live
- Readiness endpoint: /api/v1/health/ready

Requirements:
- Preserve all existing API functionality.
- Keep the API independent of the background worker for normal application operations.
- Do not make ordinary task operations dependent on worker availability.
- Keep in-app notifications inside their originating database transactions.
- Preserve PostgreSQL-backed server-side sessions.
- Do not replace the existing authentication architecture with JWT.

## 5. Render Background Worker

Deploy the existing NestJS worker as a separate Render Web Service.

The current worker uses:

NestFactory.createApplicationContext(WorkerModule)

This does not expose an HTTP server.

Modify the bootstrap carefully to support a minimal HTTP server with:
- /health/live
- /health/ready

Continue running all existing background processors.

Do not duplicate business logic or introduce a second independent worker implementation.

The worker must handle:
- Email outbox recovery and retries.
- Personal task reminders.
- Daily task deadline notifications.
- Expired session cleanup.
- Terminal email and OTP cleanup.
- Idempotency record cleanup.
- Rate-limit record cleanup.
- Existing chat cleanup processes.

The worker must remain separate from the API.

## 6. Neon PostgreSQL Database

Use Neon Free for the primary PostgreSQL database.

**DR-NEON-02 · Owner decision** — Use Neon Free for business recovery. Exclude independent recovery journals from the current architecture and future upgrade requirements. This supersedes DR-NEON-01 only on journal scope. The 30-day business backup target remains deferred until upgrade. Preserve existing data and safeguards. Production code still requires a durable journal for some operations and may return HTTP 503. Reconcile and test those operations before release.

Requirements:
- Preserve the existing Prisma schema.
- Preserve existing tables, functions, relationships and constraints.
- Use a pooled connection URL for normal application traffic where appropriate.
- Use a direct connection URL for migrations where required by Prisma.
- Keep the isolated chat database connection separate.
- Do not merge the chat database into the main database without approval.

Database access:
- Prefer separate API and worker database roles.
- Avoid using database owner credentials for normal application operations.
- Never expose DATABASE_URL to the frontend.

Migrations:
- Run migrations in a controlled deployment step.
- Do not run migrations independently from both API and worker startup.
- Review migration SQL before production execution.
- Prefer additive, forward-compatible migrations.
- Do not execute destructive migrations without approval.

## 7. Resend Email Configuration

Provider: Resend.

Verified sending domain to configure:

mail.hsmehta.com

Sender address:

support@mail.hsmehta.com

All TaskFlow automated emails must use this sender address.

This includes:
- Registration email verification OTP.
- Password reset OTP.
- Email-change verification.
- Task assignment notifications.
- Task update notifications.
- Task completion and review notifications.
- Other existing application email notifications.

### Personal Email Support

Users may register using their own:
- Gmail accounts.
- Outlook accounts.
- Yahoo accounts.
- Other valid personal or business email providers.

Example:

Sender: support@mail.hsmehta.com  
Recipient: employee@gmail.com

Preserve existing email verification and routing. Registration and email-change challenges go to the pending address. Preserve existing security alerts to previous and new addresses. Ordinary account mail goes to the verified recipient. No new TaskFlow email events are authorized.

Do not require every employee to connect their personal email account to Resend.

### DNS Authentication

Configure the exact DNS records supplied by Resend:
- SPF
- DKIM
- DMARC

Verify the sending domain before production email delivery.

### Immediate Email Delivery Requirement

This is an important functional requirement.

All OTP emails and ordinary application email notifications must be initiated immediately through the API after their durable outbox records have been committed.

Required architecture:

1. API creates an email outbox record.
2. Database transaction commits.
3. API immediately attempts to claim and process the corresponding email job.
4. API sends the email using Resend.
5. Database records the delivery attempt and resulting status.
6. Worker independently recovers pending, failed and retryable jobs.

The API and worker must use the same atomic claim and lease mechanism.

Preserve:
- PostgreSQL-backed email outbox.
- FOR UPDATE SKIP LOCKED.
- UUID lease tokens.
- Existing lease renewal mechanism.
- Existing delivery attempt history.
- Existing retry policy.
- Resend idempotency keys.
- Existing OTP expiration and invalidation rules.

Do not bypass the durable outbox by sending emails directly without first recording the job.

Do not block the original business transaction while communicating with Resend.

Immediate means initiating delivery promptly, not guaranteeing instant inbox arrival. Handle provider delays, bounces and uncertain delivery outcomes safely.

If the API is sleeping and needs to wake up, delivery will only begin after it becomes available.

Do not log OTP values or other authentication secrets.

## 8. Background Processing Schedule

Preserve the existing polling intervals unless testing demonstrates a need to change them.

| Background process | Polling interval |
|---|---:|
| Email outbox recovery | 1 second |
| Personal reminders | 1 second |
| Task deadlines | 1 second |
| Temporary chat cleanup | 60 seconds |
| Deleted employee chat cleanup | 60 seconds |

Existing database-backed queue and recovery functions must remain intact.

The 9 AM deadline notification process must be ready before the deadline dispatch window.

Do not make health checks responsible for executing background jobs.

## 9. Monitoring Schedule

Use the [Independent monitoring specification](INDEPENDENT_MONITORING.md) as the controlling monitoring amendment. Cloudflare Workers Free checks both services using Cron Triggers. A dedicated D1 database stores state and 30 days of event history. Resend sends administrator-only alerts after two confirmed consecutive failures and on recovery. Deduplicate incidents, retry delivery failures and keep credentials and recipient out of source. The monitor has no TaskFlow runtime or Neon dependency.

Monitor both services independently. Use a 30-second timeout per health request, a 10-second retry delay and a 90-second cold-start grace period. Switch seasons manually. Confirm downtime after two consecutive failed cycles per service and recovery after one successful cycle. Suppress duplicate downtime alerts throughout each continuous outage.

CR-008 supersedes both seasonal windows. Monday–Saturday IST, probe both services every five minutes from 08:15 through 20:30 inclusive. Office target 08:30–20:30. Sunday closed for monitoring. User access remains unrestricted by time.

Timezone: Asia/Kolkata.

Monitor these endpoints:

API:
- /api/v1/health/live
- /api/v1/health/ready

Worker:
- /health/live
- /health/ready

Configure notifications for service downtime and recovery.

Do not assume that a successful health check proves background jobs are being processed. Add application-level monitoring for overdue jobs, email failures and deadline processing.

### Render Free Allowance Warning

Render's free instance-hour allowance is shared across eligible services.

Allowing 15 idle minutes after closing, 27 working days use an estimated 675 combined hours, leaving 75 of 750 before other traffic or services.

Do not silently enable paid services or incur overage charges. Report actual usage and any hosting restrictions.

Monitoring schedules are not application access restrictions.

TaskFlow must remain accessible to users 24/7.

## 10. Application Access Outside Office Hours

Normal office hours are 10 AM–7 PM IST.

Users may also work from home after office hours, including at night.

Requirements:
- Do not restrict login based on office hours.
- Do not restrict task viewing or task updates outside office hours.
- Keep the frontend accessible 24/7.
- Understand that Render Free services may sleep when idle.
- First API requests after sleep may experience cold starts.
- Background worker processing may be delayed while the worker sleeps.

The 8:15 AM monitoring schedule must help ensure services are awake before the 9 AM deadline processing requirement.

Do not claim guaranteed 24/7 uptime with the selected free hosting tiers.

## 11. Environment Variables

Use the existing environment-variable names wherever they already exist.

### API

Configure the appropriate production variables:

- NODE_ENV
- HOST
- PORT
- APP_ORIGIN
- DATABASE_URL
- CHAT_DATABASE_URL
- SESSION_SECRET
- OUTBOX_ENCRYPTION_KEY
- COOKIE_SECURE=true
- Google OAuth configuration
- HIBP configuration
- LOG_LEVEL
- RESEND_API_KEY
- RESEND_FROM_EMAIL

Suggested sender:

RESEND_FROM_EMAIL=support@mail.hsmehta.com

### Worker

Configure:

- NODE_ENV
- HOST
- PORT
- DATABASE_URL
- CHAT_DATABASE_URL
- OUTBOX_ENCRYPTION_KEY
- WORKER_ID
- WORKER_POLL_INTERVAL_MS=1000
- WORKER_BATCH_SIZE=20
- WORKER_CONCURRENCY=5
- EMAIL_PROVIDER=resend
- RESEND_API_KEY
- RESEND_FROM_EMAIL
- REMINDER_RECOVERY_PAUSED=0
- DEADLINE_RECOVERY_PAUSED=0

Do not create new environment variable names if equivalent existing variables already exist.

All production secrets must be configured through hosting-provider environment settings, not committed to GitHub.

## 12. Authentication, Cookies and CORS

Update production configuration for:

Frontend:
https://taskflow.hsmehta.com

Backend:
https://api.hsmehta.com

Requirements:
- Configure the exact allowed frontend origin.
- Preserve secure session-cookie behavior.
- Use HTTPS in production.
- Configure cookie domain and SameSite settings based on the actual cross-subdomain architecture.
- Verify credentials are handled correctly by the frontend proxy.
- Do not use wildcard CORS with credentials.
- Review Google OAuth authorized origins and callback URLs.
- Obtain the exact OAuth callback path from the existing implementation. Do not invent it.

## 13. Git and Deployment Strategy

Two branches exist:

Master = development
main = production

Workflow:

1. Make all development changes on Master.
2. Push development changes to Master.
3. Test the changes.
4. Review and approve the changes.
5. Merge Master into main.
6. Deploy production from main.

Deployment configuration:
- Vercel production branch: main.
- Render API production branch: main.
- Render worker production branch: main.

Never push directly to main as part of ordinary development.

Never automatically merge or deploy to production without approval.

## 14. Production Testing Checklist

Before declaring production deployment successful, test:

### Frontend
- TaskFlow loads at taskflow.hsmehta.com.
- Login and registration work.
- API proxy routes work.
- Session cookies work securely.

### Email
- Gmail OTP delivery.
- Outlook OTP delivery.
- Password-reset email delivery.
- Task assignment email delivery.
- Task notification email delivery.
- Resend delivery failures and retries.
- Worker recovery of pending outbox jobs.

### Background Worker
- Worker health endpoints.
- Personal reminders.
- 9 AM deadline notifications.
- Expired session cleanup.
- Email retry and recovery.
- Chat cleanup.

### Authentication
- Password login.
- Google linking and login.
- Existing account preservation.
- Role-based access.
- Session expiration and logout.

### Reliability
- API restart recovery.
- Worker restart recovery.
- Database connection recovery.
- Duplicate email prevention.
- Idempotent job processing.
- Recovery of expired leases.

Do not mark a test as passed without actual evidence.

## 15. Codex Execution Instructions

First inspect the existing repository and compare its implementation against this specification.

Prepare a gap report containing:
- Already implemented features.
- Missing implementation.
- Required code changes.
- Required environment variables.
- Required DNS configuration.
- Required hosting dashboard actions.
- Deployment risks and free-tier limitations.

Then implement the missing changes in small, reviewable steps on Master.

Important restrictions:
- Preserve existing business logic.
- Preserve existing database architecture.
- Preserve the isolated chat system.
- Do not introduce unnecessary dependencies.
- Do not remove existing features.
- Do not execute destructive database operations.
- Do not expose secrets.
- Do not upgrade hosting plans or incur paid charges without approval.
- Do not deploy to production without explicit approval.

After implementation, provide a deployment guide with exact dashboard steps and DNS records that must be configured manually.

The objective is to deploy the existing TaskFlow architecture reliably using the selected hosting services and minimize initial costs without pretending that free-tier services provide production-grade uptime.
