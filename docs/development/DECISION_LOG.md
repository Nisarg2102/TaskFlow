# CD-00 decision log

The owner authorized corrections to TECH-REC-001, CR-001 technical design and the development/project-structure plans in this chat. Those instructions persist; do not request the same permission solely because legacy source text remains. Recommendations made during CD-00 are not automatically approved.

| ID | Decision and source | Status |
|---|---|---|
| DEC-001 | CR-001 v2.0 explicit business amendment controls completed retention/history and Entity Name | Established business baseline |
| DEC-002 | User “fix it by your understanding” and “you have my requirements fix by fulfilling them” authorized the documented technical reconciliations | Preserve selected resolutions; verify exact scope/source consistency |
| DEC-003 | User “correct it” authorized DEV-PLAN v2.1 and PRJ-STR v1.1 | Current corrected working planning baseline |
| DEC-004 | Current assignment permits analysis/control records only; CD-01 waits for owner's approval | Active boundary |
| DEC-005 | Stage 16 provider selection postponed | No provider or paid-service approval inferred |

New unresolved decisions will be recorded with options and source evidence as the remaining analysis proceeds. No new business decision has been approved by this batch.

| DEC-006 | Owner progressive verification amendment authorizes CD-01 and explicitly supersedes DEC-004’s requirement to finish all CD-00 before CD-01. | Approved; outstanding module-level checks and unresolved decisions remain gates |

| DEC-007 | Owner selected `task_readable_id_seq` and `registration_readable_id_seq` as canonical sequence names for CONFLICT-DB-001 on 09 December 2026. | Approved; use consistently across schema, allocation and recovery |

| DEC-008 | Category B internal technical decision for CD-03/CD-04 idempotency reservation gap: use transaction-scoped `pg_advisory_xact_lock` on a domain-separated 64-bit SHA-256 digest of `(scope_type, scope_fingerprint, operation, idempotency_key)` at Lock Rank 1, followed by exact tuple lookup and single immutable `INSERT` into `app.idempotency_records` on commit. Preserves immutable non-null `response_status` without provisional rows. | Implemented & verified by `apps/api` and `tests/database/cd04-infra.test.ts` |
| DEC-009 | Category B internal technical decision for Prisma 7 monorepo driver integration: use Prisma 7 `prisma-client` generator (`moduleFormat = "cjs"`, `output = "../src/generated/prisma"`) with `@prisma/adapter-pg` and `pg.Pool` (connection string without `?schema=app` so Prisma addresses `"app"."..."` while `_prisma_migrations` remains isolated). | Implemented & verified by `@tasky/database` build & PostgreSQL 18 tests |
| DEC-010 | Owner defers selection and purchase of independent recovery storage until Stage 16. Keep the recovery port provider-independent and use isolated local fixtures for verification. | Approved for local development. Production independent storage and replay remain pending. |

## Owner-approved password amendment — 11 December 2026

New passwords require 8–128 Unicode code points after NFC normalization, without composition rules. This supersedes prior 15-character requirements across roles and creation flows. Existing credentials remain valid. Compromised-password screening, Argon2id, and other authentication controls remain required. The shorter minimum reduces resistance to guessing for weak passwords. Historical source documents retain their original text and are superseded on this point. Verification in progress.

## DEC-DEMO-001 — Isolated demo cleanup exception

Approved by the owner on 11 December 2026. Permit trigger bypass exclusively for confirmed, marker-verified cleanup of the dedicated local demo database. Preserve schema, migrations, Admin and Head credentials and all non-demo databases. Require exclusive coordination with demo services and explicit confirmation. See CONFLICT-DEMO-001.

## DEC-CR002-001 — Owner-approved collaboration amendment

The owner approved the supplied CR-002 business decisions on 11 December 2026. Task viewers may read existing and future query conversations; interaction remains participant controlled. Member-to-Member transfer is direct, resets status to Assigned, preserves current assigner and requires no reason. Existing management relationships survive role changes. A deletion successor must be selected for managed unfinished tasks. The owner approved any active employee as successor if they are neither the employee being deleted nor the current assignee of any affected task. Existing self-verification restrictions also apply. The authority and evidence are indexed in REQUIREMENTS_MATRIX.md and TEST_REGISTER.md.


## Personal dashboard and Organization Tasks · 12 December 2026

Owner approved applying the preview to the project. Current assignment responsibility defines personal involvement. Organization Tasks reuses active Task Log visibility. The dashboard requests INVOLVED explicitly to preserve default API behavior for existing callers.

## 12 December 2026 — Management workload and active Task Log

Admin sees active workload for all active Head, HOD and Member accounts. Head and HOD see themselves and active employees eligible under CR-002 §3. Members see only themselves. Workload counts assigned unfinished tasks regardless of assigner. Head sees active HOD tasks and HODs see active Head and peer HOD tasks in Task Log, alongside existing access. Shared query reading follows task access under §6. Personal Overview and Analytics, historical access, unassigned visibility and mutation rights remain unchanged.

## AUTH-004 — Owner decision of 12 December 2026

Admin, HOD (Head), HOD and Member have equal eligibility to link their own Google identity under My Profile → Account Security → Sign-in Methods. This supersedes any role-only exclusion for protected accounts. No role can link another person's identity. Preserve the local password and allow either login method on the same account. Keep identity, permissions, role, protected status, registration history, tasks and all unrelated protected-account restrictions. Never provision a second Admin or Head, promote an applicant or bypass approval. Unlinking is outside scope.

Role eligibility is approved for Admin, Head, HOD and Member. Only the authenticated account may be targeted. Existing login and reauthentication remain separate from linking. POST /auth/google/link and POST /auth/google/link/confirm, callback continuation, database attempt storage, five-minute proof limit, matching-email restriction, session rotation and notification handling remain proposals. No additional route is approved or registered by this decision.

## AUTH-004 — 12 December 2026 · Approved amendment

Admin, HOD (Head), HOD and Member may link their own verified Google identity from My Profile → Account Security → Sign-in Methods. Preserve password login, account identity, approval, protections, history and tasks. No delegated linking, automatic email-based linking, unlinking or access elevation. Prepare the independent journal before mutation. Atomically associate the identity, advance account version, revoke prior sessions, issue a replacement within the original lifetime and scope, and queue one owner-only Account Security notification and one email via the outbox. Finalize after commit. For HTTP 202 use GET /api/v1/operations/{operationId} to reconcile the journal using the committed receipt without repeating association.


## Profile password change — 12 December 2026

Owner amendment applies to the original app only. All four employee roles with a local credential verify a six-digit account email OTP before choosing and confirming a new password. No current password prompt. Reuse the existing password recovery challenge infrastructure with a distinct profile scope bound to account, session, email, account version and credential timestamp. Consume the five-minute proof once. Preserve session revocation, journal, password screening, security notifications and email. This makes access to the signed-in session and mailbox sufficient for password change. Google linking, other reauthentication and isolated demo rules remain unchanged.

### REG-PRIV-001 · Resolved by owner approval · 15 December 2026

The owner explicitly accepted public account status disclosure for REG-01 only. This supersedes the earlier generic registration feedback requirement. POST /api/v1/registration/email/otp returns HTTP 200 for valid requests within limits. A new address receives accepted=true with expiresInSeconds and resendCooldownSeconds after the OTP is queued. The demo uses local mail only. Existing addresses receive accepted=false with status ACTIVE (sign in), PENDING (await review) or REJECTED (sign in to reapply). No new code is issued for these addresses. Never include identity, role or rejection remarks in the public result.

Anyone entering an address can now discover its account state. Preserve rate limits, CSRF checks, normalized email matching, OTP proof and registration approval. Password recovery and profile verification retain their existing response contracts.

## CR-003 · Assignee transfer authority · 15 December 2026

CR-003 supersedes CR-002 §8 only for assignee transfer eligibility. Keep MEMBER_TRANSFER as the historical event identifier across all eligible roles to avoid changing stored history or consumers.

## CR-004 · 17 December 2026

Owner confirmed immediate bilateral purge on employee deletion. Use a canonical unordered UUID pair derived from unexpired messages. Receipts and retry keys live on the message. Derive CHAT_UNREAD from unread incoming rows and show it separately from permanent inbox actions. Use two locally isolated volatile PostgreSQL 18 clusters for original and demo. No provider selection or production change.


## CR-005 · Personal task reminders · 18 December 2026

Owner approved CR-005 §§1–40 and a recovery pause with Stage 16 journal deferral. Use deletion for cancellation, existing receipt retention and notification-linked trigger metadata. Use server-relative intervals or an explicit Asia/Kolkata wall time. The existing bell linked to the full page, so a latest-five control was added beside it using the existing recent endpoint.


## CR-006 v1.1 · 21 December 2026

Option A approved by owner. Current assigner only, never an Admin override. Transfer automatically retains the deadline. Reassignment may replace it. Use directive §§14 and 19–21 defaults for late pending submissions, unassigned and changed recipients. Preserve delivery deduplication through a revision UUID and immutable notification receipts.

## Stages 5–8 · 21 December 2026 · Local verification

CR-006 migration deployed locally on original and demo. All 27 pre-existing application tables matched immediately after deployment in each database. This supersedes earlier local rollout and 100-session blockers. [Test register](TEST_REGISTER.md#expanded-full-stack-and-capacity-evidence) records 500-account results on both builds. The standard build now uses the demo's Webpack option because the default Turbopack build could not bind its helper port. No runtime security controls relaxed. Patched transitive Effect, glob and minimatch via pnpm overrides. Full audit clean. Build, lint, types, boundary check and final 20 public browser checks passed.

Real accounts untouched by login tests per owner. Original web and API tested locally without starting the original email worker. Demo uses its development mail sink. Live Google consent and external delivery remain deferred. Production hardening, hosting, recovery drill and client sign-off remain separate. No new business conflict.

## Stage 8 endurance · 22 December 2026

Both web builds passed the isolated fixed-rate test with 500 accounts, 100 authenticated clients, 108,000 successful writes over 10,810 seconds each. [Measurements](endurance-results.json) and [scope](TEST_REGISTER.md#endurance-method-and-limitations). No production deployment, migration or use of real accounts. No new requirements conflict. Earlier variable-rate latency failure remains distinct. No certification of spike capacity or production hosting.

## INFRA-005 · Owner selection of chat hosting

Use a second Neon Free project exclusively for temporary chat. The Render API and processor share this chat project through separate restricted credentials. Keep the business project separate. Preserve local and demo isolation. Provider selection is approved. CR-004 backup exclusions, 24-hour access limit and employee purge remain in force. No production activation or retention change implied.

### INFRA-005 · Chat expiry confirmed
The owner accepts earlier loss on Neon sleep or restart. Each message expires at most 24 hours after sending for both participants, regardless of read time. Exclude expired messages from threads, previews and unread counts immediately. Delete expired rows on cleanup, including catch-up after downtime. Keep employee deletion purge and backup exclusions. Physical erasure at the exact expiry instant is not established.

## DR-NEON-01 · [Interim recovery decision](../operations/MASTER_INFRASTRUCTURE_SPECIFICATION.md#7-main-database--neon-postgresql)

Owner approved Neon Free as the only interim business recovery provider. Defer 30-day retention and independent recovery until upgrade. Keep chat excluded and existing runtime protections intact.

## Seasonal monitoring and immediate email

The final specification §§2–9 supersedes worker-only first delivery and fixed office monitoring. Immediate processing applies to every existing committed email. Preserve retries, business rules and unrestricted hours. See [review](../operations/DELIVERY_READINESS.md).

## Stage 16 · Hosting and existing mail

Keep both Render services free. Immediate dispatch applies to existing mail only. Preserve the current notification catalog. The [deployment review](../operations/STAGE_16_GAP_REPORT.md) records the selected domains and unresolved restrictions. Implementation remains paused.

## Stage 16 · Independent monitoring

Cloudflare Workers Free and Cron Triggers with dedicated D1 Free state and 30-day history replace the prior monitoring proposal. Resend Free sends infrastructure alerts only to the designated administrator. No additional TaskFlow email events.

## Stage 16 · Hosting and branch decisions

Vercel Hobby selected for now. Master is the development branch and main is production. DR-NEON-02 removes independent journal provisioning from all planned phases. Neon Free remains selected. No plan change, implementation or deployment authorized.

## Stage 16 · Planning complete

Use a 30-second timeout per health request, a 10-second retry delay and a 90-second cold-start grace period. Switch seasons manually. Confirm downtime after two consecutive failed cycles per service and recovery after one successful cycle. Suppress duplicate downtime alerts throughout each continuous outage. Preserve existing email verification and security notification routing.

## Stage 16 · Local infrastructure verification

DR-NEON-02 uses business database receipts for restart continuity only. Independent recovery is excluded. Manual normal and peak monitoring windows use exclusive stop times. [Runbook](../operations/STAGE_16_RUNBOOK.md)

## Stage 16 fresh production start

ST16-FRESH-01 — Owner selected a fresh production database. Reuse the empty migrated Neon projects. No local or demo data import. Admin and Head details will follow. No initialization authorization was given.

## ST16-POLICY-01 · Public policies

The project owner approved the Privacy Policy and Terms of Service for H S Mehta & Associates with the wording “Effective upon official production launch.” Both pages use nisarg21022006@gmail.com for support and privacy requests. Publication is separate from content approval.

25 December 2026 — Owner authorized invitation-only setup and one message per designated protected mailbox. A 24-hour opaque invitation proves mailbox access on password submission. No operator-set passwords, registration approval changes or launch release.


### CR-007 · Application availability and automatic recovery

CR-007 starts checks at 08:30 IST. Separate Render Free API and worker remain unchanged. Confirm after two rounds, escalate after 15 and 30 minutes from confirmation, recover after one healthy round. Frontend recovery uses readiness reads only.

### CR-008 · Office-hour reliability

CR-008 supersedes both seasonal windows. Monday–Saturday IST, probe both services every five minutes from 08:15 through 20:30 inclusive. Office target 08:30–20:30. Sunday closed for monitoring. User access remains unrestricted by time. Automatic restart stays opt-in.

### CR-008 routing recovery · 1 January 2027
Retain independent probes and direct confirmation. Use existing fixed public status routes as optional recovery traffic only on a 502. No application credentials, new provider, change to monitoring hours, or change to restart limits.
