# Stage 16 local implementation and release gates

Master is the preparation branch. Owner-authorized provider preparation is recorded below and in the development handover. No release or DNS change is authorized. See [gap report](STAGE_16_GAP_REPORT.md) for DNS and provider procedures.

## Current release checkpoint · 25 December 2026 IST

Hold public release. Earlier Blueprint and empty Vercel project notes below describe initial provisioning only. Do not recreate services. Personal preview is ready, Render API runs af6eb06 and worker runs 70ebd08. Only API auth changed between these revisions. Both track main with automatic deployment off. Use reviewed original main for release, excluding demo tooling. Verify monitoring checks on both release branches before activation.

1. Before cutover confirm commercial hosting eligibility, the approved release SHA, protected operator identities and authorization. Preserve the personal preview settings separately. Never import test records. Stop test traffic and isolate the test frontend from production before switching services.
2. Recheck both fresh Neon main branches. During an approved maintenance window quiesce both services and switch both database connections and chat host together, retaining distinct restricted credentials. Restore the production app origin, secure cookies and both callbacks. Keep public access closed until verified. On failure keep processing stopped and isolate any new writes before rollback.
3. The archived cPanel printout lists 32 records and both matching nameservers. Reconfirm access and export a current zone with TTLs before changes. Preserve existing mail alias, MX, SPF and website. Confirm provider targets for taskflow and api at cutover. Resend has four proposed records below, including the tracking CNAME. Verify which are required with tracking disabled. Avoid replacing any existing record.
4. Google Audience is External / Testing. The exposed secret remains a risk. Verify public policy URLs and delivery after approval. Keep the local monitoring trigger empty until authorized. Recheck the two service origins, D1 and alert delivery before enabling the schedule.

## Release sequence after separate authorization

1. Review the Master diff and successful CI before promoting a tested revision to main. Do not import the Render blueprint or connect production Git integrations during local testing. Initial provisioning can start a deploy even with automatic deploys disabled.
2. Rehearse on an isolated Neon PostgreSQL 18 branch with restricted credentials. Validate role creation and grants. Apply versioned migrations once using the direct migrator connection with pnpm --filter @tasky/database exec prisma migrate deploy. Preserve the prior outbox migration. The new 20261224090000_operation_receipts migration is additive. Keep owner credentials out of runtime settings. Use separate logins inheriting app_api and app_worker with verified TLS.
3. Use a separate Neon project and chat_original database for packages/database/chat/init.sql. Verify unlogged table support and restricted chat grants. Pin CHAT_DATABASE_HOST exactly to the chat endpoint and use CHAT_DATABASE_URL ending /chat_original?sslmode=verify-full. Confirm separate project IDs in Neon. Different endpoint names alone cannot prove project isolation. Chat expires at 24 hours and can disappear earlier on suspension.
4. Review render.yaml for both Free web services. Supply every sync-disabled value securely. Share the outbox key across services. Check the API and worker liveness and readiness paths independently. For a restore keep both applications stopped until stale outbox, operation receipts, deleted identities and assignment state have been reconciled. Keep both recovery pause flags at 1 for restored reminder and deadline processing until reviewed. These flags do not stop email. Receipts share the restore point and cannot establish independent recovery. No 30-day business retention guarantee.
5. Configure Vercel Next.js root apps/web with access to workspace dependencies, install from repository root with pnpm install --frozen-lockfile and build from root with pnpm --filter "@tasky/web..." run build. Set APP_INTERNAL_API_ORIGIN=https://api.hsmehta.com and NEXT_PUBLIC_API_BASE_PATH=/api/v1. Verify same-origin cookies, redirects, CSRF, Google callback and reauthentication paths from render.yaml. The selected Hobby plan remains a commercial launch restriction.
6. Verify sender DNS, OAuth configuration and the real worker URL. Follow [monitor setup](../../monitoring/README.md). Exercise provider delivery only with approval. Confirm the 09:00 IST deadline job and real cold starts, retries, health checks and resource usage before sign-off. Shared free service hours may expire before month end.
7. Roll back by stopping processing and reverting to the last compatible application revision. Preserve additive tables and pending outbox jobs. Reconcile uncertain provider responses before resuming. Never reset production data.

## Local evidence

The workspace build, lint, type checks, shared package boundaries and formatting passed. The six unit suites passed 224 tests. PostgreSQL 18 passed 44 tests including restore, immediate mail and operation receipts. The 10-test infrastructure file also passed with a restricted worker login. Playwright passed 26 checks on isolated data. Three monitor tests passed with simulated time and provider responses. Miniflare ran the D1 migration and outage scenario locally. These checks do not certify hosted resource limits, commercial eligibility, external delivery, Google consent, production recovery or deployment.

## Render planning checkpoint

The [pending Render preview](https://dashboard.render.com/blueprint/exs-dcmdtbm8bjmc73fvp1ig/sync/exe-dcmj2l8ae00c73dih1eg) targets main fecab18. Both Singapore services use main. Automatic sync and automatic deploys are off. No resources have been created. First approval starts deployment. Leave the preview unapplied and compare its commit to the release before approval.

| Planned Free service | Region    | Health probe        | Readiness            |
| -------------------- | --------- | ------------------- | -------------------- |
| taskflow-api-psct    | Singapore | /api/v1/health/live | /api/v1/health/ready |
| taskflow-worker-psct | Singapore | /health/live        | /health/ready        |

Both services run the Node web runtime from main. The original-only promotion is complete. Before first approval review and promote the tested revision, check the production Blueprint source and re-plan against the approved revision. Verify the Git provider has access. Another Free web service already shares this workspace. Review available hours before activation.

Local .env.render.api and .env.render.worker are private mode 0600, Git-ignored, and contain distinct pooled credentials, the shared outbox key and an API-only session secret. Preserve these values. Use sync-disabled fields in the pending plan to supply credentials at activation. Do not import development provider credentials. The approved RESEND_API_KEY is staged locally for both services. Google credentials are staged for the API only. Review the unresolved Google secret exposure before importing credentials. Verify the sender domain and OAuth redirects before live testing. Render supplies PORT. Use the actual worker URL for monitoring after activation.

## Vercel Hobby preparation

[taskflow-web settings](https://vercel.com/hi-6b33/taskflow-web/settings) are saved on Hobby with no Git link or deployments. The project uses Next.js, Node 24.x, Singapore functions, apps/web root, access to shared workspace files and disabled preview deployments. Install from apps/web with `cd ../.. && pnpm install --frozen-lockfile --prod=false` and build with `cd ../.. && pnpm --filter "@tasky/web..." run build`. Production only uses APP_INTERNAL_API_ORIGIN=https://api.hsmehta.com and NEXT_PUBLIC_API_BASE_PATH=/api/v1. No database or service credentials belong here.

Before commercial release resolve the [Hobby terms](https://vercel.com/legal/terms). After separate approval, connect GitHub, verify the production branch, attach the custom domain and test live HTTPS, OAuth redirects, cookies and all three proxies. Git connection can trigger deployment. No custom domain or DNS changes during preparation.

## Resend preparation — 24 December 2026

Registered [mail.hsmehta.com](https://resend.com/domains/afe02fd3-23e6-4c46-8a55-65e4043fdab7) in ap-northeast-1 for outbound mail only. Open and click tracking off. Use TaskFlow <support@mail.hsmehta.com> for existing messages only. Application and monitor share 100/day and 3,000/month. A quota or provider outage can prevent monitoring alerts too.

After separate DNS approval, compare current provider values before adding records under hsmehta.com. No DNS writes made.

| Name                   | Type  | Provider value                                                                                                                                                                                                             |
| ---------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| resend._domainkey.mail | TXT   | p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDkAoGhkvll49FB+nBuMWIWUR+iOD7O1QismzfVChuwhvrWZRPO4e9gjnGceksoDo+g5cRkDyTCUWo6zfAgod+TQYqc2E1q7BNaguiR47ogexjJKyDeKNlLFTnljl0SSN4ABcDw7ubG2hm3z2VcD1HfYMUMeMBgeHTUaXcuCVayZQIDAQAB |
| send.mail              | MX    | Priority 10, feedback-smtp.ap-northeast-1.amazonses.com                                                                                                                                                                    |
| send.mail              | TXT   | v=spf1 include:amazonses.com ~all                                                                                                                                                                                          |
| rsend.mail             | CNAME | send.forge.rmta.net                                                                                                                                                                                                        |

Wait for verified status. After deployment approval, transfer the staged application key through Render secret settings on both services. Use monitoring/.dev.vars.resend only for the scheduled Worker secrets (RESEND_API_KEY and ALERT_EMAIL_TO). Never commit these files. With delivery approval verify OTP and monitoring delivery separately before activating the schedule.

## Stage 16 preflight and public policies

Use https://taskflow.hsmehta.com/about as the public Google homepage. The root enters the dashboard. Link https://taskflow.hsmehta.com/privacy-policy and https://taskflow.hsmehta.com/terms-of-service in Branding after both work publicly on the verified domain. The owner approved both policies for H S Mehta & Associates, effective upon official production launch. The support and privacy contact is nisarg21022006@gmail.com. This does not change the outbound sender.

1. The owner declined rotation of the disclosed OAuth secret. Exposure remains unresolved. Rotation and disabling the old value remain recommended. Review separation from localhost. Verify both callbacks against render.yaml. A matching URL alone cannot establish OAuth success.
2. Use a clean isolated runner with Node 24.15.0 and locked dependencies. Run the existing workspace CI sequence including the API CSRF suite, web build, Playwright public pages, axe and mobile checks. Inspect the release diff for secrets. Include the restricted chat SQL for reproducibility, without replaying the existing Neon grant. Confirm the reviewed revision on main before first Render approval.
3. Before enabling users, obtain authorized Admin and Head identities and confirm mailbox ownership independently. The system account helper in packages/database/prisma/seed/system-accounts.seed.ts marks email verified. Use only a reviewed one-time operator procedure with validated credentials and Argon2id hashes. Never run development or demo seeds. Verify singleton roles and initial sync records before opening registration. No bootstrap was run.
4. After separate release authorization verify public pages without cookies, redirects, CSRF and role isolation, then test real sign-in, OTP, alert delivery and worker recovery with authorized test identities. Follow the rollback steps above on failure.

## Pre-deployment review of d9ac8a1 and local dependency correction

The original-only main revision passed GitHub checks. The patched main and Master revisions passed CI. Keep demo tooling on Master.

- All twelve migration checksums matched Neon. Four restricted pooled logins passed read-only role checks with verify-full. Main had zero accounts and tasks. Chat had zero messages, one protective trigger and unlogged storage. The owner selected a fresh start. Protected identities are deferred.
- Public DNS returned ns3.niftysolutions.co.in and ns4.niftysolutions.co.in. Preserve mail.hsmehta.com CNAME hsmehta.com (observed TTL 14400), apex MX, website and existing SPF. The proposed API, frontend and three Resend record names returned NXDOMAIN. At cutover export the authoritative zone first. Verify control of this zone before assuming cPanel writes are authoritative. Recheck provider targets and TTLs. On rollback remove only new entries and restore any changed records from that export.
- Vercel had no deployment or domain. Both production proxy settings matched. The project must remain disconnected during preparation. Verify root, install and build settings again when connecting.
- D1 taskflow-monitor contains migration 0001_monitor.sql and the three application tables. Local cron and public routes remain disabled. Add the real worker URLs only after provisioning. Resend sender verification has not started.
- Treat the exposed OAuth secret as compromised. The owner chose to retain it. Verify public policy URLs and Google publishing after launch authorization. Never use production mail for rehearsals. Preserve the approved Neon-only recovery limits. Keep restored jobs paused until the reconciliation procedure above is complete.

## Fresh production start

Reuse the migrated taskflow-main and taskflow-chat projects. Do not reset, import local records, multiply projects or run demo seeds. A read-only check returned zero rows across all 29 app tables and zero chat messages. Migration metadata is outside these counts.

1. Keep registration and public access closed until operator setup is authorized. Before any writes, recheck the intended Neon project, migration checksums and empty business tables. Stop on unexpected records and investigate without deleting them.
2. Await both protected identities and separate authorization. Verify mailbox ownership independently because the helper sets emailVerifiedAt. Validate distinct normalized addresses and credentials under the existing policy. Use the system account helper with Argon2id hashes in a private operator session. Keep inputs out of Git, shell history and logs.
3. Verify exactly one protected ADMIN and one protected HEAD with the intended identities, two credentials and nine synchronization rows each. A retry preserves existing role holders. Stop on an identity mismatch. Confirm no tasks, requests or queued emails before opening registration.
4. Before DNS changes obtain an authoritative zone export with TTLs. Public lookups are partial. Preserve the existing mail alias. Use the current targets supplied by Vercel and Render after provisioning. Recheck Resend records in its dashboard.

Google setup steps 1–4 were owner-confirmed. Public publishing and live OAuth remain untested. The public contact link uses the owner-approved Gmail address. Delivery has not been tested.

## Closed production setup

Set TASKFLOW_LAUNCH_HOLD=1 on the Render API before switching to fresh databases. Only GET requests to /api/v1/health/live and /api/v1/health/ready pass through. Other application requests return 503. Keep the hold enabled until separately authorized. To release, set it to 0 and redeploy the API after operator setup.

### Protected setup amendment — 25 December 2026

The owner approved invitation-only initialization for the two protected roles, superseding the manual password bootstrap for this launch. While TASKFLOW_LAUNCH_HOLD=1 and TASKFLOW_INVITATIONS is configured, only GET auth/csrf and POST auth/initial-access are additionally admitted under /api/v1. All other business routes stay closed. Removing the manifest revokes outstanding invitations after redeployment.

Use the original build. Run scripts/ops/initial-access.mjs prepare with a new private file path and the two approved ADMIN and HEAD fullName and email fields on stdin. Use the verified HTTPS origin and outbox key. The one-time operator outbox commits both invitations together in an encrypted private batch outside the repository. Load only the decrypted manifest (names, addresses, SHA-256 digests and absolute expiry) into the API environment through a private operator channel. Do not log it. The web app needs no secrets. Test CSRF, hold, production permissions and page availability before running send against that same file and manifest with the verified Resend sender. Use a single operator. Resend idempotency keys survive retries. Acceptance replaces each encrypted proof with a receipt. Do not regenerate or resend after acceptance without authorization.

Validity is 24 hours from preparation. Avoid browser history, tracing or screenshot capture with live proofs. Opening a link does not redeem it. Recipients choose their own passwords. Confirm expected verified identities, two credentials and nine sync revisions per role before removing the manifest. Do not run a seed, open registration or release the hold as part of invitation delivery.
