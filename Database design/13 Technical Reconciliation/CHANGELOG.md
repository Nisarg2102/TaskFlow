# Technical reconciliation change record

Revision: 1.1. Date: 8 December 2026. Scope: the user-authorized correction of the annotated review findings.

## Changes made

- Restored manager-initiation OTP and outbox persistence to the approved LLD behavior; corrected narrative, matrix, transaction and test expectations.
- Retained parent-query locking and sequential replies without a persisted reply counter; removed counter schema additions and counter-based acceptance assertions.
- Retained controlled email retry jitter; selected a concrete zero-to-20-percent bound and persistent scheduling behavior.
- Kept canonical worker names and added attempt, lease, unknown-outcome and lock-order contracts.
- Defined recovery operation identity, conditional journal states, pending-status contract, coordinator access, missing-target handling, security-state recovery and reopening barriers.
- Defined restricted cleanup effects, notification invalidation, scheduling margins and explicit retention exceptions.
- Defined nullable proof fields, proof lifecycle and expiry, controlled reference detachment and three-column relationship integrity.
- Corrected acceptance expectations and preserved NOT_RUN status.
- Added CURRENT_CORRECTIONS.md beside each of the eleven source documents to make the current contract discoverable without silently rewriting the supplied evidence.

## Current reading order

1. [Full revised reconciliation](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_REVISED_v1.1.md>).
2. [Recovery and maintenance contracts](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/CONTRACT_COMPLETION.md>).
3. [Schema amendments](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/SCHEMA_CONTRACT_AMENDMENTS.md>).
4. [Acceptance corrections](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/ACCEPTANCE_CORRECTIONS.md>).

The previous RECONCILIATION_REVIEW.md describes v1.0 and remains historical review evidence. TECH_REC_001_SUPPLIED.md and the original eleven database files remain byte-for-byte preserved.

## Remaining evidence gates

Exact executable schema/index/trigger/grant artifacts, integration into unavailable API/security originals, provider capability validation and actual acceptance tests remain outstanding. These are explicitly tracked implementation and verification work, not purportedly completed by a documentation edit. Production readiness is not established.

No database, executable migration, seed account or runtime test was created or run. Document consistency checks and source-hash checks are recorded separately in DOCUMENT_CHECKS.json.
