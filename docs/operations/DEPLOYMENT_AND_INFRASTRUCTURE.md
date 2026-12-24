# Deployment, Infrastructure & Monitoring Specification (`CD-25`)

> [!IMPORTANT]
> The [DR-NEON-02 policy](BACKUP_AND_DISASTER_RECOVERY.md) selects Neon Free, excludes independent journals and defers 30-day retention until upgrade. Existing production checks below still apply in code. No production cloud resources, DNS, or paid SaaS accounts have been provisioned independently.

## 1. Separated Runtime Topology
All applications deploy as independent processes sharing PostgreSQL 18 (`app` schema) and immutable TypeScript contracts:
1. **`apps/web` (Next.js 16 SSR/Static Frontend)**:
   - Proxies `/api/v1/*` internally to `apps/api` via `APP_INTERNAL_API_ORIGIN`.
   - Emits `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` via `next.config.mjs`.
   - Zero direct database connectivity (`scripts/validation/check-frontend-boundaries.mjs` enforced in CI).
2. **`apps/api` (NestJS 12 REST API)**:
   - Connects to PostgreSQL 18 strictly under least-privilege role **`app_api`**.
   - Requires `NODE_ENV=production`, `DATABASE_URL`, `SESSION_SECRET` (>= 32 bytes), `OUTBOX_ENCRYPTION_KEY` (32-byte hex), `COOKIE_SECURE=true`, `HIBP_SCREENING_MODE`, `GOOGLE_*` (when Google sign-in enabled), and a production-durable `RECOVERY_JOURNAL_PORT` implementation (enforced fail-closed in `RecoveryJournalCoordinator`).
3. **`apps/worker` (Background Outbox & Cleanup Worker)**:
   - Connects strictly under least-privilege role **`app_worker`** (denied `password_credentials`, `sessions`, `task_queries`, `tasks`, and recovery journal write credentials).
   - Poll interval `1000ms`, batch size `20`, max concurrency `5`, `60s` lease with `20s` fencing renewal, max `5` email attempts (`RESEND_API_KEY`).
4. **Recovery Coordinator (`app_recovery_coordinator`)**:
   - Isolated technical identity used exclusively for reconciling `app.deletion_reconciliation_records`, `app.employee_deletion_records`, and `app.task_deletion_records` against the historical external journal. This describes legacy behavior only.

## 2. Staging vs. Production Environment Matrix
| Setting | Staging | Production (Awaiting Stage 16 Approval) |
|---|---|---|
| `NODE_ENV` | `production` | `production` |
| `COOKIE_SECURE` | `true` (`__Host-` cookies over TLS) | `true` (`__Host-` cookies over TLS) |
| DB Runtime Role (`apps/api`) | `app_api` | `app_api` |
| DB Worker Role (`apps/worker`) | `app_worker` | `app_worker` |
| Recovery Identity | `app_recovery_coordinator` | `app_recovery_coordinator` |
| Outbox Email Provider | Approved sandbox/test domain (`RESEND_API_KEY`) | Approved production domain (`RESEND_API_KEY`) |
| External Recovery Journal | Excluded | Excluded. Existing code still expects a journal. Protected operations can still return 503. |

## 3. Secrets Management & CI/CD Separation (`ARCH-ROLLBACK-01`)
- Never store credentials in `.env` in Git or client `NEXT_PUBLIC_*` variables; inject runtime secrets exclusively from the approved secret manager at container boot.
- Keep **application rollback** independent of **database migration rollback**: every schema migration (`packages/database/prisma/migrations/0001..0004`) is forward-compatible across the active release window so a bad API/web deploy rolls back cleanly without destructive SQL drops.

## 4. Monitoring & Alerting SlOs (`NFR §§5, 19, RETENTION`)
| Signal | Target / Threshold | Alert Condition |
|---|---|---|
| `GET /api/v1/health/live` & `/health/ready` | Availability >= `99.95%` | >= 2 consecutive readiness failures -> page on-call |
| API p95 / Dashboard p95 Latency (`NFR §3.1`) | API `<= 500ms`, Dashboard `<= 1000ms` | 5-minute rolling p95 breach |
| `email_delivery_attempts` `OUTCOME_UNKNOWN` | `0` unresolved sustained | Any row stuck `OUTCOME_UNKNOWN` > 5m |
| Bounded 7-Day Cleanup Functions | Eligible age `< 6d 12h` | Hourly cron failure or oldest eligible age `>= 6d 12h` (before 7d ceiling) |
| `deletion_reconciliation_records` `PENDING`/`FAILED` | Reconciled cleanly | Any row in `PENDING`/`FAILED` > 5m |
| Auth Rate-Limit Blocks (`429`) | Normal baseline | Spike in `auth.login.ip` / `otp.send` blocks |
