# Technical reconciliation review

Reviewed 8 December 2026. The complete 3,652-line TECH-REC-001 was read. The supplied document is preserved unchanged alongside this review.

**Verdict: useful corrective proposal, but it does not yet pass final design reconciliation. Production readiness remains unestablished.** Do not replace the approved LLD with its “authoritative” labels without resolving the conflicts below. Its own §3 says a newer document does not automatically override an explicitly approved decision.

## Assessment of the eight fixes

| Fix | Assessment | Remaining action |
|---|---|---|
| FIX-001 Manager OTP timing | Conflicts with approved LLD | Restore issuance at initiation or explicitly record a business requirement change |
| FIX-002 Worker SQL | Substantially improved design | Preserve corrected ACCEPTED and lease_token names; reconcile retry policy and complete locking/function contracts |
| FIX-003 Column registry | Existing naming defects addressed | Separate established mappings from proposed new reply/proof fields |
| FIX-004 Reply counter | Coherent alternative, not reconciliation with the final database baseline | Record a deliberate technical design change or retain parent-lock allocation without a stored counter |
| FIX-005 Recovery | Material improvement through durable intent and fail-closed ambiguity handling | Specify security-event durability, reconciliation ownership, status retrieval and operational evidence |
| FIX-006 Cleanup | Function-based least privilege addresses the earlier gap | Finish exact FK actions, retention deadlines, grants and invalidation functions |
| FIX-007 Schema | Better registry, still incomplete | Finish exact types/nullability/defaults, FK actions, indexes, functions and triggers |
| FIX-008 Acceptance evidence | Correctly acknowledges no executions | Correct conflicting test expectations and implement/execute tests in the later implementation stage |

## Required corrections

### 1 Manager OTP timing remains a confirmed business conflict

Sections 8–14, 120, 133 and 142 prohibit the initial OTP at manager initiation. The approved [Master LLD v1.1](</Users/mac/Desktop/Tasky/Task Document/System Architecture(LLD)/v1.1/Master LLD v1.1.md:18323>) explicitly creates the challenge and outbox event immediately, while reserving verification for the affected employee. Employee-only verification does not require employee-triggered initial issuance. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:154>)

Correct REC-EC-002/003 and the detailed example as well as the narratives. The existing request lifetime, OTP lifetime, resend and target-only verification rules can remain. Alternatively, present delayed issuance as an explicit proposed business change; it cannot be called correction of the approved LLD.

### 2 Stored reply counters are a proposed technical change

Sections 34.13 and 38–48 add reply_counter and prohibit protected MAX allocation. The consolidated DB-DES-009 §§25,64 and DB-DES-011 §89 Correction 12 explicitly choose no additional persisted counter. Both approaches can be designed with transactional locking; the previous review identified inconsistent documents, not a requirement to introduce a counter. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:1240>)

If the counter is selected, mark it as a technical change and reconcile the dictionary, Prisma specification, integrity checks and acceptance cases together. Include a safe backfill/cutover contract for any populated database. Do not label it an already approved restoration.

### 3 Removing email retry jitter changes the earlier contract

Section 17 removes email retry jitter and §142 calls it prohibited. Earlier LLD worker instructions explicitly require bounded retry with jitter; DB-DES-006 and DB-DES-011 also include it. This is a policy change, not a column-name correction. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:335>)

Choose and record one policy, its authority and affected sources. If exact minimum delays without jitter are adopted, update the LLD too; §17 currently names other documents but not the LLD. Keep database transaction retry jitter separate.

### 4 Recovery is safer but has unresolved completion conditions

The PREPARED/COMMITTED/UNRESOLVED protocol improves on local-first deletion. It correctly avoids interpreting an intent as proof of commit. However, primary loss between local commit and external finalization still creates ambiguity; isolation prevents exposure, while authorized resolution may delay reopening beyond the four-hour RTO. This is an explicitly bounded guarantee, not automatic cross-system recovery. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:1533>) [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:1576>)

Specify how attempts bind to journal IDs, how definitively ABORTED intents differ from retried requests, what evidence resolves ambiguity, and what happens when a transfer target does not exist at the restored recovery point. Define the durable security-state-change protocol as precisely as deletion: merely recording sufficient evidence does not establish that a lost post-backup password or role change will be detected. If evidence completeness cannot be established, define safe restrictions for all potentially affected accounts. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:1696>)

A safe pending-operation status API remains missing by the document’s own §59. Assign the recovery coordinator its credentials, functions, retry rules and local reconciliation-update permissions; the ordinary worker has no reconciliation-table access in §72. Provider selection may remain postponed, but these contracts must be closed before production.

### 5 Cleanup dependencies and retention are still not exact

Sections 78 and 91 retain “controlled cleanup dependency” instead of an exact FK action. Outbox metadata may remain 30 days while OTP rows have a seven-day target; deleting outbox first does not independently resolve that difference. Specify either a permitted retained-reference exception or safe detachment and its immutability rules. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:2003>) [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:2471>)

Define how email-change cleanup invalidates typed notification destinations and updates relevant revisions through a restricted function. The worker matrix gives no direct notification/revision access, so the function authority must cover that necessary effect.

The sample session cleanup deletes records already seven days old on a daily schedule. The document correctly warns that scheduling margin is still required; complete that predicate and schedule before treating it as satisfying “within seven days.”

### 6 Schema integrity and proof contracts remain partly proposed

Section 92 illustrates a two-column task/relationship FK, while DB-DES-009 §40 specifies the three-column relationship/task/employee reference. Section 95 preserves employee matching conceptually but does not provide the exact replacement enforcement. Retain the stronger existing FK unless an explicit equivalent enforcement design replaces it. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:2517>)

The new proof fields improve durable single-use tracking. Still define proof issuance/expiry, allowed state transitions, resend invalidation and idempotent final-operation replay precisely. Clarify how a CONSUMED challenge is subsequently invalidated without violating the lifecycle constraints. These fields are explicitly proposed in §34.6; they are not yet a finalized schema. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:2796>)

Exact channel-specific enums, optional FK deletion actions, index definitions, function signatures and grants remain future deliverables in §§87,91,97,99. FIX-007 therefore cannot be marked fully closed.

### 7 The new locking outline must preserve the existing global order

Section 115 omits the idempotency reservation that precedes identity/account locks in DB-DES-006 §20. Sections 22 and 29 describe locking outbox before eligibility checks, while OTP eligibility may involve earlier-ranked account/request/challenge records. State that those checks use compatible ordering or an explicitly justified nonlocking protocol; do not let separate functions acquire conflicting locks. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:3039>)

The worker attempt-reservation SQL is a reference fragment. Retain the explicitly required parent-row lock before evaluating attempt state and make it part of the restricted function contract, rather than assuming the fragment alone implements every concurrency condition.

### 8 Approval labels overstate reconciliation

Section 140 checks “approved business scope preserved” and “manager OTP timing corrected,” even though the LLD conflict remains. Change these to pending and distinguish reconciled names, proposed mechanisms and unresolved contracts. New session defaults in §111 also explicitly await LLD reconciliation. [TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md:3567>)

The API-DES-001 and SEC-DES-001 documents referred to here were not found under the local Task Document folder during this review. Claims about their 88 endpoints and detailed behavior were assessed as statements in TECH-REC-001, not independently verified against those source documents.

## Recommended status

**Corrective proposal reviewed — changes required.** Preserve the useful worker transitions, canonical existing column names, restricted-function architecture, durable-intent recovery proposal and honest acceptance status. Resolve the business and technical decision conflicts, then update all affected source documents as one controlled reconciliation. Do not advance their approval status merely because this document contains checked design boxes.

No schema, migration, database record, seed account or acceptance result was created or executed in this review. Existing source documents and the previous independent review remain unchanged.
