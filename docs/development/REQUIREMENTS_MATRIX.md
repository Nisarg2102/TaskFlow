# Requirement traceability matrix

Initial feature-level register only. This is NOT the required exhaustive atomic requirement count. All implementation is NOT_STARTED and runtime verification NOT_RUN. Detailed per-clause IDs, source versions, exceptions and test links remain CD-00 work.

| ID | Module | Requirement group | Frontend | Backend | Database | API | Authorization | Source | Tests | Status |
|---|---|---|---|---|---|---|---|---|---|
| REQ-AUTH-001 | Authentication | Login, Google OIDC, session scopes and revocation | Auth/profile UI | Auth services, session guards | identities/accounts/credentials/sessions/google identities | AUTH/REC/PRO | Active session or restricted scope, purpose-specific proof | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-REG-001 | Registration | OTP/Google registration, reapplication and reviewer decisions | Registration/Request Log | Registration coordinator | registration_requests, accounts, outbox | REG | Applicant own latest; Admin/Head reviews | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-EMP-001 | Employees | Directory, protected accounts, roles and deletion | Employee Management | Employee policies/coordinators | accounts, identities, tasks, deletion records | EMP | Admin/Head target and transfer hierarchy | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-TASK-001 | Tasks | Generation, active retrieval, editing, reassignment and recovery | Generate/My Tasks/Task Log | Task policies/services/repositories | tasks, relationships, reassignment history | TASK | Current Assigner/Assignee and role hierarchy | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-COMP-001 | Completion | Submission, accept/reject and immutable history | Completion dialog/Completed Task Log | Completion coordinator/history policy | submissions, snapshots, tasks | COMP/TASK | Current Assigner review; explicit historical predicate | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-QUERY-001 | Private queries | Original-participant read/write, parent-locked reply numbering | Task query panel | Query services/policies | queries, replies, relationships | QUERY | Task visibility plus original participation | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-NOT-001 | Notifications | Atomic receipts/events and personal retrieval/destinations | Bell/Notifications | Event service and notification repository | notifications, receipts, effect references | NOT | Owner only; destination reauthorization | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-SYNC-001 | Synchronization | Revision polling, caches and revoked-access clearing | Global client provider | Revision service | synchronization_revisions | SYNC | Account scoped; no polling-based idle extension | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-DASH-001 | Dashboards | Active-only management and unchanged Member analytics | Role dashboards/workload | Authorized aggregation repositories | tasks/submissions/accounts/queries | DASH/WORK | Role visibility before aggregation | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-WORKER-001 | Worker | Fenced attempts, bounded retries and restricted cleanup | No ordinary business page | Outbox worker, maintenance functions | outbox, attempts, OTP and temporary records | No public email sender | Restricted technical role; separate recovery coordinator | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |
| REQ-RECOVERY-001 | Recovery | Deletion, identifier, security-state and completion durability | Safe operation status only | Journal coordinator/allocator | reconciliation records plus external durable evidence | OPS-03 | Original actor status; isolated recovery administration | API-DES-001 v1.1 respective module; TECH-REC-001/002 v1.1; exact clause mapping pending | Scenario mapping pending | NOT_STARTED / NOT_RUN |

## Clause-level traceability added during continuation

These entries supplement the original 11 feature groups; they are not an exhaustive project requirement count. Approval provenance: established corrected baseline unless explicitly marked operational selection. All tests below are **PLANNED / NOT_RUN**, implementation **NOT_STARTED**. Source SEC means `Security Architecture and Design/Security and Architecture.rtf` v1.0; its known superseded clauses must be read with the corrections in CONFLICT_REGISTER. CD phases refer to the current implementation plan.

| ID | Requirement and exact source | Module / phase | DB dependency | API dependency | Frontend dependency | Authorization and exceptional cases | Planned acceptance evidence | Conflict / readiness |
|---|---|---|---|---|---|---|---|---|
| SEC-PW-01 | 8–128 code points, NFC, no trim/composition; SEC §§19–20,239 | Auth / CD-02,05,08 | password_credentials | AUTH-02, REG-03, REC-03, PRO-03 | Shared validation and password copy | Existing local credential eligibility; Unicode boundaries | Boundary/NFC/whitespace parity tests | AUTH-001; design specified |
| SEC-PW-02 | New-password compromised screening; SEC §23 | Auth / CD-05,07,08 | credentials | REG/REC/PRO | Safe establishment failure | Login does not depend on remote screening; no plaintext transmission | Remote failure with/without valid local fallback | Provider/dataset prerequisite |
| SEC-SESS-01 | 30/15 minute idle,12/2 hour absolute; SEC §§31–32 | Sessions / CD-05 | sessions.last activity/expiry | AUTH-05, SYNC-01, NOT | Expiry warning optional, server authoritative | Polling must not prolong idle; multi-tab activity | Interactive versus poll expiry and absolute cap | Operational selected baseline; implement tests |
| SEC-SESS-02 | Rotate on reauth preserving remaining lifetime; SEC §§34,113,243 | Sessions / CD-05 | sessions | AUTH-07/08 | Replace CSRF context; reject old responses | Old token invalid immediately | Old session/CSRF rejection and remaining lifetime | Design specified |
| SEC-OIDC-01 | Bind verified issuer/subject, not email; SEC §§39–43 | Google auth / CD-05,07 | google_identities/accounts | AUTH-03/04, REG-04 | Registration continuation | No automatic linking or approval bypass | Wrong issuer/audience/nonce, email collision, no merge | SCOPE-001; real provider test pending |
| SEC-OIDC-02 | Verified freshness for same identity; SEC §44 | Reauthentication / CD-05,08 | session security context | AUTH-08 | Safe failure and return flow | Silent login insufficient; account switching rejected | Provider freshness integration and negative tests | Provider capability unresolved |
| SEC-OTP-01 | Six digits,5min,60sec resend,5 failed attempts; SEC §§46–53 | OTP / CD-06 | otp_challenges,outbox | REG-01/02, REC-01/02, PRO-06/07 | Countdown/error state, leading zeroes | Purpose/scope/destination bound; expiry not extended by delivery | Parallel failures, replay, expired/superseded challenges | Design specified |
| SEC-PROOF-01 | Five-minute final-consumption proof; SCHEMA_CONTRACT_AMENDMENTS, Verification proof fields; SEC §§54–56 corrected | OTP / CD-03,06–08 | proof_expires_at/proof_consumed_at | REG-03, REC-03 | HttpOnly operation context | Consume only with successful final transaction | Concurrent consume, rollback, invalidation | AUTH-003; exact schema integration pending |
| REG-ROLE-01 | HOD/Member only; either Admin/Head reviews requested role; Approval Workflow §§5–7,12–13 | Registration / CD-07 | requests/accounts/identities | REG-03/04/10/11 | Read-only role review | Protected singleton identities excluded; concurrent first commit wins | Privileged role injection, conflicting reviews, optional reason | REG-001/002; specified |
| SEC-REG-02 | Reapplication retains identity and prior requests; SEC §60 | Registration / CD-07 | registration_requests/readable sequence | REG-06 | Restricted applicant resubmit | One pending request; new Request ID | Concurrent reapplication, history unchanged | Recovery allocator prerequisite |
| TASK-HIER-01 | Admin→Head/HOD/Member; Head/HOD→Member; LLD v1.1 §8.5 | Assignment / CD-10,13 | accounts/relationships/tasks | TASK-01/05/08/09 | Eligible candidate selector | Active target, no self, commit-time eligibility; deletion exceptions separate | Role pair matrix and concurrent target change | TASK-003; specified |
| TASK-OPEN-01 | Deliberate open changes status, no opening notification; Notification Workflow §§2,5–6; LLD §13.3 | Lifecycle / CD-12 | tasks/relationships/revisions | TASK-07 | Details-open command; GET/prefetch not mutation | Current assignee; repeat safe; reviewer view unchanged | Exactly one transition, zero opening events, cache refresh | NOT-001; specified |
| QUERY-ACL-01 | Task visibility AND original participants; SEC §§83–88 | Queries / CD-16 | queries/relationships/tasks | QUERY-02/03/04 | Hide private panel and counts | New assigner/admin/replacement gets no override | Direct-ID/list/count/search and notification privacy | QUERY-002; specified |
| QUERY-WRITE-01 | Closed relationship/Completed readonly; Query Reply §§14–15,18; SEC §§85–87 | Queries / CD-16 | task_queries/query_replies/relationships | QUERY-01/05/06/07 | Disable invalid actions | Returning same pair creates new relationship; no old reactivation | Resolve/reply/complete/reassign races | QUERY-002; specified |
| SEC-IDEM-01 | Reauthorize before safe replay; SEC §§131–134 | Foundations / CD-04 | idempotency_records/journal | Designated mutation operations | Retain original key on uncertain outcome | No recreated session or disclosure of newly inaccessible resource | Duplicate/changed payload, revoked actor, unknown outcome | Full endpoint-by-endpoint mapping pending |
| SEC-CACHE-01 | Account-isolated memory cache, stale-response rejection; SEC §§173–178 | Client security / CD-04,20 | revisions/sessions | AUTH, SYNC, protected reads | Cancel, clear and reset on context change | Offline info cannot be instantly erased; no offline business success | Account switch race/logout/revocation/multi-tab | Design specified; no rendered app |
| REC-STATUS-01 | Safe actor-only operation lookup; CONTRACT_COMPLETION, Deletion acknowledgement and status | Recovery / CD-02,04,18,25 | local reconciliation/external journal | OPS-03 | 202 pending state and bounded polling | No mutation via lookup; unknown and unauthorized indistinguishable | Lost response, committed-pending, revoked actor | 89th operation; schema detail pending |
| SEC-CLEAN-01 | Bounded least-privilege cleanup; CONTRACT_COMPLETION, Restricted cleanup functions | Maintenance / CD-03,06,24 | terminal rows/proof/references/grants | No ordinary public cleanup API | None | Preserve usable proof, unresolved delivery/recovery and explicit holds | Role-denial, eligible age, leases and FK cleanup tests | Executable functions/grants absent |
| COMP-TIME-01 | Completion Date is accepted reviewed_at; CR-001 v2.0 §12 | Completion/history / CD-14,15 | accepted completion submission | COMP-04, TASK-02/04 | Distinct submitted and completed labels | Rejected and pending submissions never supply completed date | Reject/resubmit/accept, timezone/filter boundaries | COMP-001; specified |
| SEC-RESTORE-01 | Keep restored authentication closed until reconciliation; SEC §§210–212 and CONTRACT_COMPLETION, Security state changes | Recovery / CD-25 | identities/security state/external evidence | OPS status; controlled recovery only | Safe unavailable/pending behavior | No trust in old credentials or restored email alone | Fenced old primary, missing journal, restored role/password cases | Production provider/drill gate |

Remaining gaps: atomic extraction from unread documents, exact enum/type/FK catalogs, all 89 request/response/effect schemas, frontend screen mapping and normalized acceptance IDs. None of these rows claims full coverage of its module.

## Business and NFR acceptance mapping — continuation

These additional rows are planning requirements, not implementation evidence. Every listed test remains PLANNED / NOT_RUN. NFR means Non functional Requirements/Non functional requirements.rtf. HLD and LLD here mean the original top-level sources with the explicit corrections already registered. Grouped rows still need atomic test expansion before CD-00 completion.

| ID | Source and required behavior | Implementation dependencies / phases | Planned acceptance evidence |
|---|---|---|---|
| REG-SESSION-03 | API v1.1 §22; revoke applicant session at approval, fresh authentication | sessions + registration workflow + AUTH/REG; CD-05/07/20 | Old restricted token cannot access employee APIs; approval polling never silently upgrades scope |
| AUTH-LINK-01 | Registration Exceptional §§15–16; Technology §8.4; 12 December owner amendment covers self-linking and dual login for Admin, Head, HOD and Member with protected status preserved | google_identities/accounts + OAuth/proof continuation; CD-02/05/07; AUTH-004 open | Prove both identities; reject replay, wrong identity, equal-email-only merge; no duplicate tasks/roles/requests |
| REG-HISTORY-01 | Request Log §§7–9,17,19; immutable review fields, optional rejection reason, first commit wins | registration requests + REG review/history; CD-07 | Both reviewers allowed; competing decision rejected; requested role unchanged; historical requests retained |
| EMP-MODE-01 | SEC §95; actor/target/deletion-mode matrix | EMP previews/candidates/commit, scoped task counts; CD-09/18 | Head/HOD transfer denied, no-transfer allowed; no restricted detail leak; preview revalidated |
| TASK-REVIEW-01 | Corrected operation/status matrix; Under Review review-only except employee-deletion workflows | tasks/submissions/relationships; TASK/COMP/EMP; CD-12/13/14/18 | Deny ordinary edit/delete/reassign/recover; separate transfer supersession and unassigned acceptance/rejection |
| COMP-IMM-01 | Completion Verification §§15–18,27–30; remarks immutable, no withdrawal, one pending submission, queries do not block completion | submissions/task locking + COMP/QUERY; CD-14/16 | Empty remarks/correction rejected; no duplicate pending; unresolved query does not prevent accept; completed queries read-only |
| DASH-COUNT-01 | Dashboard §§20,31; active HOD + Member count only | authorized account aggregation + DASH; CD-22 | Exclude protected, pending, rejected and deleted accounts; role totals agree |
| DASH-AGE-01 | Dashboard §16; age from creation, 0–2/3–7/8–15/16–30/>30 days, no overdue meaning | timestamp/day boundary policy + DASH age; CD-22 | Boundary dates and timezone; reassignment does not reset age; current approved active scope |
| NFR-PER-01 | NFR §§3.1,21.2; API p95≤500ms, complex dashboard≤1s; unexpected error rate<0.1% | Indexed authorized queries, application/DB environment; CD-24/25/26 | k6 measured mix at normal50/peak100, include polling and representative records; report percentile and errors |
| NFR-PER-02 | NFR §3.1; initial page≤3s, navigation≤1s, generation≤2s, search/workload≤1s | Frontend/network/API instrumentation; CD-23/24 | Browser timings on specified representative network/device, cold/warm distinctions recorded |
| NFR-SCALE-01 | NFR §§4.1–4.3; 500 accounts, ≥100k tasks/queries; stress200 is resilience not guaranteed capacity | Synthetic fixtures + k6 + DB; CD-24/26 | 50/100-user targets; 200-user overload preserves integrity/privacy and recovers |
| NFR-NOT-01 | NFR §19; in-app notification availability≤5s normal conditions | Transactional effects + notification polling3s, revision polling5s; CD-04/19/20/24 | Measure commit-to-render including network; stop hidden/offline polling and refresh on focus; external email timing separate |
| NFR-AVA-01 | NFR §5, HLD §32; monthly99.95% end-to-end, record maintenance | Redundant replicas, DB failover, independent monitoring; CD-25 | Failover/deploy tests plus actual availability measurements; component SLA not sufficient |
| NFR-DR-01 | NFR §10; daily backups,30-day retention,RPO≤1h,RTO≤4h,monthly restore | Independent journal, PITR, restore isolation; CD-25 | Timed restore including security/deletion/identifier/history reconciliation; daily snapshots alone fail RPO |
| NFR-UX-01 | NFR §11.3; locate task/request/workload15s, generation60s, submit/review30s | Approved UI and representative-user sessions; CD-23/28 | Timed usability tasks with inputs provided, excluding actual external work time |
| NFR-RESP-01 | NFR §12.2; widths320/375/390/430/768/1024/1280/1440/1920 | Responsive components and Playwright; CD-23 | All authorized functions usable; no hidden mandatory action or unnecessary page overflow |
| NFR-A11Y-01 | NFR §13; WCAG2.2AA,200% text, contrast, focus/keyboard/reduced motion | UI primitives plus manual assessment; CD-23/26 | axe plus keyboard/screen reader/dialog/reflow/contrast checks; automated scan alone insufficient |
| NFR-COMPAT-01 | NFR §14; Chrome/Edge/Firefox/Safari and Android Chrome/iOS Safari | Browser/device matrix; CD-23/26 | Latest two major releases where practical, actual test versions captured; emulation not sole mobile evidence |
| NFR-TIME-01 | NFR §23, LLD §36; Asia/Kolkata display, DD/MM/YYYY; Task Date remains calendar date | Shared date utility + API date-only and timestamp contracts; CD-02/10/15/22 | Date-only roundtrip unchanged, organization-day filters, separate submitted/reviewed timestamps |
| NFR-QUALITY-01 | NFR §21.2; critical workflow/auth tests100% pass,core coverage≥80%,no critical defects | CI and meaningful test matrix; CD-24/26/27/28 | Executed suites with coverage scope and exclusions; allocation counts never presented as passes |
| ARCH-BOUNDARY-01 | HLD §§6–12, PRJ-STR v1.1 §§48–59,67–79; separate web/API/worker, explicit tx context and dependency interfaces | CD-01/02/04 | Dependency checks reject frontend DB imports and API-private worker imports; transaction rollback proves no global-client escape |
| ARCH-ROLLBACK-01 | HLD §36.6, Technology §23.3; application rollback separate from DB recovery | Migration compatibility and release procedure; CD-03/25 | Previous compatible app works with migration; no blind destructive rollback; restore exercised independently |


## BATCH-01 infrastructure foundation status — 09 December 2026

Technical foundation modules enabling `REQ-AUTH`, `REQ-REG`, `REQ-EMP`, `REQ-TASK`, `REQ-COMP`, `REQ-QUERY`, `REQ-NOT`, `REQ-SYNC`, `REQ-WORKER`, and `REQ-RECOVERY` are IMPLEMENTED & FOUNDATION-VERIFIED at CD-02/CD-03/CD-04 scope (25 tables/migrations/grants, shared Zod contracts/enums/validators, API guards/transactions/idempotency/outbox/revisions + `OPS-01`/`OPS-02`, polling worker, frontend API client/session/sync providers/UI shell). Feature endpoints, feature business workflows, and domain acceptance suites remain `NOT_STARTED` and scheduled across BATCH-02 through BATCH-07.


## BATCH-02 & BATCH-03 Requirement Verification Update — 09 December 2026

- **BATCH-02 (`CD-05..09`)**: `REQ-AUTH`, `REQ-REG`, `REQ-REC`, `REQ-PRO`, and `REQ-EMP-01..04` IMPLEMENTED & TESTED (excluding `CONFLICT-AUTH-004` Google linking contract gap).
- **BATCH-03 (`CD-10..16`)**: `REQ-TASK` (creation, active visibility, deliberate opening without notifications `CONFLICT-NOT-001`, editing, reassignment, unassigned recovery, normalized `Entity Name`, `TASK-xxxxxx` allocation), `REQ-COMP` (submission, acceptance snapshot capture `LIVE_AT_ACCEPTANCE` / `DELETION_SNAPSHOT`, rejection reopening requiring `/open`, immutable completed records), `REQ-HIST` (CR-001 `view=completed` cursor-paginated history & post-role-change self-history continuity), and `REQ-QUERY` (private query participant-only isolation without Admin override, zero query text in notifications, `MAX+1` reply numbering under parent lock, historical read-only lock) are IMPLEMENTED & TESTED across `packages/contracts`, `apps/api`, `apps/web`, and `tests/database/batch03-flows.test.ts`.
- **BATCH-04 (`CD-17..20`)**: `REQ-EMP-05..09` (HMAC preview-bound role modification & HOD->MEMBER assigner transfer, WITH_TRANSFER/WITHOUT_TRANSFER employee deletion with Head-only WITHOUT_TRANSFER rule on HOD, historical identity & `DELETION_SNAPSHOT` preservation, completed task assignee clearance & immutability, `RecoveryJournalCoordinator` + `OPS-03`), `REQ-TASK-12` (eligible unfinished task deletion with `If-Match`/`Idempotency-Key` and notification destination clearing), `REQ-NOT-01..08` (Notification Centre filtering/pagination/read/clear preserving `NotificationEventReceipt` deduplication and live destination resolution), and `REQ-SYNC-01` (`GET /api/v1/synchronization` role/scope-filtered revisions & frontend query invalidation) are IMPLEMENTED & TESTED across `packages/contracts`, `apps/api`, `apps/web`, and `tests/database/batch04-flows.test.ts`.
- **BATCH-05 (`CD-21..23`)**: `REQ-DASH-01..13` & `REQ-WORK-01..02` (CR-001 management active-only dashboards omitting completed analytics, Member personal analytics preservation, Head & HOD `Recently Assigned to Me` & `Recently Assigned by Me`, approved generation-age buckets without overdue semantics, `Entity Name` distribution grouping, role-scoped Workload overview & `WORK-02` drill-down protecting restricted HOD tasks, common filters & UI/UX reconciliation) are IMPLEMENTED & TESTED across `packages/contracts`, `apps/api`, `apps/web`, and `tests/database/batch05-flows.test.ts`.
- **BATCH-06 (`CD-24..25`)**: `NFR-SEC` / `SEC-CLEAN-01` / `NFR-PER-01` / `NFR-DR-01` / `ARCH-ROLLBACK-01` security headers (CSP, `X-Frame-Options`, `Referrer-Policy`), fail-closed `RecoveryJournalCoordinator` in production, parameterized SQLi resilience, PostgreSQL 18 `app_worker` / `app_recovery_coordinator` privilege boundaries, `batch06-load-mix.js` + 50-request concurrency `p95` benchmark, and staging/prod/backup/DR runbooks are IMPLEMENTED & LOCALLY TESTED (Stage 16 external cloud providers & hosted k6/DR drills await owner selection).
- **Remaining Pending Owner Batches**: `BATCH-07` (`CD-26..28` & comprehensive `CD-00` acceptance).

## BATCH-07 integration evidence

| Requirement | Implementation | Executed check |
|---|---|---|
| Restricted registration and activation | RegistrationFlow, RegistrationModule, worker email-outbox processor | batch07-fullstack-integration.spec.ts verifies OTP receipt, restricted dashboard redirect, approval, fresh member sign-in |
| Deliberate task opening and private queries | MyTasksView, TaskDetailView, QueriesModule | batch07 browser journey and batch03-flows.test.ts cover participant interaction and uninvolved HOD exclusion |
| CR-001 historical retention and management totals | TasksModule, CompletionsModule, EmployeeDeletionCoordinator, DashboardModule | batch07 browser journey retains completed task after deletion; batch05-flows.test.ts tests active-only management metrics |
| Database rollback, worker fencing and bounded cleanup | Prisma migrations 0001–0004, transaction coordinator and worker repository | postgres.test.ts, cd04-infra.test.ts and batch06-security-and-perf.test.ts |
| Accessible navigation and phone layout | NotificationBell and AppShell | Authenticated dashboard axe check with unread messages and 375px overflow assertion |
| Operational recovery | Reconciliation healthcheck and disaster recovery runbook | postgres.test.ts runs all diagnostic statements on migrated PostgreSQL; independent PITR/journal replay still pending |

## CD-27 targeted contract review

| Contract | Assertions added on migrated PostgreSQL |
|---|---|
| API §§44–45, 49 | New verified Google identity enters restricted registration, approval revokes the restricted session, fresh Google login opens the dashboard, fresh reauthentication returns to profile, logout revokes the session. Provider exchange is simulated in this regression. |
| API §§62–65 | Admin self-service email change produces a pending request. Employee can retrieve the manager-initiated request. Immediate resend returns OTP_RESEND_COOLDOWN. Own-password replacement invalidates the existing session. Recovery gap SEC-REC-02 remains open. |
| API §§84, 86 and completion detail | Reassignment candidates include the eligible replacement and exclude the current assignee. Recovery candidates include the eligible replacement. Completion detail returns the pending submission and its remarks. |
| NOT-06 | Another recipient cannot delete the notification. Owner deletion removes the notification and preserves the recipient's deduplication receipt count. |
| OPS-02 | Readiness returns success with the migrated database available. |

## CR-002 reconciliation

CR-002: shared query read, assignment matrix, Member management, transfer and successor ownership follow the approved amendment. Existing managed-task ownership survives role modification. The owner approved active employees of any role as successor, subject to affected-task and self-verification restrictions.

### CR-002 implementation and evidence — 11 December 2026

| Requirement | Implementation | Executed evidence |
|---|---|---|
| Assignment matrix and Member management | apps/api/src/modules/tasks/tasks.policy.ts, tasks.service.ts and apps/web/src/features/tasks | batch03 policy tests; isolated batch03 database suite; live browser Member task generation |
| Shared query reading and participant interaction | apps/api/src/modules/queries/queries.service.ts and apps/web/src/features/queries/private-queries-panel.tsx | cr002-shared-queries.spec.ts; live browser HOD read-only query check |
| Member transfer and history | apps/api/src/modules/tasks/task-transfer.service.ts, task-transfer.controller.ts and apps/web/src/features/tasks/task-detail-view.tsx | isolated batch03 transfer/race tests; live browser Member transfer |
| Successor ownership and role change | apps/api/src/workflows/employee-deletion.coordinator.ts and role-change.coordinator.ts | cr002-deletion-gate.spec.ts; isolated batch04 pending-review inheritance; live browser successor selection and deletion |
| Existing data and completed-task protection | packages/database/prisma/migrations/20261211180000_cr002_member_transfer and 20261211180100_cr002_transfer_integrity | cr002-upgrade.test.ts; isolated batch03/batch04 suites |
| Dashboard and synchronization | apps/api/src/modules/dashboard/dashboard.policy.ts, dashboard.service.ts and apps/api/src/infrastructure/synchronization | batch05 policy and isolated database tests; selected browser workflows. The role and viewport matrix below covers live dashboard revision polling. |

CR-002 follow-up verification: the isolated live browser journey covers Member task generation to HOD, Member-to-Member transfer, role change, deletion with selected successor, and successor acceptance of an inherited pending submission. Axe WCAG 2.1 A/AA checks passed on the task detail before transfer and the employee deletion screen. The batch03 PostgreSQL test confirms TASKS, WORKLOAD and PRIVATE_QUERIES revision increases for sender, receiver and assigner after transfer, with former-assignee access revoked.
The [current visual index](../../stitch_tasky/CURRENT_REQUIREMENTS.md) maps four role dashboards and nine workflow states to executable browser evidence. Each dashboard scenario advances a real TASKS revision for the logged-in account and observes both the new revision and a successful dashboard refetch. The transfer journey separately exercises a real transfer with the receiver's My Tasks page open. The PostgreSQL transfer regression checks revision advancement for both Members, assigner, peer HOD, Head and Admin.

| Approved CR-002 sections | User entry point or contract | Verification location |
|---|---|---|
| §§3–5, 7, 12, 15, 17–18 | Generate Task, My Tasks, Task Log ownership filter, task completion review | `apps/api/test/batch03-policies.spec.ts`, `tests/database/batch03-flows.test.ts`, `tests/e2e/batch07-fullstack-integration.spec.ts` |
| §§6, 16, 23, 29 | Queries and replies on task detail, notification destination and safe summary | `apps/api/test/cr002-shared-queries.spec.ts`, `tests/database/batch03-flows.test.ts`, `tests/database/batch04-flows.test.ts` |
| §§8–9, 13, 18–20 | Task detail → Transfer Task, assignment and transfer history, UUID transfer endpoints | `apps/web/src/features/tasks/task-transfer.test.tsx`, `tests/database/batch03-flows.test.ts`, full-stack browser |
| §§10–11, 21 | Employee Management → role modification, deletion preview and selected successor | `apps/api/test/cr002-deletion-gate.spec.ts`, `tests/database/batch04-flows.test.ts`, full-stack browser |
| §§14, 22–24 | Role dashboards, workload, open task list after transfer and account-scoped revision polling | `apps/api/test/batch05-policies.spec.ts`, `apps/web/src/providers/synchronization-provider.test.tsx`, PostgreSQL and full-stack browser |
| §§25–28 | Historical design precedence, existing rows across both additive migrations | [workflow crosswalk](<../../Task Document/CURRENT_REQUIREMENTS.md>), [visual reference index](../../stitch_tasky/CURRENT_REQUIREMENTS.md), `tests/database/cr002-upgrade.test.ts` |
| §§30–33 | Automated acceptance and evidence | [test register](TEST_REGISTER.md), [current task](CURRENT_TASK.md), [handover](SESSION_HANDOVER.md) |

## AUTH-004 — 12 December 2026 · Approved amendment

Admin, HOD (Head), HOD and Member may link their own verified Google identity from My Profile → Account Security → Sign-in Methods. Preserve password login, account identity, approval, protections, history and tasks. No delegated linking, automatic email-based linking, unlinking or access elevation. See GOOGLE_LINKING_PROPOSAL.md and TEST_REGISTER.md.


## Profile password change — 12 December 2026

Owner amendment applies to the original app only. All four employee roles with a local credential verify a six-digit account email OTP before choosing and confirming a new password. No current password prompt. Reuse the existing password recovery challenge infrastructure with a distinct profile scope bound to account, session, email, account version and credential timestamp. Consume the five-minute proof once. Preserve session revocation, journal, password screening, security notifications and email. This makes access to the signed-in session and mailbox sufficient for password change. Google linking, other reauthentication and isolated demo rules remain unchanged.

## CR-003 · Assignee transfer authority · 15 December 2026

CR-003 §§1–4,6 → packages/contracts/src/tasks/transfer-policy.ts and TaskTransferService → tests/database/batch03-flows.test.ts and cr002-upgrade.test.ts. §§5,7–8 → task-detail-view.tsx, synchronization and dashboard → task-transfer.test.tsx and tests/e2e/batch07-fullstack-integration.spec.ts.

## CR-004 · 17 December 2026

| Owner sections | Implementation | Verification |
|---|---|---|
| 3–11, 26–27 | Protected chat route, navigation, chat-view, identity, thread, contracts/chat | chat.test.ts, foundation.test.tsx, chat-checks.ts |
| 12–16, 21–25 | ChatModule, ChatService, ChatStore, ChatProvider, NotificationBell, NotificationsView | chat-checks.ts, batch07-fullstack-integration.spec.ts |
| 17–20, 24, 30–31 | init.sql, compose.chat.yaml, ChatCleanup, EmployeeDeletionCoordinator | chat-checks.ts, cr002-deletion-gate.spec.ts, provider gate CHAT-INFRA-004 |
| 28–29, 32–33 | Shared isolated browser fixture and load workload | auth004.spec.ts, chat-capacity.ts, TEST_REGISTER |


## CR-005 · Personal task reminders · 18 December 2026

| CR-005 | Implementation | Evidence |
| --- | --- | --- |
| §§3–14, 24–27 | contracts/reminders, API RemindersService, migration guard, indexes and cancellation | reminders.test.ts, reminder-checks.ts |
| §§15–20, 28, 30–31 | personal-reminder.tsx, My Tasks, Task Details, notifications | reminder-checks.ts, cr005/*.png |
| §§21–23, 25, 34–35 | PersonalReminders and dispatch_due_reminders | personal-reminders.test.ts, reminder-checks.ts, reminder-capacity.ts |
| §29 | CD-25 restore pause | worker pause test, Stage 16 reconciliation outstanding |
| §§32–40 | acceptance and change records | TEST_REGISTER.md and SESSION_HANDOVER.md |


## CR-006 v1.1 · 21 December 2026

CR006-01..04 → Task Document/CR-006 Task Deadlines.md §Consolidated directive and implementation trace. CR-001 immutability and historical scope, CR-002 management, CR-003 transfer, CR-004 chat exclusions and CR-005 personal reminders continue. Optional IST deadlines supersede the earlier no-deadline scope only. Verification results are recorded in cr006/README.md.

## DR-NEON-01 · [Interim recovery decision](../operations/MASTER_INFRASTRUCTURE_SPECIFICATION.md#7-main-database--neon-postgresql)

REQ-RECOVERY-001 · Interim Neon Free only. Revisit 30-day retention and independent recovery at upgrade. Verify isolated restore, reconciliation, chat exclusion and actual RPO/RTO.

## Stage 16 · Hosting and branch decisions

REQ-RECOVERY-001 amended by DR-NEON-02. No independent journal at launch or upgrade. Preserve restoration safety checks and verify protected operations before release. Business backup retention of 30 days remains deferred.

## Stage 16 · Local infrastructure verification

Final infrastructure sections 3–13 map to render.yaml, apps/api and apps/worker bootstrap, packages/database/src/chat.ts, PostgreSQL receipt migration and monitoring/worker.mjs. Section 14 hosted checks remain open. [Runbook](../operations/STAGE_16_RUNBOOK.md)


### CR-007 · Application availability and automatic recovery

CR-007 startup and recovery → apps/web/app/availability.tsx, protected-route-shell.tsx, api-client.ts and Next proxy → scripts/validation/cr007.mjs. Service alerts and capacity → monitoring/worker.mjs and usage.mjs → adjacent Node tests. No business database changes.

### CR-008 · Office-hour reliability

Office readiness, forecast and recovery → monitoring/office.mjs and worker.mjs → monitoring/*.test.mjs. Worker pressure and catch-up → apps/worker/src/jobs → office-recovery.test.ts and worker-health.controller.test.ts.
