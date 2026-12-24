# Master LLD version 1.2 reconciliation sections

Revision 1.2 · 08 December 2026 · CR-001 v2.0 · TECH-REC-002 v1.1.

The current LLD consists of the unaffected v1.1 requirements, TECH-REC-001 v1.1 corrections and these replacement sections. For affected topics the detailed contract [HISTORICAL_TASK_CONTRACTS](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>) supersedes contradictory v1.1 passages throughout, including repeated summaries and test tables. The preserved v1.1 file is not an independently current baseline for these topics.

## Task authorization and workflow

Replace hidden-completed branches in the top-level reconciliation, §8.6 visibility, Hidden Completed Tasks sections and unassigned Under Review acceptance with the exact historical authorization predicate. Employee deletion never independently hides completed history. Accepted submitter identity and snapshots survive deletion; private queries require task access plus original participation. Complete details, transaction lock/evidence behavior and coordinator exceptions are normative in Historical task contracts.

## Services and repositories

TaskVisibilityPolicy implements separate active and completed predicates. CompletionService captures validated event snapshots, including deleted-submitter fallback, in the same transaction as status and effects. EmployeeDeletionService captures required terminal identity evidence, revokes live access and invokes narrowly scoped completed linkage maintenance. DashboardService filters active status before management aggregation and preserves Member behavior. History repository uses unique accepted submissions and authorized keyset pagination. No independent task counter or archive service is introduced.

## Screens and contracts

Task Log defaults to Active Tasks with a Completed Tasks view. Completed details are read-only. Entity Name is first, Task Title second and readable ID remains authoritative. Head/HOD recent sections use the precise assigned_at/effective responsibility ordering; Admin has no assigned-to-me. Use [API_CONTRACT](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/API_CONTRACT.md>) and the physical dictionary for API, field naming, DTOs and snapshot projections.

## Frontend synchronization

Use existing revisions with the affected scope matrix in Historical task contracts. Acceptance refreshes active/history/managed lists and management aggregates; deletion refreshes authorized history and filters. Role changes invalidate protected caches and reauthorize private query access. Never infer permission from cached historical participation.

## Acceptance and revision history

Use [ACCEPTANCE_REGISTRY](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/ACCEPTANCE_REGISTRY.md>) including explicit replacements for former hidden-history tests. 08 December 2026: v1.2 incorporates CR-001 v2.0 and TECH-REC-002 v1.1. No runtime execution is represented by this revision. Unrelated OTP/proof, worker and recovery corrections remain TECH-REC-001 v1.1.
