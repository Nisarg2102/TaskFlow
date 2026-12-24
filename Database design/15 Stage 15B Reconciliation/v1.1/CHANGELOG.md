# Stage 15B revision record

Revision 1.1 · 08 December 2026. Implements the user's instruction to fix the design according to their approved requirements.

## Resolved decisions

- S15B-01..04: restored initial manager OTP, no persisted reply counter, bounded persisted email jitter and the split proof lifecycle from TECH-REC-001 v1.1.
- S15B-05: defined an exact current-role/self/completion-manager policy, including promotions/demotions and independent private-query checks.
- S15B-06: defined deletion-time evidence, provenance and acceptance after employee deletion.
- S15B-07: defined snapshot dictionary, constraints, FK protection, historical dependencies and the completed maintenance allowlist.
- S15B-08: defined timestamp update rules and exact effective recent ordering.
- S15B-09: pinned v1.1 authority and replaced the unsupported 88-operation claim with an 11-operation affected inventory. The subsequent full-folder check verified the complete registry: 88 source / 89 reconciled operations.
- S15B-10: produced eleven versioned replacement sections, updated all local correction pointers and a versioned LLD reconciliation with flow source. Earlier original text is preserved as evidence; affected provisions are explicitly superseded, not left active.

## Reading order

1. [TECH_REC_002_REVISED_v1.1](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/TECH_REC_002_REVISED_v1.1.md>)
2. [HISTORICAL_TASK_CONTRACTS](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>)
3. [API_CONTRACT](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/API_CONTRACT.md>)
4. [ACCEPTANCE_REGISTRY](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/ACCEPTANCE_REGISTRY.md>)
5. [README](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/CURRENT_DESIGN/README.md>)
6. [CR-001 Reconciled LLD](</Users/mac/Desktop/Tasky/Task Document/System Architecture(LLD)/v1.2/CR-001 Reconciled LLD.md>)

## Remaining execution and integration gates

The full-folder recheck located the API source, top-level NFR/HLD/LLD/technology specifications and business workflows. The API registry is now reconciled; SEC-DES-001 is now present in the Security Architecture and Design folder. Remaining legacy source text and UI/diagram revision work is tracked in Document Reconciliation/FULL_FOLDER_RECHECK.md. Exact executable schema/migrations/triggers/grants, runtime testing and measured query plans belong to implementation. Stage 16 must supply and verify completion durability and the existing recovery safeguards before production approval. No database or application has been built by these documentation changes.

The new access and provenance rules are explicit technical resolutions selected to fulfill CR-001, not claims that the older sources already specified them. The original v1.0 review remains historical; this revision addresses its identified design issues.

Source availability recheck, 08 December 2026: both API-DES-001 and SEC-DES-001 are present in top-level Tasky folders. See Document Reconciliation/FULL_FOLDER_RECHECK.md for coverage and remaining legacy/visual integration work.
