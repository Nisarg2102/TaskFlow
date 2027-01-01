# Current task

**BATCH-07 — Final Verification and Client Acceptance** (`CD-26` through `CD-28` and comprehensive `CD-00` verification) is **COMPLETE locally**: all workspace builds, `152` automated checks (`116` unit/component/policy + `22` PostgreSQL 18 Testcontainers + `14` Playwright Chromium E2E across all roles, including live multi-server Next.js + NestJS API + Worker polling + PostgreSQL 18), and `.env` live Google OAuth / Resend configuration checks pass with `0` failures and `0` skipped tests. `SEC-REC-02` is closed in code and unit-tested. Remaining open gates are strictly human/owner decisions: [client acceptance sign-off](BATCH_07_ACCEPTANCE.md), `CONFLICT-AUTH-004` (`GOOGLE_LINKING_PROPOSAL.md`), and Stage 16 external hosting/recovery storage provider selection.

## CR-002 local acceptance — 11 December 2026

- [x] Approved assignment matrix and Member task navigation.
- [x] Shared query reads and participant interaction checks.
- [x] Direct Member transfer, history, additive migrations and isolated concurrency tests.
- [x] Selected management successor workflow and pending-review inheritance test.
- [x] Isolated upgrade preservation for accounts, tasks, relationships, queries, pending completions and notifications.
- [x] Serial 21-test browser regression and selected role workflows.
- [x] Verify Member management, HOD submission, Member rejection and acceptance, live receiver synchronization, successor selection and inherited review in Chromium.
- [x] Cross-reference historical workflow and diagram sources against the approved amendment. Publish current responsive visual references alongside preserved originals.
- [x] Compare data across upgrades including completed records, replies and existing reassignment history.
- [x] Verify role dashboard revision refresh, responsive overflow and automated accessibility at desktop, tablet and mobile dimensions.
- [x] Map requirements to implementation and tests and record the five owner resolutions.

See [test evidence](TEST_REGISTER.md) for measured scope. Deployment requires an authorized target, backup and migration plan. Existing local, demo and production databases were outside this acceptance run.

## AUTH-004 — 12 December 2026

AUTH-004 implemented locally for all four roles. The approved contract in GOOGLE_LINKING_PROPOSAL.md supersedes previous pending entries. Both local databases migrated with 25 original table digests unchanged. Demo login on 3010 and API readiness on 3011 returned HTTP 200. Live Google verification is deferred by owner. Independent journal recovery requires Stage 16 infrastructure. See TEST_REGISTER.md.

## 15 December 2026 · CR-003 complete locally

TRANSFER-003 resolved by owner decision. Shared policy, API, dialog, role history and migration 20261215150000_cr003_transfer_roles verified. Local tasky_dev and tasky_demo retained 1 and 428 tasks respectively across migration without reseeding. Both had zero prior employee transfers. Local login and CSRF checks passed on ports 3000 and 3010. TEST_REGISTER records 205 unit/service, 36 database and 22 Playwright passes. No outstanding CR-003 blocker. No production deployment.

## 17 December 2026 · CR-004

Implemented and verified locally in original and demo. 214 unit/service, 36 database and 23 browser tests passed. Both routers match 101 operations. Both temporary cleanup jobs reported zero backlog. Start temporary storage with pnpm chat:up before launching the API, worker and demo. No business data reset or migration. See [implementation evidence](cr004/README.md) and [test register](TEST_REGISTER.md). Production remains gated by CHAT-INFRA-004 and sustained hosted verification.


## CR-005 · 18 December 2026

CR-005 local implementation and browser verification complete. Keep restored processing paused until verified reconciliation. Stage 16 owns independent journal integration and target-host validation.


## CR-006 v1.1 · 21 December 2026

CR006-01 through 03 implemented. CR006-04 local checks passed except the 500 ms end-to-end performance target. See [results and remaining release checks](cr006/README.md). Existing local and demo databases have not been migrated. Deploy the additive migration before using the new build. Do not resume dispatch on restored copies until independent reconciliation. Next verify sustained capacity and Stage 16 recovery.

## CR-006 · Task list latency retest

Streaming task routes and session-scoped pending read batching passed the [local latency check](cr006/README.md#task-list-latency-retest) in three bursts of 100 requests across five sessions. End-to-end p95 was 382.3, 452.3 and 400.0 ms against the unchanged 500 ms limit. This closes the local 530 ms miss. Production capacity remains unverified.

## Stages 5–8 · 21 December 2026 · Local verification

CR-006 migration deployed locally on original and demo. All 27 pre-existing application tables matched immediately after deployment in each database. This supersedes earlier local rollout and 100-session blockers. [Test register](TEST_REGISTER.md#expanded-full-stack-and-capacity-evidence) records 500-account results on both builds. The standard build now uses the demo's Webpack option because the default Turbopack build could not bind its helper port. No runtime security controls relaxed. Patched transitive Effect, glob and minimatch via pnpm overrides. Full audit clean. Build, lint, types, boundary check and final 20 public browser checks passed.

Real accounts untouched by login tests per owner. Original web and API tested locally without starting the original email worker. Demo uses its development mail sink. Live Google consent and external delivery remain deferred. Production hardening, hosting, recovery drill and client sign-off remain separate. No new business conflict.

## Stage 8 endurance · 22 December 2026

Both web builds passed the isolated fixed-rate test with 500 accounts, 100 authenticated clients, 108,000 successful writes over 10,810 seconds each. [Measurements](endurance-results.json) and [scope](TEST_REGISTER.md#endurance-method-and-limitations). No production deployment, migration or use of real accounts. No new requirements conflict. Earlier variable-rate latency failure remains distinct. No certification of spike capacity or production hosting.

## 22 December 2026 · Variable-rate endurance retest

Both isolated builds passed with 100 concurrent authenticated users each. Each processed 108,000 writes and verified 13,500 completed tasks. Highest operation p95 was 108.44 ms on original and 105.07 ms on demo against 500 ms. [Measurements](variable-rate-results.json). See [scope](TEST_REGISTER.md#22-december-2026--variable-rate-endurance-retest). Local HTTP measurements exclude browser rendering and production hosting.

## Stages 5–8 · Isolated browser and security retest · 22 December 2026

Original and rebuilt demo passed the local scenarios described in the [test register](TEST_REGISTER.md#isolated-rendering-and-security-retest). [Aggregated results](stage8-render-results.json). The 100 sessions per build included four rendered Chromium sessions and 96 background clients. Real accounts, live Google consent and external mail remained excluded. Independent assessment and hosted security checks remain open. No new business conflict, production rollout, schema or API change.

## Stage 16 · Planning complete

Implementation paused. No deployment or live testing authorized by this approval.

## Stage 16 · Local infrastructure verification

Stage 16 local preparation verified. No deployment authorized. [Runbook](../operations/STAGE_16_RUNBOOK.md)

## Stage 16 fresh production start

Production data decision closed. Hold account creation, deployments, DNS edits and email. Both policies and the support contact are owner-approved. Pending protected account identities, authoritative zone export and commercial hosting eligibility. OAuth secret exposure remains open.


### CR-007 · Application availability and automatic recovery

CR-007 local only. Preserve live configuration. Review the capacity risk and server-only worker origin before release.

### CR-008 · Office-hour reliability

Implemented and tested locally on Master. See TEST_REGISTER and monitoring/README.md. CR-007 remains live. No rollout, billing or DNS changes. Await separate release authorization.
