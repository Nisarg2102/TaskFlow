# CD-00 conflict register

Initial batch; not exhaustive. Exact source locations and short quotations/excerpts below identify contradictions. Resolved means the design decision is established, not that implementation or all legacy artifacts have been updated.

## CONFLICT-AUTH-001

Severity: High.

Source A: [Non functional Requirements/Non functional requirements.rtf](</Users/mac/Desktop/Tasky/Non functional Requirements/Non functional requirements.rtf>), unversioned §6.2: “Minimum password length: 12 characters”.

Source B: [Security Architecture and Design/Security and Architecture.rtf](</Users/mac/Desktop/Tasky/Security Architecture and Design/Security and Architecture.rtf>), SEC-DES-001 v1.0 §19: “Minimum length: 15 characters”.

Contradiction and impact: these instructions produce different behavior in Password establishment and frontend validation. Implementing both would make validation, permissions or persistence inconsistent.

Options and recommendation: Retain corrected 15–128 policy; old 8/12-character UI and source text need supersession. Alternative of 12 would reverse accepted reconciliation.

Implementation impact: align the affected services, schema/contracts, UI and tests before accepting the slice; preserve originals and refer to explicit current corrections.

Approval required: No new decision for established correction. Status: Resolved by earlier LLD password reconciliation; stale source remains.

## CONFLICT-AUTH-002

Severity: High.

Source A: [API Documentation/API Documentation.rtf](</Users/mac/Desktop/Tasky/API Documentation/API Documentation.rtf>), API-DES-001 v1.0 §70: “The API shall not automatically send an OTP.”.

Source B: [Database design/13 Technical Reconciliation/TECH_REC_001_REVISED_v1.1.md](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_REVISED_v1.1.md>), v1.1 §7–9 manager initiation: “Initial challenge and encrypted outbox are created during initiation.”.

Contradiction and impact: these instructions produce different behavior in Email verification, event persistence, UI resend. Implementing both would make validation, permissions or persistence inconsistent.

Options and recommendation: Use v1.1 initiation-time issuance; do not retain a separate initial request step.

Implementation impact: align the affected services, schema/contracts, UI and tests before accepting the slice; preserve originals and refer to explicit current corrections.

Approval required: No. Status: Resolved by user-authorized correction; original API remains historical.

## CONFLICT-AUTH-003

Severity: High.

Source A: [Security Architecture and Design/Security and Architecture.rtf](</Users/mac/Desktop/Tasky/Security Architecture and Design/Security and Architecture.rtf>), SEC-DES-001 v1.0 §54: “Recommended proof validity: 10 minutes.”.

Source B: [Database design/13 Technical Reconciliation/SCHEMA_CONTRACT_AMENDMENTS.md](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/SCHEMA_CONTRACT_AMENDMENTS.md>), v1.1 Verification proof fields: “proof_expires_at to five minutes after successful verification”.

Contradiction and impact: these instructions produce different behavior in Registration/password recovery proof validity. Implementing both would make validation, permissions or persistence inconsistent.

Options and recommendation: Use corrected five-minute proof lifecycle; preserve single-use state. Ten minutes is a superseded proposal.

Implementation impact: align the affected services, schema/contracts, UI and tests before accepting the slice; preserve originals and refer to explicit current corrections.

Approval required: No. Status: Resolved design correction; security source needs current pointer enforcement.

## CONFLICT-QUERY-001

Severity: High.

Source A: [Project Structure and Codebase Architecture/Project structure and Codebas Architecture.rtf](</Users/mac/Desktop/Tasky/Project Structure and Codebase Architecture/Project structure and Codebas Architecture.rtf>), PRJ-STR-001 v1.0 §42: “The persisted query and reply counters shall be incremented atomically”.

Source B: [Project Structure and Codebase Architecture/v1.1/PRJ_STR_001_REVISED_v1.1.md](</Users/mac/Desktop/Tasky/Project Structure and Codebase Architecture/v1.1/PRJ_STR_001_REVISED_v1.1.md>), v1.1 §42: “There is no task_queries.reply_counter.”.

Contradiction and impact: these instructions produce different behavior in Schema, reply service, concurrency tests. Implementing both would make validation, permissions or persistence inconsistent.

Options and recommendation: Keep task query counter; allocate reply sequence under parent lock. Stored reply counter would add an unapproved schema divergence.

Implementation impact: align the affected services, schema/contracts, UI and tests before accepting the slice; preserve originals and refer to explicit current corrections.

Approval required: No. Status: Resolved by v1.1 and DEV-PLAN v2.1; original is superseded.

## CONFLICT-WORKER-001

Severity: High.

Source A: [Project Structure and Codebase Architecture/Project structure and Codebas Architecture.rtf](</Users/mac/Desktop/Tasky/Project Structure and Codebase Architecture/Project structure and Codebas Architecture.rtf>), PRJ-STR-001 v1.0 §64: “Email retries shall not introduce jitter”.

Source B: [Project Structure and Codebase Architecture/v1.1/PRJ_STR_001_REVISED_v1.1.md](</Users/mac/Desktop/Tasky/Project Structure and Codebase Architecture/v1.1/PRJ_STR_001_REVISED_v1.1.md>), v1.1 §64: “independent uniform zero-to-20-percent jitter”.

Contradiction and impact: these instructions produce different behavior in Worker scheduling/retry expectations. Implementing both would make validation, permissions or persistence inconsistent.

Options and recommendation: Preserve base delays plus bounded persisted jitter; no redraw on polls.

Implementation impact: align the affected services, schema/contracts, UI and tests before accepting the slice; preserve originals and refer to explicit current corrections.

Approval required: No. Status: Resolved correction; test implementation absent.

## CONFLICT-HIST-001

Severity: High.

Source A: [System Architecture(HLD)/System Architecture.rtf](</Users/mac/Desktop/Tasky/System Architecture(HLD)/System Architecture.rtf>), HLD §15.9: “Completed tasks personally assigned to permanently deleted employees shall be excluded from all user-facing visibility”.

Source B: [Database design/14 CR-001 Requirement Amendment/CR_001_v2.0_SUPPLIED.md](</Users/mac/Desktop/Tasky/Database design/14 CR-001 Requirement Amendment/CR_001_v2.0_SUPPLIED.md>), CR-001 v2.0 §§10–11: “Completed tasks associated with deleted employees shall remain accessible to authorized roles.”.

Contradiction and impact: these instructions produce different behavior in Task/history authorization, filters, caches, dashboard. Implementing both would make validation, permissions or persistence inconsistent.

Options and recommendation: Apply CR-001 and exact current historical policy; retain old file only as historical evidence.

Implementation impact: align the affected services, schema/contracts, UI and tests before accepting the slice; preserve originals and refer to explicit current corrections.

Approval required: No. Status: Resolved by explicit business amendment; diagrams/mockups need reconciliation.

## CONFLICT-TASK-001

Severity: High.

Source A: [Task Document/Task editing Work flow.rtf](</Users/mac/Desktop/Tasky/Task Document/Task editing Work flow.rtf>), unversioned §§6,10: “If a task is edited while it is Under Review, its existing completion submission ... remain unchanged.”.

Source B: [API Documentation/API Documentation.rtf](</Users/mac/Desktop/Tasky/API Documentation/API Documentation.rtf>), API-DES-001 v1.0 §82: “Under Review and Completed tasks shall not be editable.”.

Contradiction and impact: these instructions produce different behavior in Task edit eligibility and completion race. Implementing both would make validation, permissions or persistence inconsistent.

Options and recommendation: Use corrected LLD/API prohibition and Current Assigner authority. Legacy diagram/forms must not expose the old action.

Implementation impact: align the affected services, schema/contracts, UI and tests before accepting the slice; preserve originals and refer to explicit current corrections.

Approval required: No. Status: Resolved by earlier LLD correction; legacy workflow remains stale.

## CONFLICT-UI-001

Severity: High.

Source A: [Task Document/Dashboard Functionalities.rtf](</Users/mac/Desktop/Tasky/Task Document/Dashboard Functionalities.rtf>), unversioned §6: “Total Tasks = Assigned + In Progress + Under Review + Completed + Reopened”.

Source B: [Database design/14 CR-001 Requirement Amendment/CR_001_v2.0_SUPPLIED.md](</Users/mac/Desktop/Tasky/Database design/14 CR-001 Requirement Amendment/CR_001_v2.0_SUPPLIED.md>), CR-001 v2.0 §4: “Total Tasks = Assigned + In Progress + Under Review + Reopened.”.

Contradiction and impact: these instructions produce different behavior in Management aggregates, response fields and mockups. Implementing both would make validation, permissions or persistence inconsistent.

Options and recommendation: Use active-only management dashboards while preserving Member analytics; updating all roles identically would be wrong.

Implementation impact: align the affected services, schema/contracts, UI and tests before accepting the slice; preserve originals and refer to explicit current corrections.

Approval required: No. Status: Resolved CR-001; static UI still outdated.

## CONFLICT-COMP-001

Severity: High. Source A: Task Document/Task Completion Verification.png (unversioned), node after Submit Completion: “Automatically Generate Completion Date”, before Under Review. Source B: CR-001 v2.0 §12, Database design/14 CR-001 Requirement Amendment/CR_001_v2.0_SUPPLIED.md: “Completion Date shall be derived from the accepted completion submission's review timestamp.”

Contradiction: the diagram labels submission time as completion date. Using it for history filters or sorting would conflate submission with acceptance. Affected: completion UI, timestamps, history ordering and analytics. Options: keep separate submission timestamp and accepted completion timestamp (recommended), or change approved completion semantics (not authorized). Implementation impact: map submittedAt to submission and completedAt to accepted reviewed_at; correct diagram labels before using it as implementation reference. Approval required: No new decision; CR-001 explicitly resolves this. Status: RESOLVED_BY_AMENDMENT, legacy diagram correction outstanding.

## CONFLICT-TASK-002

Severity: High. Source A: Task Document/Task Editing.png, gate “Original Task Assigner?”; early Task editing Work flow.rtf §3 likewise restricts creator identity. Source B: API-DES-001 v1.1 §82 and corrected Master LLD operation-authority sections specify Current Assigner authority.

Contradiction: after responsibility transfer, original and current assigners can differ. The old gate would deny the new manager and could retain old manager power. Affected: edit/reassign/review/delete policies and action visibility. Options: Current Assigner for current business operations (recommended, already corrected), or creator-only authority (would reverse approved transfer handling). Implementation impact: immutable original creator for history, live current assigner for operations, original relationship participants for private queries. Approval required: No new decision under existing correction. Status: RESOLVED_DESIGN, legacy diagram outstanding.

## Continuation: additional source occurrences

AUTH-001 also affects `Task Document/change password Flow.rtf` §4 (8 characters plus composition), superseded by corrected Master LLD v1.1 LLD-COR-001 and SEC-DES-001 §§19–20,239. AUTH-002 also affects SEC-DES-001 §92. AUTH-003 also affects SEC-DES-001 §239. HIST-001 also affects security §227's test expectation. These occurrences must be included when implementing tests, not counted as independent policy decisions.

## CONFLICT-REG-001 — privileged self-registration and review authority

Severity: Critical if implemented from the legacy source. Source A: `Task Document/Login Workflow.rtf` §§4–5,11.6,13 lists Admin/Head/HOD/Member as requested roles and Head-only review. `Task Document/Login.png` instead labels Admin Review & Approval. Source B: `Task Document/Approval Workflow.rtf` §§1–2,5–7,12–13 and SEC-DES-001 §§57–60,70 permit only HOD/Member registration, reviewed by either Admin or Head, and prohibit ordinary privileged-account registration.

Business impact: onboarding and reviewer access differ. Technical impact: role enum validation, approval routes, protected seeding and navigation. Security/data integrity: accepting privileged requests creates an escalation path and violates singleton protected accounts. Options: follow the established approval contract, or introduce a separately approved privileged-account lifecycle. Recommendation: established HOD/Member registration and either authorized reviewer; approval preserves requested role and first committed decision. Approval requirement: no new business change; original Login text is stale relative to the finalized approval contract and corrected LLD. Do not infer approval merely from file dates. Tasks: CD-02 shared enums, CD-03 protected constraints, CD-07 onboarding and reviewer UI. Tests: reject Admin/Head submissions, both legitimate reviewers, concurrent conflicting decisions, no role substitution. Status: CURRENT_CONTRACT_IDENTIFIED; implementation NOT_STARTED.

## CONFLICT-SCOPE-001 — extra registration and account features

Severity: High. Source A: `Task Document/Login.png`, Complete Employee Profile node includes Employee ID, Mobile, Department, Designation; `Login Workflow.rtf` §§8.6–8.7,11.13,11.15–11.18 introduces suspension/deactivation, linking and permission management. Source B: `Approval Workflow.rtf` §5 forbids additional profile information; current API-DES-001 v1.1 §§48–49 specifies fullName/requestedRole plus verified identity credentials; SEC-DES-001 §§42,64,215 prohibits undocumented linking/custom roles and automatic suspension feature introduction.

Business impact: extra screens and data collection expand scope. Technical impact: unsupported fields/states lack current API/schema workflows. Security/data integrity: mass assignment, unintended identity merging and unnecessary personal-data collection. Options: retain current minimal contracts, or design and approve separate feature amendments. Recommendation: retain current minimal profile scope. Secure Google linking cannot be classified as excluded: see AUTH-004 below, which corrects that part of this initial finding. Approval requirement: adding excluded capabilities would require an amendment; none requested now. Tasks: CD-02 request schemas, CD-05 identity binding, CD-07 registration, CD-08 profile, CD-23 UI. Tests: unknown fields rejected, no identity merge from email equality, no self-service role manipulation. Status: CURRENT_CONTRACT_IDENTIFIED; exact original proposal approval metadata remains unspecified.

## CONFLICT-TASK-003 — assignment hierarchy

Severity: High. Source A: `Task Document/TaskAssignmentWorkFlow.rtf` §2.6 allows Head to assign HOD and Member and omits Head from Admin's candidates. Source B: corrected `Task Document/System Architecture(LLD)/v1.1/Master LLD v1.1.md` §8.5 and SEC-DES-001 §67 allow Admin → Head/HOD/Member, Head → Member, HOD → Member.

Business impact: wrong candidates and blocked legitimate Admin assignments. Technical impact: generation/reassignment candidate queries and commit-time policies diverge. Security/data integrity: unauthorized Head-to-HOD assignment or stale eligibility commits. Options: current hierarchy (recommended), or owner-approved hierarchy amendment. Approval requirement: no new decision to implement existing corrected hierarchy; deletion-related exceptional transfer rules remain separate. Tasks: CD-02 contracts, CD-10 generation, CD-13 reassignment, CD-18 deletion. Tests: each allowed/denied pair, self-assignment, concurrent role change/deletion and separate deletion-transfer exceptions. Status: RESOLVED_BY_CURRENT_CONTRACT; legacy diagram/text not rewritten.

## CONFLICT-SCOPE-002 — assignment diagram introduces unsupported task features

Severity: High. Source A: `Task Document/TaskAssignment.png` nodes Select employee or employees, Set priority and deadline, Add instructions and attachments, Update task progress. Source B: `TaskAssignmentWorkFlow.rtf` §§2.4,3,6,7.1: selected date is not a deadline, task associates with selected employee, query-only progress, no attachment/evidence functionality; `Database design/01 Requirements and Entities/REQUIREMENTS_AND_ENTITIES.md` assignment relationship invariant requires exactly one active relationship; SEC-DES-001 §6 excludes arbitrary uploads.

Business impact: misleading UI and invented completion expectations. Technical impact: multi-assignee schema, file storage, deadline calculations and progress APIs are unsupported. Security/data integrity: ambiguous ownership plus unplanned upload/storage attack surface. Options: follow single-assignee/query-only contract, or obtain a separate scope amendment covering those systems. Recommendation: current contract; Task Date remains a business date. Approval requirement: no new approval to avoid implementing diagram-only additions. Tasks: CD-02, CD-03, CD-10, CD-12, CD-14, CD-23. Tests: one active relationship, no attachment/progress/deadline input, list/prefetch does not open task, deliberate assignee details opening does. Status: RESOLVED_BY_TEXT_CONTRACT; diagram remains historical evidence.

## CONFLICT-REG-002 — approval role confirmation and rejection reason

Severity: High. Source A: `Task Document/Approval.png` shows Confirm authorized role and Enter rejection reason as unconditional nodes. Source B: `Task Document/Approval Workflow.rtf` §§5–7 explicitly makes requested role read-only, automatically confirms it on approval and makes rejection reason optional.

Business impact: reviewer may be asked for unnecessary inputs or prevented from rejecting. Technical impact: forms and validation differ. Security/data integrity: allowing role alteration at approval changes the applicant's requested access without the approved workflow. Options: interpret nodes as read-only confirmation/optional reason (recommended), or amend approval policy. Approval requirement: no new decision; explicit textual requirements govern. Tasks: CD-02 and CD-07. Tests: empty rejection reason succeeds, requested-role mutation rejected, no separate approved-role field. Status: RESOLVED_BY_TEXT_CONTRACT.

## Detailed impacts for the original ten conflicts

The source pairs, options and approval status above remain applicable. This table adds distinct impacts and dependency tasks; no implementation is implied.

| Conflict | Business impact | Technical impact | Security/data integrity impact | Affected phases and planned verification |
|---|---|---|---|---|
| AUTH-001 | Inconsistent acceptance of user passwords | Shared code-point/NFC validation and form copy | Weaker or inconsistent establishment policy; authentication must normalize identically | CD-02/05/08; boundary, Unicode, whitespace, blocklist and change/recovery parity |
| AUTH-002 | Employee receives no initial OTP or duplicate OTP | Initiation creates request/challenge/outbox atomically; resend remains separate | Manager cannot consume target proof; issuance limits and challenge uniqueness | CD-04/06/08/09; initial issuance, rollback, duplicate request, actor misuse |
| AUTH-003 | Proof accepted beyond agreed lifetime | Five-minute expiry from verification, durable single-use consumption | Replay window and consumption races | CD-02/03/06/07/08; expiry boundary, concurrent consumption, rollback |
| QUERY-001 | Incorrect or duplicate reply IDs | Parent lock, MAX+1 and unique key; no persisted reply counter | Lost numbering updates and mismatched schema writes | CD-03/16; concurrent replies, rollback, immutable existing replies |
| WORKER-001 | Retry bursts and inconsistent delivery timing | Persist base plus bounded jitter once | Retry storms and false nondelivery assumptions | CD-06/24; range, no redraw, lease fencing, unknown outcomes |
| HIST-001 | Authorized history disappears after employee deletion | Historical snapshots, predicates, filters and caches | Overbroad substitute access leaks history; incorrect cascades destroy retained evidence | CD-03/11/14/15/18; role matrix, deletion, immutable history and private-query denials |
| TASK-001 | Review subject changes while awaiting decision | Status gate plus lock/version check | Acceptance may refer to changed work | CD-12/14; edit-versus-submit race and Under Review rejection |
| UI-001 | Management workload totals inflated by completed tasks | Role-specific aggregate predicate and removed widgets | Unauthorized rows or join duplication distort counts | CD-11/21/22; management active-only, Member unchanged, visibility-first aggregation |
| COMP-001 | Completion history sorted/filtered by wrong date | Separate submitted_at and accepted reviewed_at; correct serializer labels | Backdated or rejected submission misrepresented as completed | CD-03/14/15/22; rejection/resubmission/acceptance and date-boundary cases |
| TASK-002 | New responsible manager cannot act; former manager may retain powers | Current assigner operation predicate distinct from creator and original query participant | Privilege retained after transfer or private-query access incorrectly inherited | CD-12/13/14/16/17/18; transfer authority and conversation privacy negative tests |

Missing task-level test IDs and complete per-clause traceability remain CD-00 work; phase mapping is not a completed detailed backlog.

## CONFLICT-NOT-001 — task-opening notifications

Severity: Medium. Source A: `Task Document/TaskAssignmentWorkFlow.rtf` §§5,11,14 requires assigner notifications for first opening and reopening. Source B: `Task Document/Notification Workflow.rtf` §§2,5–6 explicitly removes those notifications; corrected Master LLD v1.1 §13.3 likewise says automatic opening/status progression shall not independently generate notifications.

Business impact: unnecessary alerts and inconsistent user expectations. Technical impact: wrong event catalog, deduplication and unread counts. Security/data integrity impact: avoid distributing unnecessary task metadata; revision changes must still occur so observers do not retain stale status. Options: apply explicit removal (recommended), or approve restoration of these events. Approval requirement: no new decision, source B explicitly identifies the superseded behavior. Tasks: CD-04 effects, CD-12 lifecycle, CD-19 notifications, CD-20 synchronization. Tests: deliberate opening advances eligible status and revisions, emits zero opening/status notifications; completion operation notifications remain. Status: RESOLVED_BY_EXPLICIT_REMOVAL.

## CONFLICT-QUERY-002 — participant identity versus visibility and writable state

Severity: High. Source A: `Task Document/Query.rtf` §§2,13,19 uses own-generated-task recipients, says query access is independent of task visibility and lists Completed under submission effects. Source B: `Query reply Work Flow.rtf` §§14,18,23–24 explicitly blocks completed-task mutations; SEC-DES-001 §§83–87 requires original relationship participation AND current task visibility, with closed relationships read-only.

Business impact: former participants may see tasks outside their authorized scope or completed discussions may change. Technical impact: one shared read predicate and stricter write predicate must drive lists, counts, notifications and direct endpoints. Security/data integrity: private data leakage, erroneous creator/current-assigner substitutions and mutation of immutable history. Options: current conjunctive access/lifecycle rules (recommended), or a new historical-communication policy amendment. Approval requirement: no new decision for existing corrected policy; 'independent' means task visibility alone is insufficient, not that visibility is unnecessary. Tasks: CD-11/15/16/17/18/19/22. Tests: repeated reassignment, same-pair return, current assigner not original participant, completed/closed relationship write denial, counts and direct-ID privacy. Status: RESOLVED_BY_CURRENT_CONTRACT; preserves earlier QUERY-001 numbering correction.

## CONFLICT-AUTH-004 — secure Google linking is required but not fully contracted

12 December 2026 — Role eligibility resolved for all four roles, including protected Admin and Head. API-DES-001 §§27, 42, 45 and SEC-DES-001 §42 still require a reviewed linking continuation. Keep the technical contract open. See GOOGLE_LINKING_PROPOSAL.md.

Severity: High; OPEN_CONTRACT_GAP. Source A: Task Document/Registration exceptional Work Flow.rtf §§15–16,28 requires linking Google to an existing password account after independent ownership verification, preserving identity, role, status and tasks. Corrected Master LLD v1.1 retains secure linking and lists linking procedures among outstanding details. Source B: API Documentation/v1.1/API_DES_001_REVISED_v1.1.md §§27,42 defines login/registration/reauthentication but no explicit linking continuation, ownership-proof exchange or completion contract. SEC-DES-001 §42 forbids email-only automatic merging and undocumented linking; it does not remove a documented business requirement.

This corrects SCOPE-001's premature exclusion of linking. Impact: CD-02/05/07 contracts, identity uniqueness, OAuth state, CSRF, session eligibility and duplicate-registration handling. Email equality cannot authorize linking. Recommendation: complete the existing required linking workflow with proof of both identities, explicit intent and account-bound one-use state, transactional unique binding, safe cancellation/collision handling and no role or task changes. Alternative: owner-approved deferral of linking; that changes documented business scope. Do not silently add an endpoint or change the 89-operation inventory. Exact route reuse versus additional route and proof lifecycle remain design work. Acceptance: attacker-controlled equal-email identity denied, wrong account/session denied, replay/concurrent link denied, existing tasks/role/request identity preserved. Owner decision is needed only if scope is deferred or a new security policy is selected; analysis may continue independently.

## CONFLICT-REG-003 — approval does not upgrade a live restricted session

Severity: High. Source A: Registration exceptional Work Flow.rtf §9 refreshes permissions and redirects an already logged-in approved applicant. Source B: API-DES-001 v1.1 §22 and corrected Master LLD v1.1 §41 require revocation and fresh login. Impact: session scopes, applicant polling and registration UI. Recommendation/current resolution: revoke restricted sessions atomically, show approval outcome and require fresh authentication. In-place promotion would contradict the corrected session contract. No new approval required. CD-05/07/20 tests: old token denied, polling cannot grant employee scope, fresh eligible authentication succeeds. Status: RESOLVED_BY_CURRENT_CONTRACT.

## CONFLICT-EMP-001 — Head cannot transfer a deleted HOD's personal tasks

Severity: High. Source A: Employ Management Work Flow.rtf §§2,10,12,22 describes equal Admin/Head deletion permissions and transfer options for employees. Source B: SEC-DES-001 §95 explicitly allows only Admin to delete HOD with transfer; Head may delete HOD without transfer. Impact: preview modes, candidate disclosures and execution authorization. Use the explicit role/target/mode matrix and commit-time checks; do not expose restricted task details through preview. Expanding Head authority requires a business amendment. No new approval to follow the existing matrix. CD-09/18 tests cover all actor/target/mode combinations and stale previews. Status: RESOLVED_BY_CURRENT_CONTRACT.

## CONFLICT-TASK-004 — Under Review destructive operations and transfer exception

Severity: High. Source A: Task Deletion Work Flow.rtf §§4,16 permits Under Review deletion; Exceptional WorkFlow.rtf §6 proposes Under Review reassignment; Task Completion verification work flow.rtf §§20–21 describes pending-submission editing/reassignment. Source B: corrected LLD restrictions and API-DES-001 v1.1 §§82,86,89,95 prohibit ordinary Under Review edit/delete/reassignment/recovery. Employee-deletion transfer is a separately authorized workflow with submission supersession.

Impact: review integrity, submission state and history. Follow the current operation/status matrix and keep employee-deletion transfer separate; a blanket prohibition on employee transfer would also be wrong. Alternative requires changing approved review rules. No new approval required. CD-12/13/14/18 tests: deny ordinary commands, review-versus-command race, preserve unassigned pending review, accept/reject recovery paths, deletion-transfer supersession. Status: RESOLVED_BY_CURRENT_CONTRACT.

## CONFLICT-NOT-002 — local notification persistence versus external delivery failure

Severity: High. Source A: Exceptional WorkFlow.rtf §§2,16 broadly preserves business success when notification generation fails. Source B: NFR §§8.2–8.3,19.2 and LLD-COR-002/TECH-REC-001 corrected transaction boundaries require local notification/outbox/revision effects to commit with business state; only external delivery retries after commit.

Impact: missing durable effects and inconsistent clients if local failures are ignored. Recommendation: local required-effect failure rolls back; post-commit provider failure preserves business success and retries delivery. Alternative of best-effort local persistence reverses approved integrity requirements. No new approval required. CD-04/06 tests inject local insert/revision failures and external provider failures independently. Status: RESOLVED_BY_CURRENT_CONTRACT.

## Further source occurrences from full business/NFR reading

- COMP-001: Completion Verification §§4–7,14 and Task Log §§4,10,14.7 explicitly use submission date as Completion Date; CR-001 §12 supersedes this. Keep submission timestamps separately.
- TASK-002: role-page management sections, Completion Verification §§1–3,6–11,30 and Task Log §§11,14.8,16 use original creator authority. Current Assigner rules govern operations; private-query original participants remain distinct.
- NOT-001: Admin/Head/HOD role pages, Completion Verification §19 and Task Log §§8,18 repeat opening alerts; Notification Workflow and NFR §19.4 explicitly remove them.
- UI-001: Admin/Head/HOD dashboard cards also repeat completed metrics. Member analytics remain unchanged. CR-001 recent-assignment lists replace affected older recent-created lists.
- AUTH-001: NFR §§2,6.2,30 repeats 12 characters. HIST-001: NFR §7.1 says deleted employees' Completed tasks hidden. Apply explicit corrections, not the legacy values.
- Dashboard §20,31 defines employee totals as active HOD + Member only, excluding protected accounts and applicants; Admin pages §1.3 includes Head. Use the specific dashboard formula (medium source inconsistency); CD-22 count tests must exclude Admin/Head/pending/rejected/deleted accounts.

## Architecture continuation evidence

AUTH-004 is independently supported by Technology Stack §8.4, which explicitly includes secure account linking. Its prohibition is against insecure linking, not the required feature itself.

AUTH-001 also appears in HLD §§4,13.4, Technology Stack §8.6 and top-level LLD §9.4. HIST-001 also appears in HLD §§15.9,26.5 and top-level LLD §§8.6,11.8,15.7,17.9,40 (LLD-TC-014/029),44. These are superseded source occurrences; do not implement their hidden-history test expectations.

AUTH-003 lifecycle companion discrepancy: original Project Structure §56 postpones OTP consumption and binds proof validity to original OTP expiry. Its corrected v1.1 §56 explicitly consumes registration/recovery OTP at verification and issues a separate purpose-bound five-minute proof, consumed by final execution. Email change remains one-step OTP consumption with the mutation. The full normalized revision diff confirms this correction; no new policy approval is requested. Test at the OTP-expiry/proof-expiry boundary and for concurrent final consumption.

WORKER-001 companion privilege discrepancy: original Project Structure §§5.3,63 places reconciliation jobs under worker responsibilities. Corrected v1.1 §§5.3,59,65 explicitly isolates recovery coordinator identity and credentials. A folder under apps/worker must not imply mail-worker grants or automatic execution. Same application packaging may contain isolated entry points only with independently scoped configuration and credentials. Verify mail-worker denial of journal writes and business repair.

Project Structure §126 original counts 88 API operations/70 CR-001 scenarios; v1.1 records 89/90. The normalized full diff confirms inventory correction only, not execution. Shared-package names in old LLD §§4,30 were proposals finalized by Project Structure §§67–76 (database/contracts/config/utils); use the latter organization without changing approved architectural responsibilities.

## CONFLICT-VIS-001 — history flow rejection and transaction boundary

Severity: Medium. Source A: Task Document/System Architecture(LLD)/v1.2/Reconciled History Flow.mmd node C says “Reopened and active”; the reject branch bypasses the diagram's lock/commit path. Source B: API v1.1 §95 explicitly keeps rejected unassigned tasks unassigned; historical contracts require canonical locks, authoritative revalidation and atomic effects for state changes. The diagram also abbreviates lock order without showing its initial idempotency lock.

Impact: a diagram-driven implementation could infer reassignment on rejection or omit rejection transaction protection. Recommendation: interpret active as unfinished status only, preserve assignment condition; both accept/reject require transaction/revalidation/effects, with the canonical global lock protocol. Improve the diagram during authorized source reconciliation; source original preserved during this analysis-only assignment. No new business approval required: textual contract already resolves it. CD-14 tests: rejected unassigned task staysunassigned, required correction remarks, concurrent reviewer first commit, notification/revision rollback. Status: RESOLVED_BY_TEXT_CONTRACT; visual correction outstanding.

AUTH-004 implementation-ready review proposal: see [GOOGLE_LINKING_PROPOSAL.md](GOOGLE_LINKING_PROPOSAL.md). Its route, proof/session details and notification treatment are unapproved; preserve OPEN_CONTRACT_GAP until reviewed.

## Additional static UI evidence — CR-001

Existing CONFLICT-UI-001 also appears in `stitch_tasky/hod_dashboard/code.html:313`, which labels a management metric “Completed This Month”, while CR-001 v2.0 removes management completion analytics. The original Generate Task mockups at `stitch_tasky/generate_task/code.html:301` and `stitch_tasky/generate_task_mobile/code.html:170`, and task editing at `stitch_tasky/task_operations_verification/code.html:284`, still label the field Company Name, contrary to CR-001 Entity Name. These are outdated mockup occurrences of already resolved requirements, not new business decisions. Correct current UI designs and test both layouts; do not infer current implementation exists. Static HTML scan is not visual or functional verification.

## CONFLICT-DB-001 — readable identifier sequence names

**Severity:** High. **Status:** RESOLVED by owner selection on 09 December 2026: use `task_readable_id_seq` and `registration_readable_id_seq` consistently.

- Source A: `Database design/04 Physical Design and Constraints/PHYSICAL_DESIGN.md` DB-DES-004 v1.0 §10.1–10.2 explicitly creates `task_number_seq` and `request_number_seq`.
- Source B: `Database design/06 Transactions and Concurrency/TRANSACTION_DESIGN.md` DB-DES-006 v1.0 §81 uses `task_readable_id_seq` and `registration_readable_id_seq`; `Database design/08 Migration and Seeding/MIGRATION_STRATEGY.md` DB-DES-008 §54 and `Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md` DB-DES-009 §50 use the same second pair.
- Contradiction: the specified physical object names differ while referring to the same two logical sequences. No explicit sequence-name resolution was found in TECH-REC-001 SCHEMA_CONTRACT_AMENDMENTS, TECH-REC-002 HISTORICAL_TASK_CONTRACTS or current overlays. No equivalence between PostgreSQL names is automatic.
- Affected modules: CD-03 schema/migrations, ID allocation, registration, task generation, sequence grants, backup restoration and identifier high-water recovery. Using inconsistent names fails allocation or recovery; creating both independent sequences risks ID reuse/collision.
- Options: A, standardize all schema, allocation and recovery references on the DB-DES-006/008/009 pair; B, standardize them on DB-DES-004's pair. Avoid creating both independent sequences.
- Resolution: Option A approved by owner. It does not change readable ID format, issuance semantics or non-reuse policy.
- Implementation gate: use the approved names for sequence, allocation, grants and recovery. Full database reconciliation still precedes migrations.

## CONFLICT-DEMO-001 — Demo cleanup and permanent database protections

- Severity: High.
- Affected requirement: removal and regeneration of the isolated demo dataset, including completed tasks, permanent identities and registration history.
- Source A: Client Demonstration — Realistic Database-Backed Demo Dataset, sections 2 and 8, requires protection of existing data and retention of completed tasks under CR-001. Demonstration Data Management and Safe Cleanup, sections 3–5, requires clear/reset in the isolated database while preserving schema, required Admin and Head accounts, and completed-task protection.
- Source B: `packages/database/prisma/migrations/20261209143200_0003_triggers_and_functions/migration.sql`, `app.protect_completed_task`, `app.protect_account_identity` and `app.protect_registration_request` reject deletion of completed tasks, permanent identities and registration history. No approved demo-cleanup exception was found.
- Contradiction: a complete clear cannot delete these demo records through the enforced database rules. Bypassing triggers with TRUNCATE or disabling triggers would avoid rather than enforce the required protections.
- Affected modules: demo clear/reset, database lifecycle protections and development operations. Production behavior must remain unchanged.
- Implications: cleanup/reset remain unavailable, and an already seeded database cannot be refreshed safely under both requirements.
- Options: (A) owner approves a narrowly scoped, marker-verified isolated-demo maintenance exception with explicit confirmation, exclusive service lock and strict separation from production privileges; (B) preserve protected demo records and limit cleanup to permitted records, accepting that complete reset is unavailable; (C) owner revises the database-recreation prohibition for the dedicated disposable demo instance. Recommended A if full clear/reset is required, with implementation and tests scoped only to the isolated demo environment.
- Resolution: On 11 December 2026 the owner approved option A, a demo-only maintenance exception that permits guarded trigger bypass only within the dedicated verified demo database. Production schema and protections remain unchanged. Explicit interactive confirmation and an exclusive demo operation lock are required, and protected Admin and Head records are retained. Implementation and verification are in progress.

## CONFLICT-CR002-001 — Shared and historical query authorization

- Severity: High. Status: resolved by project owner on 11 December 2026.
- Sources: CR-002 §§3.1–3.4 and 17 require task-viewer access to shared queries while withholding an automatic change to historic private conversations. HISTORICAL_TASK_CONTRACTS.md §Authorization requires both task visibility and original relationship participation and denies an Admin override.
- Impact: query lists, replies, notifications, synchronization, completed-task protection and existing private conversations. The TaskQuery composite relationship FK also restricts authorship to the relationship employee.
- Options: classify existing conversations as legacy private and apply shared visibility only to new conversations, or explicitly authorize migration of existing conversations. Recommend retaining legacy privacy pending owner approval, with a durable classification and explicit API checks.
- Required decisions: historical sharing or continued restriction, query create/reply/resolve/reopen permissions and recipient rules. Shared visibility for newly shared records is confirmed.

- Owner amendment resolution: §6 grants historical and future query reading to authorized task viewers and restricts interaction by participation and task state. See the approved amendment and REQUIREMENTS_MATRIX.md.

## CONFLICT-CR002-002 — Assignment and task visibility

- Severity: High. Status: resolved by project owner on 11 December 2026.
- Sources: CR-002 §§5.1–5.5, 17 proposes broader role combinations; apps/api/src/modules/tasks/tasks.policy.ts getAllowedTargetRoles and canViewActiveTask currently allow Admin to assign to Head/HOD/Member, Head/HOD to Member, and Members to view personally assigned active tasks.
- Impact: candidate selection, generation, managed lists, current-assigner authorization, completion review and dashboard counts.
- Options: approve the matrix in CR-002 §5.1 or define another matrix. Recommend the proposed matrix with explicit self-assignment rejection and task access for the current assigner and current assignee, subject to owner approval and a complete role visibility matrix.

- Owner amendment resolution: §§3–5 define the assignment matrix, Member management and task scopes. See the approved amendment and REQUIREMENTS_MATRIX.md.

## CONFLICT-CR002-003 — Transfer and retained task access

- Severity: High. Status: resolved by project owner on 11 December 2026.
- Sources: CR-002 §§6.2–6.7 and 7.4 request Member transfer and preserve task identity, but mark direct transfer, resulting status, repeated transfer and former assignee access for confirmation. Existing reassignment is current-assigner controlled under tasks.policy.ts.
- Impact: task state, completion authority, query access, relationship and transfer history, workload and notifications.
- Recommended decision: direct Member-to-Member transfer with current assigner retained, reset eligible statuses to Assigned, permit repeat transfers, and former-assignee read-only access only if approved. No transfer reason or remarks is confirmed.
- Required decisions: above options, eligible statuses and roles, transfer recipients and current authorization for historical access.

- Owner amendment resolution: §§8–9 approve direct Member transfer without a reason and require current task access for history. See the approved amendment and REQUIREMENTS_MATRIX.md.

## CONFLICT-CR002-004 — Member assigner inheritance and role changes

- Severity: High. Status: resolved by project owner on 11 December 2026.
- Sources: CR-002 §§5.2–5.4 and 12 allow Members to manage tasks and require a valid verifier; HISTORICAL_TASK_CONTRACTS.md §§Authorization and Completion and employee deletion transactions and existing employee workflows rely on prior role and ownership assumptions.
- Impact: deletion preview and confirmation, pending reviews, recovery, historical snapshots, role changes, notifications and audit.
- Options: transfer Member-managed unfinished responsibility to protected Head, or use another designated eligible manager. Recommend protected Head as fallback pending approval, with atomic transfer and retained history. Decide treatment of existing management relationships after role changes and pending reviews.

- Owner amendment resolution: §§10–11 require a selected management successor and preserve management after role modification. See the approved amendment and REQUIREMENTS_MATRIX.md.

## CONFLICT-CR002-005 — Management successor eligibility

- Severity: High. Status: resolved by project owner on 11 December 2026.
- Affected requirement: choosing one successor for all unfinished tasks managed by a deleted employee, including pending completion reviews.
- Source A: approved CR-002 §10.3 requires the successor to be active, authorized and eligible under the applicable management ownership rules, and prohibits self-assignment and self-verification.
- Source B: CR-002 §§3 and 10.3 specify a role-to-role matrix for new task assignments but expressly state that assignment eligibility must not be assumed to define management inheritance. No independent management successor role or visibility matrix is supplied in the amendment.
- Contradiction: the system must validate successor eligibility for each task, but the criteria needed to distinguish eligible managers are not specified.
- Impact: employee deletion preview, successor selection, deletion transaction, pending reviews, task access, notification recipients and synchronization.
- Options: allow any active employee except the deleted employee, current assignee or pending submitter; restrict to specified roles or current authorized task viewers; define a separate per-task ownership-inheritance matrix. Recommendation: owner explicitly define eligible successor roles and whether existing task visibility is required, applying the self-assignment and self-verification restrictions in every option.
- Historical interim safety behavior: deletion of an employee with unfinished managed tasks is rejected until the eligibility rule is approved and implemented. Existing employee deletions without managed tasks remain available. No automatic Head transfer occurs.

- Owner resolution: any active employee of any role can inherit management if they are neither the employee being deleted nor an assignee of any affected task. The successor cannot review their own pending submission. The preview and execution revalidate eligibility. See DECISION_LOG.md and the deletion regression tests.


## Personal dashboard and Organization Tasks · 12 December 2026

DASH-20261212-01 · Resolved by owner. Task Document/CURRENT_REQUIREMENTS.md, Dashboard Functionalities §§12, 14–15 and 22 mapping, previously allowed broader management summaries. The 12 December dashboard instruction places those totals in Task Log and limits dashboard totals to current involvement. Authorization stays governed by the existing visibility policy.

## 12 December 2026 — Management workload and active Task Log

DASH-20261212-02 (high, resolved by owner instruction). Task Document/CURRENT_REQUIREMENTS.md, 12 December dashboard rule and Task Document/CR-002 Collaborative Task Management.md §5 preserved earlier visibility. The owner superseded peer isolation and personal-only management Workload. Use §3 eligibility plus self for Head/HOD and organization coverage for Admin. Retain §6 shared reads and separate mutation checks.

## AUTH-004 — 12 December 2026 · Approved amendment

CONFLICT-AUTH-004 resolved by final owner approval §§1–13 and follow-up owner-only notification approval. Earlier open status is historical. See GOOGLE_LINKING_PROPOSAL.md.

CONFLICT-AUTH-004-COUNT (low, resolved). Owner approval §2 requested verification before changing 89 to 91. API Documentation/v1.1/ENDPOINT_REGISTRY.json operations vs apps/api/src controller routes. The 89-operation baseline omitted CR-002 transfer and transfer-candidates. Controller comparison established 91 existing operations and 93 after the two approved additions. Callback and operation polling reuse existing routes. Keeping 91 would omit two real endpoints. Preserve both CR-002 routes.


## Profile password change — 12 December 2026

CONFLICT-PRO-OTP-01 (high, resolved). API Documentation/v1.1/API_DES_001_REVISED_v1.1.md §62 previously required current credentials. The owner superseded that rule for My Profile → Change Password and then excluded demo. Owner amendment applies to the original app only. All four employee roles with a local credential verify a six-digit account email OTP before choosing and confirming a new password. No current password prompt. Reuse the existing password recovery challenge infrastructure with a distinct profile scope bound to account, session, email, account version and credential timestamp. Consume the five-minute proof once. Preserve session revocation, journal, password screening, security notifications and email. This makes access to the signed-in session and mailbox sufficient for password change. Google linking, other reauthentication and isolated demo rules remain unchanged.

## CONFLICT-QA-DEC14-01 · Stale release gates · Resolved

BLOCKERS.md §Current BATCH-07 release gates described SEC-REC-02 as missing, contrary to SECURITY_REGISTER.md §SEC-REC-02 and the password workflow tests. BATCH_07_ACCEPTANCE.md §Client decision and remaining evidence listed pending technical approval despite GOOGLE_LINKING_PROPOSAL.md §Approved technical contract. Both discrepancies could misstate readiness. Preserve the historical findings, apply the existing decisions to current status and keep production and live evidence separate. No permission changes.

## REG-PRIV-001 · High · Public registration feedback · Owner decision pending

The 15 December owner request for separate new, active, pending and rejected acknowledgements at email entry conflicts with AGENTS.md §§7, 17 and 26 (preserve authentication protections and require approval for policy changes). The existing registration privacy rule is explicit in apps/api/src/modules/registration/registration.service.ts requestOtp, lines 127–169. packages/contracts/src/registration/registration.schema.ts otpDispatchResponseSchema exposes acceptance and timing only. Returning status to anonymous visitors would expose employee and applicant records to anyone entering an email. Recommend conditional public guidance and specific status after sign-in. An alternative is an email ownership proof before disclosure, which needs a separate workflow and contract decision. No public account lookup or OTP issuance change implemented.

### REG-PRIV-001 · Resolved by owner approval · 15 December 2026

The owner explicitly accepted public account status disclosure for REG-01 only. This supersedes the earlier generic registration feedback requirement. POST /api/v1/registration/email/otp returns HTTP 200 for valid requests within limits. A new address receives accepted=true with expiresInSeconds and resendCooldownSeconds after the OTP is queued. The demo uses local mail only. Existing addresses receive accepted=false with status ACTIVE (sign in), PENDING (await review) or REJECTED (sign in to reapply). No new code is issued for these addresses. Never include identity, role or rejection remarks in the public result.

Anyone entering an address can now discover its account state. Preserve rate limits, CSRF checks, normalized email matching, OTP proof and registration approval. Password recovery and profile verification retain their existing response contracts.

## CR-003 · Assignee transfer authority · 15 December 2026

TRANSFER-003 (High, resolved by owner). Task Document/CR-002 Collaborative Task Management.md §8 and migration 20261211180100_cr002_transfer_integrity restricted transfers and role snapshots to Members. CR-003 §§1–4 explicitly expands personal transfers. Apply the new matrix and actual role snapshots while preserving authority for management reassignment.

## CHAT-004 · High · Resolved for local development
CR-004 §§17–24 supersede the single-database assumption in AGENTS §10 for temporary chat only. CD-25 Backup Runbook §1 retains business copies for 30 days. Use independent volatile PostgreSQL clusters, never the business cluster. Provider proof remains open. Owner confirmed §24 early purge on employee deletion for both participants, overriding ordinary 24-hour retention.


## CR-005 · Personal task reminders · 18 December 2026

DR-CR005 · High · CR-005 §29 versus docs/operations/BACKUP_AND_DISASTER_RECOVERY.md steps 3–4. The deletion journal cannot reconstruct later edits, cancellations, deliveries or clears. Blind replay risks duplicate private notifications. The owner selected a restore pause pending verified reconciliation and deferred the alternative of extending the independent journal to Stage 16. Normal restarts remain enabled. Production restore remains blocked.

## CR006-A and CR006-B — resolved by owner
CR006-A (high, transfer authorization). CR-006 v1.0 §§3,17,31 conditional replacement conflicts with v1.1 §§4–10. Option A controls. Reject transfer deadline fields, retain metadata and allow replacement only on current-assigner reassignment.
CR006-B (scope). Task Document/CR-005 Personal Task Reminders.md §36 excludes deadlines. CR-006 §§6,35,42 supersede the global exclusion only. Keep both systems independent.


## CR-006 v1.1 · 21 December 2026

CONFLICT-SCOPE-002 remains resolved for TaskAssignmentWorkFlow.rtf §§2.4,3,6,7.1 against Task Document/TaskAssignment.png. CR-006 §§6–8 and 42 explicitly replace the no-deadline-input test only. Task Date is still independent. No attachment, multiple-assignee or progress feature is authorized.

## Hosting review · Owner clarification pending

Source A below is the supplied “TaskFlow – Hosting Infrastructure & Deployment Specification” (Selected Architecture). No supersession inferred.

- **INFRA-001 · High** — §§2, 7, 14 omit the separate worker and place jobs in the API. AGENTS.md §§9, 15 and docs/operations/DEPLOYMENT_AND_INFRASTRUCTURE.md §1 require an independent worker and one-second polling. Sleeping or request-driven processing risks delayed OTP, reminders and deadlines. Retain an always-on worker for clients or limit the free environment to partial testing.
- **INFRA-002 · Critical** — §6 lists chat in the main Neon database. docs/operations/BACKUP_AND_DISASTER_RECOVERY.md §CR-004 excludes chat from all recovery copies. Restores could resurrect messages. Use verified separate volatile storage and adapt loopback-only connectivity, or obtain approval to exclude chat from the pilot.
- **INFRA-003 · Critical** — §§10–11 describe periodic exports and conditional retention. docs/operations/BACKUP_AND_DISASTER_RECOVERY.md §§1–2 and docs/operations/DEPLOYMENT_AND_INFRASTRUCTURE.md §§1–2 require 30 days, one-hour RPO, four-hour RTO and independent durable reconciliation. Exports alone cannot meet these controls. Keep production gated on an approved journal, point-in-time recovery and restore drill, or restrict to disposable testing.
- **INFRA-004 · High** — §12 proposes best effort. docs/operations/DEPLOYMENT_AND_INFRASTRUCTURE.md §4 health target is 99.95%. A target differs from a contractual guarantee. Clarify pilot scope and retain the operational target for production unless expressly amended. §§1, 3, 14 also require resolving Vercel Hobby commercial eligibility before client use.

## Master infrastructure review · Phase 1

Source M is docs/operations/MASTER_INFRASTRUCTURE_SPECIFICATION.md. These findings preserve earlier proposal history. No implementation approval inferred.

- **INFRA-001** — M §§1, 6, 9 resolve service separation. M §10 still permits sleep across the 09:00 IST deadline schedule in CR-006 §19. Limit to pilot or approve continuous processing for timely alerts and OTP.
- **INFRA-002** — M §8 restores isolation. Deployment connectivity remains open below.
- **INFRA-003** — M §7 recognizes retention. Independent journal, backup funding and recovery proof remain open under docs/operations/BACKUP_AND_DISASTER_RECOVERY.md §§1–2.
- **INFRA-004** — M §§1, 10–11, 22 recognize commercial eligibility and free-plan limits. Retain the existing availability target for production or explicitly amend the service window.
- **INFRA-005 · Critical** — M §§5–8 require separate hosts with unchanged chat configuration. packages/database/src/chat.ts ChatStore.db permits only loopback for deployed stores. API messaging and worker cleanup cannot share this address. Approve secured remote volatile storage with backup exclusions or keep chat local and hold full deployment.
- **INFRA-006 · High** — M §17 and §25 name master. Current Git refs are Master and origin/Master alongside origin/main. Wrong casing can select or create an unintended branch. Recommend recording Master exactly, alternatively approve a coordinated rename.
- **INFRA-007 · High** — M §21 phase 6 places migrations after new consumers. M §16 requires controlled safe migration. Where new code requires new SQL this risks failing requests or claims. Approve compatible expansion first or prove old-schema compatibility and gate activation.
- **INFRA-008 · Medium** — M §8 assigns immediate purge to worker while apps/api/src/workflows/employee-deletion.coordinator.ts invokes purge directly and apps/worker/src/jobs/chat-cleanup.ts reconciles failures. Moving all purge to sleeping worker could extend retention. Recommend preserving both paths under §23 and correcting responsibility wording.

**INFRA-005 update** — Separate Neon Free chat project approved. Remote connectivity and CR-004 exclusion verification remain open. M §8 preserves chat behavior. Neon compute suspension clears unlogged rows early. See the [owner update](../operations/INFRASTRUCTURE_COMPATIBILITY_REVIEW.md#owner-update--78--separate-neon-free-project-selected). Confirm tolerance for early loss before activation or assess continuous compute. No change to backup rules.

**INFRA-005 clarification** — Early loss accepted. The 24-hour access cutoff remains mandatory. Connectivity and provider exclusion evidence remain open.

## DR-NEON-01 · [Interim recovery decision](../operations/MASTER_INFRASTRUCTURE_SPECIFICATION.md#7-main-database--neon-postgresql)

INFRA-003 · Resolved for interim scope by owner decision. Master §7 overrides CD-25 §§1–2 on retention and independent recovery until upgrade. The production journal dependency remains a technical blocker for protected operations.

## Seasonal monitoring and immediate email

- INFRA-009 · High. docs/operations/MONITORING_AND_IMMEDIATE_EMAIL.md §§2–4 versus MASTER_INFRASTRUCTURE_SPECIFICATION.md §11. Both full windows exceed the shared free quota for 31 days. Preserve schedules. Recommend paid worker with database capacity review or accept suspension risk. No upgrade authorized.
- INFRA-010 · High. Final specification §§5, 11 lists login OTP and task mail while preserving workflows. apps/api/src/modules/otp/otp.service.ts and modules/tasks/tasks.service.ts do not establish these producers. Preserve current recipients and login flow unless explicitly expanded. CR-006 §3 deadline alerts remain in-app only.
- INFRA-001 update. The 08:45 start replaces 10:00. Validate 09:00 readiness and overnight recovery separately.

## Stage 16 · Final specification review

Source F is docs/operations/FINAL_INFRASTRUCTURE_SPECIFICATION.md.

- INFRA-009 · Both services remain Free by owner decision. F §§9–10 accept the capacity risk. Actual usage unknown.
- INFRA-010 · F §§7, 14 list task emails. Owner explicitly limited immediate delivery to existing email producers. Preserve in-app events and exclude new task emails from testing.
- INFRA-011 · High. F §7 requires already verified recipients for all mail while requiring first verification of pending addresses. Preserve registration and email-change challenge routing in apps/api/src/modules/{registration/registration.service,otp/otp.service}.ts and apps/api/src/workflows/email-change.coordinator.ts to avoid blocking verification. Clarify wording before implementation.
- INFRA-012 · High. F §9 proposes UptimeRobot Free. Its paid maintenance windows conflict with seasonal stop times. Verify an external free scheduler or obtain approval for an alternative. No silent overnight monitoring.
- INFRA-004 and INFRA-006 remain open under F §§3, 13 for commercial eligibility and Master casing.

## Stage 16 · Independent monitoring

INFRA-012 resolved for planning by the owner’s independent monitoring specification §§1–6. Cloudflare schedules replace the earlier UptimeRobot proposal in the final specification §§1 and 9. INFRA-009 Render usage risk remains accepted.

## Stage 16 · Hosting and branch decisions

INFRA-006 resolved. Master is the exact development branch. INFRA-004 provider selection settled as Vercel Hobby, commercial restriction remains. INFRA-003 journal scope superseded by DR-NEON-02. The existing production guard may reject protected writes. Preserve the guard pending safe reconciliation.

## Stage 16 · Planning complete

INFRA-011 resolved by owner approval of existing verification behavior. Final infrastructure §7 preserves pending-address verification and existing security recipients. No new user email notifications.

### Stage 16 public pages and preflight — 24 December 2026

INFRA-016-RECEIPTS resolved. BLOCKERS.md DR-NEON-01 and Hosting and branch decisions described a missing production adapter. DECISION_LOG.md DR-NEON-02 and recovery-journal.module.ts select PostgresReceipts in production. Preserve the durable-storage guard and reconcile restored data manually. Independent recovery remains excluded.

### INFRA-016-INITIAL-ACCESS — High, awaiting setup method decision

The owner requests mailbox verification and recipient-chosen initial passwords for the two protected roles. STAGE_16_RUNBOOK.md lines 68 and 85–87 require independent verification before using the seed helper. Its Closed production setup section permits health probes only. packages/database/prisma/seed/system-accounts.seed.ts writes ACTIVE, emailVerifiedAt and a credential together. Migration 0002 lines 63–64 requires active protected accounts. apps/api/src/modules/recovery/recovery.service.ts requestRecoveryOtp requires an existing credential. The recovery page cannot onboard unverified recipients during hold. Recommended resolution is a restricted invitation flow with proof of mailbox control before activation, preserving singleton roles, password validation and closed public access. Alternatively require independent verification before operator setup and separately authorized recovery access. Never mark mailbox ownership on delivery alone.

INFRA-016-INITIAL-ACCESS resolved by owner approval of invitation-only setup. See STAGE_16_RUNBOOK.md, Protected setup amendment. No unverified system account is stored.


### CR-007 · Application availability and automatic recovery

INFRA-007 (resolved for local implementation). INFRA-001 and docs/operations/INDEPENDENT_MONITORING.md seasonal windows and §5 previously specified 08:45 and a single outage message. CR-007 supersedes the start and adds two distinct escalations. Duplicate alerts remain suppressed. Earlier checks add 15.5 combined hours in 31 days. Release remains separate.

### CR-008 · Office-hour reliability

INFRA-008 (medium, resolved locally). INDEPENDENT_MONITORING §3 and MASTER_INFRASTRUCTURE_SPECIFICATION §10 previously specified daily 08:30 to 21:00/22:00. Owner CR-008 selected Mon–Sat 08:30–20:30 coverage. Use 08:15 warm-up through 20:30 inclusive for both modes to reduce shared quota risk. Retain §5 incident notifications. Production retains previous settings pending approval.
