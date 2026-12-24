# Stage 15B reconciliation review

Date: 08 December 2026. Reviewed source: TECH-REC-002 v1.0, all 91 numbered sections. Compared with CR-001 v2.0 and the corrected TECH-REC-001 v1.1 and companion contracts.

**Decision: revisions required before Stage 15B can be declared reconciled.** The submission is a useful technical proposal, but its own §87 checklist remains unchecked and §90 completion criteria have not been met. It does not establish implementation or production readiness.

## Improvements that align with CR-001

The submission preserves the five statuses and existing task records, introduces active-only management aggregates, retains Member dashboard behavior, uses Entity Name consistently in its proposed UI/API changes, and specifies the two Head/HOD recent lists. Completed history uses accepted review time plus task UUID descending and page limits of 25/100. It adds completion and assignment snapshot proposals, database protection requirements, completion/deletion race outcomes and historical retention requirements.

It correctly distinguishes backup retention from permanent business retention and explicitly acknowledges that the existing one-hour RPO does not guarantee preservation of every acknowledged completion. Its acceptance registry expands from 50 to 70 unique scenarios and accurately states zero verified executions.

## Required corrections

| ID | Source | Finding and required resolution |
|---|---|---|
| S15B-01 | §§74–75 | Manager OTP issuance regresses to target-requested initial issuance. Preserve TECH-REC-001 v1.1: manager initiation atomically creates the request, initial challenge, encrypted outbox and approved effects; only the affected employee verifies or requests a controlled resend. CR-001 did not change email workflows. |
| S15B-02 | §§76,79 | The persisted task_queries.reply_counter is reintroduced. Corrected v1.1 explicitly has no such column: lock the parent query in canonical order, allocate MAX(reply_number)+1 under that lock and retain positive/unique numbering and rollback tests. A different allocation model would require an explicit design change, not a claim that it is the existing baseline. |
| S15B-03 | §77 | Email jitter is not clearly preserved. Saying transaction retry jitter must not be applied does not define whether the separate email jitter remains. State the v1.1 policy explicitly: base delays 5/15/45/120 seconds plus independently selected zero-to-20-percent jitter persisted once per failure; maximum five attempts. |
| S15B-04 | §78 | The blanket requirement that intermediate proof must not consume the OTP or extend original validity conflicts with the v1.1 split-verification contract. Retain separate flows: email change consumes OTP with the business change; registration/recovery verification consumes OTP and creates the short-lived purpose-bound proof, then final execution consumes that proof atomically. Preserve invalidation, expiry and single-use rules from SCHEMA_CONTRACT_AMENDMENTS.md. |
| S15B-05 | §§9–10 | Historical classification at acceptance is a concrete proposal, but authorization still depends on undefined “own authorized relationship.” The matrix denies a current Member all completed HOD tasks, while the accompanying example preserves HOD classification after demotion. Specify whether that demoted employee can still view their own completed task, and reconcile with CR-001's existing authorized Member scope. Define creator, historical assigner, completing employee and former assignee separately; old participation alone must not grant broad access. Include deleted Head records or explicitly establish their exclusion under the protected-account policy. |
| S15B-06 | §§10,13,32,45,47 | The approved unassigned Under Review flow permits acceptance after employee deletion. A deleted employee has no live role/name at acceptance, yet the new snapshot fields are mandatory. Define a trustworthy retained source and classification rule for this case. Capture necessary facts before deleting the live account; do not substitute the reviewer or replacement employee. Assignment-time snapshots alone do not specify the intended acceptance-time/deletion fallback semantics. Test deletion-first followed by later acceptance, not only simultaneous operations. |
| S15B-07 | §§32–34,37–38 | Snapshot and protection contracts are still proposals. Creator/query-author fields are deferred; relationship snapshot types/nullability and exact permitted maintenance fields are absent. Finalize identity bindings, snapshot event times, immutable fields, accepted-only requirements, FK actions and the narrow completed-row maintenance allowlist. Preserve required rejected submissions and rejection instructions as well as the accepted submission. Test dependency deletion/cascades and bulk updates, not only task DELETE. |
| S15B-08 | §§28,31,41 | Recent assigned-by-me ordering uses the latest assignment or responsibility-transfer event, but the new responsibility timestamp intentionally does not change on assignee-only reassignment. Define the exact ordering expression and source for both assigned and unassigned tasks; an index on responsibility timestamp alone does not specify that behavior. Test reassignment with unchanged assigner, transfer, and later unassignment. |
| S15B-09 | §§61,74,79,86 | Pin the previous baseline to TECH-REC-001 v1.1 and its companion contracts. The API total of 88 remains unverified against a complete local inventory, and v1.1 also proposes an operation-status endpoint. Recompute distinct method/path pairs from the actual contract; do not preserve a numeric target by omitting recovery operations. |
| S15B-10 | §§83–90 | A list of required changes is not the changed original documents. The current master LLD and supplied DB documents still contain hidden-completed rules. Produce versioned revised working documents, update revision histories and all contradictory test expectations, while retaining supplied originals as historical evidence. Only then mark document reconciliation complete. |

## Clarifications needed in the final contracts

For completion snapshots, distinguish the historical assignment assigner from the current reviewer after responsibility transfer. Define which identity drives the historicalAssigner filter and snapshot fields. Original assignment history, current responsibility and review action are different facts.

For historical pagination, define cursor encoding, binding to filters and authorization, invalid cursor behavior, date timezone/boundaries and the response envelope. A join over multiple assignment relationships must not duplicate tasks or distort page boundaries. Keep authorized history pagination metadata separate from prohibited management dashboard completion analytics.

For role modification, §17 must retain the established zero personally assigned unfinished-task precondition. Its reference to transferring unfinished responsibility must not be read as permission to bypass that precondition through automatic reassignment.

For synchronization, existing domains can be reused, but the recipient/revision matrix must explicitly cover managers who gain or lose historical access, role changes, deleted-employee filter options, and private-query access checks. Shared task visibility must never imply shared private-query visibility.

## Acceptance registry integration

Preserve CR001-001 through CR001-070 as supplied and add separate cases for:

- A deleted submitter's unassigned Under Review task being accepted later.
- A completing HOD demoted to Member and accessing their own completed task.
- The exact chosen historical access predicate for a newly promoted manager versus a former participant.
- Assignee-only reassignment changing recent ordering according to the finalized rule.
- Creator/query-author identification after live-account deletion.
- Completed dependency deletion and accepted snapshot updates through each runtime/maintenance path.
- Regression of initial manager OTP, reply allocation, email jitter and split proof consumption.

The supplied 70 cases are scenario specifications, not test results. Runtime execution belongs to subsequent implementation validation and need not be falsely reported as a prerequisite already satisfied at this design stage.

## Next design action

Correct Part K to the explicit v1.1 baseline first. Finalize the historical access predicate and deleted-submitter snapshot fallback, then the physical snapshot/maintenance and recent-ordering contracts. Reconcile the original working specifications and test registries against those decisions. Stage 17 planning can reference provisional contracts, but cannot make Stage 15B complete or remove Stage 16 recovery gates.

The supplied source is preserved unchanged beside this review. No application code, database schema, migration or runtime data was changed.
