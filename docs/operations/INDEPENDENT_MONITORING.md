# TaskFlow – Independent Infrastructure Monitoring Specification

**Local implementation update** — See the [release runbook and test evidence](STAGE_16_RUNBOOK.md). Earlier gap descriptions and implementation pauses below describe the planning baseline. Hosting and external verification remain pending.


## 1. Objective

Implement an independent, free-tier infrastructure monitoring system for TaskFlow using:

- Cloudflare Workers – monitoring execution.
- Cloudflare Cron Triggers – scheduled checks.
- Cloudflare D1 – monitoring state and history.
- Resend – email alert delivery.

The monitoring system must operate independently of the TaskFlow frontend, API, worker and primary Neon database.

Do not introduce UptimeRobot or another paid monitoring service.

## 2. Monitoring Configuration

### Services to monitor

**TaskFlow API**
- Production URL: https://api.hsmehta.com
- Live endpoint: /api/v1/health/live
- Readiness endpoint: /api/v1/health/ready

**TaskFlow Background Worker**
- Use the actual production Render worker service URL.
- Live endpoint: /health/live
- Readiness endpoint: /health/ready

Important:
Obtain the actual worker URL from the Render dashboard. Do not assume that the worker uses the API domain.

The worker must expose HTTP health endpoints through its minimal HTTP-enabled NestJS bootstrap. Preserve its existing background processors.

## 3. Monitoring Schedule

Timezone: Asia/Kolkata (IST).

CR-008 supersedes both seasonal windows. Monday–Saturday IST, probe both services every five minutes from 08:15 through 20:30 inclusive. Office target 08:30–20:30. Sunday closed for monitoring. User access remains unrestricted by time.

Implement a configurable monitoring mode:

MONITORING_SEASON=normal

Allowed values:
- normal
- peak

Use UTC cron scheduling with correct IST conversion.

Cloudflare Cron Triggers may execute every five minutes throughout the day. The Worker must check the configured IST monitoring window before making health requests.

Outside the monitoring window:
- Do not send health requests.
- Do not wake Render services.
- Do not generate downtime alerts.

The season setting must be configurable without modifying application business logic.

## 4. Email Alert Configuration

Provider: Resend.

Sender address:

support@mail.hsmehta.com

Alert recipient:

<owner-designated Gmail address>

All infrastructure monitoring alerts must be delivered to this Gmail address.

Do not send infrastructure monitoring alerts to all TaskFlow users.

### Required alerts

1. API service downtime.
2. API service recovery.
3. Background worker downtime.
4. Background worker recovery.
5. Repeated health-check failures.
6. Monitoring execution errors.
7. Resend alert-delivery failures, recorded for subsequent recovery.

### Example downtime email

Subject: [TaskFlow Alert] Backend API is DOWN

Include:
- Service name.
- Failed endpoint.
- Failure timestamp in IST.
- HTTP status or timeout details.
- Consecutive failure count.
- Last successful health check.

### Example recovery email

Subject: [TaskFlow Recovery] Backend API is ONLINE

Include:
- Service name.
- Recovery timestamp in IST.
- Total outage duration, if known.
- Successful response status.
- Response time.

Use a professional and concise email template.

## 5. Alert Detection and Duplicate Prevention

Implement the following logic:

- A single failed request must not immediately generate a downtime email.
- Require two consecutive confirmed failures before sending a downtime alert.
- Use a short retry for transient errors.
- Treat Render cold starts separately from confirmed service failure.
- Send one initial downtime alert and distinct follow-ups at 15 and 30 minutes after confirmation if still down (CR-007).
- Send a recovery email when the service successfully recovers.
- Reset the failure counter after confirmed recovery.

Keep API and worker states independent.

Do not allow a failed API to prevent worker monitoring, or vice versa.

## 6. Cloudflare D1 Database

Create a dedicated D1 database for monitoring.

Do not use the main TaskFlow Neon database.

Store the following information:

- Service identifier.
- Current service status.
- Consecutive failure count.
- Last successful check.
- Last failed check.
- Last response time.
- Last downtime alert timestamp.
- Last recovery alert timestamp.
- Outage start timestamp.
- Last monitoring execution timestamp.

Maintain a monitoring event history.

Retention:
- Keep monitoring history for 30 days.
- Automatically clean up older records.

Use transactional database operations to avoid duplicate alerts during overlapping executions.

Implement safe concurrency handling and idempotent alert processing.

## 7. Cloudflare Worker Secrets and Configuration

Use protected Cloudflare Worker secrets for sensitive values.

Required secrets:

RESEND_API_KEY

Required configuration variables:

ALERT_EMAIL_TO=<owner-designated Gmail address>

RESEND_FROM_EMAIL=support@mail.hsmehta.com

MONITORING_SEASON=normal

API_HEALTH_URL=https://api.hsmehta.com/api/v1/health/live

API_READY_URL=https://api.hsmehta.com/api/v1/health/ready

WORKER_HEALTH_URL=<actual-render-worker-url>/health/live

WORKER_READY_URL=<actual-render-worker-url>/health/ready

Do not commit API keys, credentials or other secrets to GitHub.

Do not hardcode the recipient email address into public source code.

## 8. Monitoring Reliability

Requirements:

- Set a configurable health-check timeout.
- Handle Render cold starts.
- Retry transient failures.
- Maintain monitoring state between executions.
- Avoid duplicate downtime and recovery emails.
- Record response time and status.
- Handle Cloudflare execution failures.
- Handle Resend API failures without stopping future health checks.
- Never expose API keys or credentials in logs.
- Do not include sensitive application data in alert emails.

Monitoring failures must not affect TaskFlow application functionality.

## 9. Cost and Free-Tier Restrictions

Use only the free tiers initially.

Cloudflare:
- Workers Free.
- Cron Triggers.
- D1 Free.

Resend:
- Existing Resend account.
- Existing verified sending domain.
- Existing sender address.

Do not upgrade any service automatically.

Monitor Cloudflare and Resend usage against their current free-tier quotas.

Resend usage is shared with TaskFlow's normal OTP and application emails. Account for this when reporting available email capacity.

Do not claim that the monitoring setup guarantees 100% uptime.

## 10. Separation from TaskFlow

This must be a separate monitoring application or directory.

Do not:
- Modify TaskFlow's existing business logic.
- Modify task assignment or completion workflows.
- Modify the main Neon database schema.
- Modify email outbox processing.
- Replace the existing TaskFlow worker.
- Introduce Redis.
- Change authentication or session management.
- Make monitoring dependent on TaskFlow being operational.

Cloudflare monitoring is only responsible for checking service health and notifying the administrator.

## 11. Implementation and Testing

Before implementation:

1. Inspect the existing TaskFlow repository.
2. Confirm the actual API health endpoints.
3. Confirm the worker health endpoints.
4. Identify the actual Render worker URL.
5. Verify Resend sender-domain configuration.
6. Verify current Cloudflare free-tier quotas.
7. Prepare a gap report.

Implement changes on the Master branch only.

Test:

- Healthy API and worker.
- API downtime.
- Worker downtime.
- Both services unavailable.
- Render cold start.
- Recovery after downtime.
- Duplicate alert prevention.
- Resend delivery failure.
- D1 state persistence.
- Monitoring outside scheduled hours.
- Normal-season schedule.
- Peak-season schedule.

Do not simulate production downtime or modify production services without approval.

Do not deploy or incur paid charges without explicit approval.

## 12. Final Deliverables

After implementation, provide:

1. Cloudflare Worker source code.
2. Cron Trigger configuration.
3. D1 database schema and migrations.
4. Resend alert integration.
5. Required Cloudflare secrets and variables.
6. Deployment instructions.
7. Testing report.
8. Estimated monthly free-tier usage.
9. Any remaining manual configuration steps.

The implementation is complete only after the monitoring system has been deployed and actual test emails have been received at <owner-designated Gmail address>.

## Planning notes

- Use one UTC trigger every five minutes. Convert the scheduled timestamp to Asia/Kolkata and check the current window again before retries. UTC slots Monday–Saturday 02:45 through 15:00 inclusive. Finish retries before 15:05. No overnight probes or downtime alerts. The user access policy remains independent.
### Approved monitoring defaults

Use a 30-second timeout per health request, a 10-second retry delay and a 90-second cold-start grace period. Switch seasons manually. Confirm downtime after two consecutive failed cycles per service and recovery after one successful cycle. Suppress duplicate downtime alerts throughout each continuous outage. A transient retry is part of the same cycle. Suppress downtime alerts during cold-start grace.

- For each service, count one failed scheduled round per service after a short retry, even when both endpoints fail. Require two successive failed rounds. A successful round requires both endpoints. Record repeats in D1. Only the distinct CR-007 thresholds in §5 generate follow-ups. Treat first-failure time as observed onset. Flag uncertainty across unmonitored periods.
- Proposed delivery design: atomically record each transition and a unique pending alert in D1. Reject stale or repeated rounds. Retry failed sends with a stable idempotency key and preserve event order. A provider outage cannot be reported immediately through that same provider. Detect missing scheduled runs on the next successful execution. Never claim a known service outage from a monitor error alone.
- A healthy HTTP response alone cannot prove job progress. Define a sanitized worker heartbeat and backlog signal before operational sign-off. Avoid business payloads and direct Neon queries by the monitor.
- At 31 days, 288 trigger executions per day yield 8,928 scheduled invocations. Four probes per active round yield 592 per working day or up to 15,984 monthly before retries. Actual usage is unknown. Measure D1 reads, writes, indexes, cleanup and storage separately. Subtract application and monitoring sends from both daily and monthly Resend allowances. Preserve the 30-day monitoring history independently of the deferred business backup retention.
- Review [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 quotas](https://developers.cloudflare.com/d1/platform/pricing/) and [Resend allowances](https://resend.com/pricing) before rollout. Check CPU use on Free and alert capacity under concurrent failures. Do not upgrade automatically.
