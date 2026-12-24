# TaskFlow monitoring

## Pre-implementation gap review

The existing development branch is Master (capital M). No lowercase branch exists. The API health controller serves GET /api/v1/health/live and /api/v1/health/ready. The existing Nest background processor starts as an application context with no listener. It needs health routes without changing job processing. No Cloudflare monitor or D1 binding exists yet. The Render worker origin was unavailable locally and dashboard access unavailable. Public DNS checks returned no default Resend SPF, MX or DKIM records for mail.hsmehta.com. Verify the sender in Resend before launch. No live provisioning or delivery authorized.

Use one UTC five-minute trigger, a dedicated D1 database and Resend. No other monitor or business database access. The 31-day windows still require about 759.5 or 821.5 combined Render hours before incidental usage, exceeding 750 free hours. Preserve both schedules. Free service suspension can prevent recovery until the monthly reset.

## Local implementation and release procedure

The preceding review describes the baseline. The listener and scheduled handler now exist locally. No account was provisioned. After release authorization only:

1. Create the separate monitoring D1 database. Copy wrangler.toml to ignored wrangler.local.toml, replace the placeholder database ID and add WORKER_HEALTH_URL and WORKER_READY_URL under vars using the actual Render HTTPS origin plus /health/live and /health/ready respectively.
2. Apply migrations/0001_monitor.sql to that D1 binding before enabling the trigger. Configure RESEND_API_KEY and ALERT_EMAIL_TO as secrets, using the single approved Gmail inbox and a verified sender. Never give this monitor TaskFlow database credentials. Validate the service URLs and secrets in a preview environment without production recipients before enabling the schedule.
3. Publish the scheduled handler with the reviewed configuration after approval. Keep public routes disabled. Change MONITORING_SEASON manually between normal and peak. Check services, history and alerts after two cycles. Disable the trigger to roll back and retain D1 for reconciliation.
4. Inspect error and next_try for unsent alerts. A delivery uncertain after 23 hours requires manual provider reconciliation before releasing subsequent alerts for that service. Verify delivery before marking sent. Records age out after 30 days. A stopped scheduler cannot report its own outage until it resumes. Verify Cloudflare execution logs separately.

Run node --test monitoring/worker.test.mjs for local tests. Local Miniflare D1 rehearsal used mocked HTTP and confirmed four distinct alert records for simultaneous failures and recovery with a repeated slot. No external delivery tested.

At 31 days the UTC trigger runs 8,928 times. The IST gate admits 4,557 normal or 4,929 peak cycles, giving 18,228 or 19,716 healthy HTTP probes and 13,671 or 14,787 history inserts before pruning. Retries, indexes, state updates and incident emails add usage. Measure actual CPU, D1 operations and shared Resend quota before launch. See [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).
