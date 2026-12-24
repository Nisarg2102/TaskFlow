# Stage 16 local implementation and release gates

Master is the preparation branch. Owner-authorized provider preparation is recorded below and in the development handover. No release or DNS change is authorized. See [gap report](STAGE_16_GAP_REPORT.md) for DNS and provider procedures.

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

The owner authorized a pending plan only. [Render preview](https://dashboard.render.com/blueprint/exs-dcmdtbm8bjmc73fvp1ig/sync/exe-dcmdtc68bjmc73fvp3o0) reads render.yaml at Master revision 7a2511e. Reuse this Blueprint. Automatic sync, service automatic deployment and previews are off. The first approval creates services and starts deployments. Leave it pending until separately authorized.

| Planned Free service | Region | Health probe | Readiness |
|---|---|---|---|
| taskflow-api-psct | Singapore | /api/v1/health/live | /api/v1/health/ready |
| taskflow-worker-psct | Singapore | /health/live | /health/ready |

Both services run the Node web runtime from main. At planning main still contained only the initial commit. Before first approval review and promote the tested revision, check the production Blueprint source and re-plan against the approved revision. Verify the Git provider has access. Another Free web service already shares this workspace. Review available hours before activation.

Local .env.render.api and .env.render.worker are private mode 0600, Git-ignored, and contain distinct pooled credentials, the shared outbox key and an API-only session secret. Preserve these values. Use sync-disabled fields in the pending plan to supply credentials at activation. Do not import development provider credentials. The approved RESEND_API_KEY is staged locally for both services. Google credentials are staged for the API only. Replace the disclosed Google secret before importing any credentials. Verify the sender domain and OAuth redirects before live testing. Render supplies PORT. Use the actual worker URL for monitoring after activation.

## Vercel Hobby preparation

[taskflow-web settings](https://vercel.com/hi-6b33/taskflow-web/settings) are saved on Hobby with no Git link or deployments. The project uses Next.js, Node 24.x, Singapore functions, apps/web root, access to shared workspace files and disabled preview deployments. Install from apps/web with `cd ../.. && pnpm install --frozen-lockfile --prod=false` and build with `cd ../.. && pnpm --filter "@tasky/web..." run build`. Production only uses APP_INTERNAL_API_ORIGIN=https://api.hsmehta.com and NEXT_PUBLIC_API_BASE_PATH=/api/v1. No database or service credentials belong here.

Before commercial release resolve the [Hobby terms](https://vercel.com/legal/terms). After separate approval, promote reviewed code to main, connect GitHub, verify the production branch, attach the custom domain and test live HTTPS, OAuth redirects, cookies and all three proxies. Git connection can trigger deployment. No custom domain or DNS changes during preparation.

## Resend preparation — 24 December 2026

Registered [mail.hsmehta.com](https://resend.com/domains/afe02fd3-23e6-4c46-8a55-65e4043fdab7) in ap-northeast-1 for outbound mail only. Open and click tracking off. Use TaskFlow <support@mail.hsmehta.com> for existing messages only. Application and monitor share 100/day and 3,000/month. A quota or provider outage can prevent monitoring alerts too.

After separate DNS approval, compare current provider values before adding records under hsmehta.com. No DNS writes made.

| Name | Type | Provider value |
| --- | --- | --- |
| resend._domainkey.mail | TXT | p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDkAoGhkvll49FB+nBuMWIWUR+iOD7O1QismzfVChuwhvrWZRPO4e9gjnGceksoDo+g5cRkDyTCUWo6zfAgod+TQYqc2E1q7BNaguiR47ogexjJKyDeKNlLFTnljl0SSN4ABcDw7ubG2hm3z2VcD1HfYMUMeMBgeHTUaXcuCVayZQIDAQAB |
| send.mail | MX | Priority 10, feedback-smtp.ap-northeast-1.amazonses.com |
| send.mail | TXT | v=spf1 include:amazonses.com ~all |
| rsend.mail | CNAME | send.forge.rmta.net |

Wait for verified status. After deployment approval, transfer the staged application key through Render secret settings on both services. Use monitoring/.dev.vars.resend only for the scheduled Worker secrets (RESEND_API_KEY and ALERT_EMAIL_TO). Never commit these files. With delivery approval verify OTP and monitoring delivery separately before activating the schedule.

## Stage 16 preflight and public policies

Use https://taskflow.hsmehta.com/about as the public Google homepage. The root enters the dashboard. Link https://taskflow.hsmehta.com/privacy-policy and https://taskflow.hsmehta.com/terms-of-service in Branding after both work publicly on the verified domain. Confirm the intended production project, display name, operator identity, support channel and approval of both drafts before publication. No working inbound mailbox was assumed.

1. Rotate the disclosed production OAuth secret directly in Google, replace it in the ignored API file and disable the old secret. Review separation from localhost. Verify both callbacks against render.yaml. A matching URL alone cannot establish OAuth success.
2. Use a clean isolated runner with Node 24.15.0 and locked dependencies. Run the existing workspace CI sequence including the API CSRF suite, web build, Playwright public pages, axe and mobile checks. Inspect the release diff for secrets. Include the restricted chat SQL for reproducibility, without replaying the existing Neon grant. Confirm the reviewed revision on main before first Render approval.
3. Before enabling users, obtain authorized Admin and Head identities and confirm mailbox ownership independently. The system account helper in packages/database/prisma/seed/system-accounts.seed.ts marks email verified. Use only a reviewed one-time operator procedure with validated credentials and Argon2id hashes. Never run development or demo seeds. Verify singleton roles and initial sync records before opening registration. No bootstrap was run.
4. After separate release authorization verify public pages without cookies, redirects, CSRF and role isolation, then test real sign-in, OTP, alert delivery and worker recovery with authorized test identities. Follow the rollback steps above on failure.
