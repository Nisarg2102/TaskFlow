# Monitoring and immediate mail · pre-implementation review

**Local implementation update** — See the [release runbook and test evidence](STAGE_16_RUNBOOK.md). Earlier gap descriptions and implementation pauses below describe the planning baseline. Hosting and external verification remain pending.

[Owner directive §§1–12](MONITORING_AND_IMMEDIATE_EMAIL.md) supersedes the earlier office-hour monitoring and worker-only delivery proposal. No live configuration or production changes. Keep Vercel, both Render processes, separate Neon business and chat projects, and Resend. DR-NEON-01 remains in force.

## External schedule and capacity (§§1–4, 7–8)

Follow the [Independent monitoring specification](INDEPENDENT_MONITORING.md) for seasonal windows, all four probes, independent service state and administrator alerts. It replaces the preliminary two-check example. Health checks do not execute jobs. Check readiness before the 09:00 IST deadline run. Counts below are rounds per service, each covering two endpoints.

| 31 days | Rounds/service/day | Hours/service | Combined hours | Excess over 750 | With 15 extra minutes/service/day |
|---|---:|---:|---:|---:|---:|
| Normal | 147 | 379.75 | 759.5 | 9.5 | 775 |
| Peak | 159 | 410.75 | 821.5 | 71.5 | 837 |

Last column is a sensitivity estimate. Actual use requires workspace billing data including idle time, other services, restarts and night traffic. [Render suspends all free web services](https://render.com/docs/free) when hours run out until the next month. The selected windows therefore cannot reliably fit two free services. Recommend paid continuous worker and free API subject to owner approval. This keeps both schedules, helps overnight recovery and adds no service. At 0.25 CU, a shared business database awake only for the windows uses about 94.94 or 102.69 CU-hours. Continuous polling can use 186 CU-hours in 31 days, above [Neon Free](https://neon.com/pricing) at 100. Measure each project independently including chat. No upgrades authorized.

## Current producer inventory (§§5–6, 9, 11)

Paths below are relative to apps/api/src. Existing producers should remain transaction-local. No email recipients are added by this plan.

| Producer | Existing outbox path |
|---|---|
| modules/registration/registration.service.ts | Registration OTP through modules/otp/otp.service.ts, approval and rejection directly |
| modules/recovery/recovery.service.ts | Password recovery OTP via OTP service, recovery notice directly |
| modules/profile/profile.service.ts | Password-change code via recovery purpose, password-changed notice directly |
| workflows/email-change.coordinator.ts | Initial and replacement email-change OTP via OTP service, separate old and new address alerts |
| modules/auth/google-link.service.ts | Google link security notice |
| workflows/employee-deletion.coordinator.ts | Cancellation path, preserve eligibility checks |

All producers use infrastructure/email-outbox/email-outbox.service.ts. INSERT deduplicates by business event, event type and destination fingerprint and returns a new ID or null. No separate login OTP issuance or task assignment/task update mail producer was found. A notification event or renderer fallback is insufficient. Preserve in-app task events and CR-006 in-app-only deadlines. Confirm any new mail events, recipients, safe contents and login steps before expanding scope.

## Change map and sequencing (§§5–9, 11–12)

1. **Commit boundary.** Extend packages/database/src/transaction.types.ts and apps/api/src/infrastructure/transactions/{transaction-coordinator,transaction.module}.ts. Give each retry attempt a fresh collection of inserted outbox IDs. Register only non-null new IDs in apps/api/src/infrastructure/email-outbox/email-outbox.service.ts. After the outer Prisma transaction succeeds, outside the retry handler, immediately submit the winning IDs to a bounded dispatcher in new apps/api/src/infrastructure/email-outbox/immediate-email-dispatcher.ts wired by email-outbox.module.ts. Discard rolled-back collections. Never retry a committed business mutation because dispatch failed. Keep provider I/O outside transactions and request latency. Verify protected operations in apps/api/src/infrastructure/recovery-journal/recovery-journal-coordinator.ts retain existing journal semantics and production guard.
2. **Shared sender.** Extract reusable logic from apps/worker/src/jobs/email-delivery/{email-outbox.processor,email-outbox.repository,email-retry.service,email-template.renderer}.ts and apps/worker/src/providers/email/{email-provider.interface,resend-email.provider,development-email.provider}.ts into proposed packages/email-delivery/src with package.json, tsconfig.json and index.ts. Update apps/{api,worker}/package.json, pnpm-lock.yaml and apps/worker/src/worker.module.ts. Inject runtime DB and logger adapters. API starts only targeted work. Worker retains polling, retry and lease recovery. Drain on shutdown. Pending rows survive API death before claim. Expired claims recover when the worker resumes. A sleeping worker can still delay retries.
3. **SQL.** Leave packages/database/prisma/migrations/20261209143200_0003_triggers_and_functions/migration.sql and 20261209143300_0004_roles_and_permissions/migration.sql unchanged. Add a reviewed forward migration under packages/database/prisma/migrations/<timestamp>_immediate_email/migration.sql. Current app_api has outbox access but worker function grants are separate. Implement one internal claim routine with worker batch and API single-ID wrappers. Preserve app.claim_email_outbox_events signature, add proposed app.claim_email_outbox_event_by_id. Scope API execution to targeted dispatch with least privilege, no app_worker membership, no public grants. Pin function search paths. Both paths atomically select due pending/retry rows under FOR UPDATE SKIP LOCKED and change to PROCESSING with unique owner, token and 60-second lease. A losing dispatcher exits. Prefer valid OTPs without starving ordinary jobs.
4. **Fencing and cancellation.** Reuse app.renew_email_outbox_lease every 20 seconds. Extend app.reserve_email_delivery_attempt to validate the linked challenge, including expiry, consumption, invalidation and supersession, with controlled database access. Recheck eligibility and live token immediately before sending. Cancel ineligible rows through app.cancel_email_outbox_event with consistent attempt closure. Abort on lost ownership. Preserve app.finalize_email_outbox_accepted, app.finalize_email_outbox_retry_or_fail, five attempts and jitter. Keep app.recover_expired_email_leases worker-only. Verify stale owners cannot finalize. A provider call already in flight cannot be recalled.
5. **Delivery evidence.** Preserve legacy retry keys. The current businessEventId:eventType key omits the destination. Use a stable per-outbox identity for new multi-recipient events and a migration-safe cutover. [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) is time-limited. Reconcile uncertain sends before replay. Record acceptance and provider message ID separately from [recipient server delivery or bounce](https://resend.com/docs/webhooks/event-types). Proposed apps/api/src/infrastructure/email-outbox/resend-events.controller.ts would verify signatures on raw bodies, reject replay, deduplicate event IDs and correlate provider IDs in a minimal receipt table. Review this new endpoint and retention before activation. Unknown delivery stays unknown. Never log bodies, OTPs or secrets.
6. **Worker.** apps/worker/src/main.ts currently creates a Nest application context. Add a single HTTP bootstrap, new apps/worker/src/worker-health.controller.ts and register in worker.module.ts. GET /health/live checks process only. GET /health/ready checks initialization, bounded DB connectivity, poller health and shutdown. No public job controls. Preserve API /api/v1/health/live and /api/v1/health/ready. Keep apps/worker/src/jobs/{task-deadlines,personal-reminders,chat-cleanup}.ts and existing SQL dispatch. Deadline SQL already schedules 09:00 Asia/Kolkata. Preserve advance and overdue alerts, current recipients, revision deduplication and recovery rules. Add proposed apps/worker/src/jobs/database-cleanup.ts for the five existing bounded cleanup functions listed in master §18. Stop new claims, drain all jobs and close connections on termination.
7. **Frontend.** Review apps/web/src/lib/api/api-client.ts and apps/web/app/api/v1/[...path]/route.ts for timeout budgets. Provide a waiting state and safe manual retry after cold start. Do not automatically repeat non-idempotent writes or expose account status. No time-based access checks.

## Configuration and rollout

Extend packages/config/src/environment.ts and .env.example. Retain [existing service settings and build commands](INFRASTRUCTURE_COMPATIBILITY_REVIEW.md). Both server processes need NODE_ENV, HOST=0.0.0.0, PORT, LOG_LEVEL, distinct DATABASE_URL and CHAT_DATABASE_URL credentials, shared OUTBOX_ENCRYPTION_KEY, EMAIL_PROVIDER=resend, separate scoped RESEND_API_KEY and the verified RESEND_FROM_EMAIL. Worker retains WORKER_ID, WORKER_POLL_INTERVAL_MS=1000, WORKER_BATCH_SIZE=20, WORKER_CONCURRENCY=5 and recovery pauses. Generate a unique API dispatcher identity per process. Proposed RESEND_WEBHOOK_SECRET only for a verified webhook implementation. No sender credentials in Vercel. Use local capture for isolated tests.

After approval build shared dependencies, rehearse additive migration with restricted roles, apply once via direct migrator DATABASE_URL and pnpm --filter @tasky/database exec prisma migrate deploy. Stage compatible worker first, then API and frontend, configure independent checks, verify receipts, inspect billing and rehearse rollback to worker-only dispatch without deleting jobs or history. Do not promote until approvals and tests pass. No automatic production deployment.

## Evidence and test plan (§10)

**Passed baseline only** — pnpm --filter @tasky/worker test, 5 files, 9 tests. No new dispatch, hosting or timing behavior verified by this result.

**Not run** — synthetic outbox integration with worker awake/asleep, ordinary and OTP jobs, simultaneous targeted and batch claims, provider outage, process crashes before/after acceptance, lost leases, expired/consumed/superseded codes, retries, duplicate requests, rollback and multi-recipient keys. Assert zero sends on rollback, one accepted logical job per destination, consistent attempt history and no stale finalization.

**Not run** — controlled IST clock at 08:45, 08:59, 09:00 and restart before/after due time. Check one eligible notification per recipient and safe catch-up. Exercise both season boundaries, 23:00, midnight and 01:00, API cold starts, Neon suspend/resume, chat reconnection and cleanup. Verify actual instance hours against provider dashboard. Hosted checks require provisioned staging. Real mail remains deferred.
