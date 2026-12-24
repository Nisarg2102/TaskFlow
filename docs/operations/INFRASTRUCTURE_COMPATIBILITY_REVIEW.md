# TaskFlow hosting readiness review

[Owner specification](MASTER_INFRASTRUCTURE_SPECIFICATION.md) · Phase 1 · Static assessment of the local Master working tree

**Decision — proceed to preparation after approval. Hold production.** The service split already exists. The cheapest configuration can exercise a subset of the system with disposable data. It cannot demonstrate continuous processing, shared private chat or recoverability as written. Neither the service count nor 25–50 accounts establishes capacity.

## Architecture and implementation map (§§1–9)

| Sections | Repository evidence | Finding and minimum action |
|---|---|---|
| 1–3 | pnpm-workspace.yaml, apps/web, apps/api, apps/worker, packages/database | Keep all three applications and shared packages. Correct the §2 diagram for operations. Both API and worker access isolated chat. Ordinary notifications originate inside API transactions. Reminder and deadline SQL creates in-app notifications. Only outgoing mail goes to Resend. |
| 4 | apps/web/app/api/v1/[...path]/route.ts, apps/web/pages/api/v1/tasks/{index,my}.ts, apps/web/src/server/task-list-proxy.ts | Use Next.js server hosting. Preserve same-origin proxy, including the two specialized task routes. Test Set-Cookie, redirects, origin validation, body limits, private response caching and forwarded IP handling through both providers. No static export. |
| 5 | apps/api/src/main.ts | Reuse /api/v1/health/live and /api/v1/health/ready. Override loopback binding. A database ping cannot establish working grants, chat or recovery. Use separate operational checks for those. |
| 6 | apps/worker/src/main.ts, apps/worker/src/worker.module.ts, packages/config/src/environment.ts | Nest application context has no listener. Add a single process with one worker context and only GET /health/live and /health/ready. Validate host and port. Liveness cheap, readiness bounded DB probe plus initialized pollers, fresh heartbeat and shutdown state. Return generic 503 on failure. Report partial dependency failures privately. Never send mail or run work from probes. |
| 7 | packages/database/prisma/schema.prisma, packages/database/prisma/migrations, packages/database/prisma.config.ts | Keep PostgreSQL 18, app schema, existing outbox, attempts, challenges, notifications, receipts, effects, reminders, deadline jobs, sync, sessions, rate and idempotency records. No new general queue. Verify role creation, extensions, function owners, grants and transaction pooling on an isolated Neon branch before promotion. |
| 8 | packages/database/src/chat.ts, compose.chat.yaml, apps/web/src/features/chat/{chat-state,chat-view}.tsx | Five-second HTTP polling. No WebSocket change needed. Separate Render hosts cannot share 127.0.0.1 ports 5445/5446. URL parameters are rejected. Approve an isolated shared volatile PostgreSQL host with authenticated encrypted access, explicit allowlist and no snapshots, backups or replicas retaining chat. Preserve strict local/test guards. Verify expiry during worker sleep and after reconnect. |
| 8–9 | apps/api/src/workflows/employee-deletion.coordinator.ts, apps/worker/src/jobs/chat-cleanup.ts | API attempts immediate purge of both participants' messages. Worker reconciles missed deletions and expiry every 60 seconds. Keep both paths. Test deletion during store outage, block access immediately and verify purge after recovery. |
| 9 | apps/worker/src/jobs/{personal-reminders,task-deadlines}.ts | Existing one-second loops dispatch due work in bounded batches with SQL locking. Retain them. On SIGTERM prevent new claims across every loop, await in-flight work within platform grace, then close pools. Test overlapping deploys and forced exit. |
| 9, 12 | apps/worker/src/jobs/email-delivery/email-outbox.processor.ts, apps/api/src/modules/otp/otp.service.ts | Keep one-second polling, batch ceiling 20, concurrency 5, 60-second leases renewed every 20 seconds, fencing, five attempts and jittered retry delays. Existing email draining alone does not drain all schedulers. |

### OTP delivery and reliability

The current due-time and ID claim order does not prioritize OTP. Change the existing claim function in a forward migration to favor eligible OTP without starving ordinary mail. Keep atomic row locks, retries, lease recovery and attempt history. Use the linked challenge at reservation and immediately before provider dispatch. Cancel expired, used, superseded or invalidated codes without sending or logging them. Verify worker function privileges without granting general access to OTP data. Race-test resend, consumption, expiry and provider timeouts. A code invalidated after dispatch must still fail verification.

[Final delivery review](DELIVERY_READINESS.md) supersedes the prior worker-only proposal. The API must initiate all committed outgoing mail immediately. Worker recovery stays active.

## Availability, usage and cost (§§10–12, 22)

See [seasonal capacity](DELIVERY_READINESS.md) for both approved monitoring windows, Render hour overruns and Neon compute estimates.

- **DR-NEON-01** accepts [Neon Free restore limits](https://neon.com/docs/introduction/plans) for the initial phase. Defer 30-day encrypted retention until upgrade. DR-NEON-02 excludes an independent journal. Test the available recovery window in isolation. RPO and RTO are unverified.
- [Vercel Hobby](https://vercel.com/pricing) is selected for now. Commercial use is restricted and no paid upgrade is authorized. Include isolated chat hosting, future recovery storage at upgrade, monitoring, verified sender and any additional email volume before quoting a total. A zero-cost full production configuration is unsupported.
- [Resend testing restrictions](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) limit the test sender to the account owner. Google test-user enrollment does not authorize delivery. Verify sender DNS, sending limits, bounces and authorized inbox delivery separately.

## Configuration and release contract (§§13–19)

These are proposed settings based on repository scripts. No remote build has verified them. F denotes the final HTTPS frontend origin without a trailing slash. A denotes the HTTPS API origin without /api/v1. Domains remain unassigned.

| Target | Settings |
|---|---|
| Vercel | Next.js preset, apps/web root, include workspace files outside root, install from workspace with pnpm install --frozen-lockfile, build pnpm --filter "@tasky/web..." run build from workspace root, default Next output. From apps/web prefix both commands with cd ../.. &&. Use main only for approved releases. |
| Web environment | NODE_ENV=production, NEXT_PUBLIC_APP_NAME=TaskFlow, NEXT_PUBLIC_API_BASE_PATH=/api/v1, APP_INTERNAL_API_ORIGIN=A server only. No database or OAuth secrets. |
| Render taskflow-api | Repository root, Node runtime, main, automatic deployment disabled, readiness /api/v1/health/ready. |
| Render taskflow-processor | Same repository root and release commit, separate Node Web Service, automatic deployment disabled, readiness /health/ready only after bootstrap changes. Place near database and API. |
| Both Render services | NODE_ENV=production, HOST=0.0.0.0, PORT supplied by Render, LOG_LEVEL=info, separate DATABASE_URL and CHAT_DATABASE_URL per workload, same OUTBOX_ENCRYPTION_KEY per environment (64 hex characters). Worker HOST and PORT still require wiring. |
| API only | APP_ORIGIN=F, SESSION_SECRET (at least 32 characters), COOKIE_SECURE=true, HIBP_SCREENING_MODE (default offline, verify approved screening coverage), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, GOOGLE_REAUTH_REDIRECT_URI. |
| API and worker after implementation | EMAIL_PROVIDER=resend, RESEND_API_KEY per service, RESEND_FROM_EMAIL bare verified address. |
| Worker only | WORKER_ID unique per replica, WORKER_POLL_INTERVAL_MS=1000, WORKER_BATCH_SIZE=20, WORKER_CONCURRENCY=5. REMINDER_RECOVERY_PAUSED=0 and DEADLINE_RECOVERY_PAUSED=0 only in normal reconciled operation. |

Sources include packages/config/src/environment.ts, apps/api/src/modules/auth/{auth.controller,google-oidc.service}.ts and the jobs above. Register F/api/v1/auth/google/callback and F/api/v1/auth/google/reauthenticate respectively, substituting the actual origin. Use F as JS origin if required. Test OAuth state, matching account, explicit confirmation, cancellation, duplicate prevention, local password fallback and unchanged identity across all four roles. One reported account is insufficient evidence. No live consent or delivery performed.

[Render binding](https://render.com/docs/web-services) requires the public port. Keep [health probes](https://render.com/docs/health-checks) below five seconds. Pin repository Node 24.15.0 and pnpm 11.25.0 where supported, verify provider runtime compatibility and Prisma generation. Keep development dependencies during build. Each block below gives build then start for one service.

```sh
pnpm install --frozen-lockfile && pnpm --filter "@tasky/api..." run build
pnpm --filter @tasky/api start
```

```sh
pnpm install --frozen-lockfile && pnpm --filter "@tasky/worker..." run build
pnpm --filter @tasky/worker start
```

**Database release.** Use TLS with certificate verification. Give separate restricted login principals membership in app_api and app_worker respectively. Validate actual privileges, search path, timeouts, connection ceilings and pooling compatibility. Inject the direct migrator connection as DATABASE_URL only into a serialized release job. Prisma configuration uses this variable. Run pnpm --filter @tasky/database exec prisma migrate status, inspect pending SQL and history, then after approval run pnpm --filter @tasky/database exec prisma migrate deploy once and check status again. Never run from either service startup. Verify all ten local migrations and new source files are included in the release commit. The local worktree includes untracked migrations. Use an isolated restore rehearsal before touching existing data.

**Cleanup.** Migration 0003 defines app.cleanup_expired_sessions, cleanup_terminal_email_events, cleanup_terminal_otp_challenges, cleanup_expired_idempotency and cleanup_expired_rate_limits. Migration 0004 grants execution to app_worker. Preserve SQL cutoffs including six-day rules where defined. Schedule bounded staggered runs with a nonoverlap guard, timeouts, restart catch-up and counts only. Process terminal email dependencies before OTP deletion. Determine cadence from retention deadlines and measured backlog. No new retention periods or every-second sweeps.

**Recovery and security.** apps/api/src/infrastructure/recovery-journal/recovery-journal-coordinator.ts can return 503 for protected operations without a durable production adapter. The target design excludes an external journal. In every phase reconcile permanent deletions before serving restored data. Keep all dispatch stopped during restore, set both pause flags to 1 and reconcile recipients, revisions, previous deliveries and expired OTP before resuming. The reminder flag also pauses deadlines. Neither flag stops outbox delivery. Exclude chat from every recovery copy. Test HTTPS, HttpOnly/SameSite, logout, CSRF, strict origin policy, direct API access, role boundaries, trusted proxy rate limits and secret redaction. Monitor DB saturation, queue age, failures, expired leases, job heartbeats, purge lag and usage without payloads.

## Release gates and implementation order (§§20–25)

1. **Inspection** — static review complete for the listed paths. Resolve [INFRA-001 through 008](../development/CONFLICT_REGISTER.md), remaining provider restrictions, chat connectivity, runtime journal dependency and availability scope. No branch rename or merge.
2. **Preparation** — select isolated staging resources and secrets after authorization. Use the existing deployment and backup guides for runbooks. Do not provision production from the working tree.
3. **Implementation** — worker listener, probes and coordinated shutdown first. Then cleanup, OTP claim and invalidation, approved chat connectivity and production safety checks. Reconcile the current production guard with DR-NEON-02 before release. Update .env.example and release configuration. Add render.yaml only after both services are deployable. Keep application workflows, PostgreSQL sessions, notification transactions and previous migrations intact.
4. **Staging** — execute §20 A–E with synthetic employees. Verify HTTPS, frontend routes, all roles, registration, assignment, task lifecycle, history, notifications, chat, logout and authorization. Independently stop each process, interrupt DB and mail, expire a lease, simulate missed monitoring and cold starts, reconnect chat and check deduplication. Measure delivery latency, retry history and resource use. Test restoration, migration replay safety and rollback. Live OAuth and real email remain deferred.
5. **Preparation for production** — pin tested commit, verify DNS and commercial eligibility, backups, alert ownership, recovery evidence and release approval. For schema-dependent releases apply backward-compatible expansion before new consumers, then API, worker and frontend with health gates. If migrations must occur later, prove compatibility first. Roll back to prior compatible binaries with claims paused if necessary. Preserve data and fix schema forward.
6. **Production** — separate owner approval required. After release verify service probes, login, task operations, mail, chat, monitoring and cost trends. Use §22 component upgrades based on observed pressure.

**Evidence status.** Static code, SQL, script and provider review only. No build, test suite, provider setup, migration, failover, restore, load test or deployment executed in this review. §24 operational guides and deployment artifacts remain implementation deliverables. Existing [deployment](DEPLOYMENT_AND_INFRASTRUCTURE.md) and [recovery](BACKUP_AND_DISASTER_RECOVERY.md) guidance remains applicable.

## Owner update · §§7–8 · Separate Neon Free project selected

Use a dedicated Neon Free project for chat only. Both Render services need verified TLS, restricted credentials and an explicit chat host/database allowlist. Keep local settings unchanged. Do not copy chat into the business project or restore it from backups.

[Neon unlogged tables](https://neon.com/docs/reference/compatibility#unlogged-tables) reside on compute-local storage. Restart or scale-to-zero loses even unexpired messages. For example, a conversation may disappear overnight when cleanup stops. Ordinary logged tables change recovery exposure and require a separate privacy decision. Before activation test idle shutdown, restart, both-side purge and restore with synthetic messages. Obtain exclusion evidence under BACKUP_AND_DISASTER_RECOVERY.md §CR-004. If continuity matters, evaluate continuous compute before changing retention.

**Owner clarification** — Early loss is acceptable. Retain unlogged chat tables and the 24-hour maximum visibility from send time for both participants. Verify expiry in open threads, previews and unread counts with cleanup offline, then verify deletion after worker recovery. No continuous compute required solely for chat continuity.
