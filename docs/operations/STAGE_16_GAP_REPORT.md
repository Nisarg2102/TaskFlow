# Stage 16 · Deployment gap report

**Local implementation update** — See the [release runbook and test evidence](STAGE_16_RUNBOOK.md). Earlier gap descriptions and implementation pauses below describe the planning baseline. Hosting and external verification remain pending.

[Final specification](FINAL_INFRASTRUCTURE_SPECIFICATION.md) reviewed against the local Master worktree. Planning review only. The owner paused implementation. No approval to purchase, publish DNS, send mail, migrate or deploy. The monitoring amendment supersedes the original provider proposal. Apply the following decisions when interpreting it.

## Decisions and constraints

- **§§1–3** [Vercel Hobby](https://vercel.com/pricing) is selected. The provider limits Hobby to personal non-commercial use. This remains a client deployment restriction. Keep the Next.js server proxy and existing company site intact.
- **§§4–5, 8–10** Both Render services stay free by owner decision. [Render](https://render.com/docs/free) shares 750 hours per workspace and suspends free services on exhaustion. Allowing 15 idle minutes after closing, 27 working days use an estimated 675 combined hours, leaving 75 of 750 before other traffic or services. Actual usage unknown. Access has no office-hour restriction. Cold starts and suspension can interrupt use.
- **§6** Keep separate Neon Free business and temporary chat projects. DR-NEON-02 excludes an independent journal. The 30-day retention target remains deferred. A missing durable journal still causes HTTP 503 for protected writes in apps/api/src/infrastructure/recovery-journal/recovery-journal-coordinator.ts. Resolve before launch without disabling safeguards. packages/database/src/chat.ts only permits local chat connections. Require isolated encrypted connectivity and evidence of backup exclusion. Early loss is accepted, 24-hour visibility cutoff remains mandatory.
- **§§7, 14** Existing outgoing email only. Task assignment, updates and completion/review mail tests are out of scope under the explicit owner decision. No new login OTP. Registration and email-change verification must reach the pending address before verification. Preserve current old/new security alert routing. Personal inboxes need no Resend account. [Resend Free](https://resend.com/pricing) allows 100 emails daily and 3,000 monthly. Track provider acceptance separately from delivery.
- **§13** Git reports Master and origin/Master, plus origin/main. Use Master for development and main for production. No branch rename, push, merge or automatic deployment.

## Manual setup after authorization (§§2–12)

1. Verify DNS ownership and save the existing zone. Keep hsmehta.com, www and existing mailbox records untouched. In Vercel project Settings → Domains add taskflow.hsmehta.com only after eligibility is resolved. In Render API Settings → Custom Domains add api.hsmehta.com. Enter only each dashboard's supplied type, host and target. Verify both HTTPS certificates. No record targets have been obtained.
2. Configure Vercel Next.js with apps/web and workspace dependencies, main for production, APP_INTERNAL_API_ORIGIN=https://api.hsmehta.com and NEXT_PUBLIC_API_BASE_PATH=/api/v1. Verify the catch-all and both task list proxies. Keep secrets server-side. API APP_ORIGIN=https://taskflow.hsmehta.com, COOKIE_SECURE=true. Preserve host-only __Host- cookies without Domain and SameSite=Lax. Test forwarded cookies, CSRF, redirects and exact frontend origin. Never allow wildcard credentialed CORS.
3. Register https://taskflow.hsmehta.com/api/v1/auth/google/callback and https://taskflow.hsmehta.com/api/v1/auth/google/reauthenticate as GOOGLE_REDIRECT_URI and GOOGLE_REAUTH_REDIRECT_URI. Paths checked in apps/api/src/modules/auth/auth.controller.ts. Use the frontend origin for JavaScript if needed.
4. In Neon select PostgreSQL 18 and provision separate restricted API and worker credentials. Use pooled runtime connections where compatible. Review SQL and run one approved direct-connection migration release before dependent consumers. Keep chat separate. Follow the [recovery runbook](BACKUP_AND_DISASTER_RECOVERY.md).
5. In Resend Domains add mail.hsmehta.com. Apply dashboard SPF and DKIM values and review DMARC inheritance with the domain owner. Verify before any authorized test. Both services require EMAIL_PROVIDER=resend, scoped RESEND_API_KEY and RESEND_FROM_EMAIL=support@mail.hsmehta.com. §11 omits the API provider switch. Without it the partial dispatcher skips immediate sending.
6. Configure two separate Render Node Web Services from main with manual release control. Use HOST=0.0.0.0, platform PORT and the [build and environment matrix](INFRASTRUCTURE_COMPATIBILITY_REVIEW.md). API already listens. Worker apps/worker/src/main.ts still uses createApplicationContext. Add HTTP readiness/liveness, shutdown draining and five cleanup schedules when implementation resumes. Preserve one-second job polling, 60-second chat cleanup and 09:00 IST deadlines.
7. Follow the [Independent monitoring specification](INDEPENDENT_MONITORING.md). The provider, private recipient, schedules and retention are settled. Obtain the Render worker URL, verify sender DNS and configure the independent monitor only after authorization. Test both endpoints per service, overlapping runs, outages, retries, recovery and actual receipt.

## Stage 16 planning complete

The owner approved the [monitoring defaults](INDEPENDENT_MONITORING.md#approved-monitoring-defaults) and existing verification behavior. No planning decisions remain open. Implementation remains paused.

Before release, validate protected writes and restoration under the Neon-only policy, preserve existing safety checks and verify worker job progress separately from endpoint availability. Commercial eligibility and free-tier availability remain release constraints.

## Verification gates (§§14–15)

[Delivery review](DELIVERY_READINESS.md) describes SQL, source files and test scenarios. Local packages/email-delivery, API dispatcher and 20261223170000_immediate_email migration are partial, unverified work. Earlier worker results predate these edits. No new tests were run during this document review. Before release rehearse isolated migration, rollback, simultaneous claims, OTP expiry, retries, duplicate prevention, worker recovery, chat expiry, deadline timing, night access, proxy sessions and role boundaries. Authorized live mailbox, OAuth, DNS, billing and staging checks are outstanding. Do not promote on the strength of this report.
