# TaskFlow monitoring

## CR-008 · Local candidate, release pending

CR-008 supersedes both seasonal windows. Monday–Saturday IST, probe both services every five minutes from 08:15 through 20:30 inclusive. Office target 08:30–20:30. Sunday closed for monitoring. User access remains unrestricted by time. Allowing 15 idle minutes after closing, 27 working days use an estimated 675 combined hours, leaving 75 of 750 before other traffic or services.

08:15 opens readiness checks. At 08:20 two consecutive failures can confirm downtime. From 08:25 three successive eligible failed liveness checks can trigger diagnostics. Keep existing downtime, 15/30 minute follow-ups and recovery messages. A failed readiness check alone never authorizes restart. Check processor pressure, provider quota and database health separately. Worker catch-up respects restore pauses.

The closing report uses 148 expected samples per service and estimates failed minutes from samples. Missing slots are separate. A missed closing trigger can prevent the report. Use USED_HOURS and USAGE_THROUGH_IST (YYYY-MM-DD, completed day this month) for a workspace dashboard baseline and EXTRA_HOURS for additional forecast consumption. Without a baseline the opening warnings at 80% estimated usage, projected limit or exhaustion use schedule estimates only. Review actual billing separately. No uptime guarantee.

### Future release only

1. Preserve D1 state. Apply migrations/0002_recovery.sql after 0001 to the monitoring database only. Release the worker readiness update. Bundle worker.mjs including office.mjs, retain D1 binding and email secret, disable routes and previews. Verify both readiness results and one closing report.
2. Leave RECOVERY_ENABLED false until approved and Render restart eligibility confirmed. Only then provision RENDER_API_KEY as a Cloudflare secret with minimum available access and enable the flag. Confirm service identifiers before use. Require matching active Free service, live deployment and failed final probe. One atomic attempt per incident, minimum one hour between attempts per service. Never repeat a lost response. Check subsequent health independently. Escalate unresolved outages manually.
3. Roll back by disabling recovery and restoring the prior bundle and configuration. Keep additive D1 data. Never modify business data to recover monitoring.

## Earlier release notes (schedules and capacity superseded by CR-008)


## Pre-implementation gap review

The existing development branch is Master (capital M). No lowercase branch exists. The API health controller serves GET /api/v1/health/live and /api/v1/health/ready. The existing Nest background processor starts as an application context with no listener. It needs health routes without changing job processing. No Cloudflare monitor or D1 binding exists yet. The Render worker origin was unavailable locally and dashboard access unavailable. Public DNS checks returned no default Resend SPF, MX or DKIM records for mail.hsmehta.com. Verify the sender in Resend before launch. No live provisioning or delivery authorized.

Use one UTC five-minute trigger, a dedicated D1 database and Resend. No other monitor or business database access. The 31-day windows still require about 775 or 837 combined Render hours before incidental usage, exceeding 750 free hours. Preserve both schedules. Free service suspension can prevent recovery until the monthly reset.

## Local implementation and release procedure

Cloudflare setup on 24 December 2026. The dedicated taskflow-monitor D1 database exists in APAC. Migration 0001_monitor.sql was applied through the Cloudflare API and recorded in d1_migrations. Do not recreate the database or replay the migration. The ignored wrangler.local.toml selects this account and database with no active triggers. The tracked template retains the intended schedule. No Worker was published.

1. Both configurations include the Render worker health endpoints. Verify the origin again before activation. Use wrangler.local.toml with the existing D1 binding and empty cron list until release approval.
2. Verify the sender domain first. Configure RESEND_API_KEY and ALERT_EMAIL_TO as secrets, using the single approved Gmail inbox and a verified sender. Never give this monitor TaskFlow database credentials. Validate the service URLs and secrets in a preview environment without production recipients before enabling the schedule.
3. Publish the scheduled handler with the reviewed configuration after approval. Keep public routes disabled. After validation, restore the template cron in the local configuration and activate only with deployment approval. Change MONITORING_SEASON manually between normal and peak. Check services, history and alerts after two cycles. Disable the trigger to roll back and retain D1 for reconciliation.
4. Inspect error and next_try for unsent alerts. A delivery uncertain after 23 hours requires manual provider reconciliation before releasing subsequent alerts for that service. Verify delivery before marking sent. Records age out after 30 days. A stopped scheduler cannot report its own outage until it resumes. Verify Cloudflare execution logs separately.

Run node --test monitoring/worker.test.mjs for local tests. Local Miniflare D1 rehearsal used mocked HTTP and confirmed four distinct alert records for simultaneous failures and recovery with a repeated slot. No external delivery tested.

At 31 days the UTC trigger runs 8,928 times. The IST gate admits 4,557 normal or 4,929 peak cycles, giving 18,228 or 19,716 healthy HTTP probes and 13,671 or 14,787 history inserts before pruning. Retries, indexes, state updates and incident emails add usage. Measure actual CPU, D1 operations and shared Resend quota before launch. See [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).

## CR-007 local release candidate

Start at 08:30 IST. The end remains exclusive at 21:00 normal or 22:00 peak. After two consecutive failed five-minute cycles, notify once at confirmation and once each at +15 and +30 minutes if still down. Each threshold uses its own slot and delivery key. If a gap skips both, send only the highest crossed threshold on the next failed check. Recovery resets the incident. No extra probes, D1 migration, public Worker routes or new recipients.

Run `node monitoring/usage.mjs 400 12 normal 20` with actual workspace hours used, full days remaining, season and estimated other hours including today's remaining time. Use the Render dashboard for actuals. The estimate adds ten minutes after closing per service per day because the last check runs five minutes before close. This is a manual warning tool, not automatic billing telemetry. Never shorten the schedule or change a plan automatically.

Set server-only TASKFLOW_WORKER_ORIGIN to the approved worker origin when releasing the frontend. Unset means no worker status probe. The frontend asks its own /api/worker-status once a minute while visible, with a 30-second shared cache. Include after-hours use in usage estimates. Rehearse locally with `node --test monitoring/*.test.mjs` and, after a web build, `node scripts/validation/cr007.mjs`. Roll back frontend and monitor independently to the prior versions. Leave the existing D1 tables intact.

## CR-008 routing recovery · 1 January 2027

After a direct HTTP 502 in the monitoring window with recovery enabled, issue one credential-free GET via TaskFlow's existing API liveness proxy or worker status route before retrying the original probes. Never follow redirects. A cached status, proxy timeout or successful frontend request cannot establish health. Both original checks must pass. Record the Render no-deploy routing signal when present. Existing restart safeguards apply. Readiness-only 503 responses still require checking processor logs, including the five-minute database cleanup cycle.

The 08:25 IST restart claims were accepted but the 08:30 probes still failed. A direct API request returned x-render-routing=no-deploy. Both processes started during subsequent external checks and the worker logged an initial failed cleanup. The original edge responses lacked stored routing headers. Avoid attributing a specific underlying provider policy or worker error without evidence. Do not deliberately take a production instance offline to test this path.
