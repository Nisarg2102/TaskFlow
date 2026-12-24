# TASKFLOW — FINAL MONITORING, DEADLINE & IMMEDIATE EMAIL DELIVERY SPECIFICATION

## 1. Hosting Architecture

Preserve the existing architecture:

- Frontend: Vercel
- Backend API: Render Free Web Service
- Background Worker: Separate Render Free Web Service
- Main Database: Neon PostgreSQL
- Email Provider: Resend
- External Monitoring: Free uptime-monitoring service
- Chat: Preserve the existing isolated chat architecture and database connection.
- Email and background jobs: Continue using the existing PostgreSQL-backed outbox and job-processing architecture.

Do not introduce Redis, a new generic queue, or an additional Render service.

## 2. Monitoring Schedule

All times are Indian Standard Time (IST).

### Normal Season

| Service | Monitoring window |
|---|---|
| Backend API | 8:45 AM – 9:00 PM |
| Background Worker | 8:45 AM – 9:00 PM |
| Monitoring frequency | Every 5 minutes |

### Peak Season

| Service | Monitoring window |
|---|---|
| Backend API | 8:45 AM – 10:00 PM |
| Background Worker | 8:45 AM – 10:00 PM |
| Monitoring frequency | Every 5 minutes |

Both services must be monitored independently.

The monitoring schedule must not restrict application access. Users must be able to access TaskFlow at any time, including after office hours and during the night.

The monitoring system must support configurable normal-season and peak-season schedules. Do not hardcode the schedule in application business logic.

## 3. Render Free Instance-Hour Calculation

Render Free provides 750 combined instance-hours per workspace per month.

Assuming 31 days and both services remain awake throughout their monitoring windows:

| Schedule | API hours | Worker hours | Combined | Excess |
|---|---:|---:|---:|---:|
| Normal season | 379.75 | 379.75 | 759.5 | 9.5 |
| Peak season | 410.75 | 410.75 | 821.5 | 71.5 |

These figures are estimates. Actual usage can increase due to user traffic, after-hours access, restarts and other free services.

Do not silently reduce the selected monitoring schedule. Report actual usage and any free-tier limitation clearly. Do not assume that monitoring traffic is the only source of instance-hour consumption.

## 4. Office Hours and Application Access

Normal office hours: 10:00 AM – 7:00 PM.

Expected initial usage:
- Approximately 25 registered users.
- Approximately 25 concurrent users at busy times.
- Employees may continue working from home after office hours.
- Users may access TaskFlow at 11 PM, midnight or 1 AM.

Application access must remain available 24/7, subject to hosting-provider availability and possible cold starts.

Do not implement office-hour access restrictions.

If the API sleeps, handle the first incoming request and cold-start delay gracefully in the frontend.

## 5. Immediate OTP and Email Delivery — Mandatory Requirement

**All outgoing OTP emails and ordinary application email notifications must use immediate processing. Do not make users wait for the background worker's next polling cycle or next morning's monitoring window.**

This applies to:
- Login OTP
- Password-reset OTP
- Other existing OTP flows
- Security notification emails
- Task assignment emails
- Task-related email notifications
- Other existing application email notifications

### Required processing flow

1. Create the email job in the existing PostgreSQL email outbox.
2. Commit the relevant business transaction.
3. Immediately initiate processing through the API-side email dispatcher.
4. Atomically claim the email job using the existing database claim and lease mechanism.
5. Validate the job and, where applicable, verify that the OTP challenge is still valid.
6. Send the email using the existing Resend integration.
7. Record provider acceptance, delivery attempts, failures and retries using existing mechanisms.

### API and worker coordination

- The API and worker must use the same atomic job-claiming mechanism.
- Both must never process the same email job concurrently.
- Retain `FOR UPDATE SKIP LOCKED`, lease tokens, lease renewal and existing idempotency controls.
- Preserve email delivery attempt history.
- The API must not bypass the outbox and send emails directly without a durable job record.
- The API-side dispatcher must operate independently of whether the worker is awake.
- The worker must remain capable of recovering pending and failed email jobs if API-side processing fails.
- Avoid duplicate email delivery during retries, timeouts and service restarts.

### Important distinction

Immediate processing means the application initiates email delivery immediately after the job is committed.

It does not guarantee instantaneous inbox delivery. Resend acceptance and actual delivery to the recipient's email provider must be tracked separately.

If the API itself is sleeping, the first incoming request may experience a Render cold start. Handle this gracefully.

## 6. Background Worker Responsibilities

The worker must continue handling:

- Pending email recovery and retry processing.
- Personal task reminders.
- Daily task deadline processing.
- Temporary chat cleanup.
- Deleted employee chat cleanup.
- Expired session cleanup.
- Terminal email and OTP record cleanup.
- Expired idempotency and rate-limit record cleanup.
- Other existing scheduled background jobs.

Do not move existing business transaction responsibilities from the API into the worker.

In-app notifications must continue being created within their originating business transactions.

## 7. Daily Deadline Notifications

Task deadline notifications must be processed at 9:00 AM IST on the applicable deadline date.

Requirements:

1. Worker must be monitored from 8:45 AM.
2. Worker should be awake and ready before 9:00 AM.
3. Preserve existing deadline calculation and dispatch logic.
4. Ensure due jobs are recovered after worker restarts.
5. Ensure duplicate deadline notifications are prevented.
6. Do not delay ordinary task creation, editing or assignment while waiting for deadline processing.
7. Record failures and support safe retries.

## 8. Worker Health Endpoints

Preserve existing API health endpoints:

- `/api/v1/health/live`
- `/api/v1/health/ready`

Implement worker health endpoints:

- `/health/live`
- `/health/ready`

Liveness must remain lightweight.

Readiness must check essential dependencies, including the database connection and worker readiness.

The worker must expose an HTTP listener compatible with Render Web Service deployment while preserving its existing job-processing functionality.

Do not assume a health endpoint alone processes background jobs.

## 9. Database and Security Requirements

- Preserve existing PostgreSQL-backed queue and outbox architecture.
- Keep API and worker database credentials separate where supported.
- Preserve the separate chat database connection.
- Do not expose OTP values or secrets in logs.
- Preserve rate limits, OTP expiration, consumption and supersession rules.
- Do not weaken authentication or authorization.
- Preserve Resend idempotency and existing retry behaviour.
- Do not modify existing database migrations without reviewing and explaining the change.
- Do not introduce destructive database changes.

## 10. Required Testing

Test the following scenarios:

### Immediate email delivery
- OTP requested while worker is awake.
- OTP requested while worker is asleep.
- Ordinary task email requested while worker is asleep.
- Multiple email jobs requested concurrently.
- API and worker attempting to claim jobs simultaneously.
- Resend temporarily unavailable.
- API restart during email processing.
- Worker restart during email processing.
- Expired, consumed and superseded OTP jobs.
- Duplicate requests and retry scenarios.

### Deadline processing
- Worker awake before 9 AM.
- Deadline dispatch at 9 AM.
- Worker restart before deadline processing.
- Pending deadline recovery.
- Duplicate deadline prevention.

### Monitoring and access
- Both services monitored on the normal schedule.
- Both services monitored on the peak-season schedule.
- Application access after monitoring ends.
- First API request after Render sleep.
- After-hours access at 11 PM, midnight and 1 AM.
- Neon database suspend/resume behaviour.
- Chat reconnect after API sleep or restart.
- Actual combined Render instance-hour usage.

## 11. Implementation Restrictions

Before changing code:

1. Inspect the existing email outbox implementation.
2. Inspect existing database claim functions and lease handling.
3. Inspect every OTP and ordinary email creation flow.
4. Inspect existing worker polling and recovery mechanisms.
5. Identify the exact API-side changes needed for immediate email processing.
6. Explain the files and database functions that need modification.

Do not rewrite the existing architecture unnecessarily.

Do not change task workflows, roles, permissions, chat business rules, registration approval or authentication rules without explicit approval.

## 12. Expected Codex Deliverables

Provide:

1. Current architecture compatibility report.
2. Exact files requiring changes.
3. API-side immediate email dispatch implementation plan.
4. API/worker atomic claiming and duplicate-prevention explanation.
5. Monitoring schedule configuration.
6. Render instance-hour calculation.
7. Required environment variables.
8. Test plan and test results.
9. Deployment instructions.
10. Any remaining free-tier limitations.

**Final priority:** Immediate processing of all OTP and application email notifications, reliable 9 AM deadline notifications, 24/7 user access, safe job recovery and controlled infrastructure costs.