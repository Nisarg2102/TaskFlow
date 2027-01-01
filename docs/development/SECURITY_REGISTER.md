# Security readiness register

SEC-DES-001 is present. Full source §§1–247 has been read; exhaustive schema/API/visual cross-comparison remains pending. Current safeguards include 8–128-character passwords, protected session cookies, 30/15-minute employee/applicant idle timeouts, 12/2-hour absolute lifetimes, five-minute recent reauthentication, no polling activity extension, PostgreSQL rate counters and separate worker/recovery identities.

Verify parameter approval and current corrections before implementation. Argon2id parameters are a selected initial baseline requiring deployment-equivalent benchmarks. Remote compromised-password screening permits a suitable local dataset fallback; new password establishment fails closed if neither is available. No security tests, vulnerability audit or compliance certification has been performed.

Blockers: full grants/functions, proof/cleanup cross-checks, exact service configuration, Google freshness/CSRF/OAuth binding verification, recovery provider and runtime evidence. Do not reopen the already corrected 5-minute proof versus original 10-minute proposal as an undecided policy.

## Full-source reading update

SEC-DES-001 §§1–247 inspected in continuation. Existing five-minute proof correction also supersedes the **§239** configuration table's ten minutes; not only §54. Historical-access correction also supersedes **§227** hidden-completed test expectation and §68. API inventory correction applies to **§§101,246** (88 → 89). Manager issuance correction applies to **§92** as well as original API §70. These are additional stale occurrences of existing conflicts, not new approved business choices.

§222 has 20 category allocations summing to 480; §§223–235 list mandatory scenarios but do not establish 480 executable tests. §245 checklist phrases such as controls implemented/tests executed must not be reported as results: §246 explicitly records zero tests and NOT_READY production acceptance.

Important implementation checks: §§39–45 require issuer/subject association, no automatic account merging and verified Google reauthentication freshness; §§112–120 require context-bound CSRF, origin checks, no protected shared cache and safe redirects; §§131–139 require current authorization on idempotent replay and transactional security effects; §§143–150 require least privilege without initial RLS; §§173–178 require cache cancellation/clearing and no offline mutation success; §§203–212 require retention eligibility and fail-closed restoration. Provider selection, CSP build validation, hashing/load calibration, grants and recovery drills remain unverified.

Secure linking is required by Registration Exceptional §§15–16 and Technology §8.4. SEC §42 does not prohibit documented secure linking. AUTH-004 requires explicit ownership-proof and OAuth continuation contracts before affected implementation acceptance. Schema/history amendment review confirms narrow maintenance privileges and no email-worker recovery authority.


## BATCH-01 security foundation update — 09 December 2026

- **Database least privilege (`app_api`, `app_worker`)**: Migrated in `0004_roles_and_permissions` and verified via PostgreSQL 18 integration tests (`app_worker` executes outbox claim/finalization/cleanup functions without broad business-table DML).
- **Cryptography & secrets**: Node 24 Argon2id PHC hashing, AES-256-GCM encrypted payload helper, timing-safe HMAC-SHA256 cursor/token comparison, and SHA-256 verification/OTP digests implemented in `apps/api/src/infrastructure/cryptography/` and `packages/database/prisma/seed/system-accounts.seed.ts`. Compromised-password dataset screening & Google OIDC issuer/freshness verification remain for BATCH-02.
- **API security pipeline**: Fail-closed `AuthenticationGuard`, `SessionScopeGuard`, `RoleGuard`, `ReauthenticationGuard`, `CsrfGuard`, UUID request correlation (`AsyncLocalStorage`), `SchemaValidationPipe` (422 field errors), Pino secret-redacting logger, and `GlobalExceptionFilter` (no stack/internal error leaks) verified via Jest/Supertest.
- **Database immutability & OTP proofs**: PostgreSQL check constraints and deferred/row triggers enforcing immutable completed tasks (except narrow coordinated employee-deletion assignee cleanup), permanent employee/audit identities, and split 5-minute OTP verification proofs verified via Testcontainers PostgreSQL 18.
- **Frontend security**: No protected data in `localStorage`/`sessionStorage`; synchronous `AuthorizationEpoch` invalidation and `cancelQueries`/`removeQueries` cache clear via `SessionProvider` + `protectedQueryKey`; `credentials: 'include'`, `cache: 'no-store'`, `X-CSRF-Token`, and `Idempotency-Key` without blind mutation retry verified via Vitest.


## BATCH-02 security controls — 09 December 2026

- Implemented HTTP-only session cookie (`__Host-tasky_session` in prod / `tasky_session` in dev), session-bound HMAC CSRF tokens (`v1:<hmac>`), encrypted `HttpOnly` sealed operation contexts (`__Host-tasky_op_ctx`), 30/15m idle timeouts, 12/2h absolute lifetimes, non-activity-extending sync/notification polling routes, and atomic session rotation preserving remaining lifetime on reauthentication.
- Enforced durable failed OTP attempt counters via independent committed transactions so rollback on error responses cannot reset `failed_attempts` (`ATTEMPTS_EXHAUSTED` after 5 failures); enforced 60s resend cooldown and split-proof single-use consumption (`proof_consumed_at`).
- Enforced protected system account immutability (`ADMIN`/`HEAD` blocked from `/employees/:id/name` and `/employees/:id/email-change`), non-enumerating registration/recovery OTP responses, omission of private `rejectionReason` from rejection emails, and zero auto-linking on Google email collisions (`CONFLICT-AUTH-004`).
- Enforced BATCH-03 security & integrity guarantees: peer HOD/unassigned task isolation returning non-disclosing `404`, CR-001 `Entity Name` normalization & strict rejection of legacy `companyName` (`422`), deliberate-only task opening with zero notifications (`CONFLICT-NOT-001`), HMAC-signed `view=completed` cursors bound to viewer ID + filter digest + 15-minute TTL (`400 INVALID_CURSOR`), strict completed-task immutability (`409 TASK_COMPLETED_IMMUTABLE` + PostgreSQL trigger `trg_protect_completed_task`), and private-query participant confidentiality (no Admin override: non-participating Admin sees empty filtered list on `GET /queries` and `404` on `/queries/:id` & `/replies`; notifications omit query content; reassigned prior-relationship queries lock read-only with `409 QUERY_READ_ONLY` and `404` to replaced employees lacking active task visibility).
- Enforced BATCH-04 security & integrity guarantees: protected Admin/Head safeguards (`403 PROTECTED_ACCOUNT`) and `EMP-05..09` HMAC preview tokens bound to actor/target/version/stateDigest with 15-minute expiry (`409 EMPLOYEE_PREVIEW_STALE`), Head-only `WITHOUT_TRANSFER` mode enforcement when deleting HOD (`422`), live notification destination invalidation (`NONE`) before deleting tasks, `NotificationEventReceipt` deduplication survival across delete/clear, cross-user non-disclosing `404` on notifications and `OPS-03` operation status, non-activity-extending `/api/v1/operations/` polling middleware exception, `If-Match` + `Idempotency-Key` enforcement on `TASK-12`, and `SYNC-01` strict omission of `EMPLOYEES`/`REGISTRATIONS` revision domains for `HOD` and `MEMBER`.
- Enforced BATCH-05 security & integrity guarantees: management filter rejection (`422 VALIDATION_FAILED`) for `status=COMPLETED`, `dateType=APPROVAL_DATE`, Admin `assigned-to-me`, and Member `assigned-by-me`/`UNASSIGNED`; strict `@RequiredRoles('ADMIN', 'HEAD')` enforcement (`403`) on `/dashboard/registrations` and `/dashboard/employees`; non-overriding participant checks on `/dashboard/private-queries`; non-disclosing `404` on unauthorized `/workload/:employeeId` targets (blocking Head from inspecting HOD workload and HOD/Member from peer workloads); and zero `PENDING`/`REJECTED` leakage into active employee counts (`DASH-10`).
- Verified BATCH-06 security & infrastructure hardening (`CD-24..25`): enforced `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` in Next.js (`next.config.mjs`) and API responses (`request-id.middleware.ts`); verified fail-closed rejection (`503`) of non-durable recovery journal adapters when `NODE_ENV=production`; verified SQLi resilience and CSRF blocking (`403`); verified PostgreSQL 18 `SET LOCAL ROLE app_worker` and `app_recovery_coordinator` permission denials on credential/query/business tables alongside bounded cleanup execution; recorded `pnpm audit --prod` result (`1 high` transitive `effect <= 3.22.0` CLI advisory `GHSA-7589-6fvf-x4pw` via `prisma`, isolated from compiled runtime).

## SEC-REC-02 — password-change & recovery-reset journal integration (Resolved locally — 09 December 2026)

Integrated `RecoveryJournalCoordinator.executeProtectedOperation` (`recordType: 'SECURITY_STATE_CHANGE'`) into both `ProfileService.changeOwnPassword` (`PRO-03`) and `RecoveryService.resetPassword` (`REC-03`). Both paths prepare non-secret intent digests before mutating `password_credentials`, revoke active sessions transactionally, fail closed (`503`) before mutating local state on prepare failure, and preserve committed local password/revocation safely if external finalization is pending. Verified via new unit tests in `apps/api/test/batch06-security.spec.ts` (`28/28` API Jest tests passing). Production deployment still requires binding a durable external `RecoveryJournalPort` (`Stage 16`; `RecoveryJournalCoordinator` fails closed in `NODE_ENV=production` otherwise).

## CR-002 resource authorization

The BATCH-03 participant-only read rule above is superseded by approved CR-002 §6. Task access permits reading current and historical queries. Interaction still requires authorized participation and an eligible task/relationship state. After transfer, a former assignee needs independent task access. Notifications continue to omit message content. The assignment matrix, transfer failures, query permissions and post-transfer access are exercised in the API and PostgreSQL regression suites.

## AUTH-004 — Owner decision of 12 December 2026

Require explicit intent, successful local credential verification, a verified Google identity and explicit confirmation. Email equality alone grants no access. Bind to the authenticated account and session, enforce identity uniqueness, reject replay and apply the same security journal guarantees for every role. Preserve existing session scope. The exact proof, continuation, session and notification contracts remain pending. Protected roles are included. No delegated linking or unlinking.

## AUTH-004 — 12 December 2026 · Approved amendment

Require local password reauthentication within five minutes through confirmation. Bind the single-use attempt to session, account, version, proof, state, nonce and PKCE. Protect sensitive context with encryption. Validate signature, issuer, audience, expiry, nonce and matching verified email. Enforce provider subject and account uniqueness under transaction locks. Reject stale, revoked, replayed and restricted sessions. Prepare the independent journal before mutation. Atomically associate the identity, advance account version, revoke prior sessions, issue a replacement within the original lifetime and scope, and queue one owner-only Account Security notification and one email via the outbox. Finalize after commit. For HTTP 202 use GET /api/v1/operations/{operationId} to reconcile the journal using the committed receipt without repeating association.


## Profile password change — 12 December 2026

Owner amendment applies to the original app only. All four employee roles with a local credential verify a six-digit account email OTP before choosing and confirming a new password. No current password prompt. Reuse the existing password recovery challenge infrastructure with a distinct profile scope bound to account, session, email, account version and credential timestamp. Consume the five-minute proof once. Preserve session revocation, journal, password screening, security notifications and email. This makes access to the signed-in session and mailbox sufficient for password change. Google linking, other reauthentication and isolated demo rules remain unchanged.

### REG-PRIV-001 · Resolved by owner approval · 15 December 2026

The owner explicitly accepted public account status disclosure for REG-01 only. This supersedes the earlier generic registration feedback requirement. POST /api/v1/registration/email/otp returns HTTP 200 for valid requests within limits. A new address receives accepted=true with expiresInSeconds and resendCooldownSeconds after the OTP is queued. The demo uses local mail only. Existing addresses receive accepted=false with status ACTIVE (sign in), PENDING (await review) or REJECTED (sign in to reapply). No new code is issued for these addresses. Never include identity, role or rejection remarks in the public result.

Anyone entering an address can now discover its account state. Preserve rate limits, CSRF checks, normalized email matching, OTP proof and registration approval. Password recovery and profile verification retain their existing response contracts.

## CR-003 · Assignee transfer authority · 15 December 2026

Task visibility does not confer transfer permission. Only active personal assignees can transfer. Match the locked sender role to the session and apply destination exclusions under lock. Recalculate access after transfer.

## CR-004 · 17 December 2026

CR-004 §§5–6, 14–25. Global employee guard and CSRF plus explicit active-account checks, tab binding, ordered row locks and parameterized pair queries. Only incoming visible IDs may be marked read. No emails or task-derived privileges. Polling cannot refresh idle time. No-store and account-scoped in-memory cache with expiry. Rate limits 40 sends and 300 other requests per account per minute. No content or participant pair logged. Access by host and database operators remains a deployment concern.


## CR-005 · Personal task reminders · 18 December 2026

CR-005 §§5–7, 26–28. Owner-only bulk reads and writes, no administrator override. Non-owner rows omitted. Writes validate role, status, relationship and version under lock. No shared task response contains reminders. No email or chat. New worker function uses fixed search path and denies PUBLIC execution. See security current requirements.


## CR-006 v1.1 · 21 December 2026

CR006-A resolved. Enforce current-owner identity on locked tasks, expected versions, strict transfer body in both controller and transaction, existing CSRF, task visibility and destination authorization. Only worker runtime role gets dispatch function execution. Recheck eligibility and omit inaccessible task details. No delivery by email or external channels.

## Stages 5–8 · 21 December 2026 · Local verification

CR-006 migration deployed locally on original and demo. All 27 pre-existing application tables matched immediately after deployment in each database. This supersedes earlier local rollout and 100-session blockers. [Test register](TEST_REGISTER.md#expanded-full-stack-and-capacity-evidence) records 500-account results on both builds. The standard build now uses the demo's Webpack option because the default Turbopack build could not bind its helper port. No runtime security controls relaxed. Patched transitive Effect, glob and minimatch via pnpm overrides. Full audit clean. Build, lint, types, boundary check and final 20 public browser checks passed.

Real accounts untouched by login tests per owner. Original web and API tested locally without starting the original email worker. Demo uses its development mail sink. Live Google consent and external delivery remain deferred. Production hardening, hosting, recovery drill and client sign-off remain separate. No new business conflict.

## Stages 5–8 · Isolated browser and security retest · 22 December 2026

Original and rebuilt demo passed the local scenarios described in the [test register](TEST_REGISTER.md#isolated-rendering-and-security-retest). [Aggregated results](stage8-render-results.json). The 100 sessions per build included four rendered Chromium sessions and 96 background clients. Real accounts, live Google consent and external mail remained excluded. Independent assessment and hosted security checks remain open. No new business conflict, production rollout, schema or API change.

## Stage 16 · Local infrastructure verification

Production requires HTTPS, secure cookies, separate pinned chat TLS and persistent receipts. Local checks used restricted PostgreSQL roles. Confirm hosted grants and separate Neon projects before release. [Runbook](../operations/STAGE_16_RUNBOOK.md)

## Neon chat cleanup verification

Owner approved UPDATE(id) only on public.chat_message for tf_chat_worker. The enabled BEFORE UPDATE OF id statement trigger rejects worker updates with SQLSTATE 42501. Keep trigger and grant together. Worker cannot read body or change body or seen.

## Render Free service plan

Separate API and worker credentials prepared in local ignored files with mode 0600. No secrets uploaded. Live provider credentials excluded from smoke tests.

## Vercel frontend preparation

Only the server API origin and public API base path were set. No database, OAuth, session or Resend secrets uploaded. Preview deployments disabled.

### Resend preparation — 24 December 2026

Created two sending-only keys scoped to mail.hsmehta.com. Application key shared for API immediate delivery and worker retries. Separate monitor key and approved recipient. Local files mode 0600 and ignored by Git. No existing credentials rotated.

### Stage 16 public pages and preflight — 24 December 2026

Production configuration checked locally for HTTPS, secure cookies, API-only session and OAuth secrets, CORS origin, CSRF guard, no-store responses, DB role separation, verify-full TLS, private file modes and distinct monitor credentials. CSRF now checks UTF-8 byte lengths before timingSafeEqual. ROTATE the Google secret exposed in chat before release. Live credential validity and hosted controls unverified.

## Stage 16 pre-deployment review · 24 December 2026

GHSA-f763-mv98-7rv9 affected mysql2 3.24.4 through Prisma. The PostgreSQL runtime has no identified MySQL query path. Scoped the override to prisma>mysql2 3.25.0 and refreshed the frozen lock. Production audit returned no known vulnerabilities. No exact match for the sampled staged credentials in tracked main content. Rotate the disclosed OAuth secret before provisioning.


### CR-007 · Application availability and automatic recovery

CR-007 does not retry mutations or OAuth callbacks. Readiness is independent of authorization. Session checks still govern protected routes. Worker status exposes a boolean only. Google gateway failure redirects omit callback parameters and use no-store and no-referrer.

### CR-008 · Office-hour reliability

Recovery defaults off. Server-side key only, fixed Render targets, no redirects, persistent claim and cooldown. Monitor reads no employee data.
