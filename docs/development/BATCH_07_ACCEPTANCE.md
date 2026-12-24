# BATCH-07 client acceptance worksheet

Local verification, 9 December 2026. Release decision: **hold**. Client approval is pending. Use disposable accounts and synthetic tasks for demonstrations.

## CD-26 evidence and CD-28 demonstrations

| Reviewer | Demonstration and expected outcome | Executable evidence |
|---|---|---|
| Applicant | Register with email, receive the worker-issued OTP, submit the request, then try the dashboard. The session stays restricted until approval and fresh sign-in. | Playwright batch07 full-stack journey and batch02 database flow |
| Admin | Approve the applicant, assign a task, verify the normalized Entity Name, reject a completion with instructions, then accept the resubmission. Completed history retains the participant after permanent employee deletion. | Playwright batch07 full-stack journey, batch03 and batch04 database flows |
| Member | Follow the notification, deliberately open the task, submit a private query, submit completion and reopen before resubmission. | Playwright batch07 full-stack journey |
| HOD | Inspect an otherwise visible task. An uninvolved HOD sees an empty private-query list. Check workload access for an unauthorized target. | Playwright batch07 and batch05 database flow |
| Head | Verify the two recently assigned lists, then exercise Head-specific employee and dashboard permissions with a seeded Head account. | Playwright batch07 verifies the Head dashboard, both headings and the seeded Member in the directory. |
| Operations | Start from a clean PostgreSQL 18 instance, apply all four migrations, run reconciliation diagnostics and verify the worker and recovery roles. Demonstrate independent-journal replay following point-in-time restore before release. | Database suite for migrations, privileges, fencing and diagnostics. External restoration drill pending. |

## CD-27 reconciliation

- Compared every method and normalized path in the API operation triage with the Nest controller decorators. All 89 matched in both directions. Authorization, side effects and field semantics still require independent requirement-level coverage.
- Compared the original dictionary and approved field deltas with the initial SQL migration. The original has 252 table/column pairs. CR-001 replaces tasks.company_name. All 25 delta pairs are present, giving 276 physical columns across 25 tables with no unexplained name difference. The PostgreSQL suite exercises selected constraints, grants and triggers. This comparison establishes names only.
- Confirmed both approved sequence names in the operational health check and tested sequential allocation. The runbook query referenced a nonexistent session column. It now uses expires_at and revoked_at with the retention warning threshold; the database suite executes the complete SQL file.
- The cross-role browser run caught a notification accessible-name mismatch and 28px of horizontal overflow at 375px. The link now includes the visible label and count in order in its accessible name; the header can wrap its actions and identity.
- CI now builds the packages before tests import compiled database, API and worker modules. Hosted CI execution remains outstanding.

## Client decision and remaining evidence

| Item | Required evidence or decision |
|---|---|
| Secure Google linking, CONFLICT-AUTH-004 | Contract approved for all four roles. Simulated browser verification passed. Live four-role consent remains deferred by the owner. |
| External providers | Verified live Google identity exchange and redirect to registration at 20:35 IST on 9 December 2026. Owner confirmed receipt of the Resend message in the authorized inbox. |
| Operational readiness | Approve Stage 16 hosting and independent durable recovery storage. Verify backup, fencing, restoration, replay, RPO and RTO in the approved environment. |
| Performance | Local 50/100/200 virtual-user k6 ramp passed using one synthetic session and 20 tasks. Deployment-equivalent capacity remains unverified. |
| Final review | Complete atomic requirement/design/test mappings, semantic operation review and rendered UI comparison against the approved workflows. Prior static inventory covers 33 mockups. |
| Client sign-off | Record reviewer, environment, scenario, observed outcome, exceptions and signed decision after the demonstrations. |

See TEST_REGISTER.md for execution counts and SESSION_HANDOVER.md for the resume point.

## Scope of the release hold

RecoveryJournalModule currently binds the development in-memory adapter. Production recovery depends on implementing and exercising the approved independent provider. The local concurrency evidence used 20 tasks and 50 simultaneous reads over five endpoints. It cannot establish behavior under sustained peak load or after provider failure.

## Additional acceptance evidence, 9 December 2026

- The owner confirmed inbox receipt of the one authorized Resend message. The configured worker provider received HTTP 200 from Resend.
- A disposable PostgreSQL 18 drill created and verified a physical base backup, archived WAL, restored to a named point on a separate Unix socket and promoted the restored instance. The restored database retained the earlier marker, excluded the later marker and contained 25 application tables. The focused schema suite passed 8 tests.
- The owner deferred independent recovery storage selection until Stage 16. Keep the recovery port provider-independent. The local restore and in-memory journal do not establish production replay, fencing, RPO or RTO.

The local authenticated k6 workload passed its configured thresholds at the 50/100/200-user ramp including cooldown. See TEST_REGISTER.md for scope and BATCH_07_HTTP_COVERAGE.md for the operation-level execution inventory. Production recovery remains deferred to Stage 16.

SEC-REC-02 has been implemented and unit-tested locally in `ProfileService.changeOwnPassword` and `RecoveryService.resetPassword` using the provider-independent `RecoveryJournalCoordinator` port (`SECURITY_STATE_CHANGE`); production release still requires binding and drilling the external durable recovery journal provider (`Stage 16`).

## Final Integration & Defect Fixes — 09 December 2026

- Replaced static build-time Next.js rewrites with runtime App Router proxy handler (`apps/web/app/api/v1/[...path]/route.ts`) so `APP_INTERNAL_API_ORIGIN` works dynamically at runtime and preserves multi-cookie `Set-Cookie` and OAuth `302` redirects.
- Implemented managed concurrency-bounded polling & graceful shutdown drain in `EmailOutboxProcessor.startPolling()` / `stopPolling()` (`apps/worker/src/main.ts`) and added `--env-file-if-exists=../../.env` in `apps/api/package.json` and `apps/worker/package.json`.
- Added OAuth user-cancellation/failure callback redirects (`/login?error=oauth_cancelled|oauth_failed`) and wired automatic `ReauthenticationDialog` prompting on `REAUTHENTICATION_REQUIRED` in `EmployeeManagementView`.
- Live `.env` verification passed: Google OAuth (`302` → `/v3/signin/identifier`, `400 invalid_grant` on `/token`), Resend sending-scoped API key (`401 restricted_api_key` on `/domains`), and compiled `AppModule` / `WorkerModule` startup (`batch07-fullstack-integration.spec.ts` `2/2`, full Playwright suite `14/14`, PostgreSQL 18 DB suite `22/22`, API Jest `28/28`, Vitest packages `88/88`).

## AUTH-004 — 12 December 2026 · Approved amendment

Implemented and tested with an isolated Google adapter. Owner deferred live four-role Google verification. Stage 16 independent journal integration and a provider-backed recovery drill remain production gates.
