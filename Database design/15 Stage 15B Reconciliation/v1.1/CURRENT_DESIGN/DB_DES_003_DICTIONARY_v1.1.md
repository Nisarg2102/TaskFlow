# DB-DES-003 current dictionary sections

Revision 1.1 · 08 December 2026 · CR-001 v2.0 · TECH-REC-002 v1.1.

## Current requirements

Rename company_name to entity_name. Apply every column/type/nullability/source/immutability definition in the physical dictionary delta. Remove Hidden Completed derivations and replace §21.10 with the completed authorization predicate. Accepted submitted_by_id remains authoritative for employee and reviewed_at for completion date; no redundant completed task or employee ID column is added.

Normative details: [HISTORICAL_TASK_CONTRACTS](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>) — Physical dictionary delta; Completion identity and display.

## Supersession and revision history

This revision replaces every provision in this document concerning Company Name/For, hidden completed tasks after deletion, completed management analytics, historical permissions/snapshots, completed-history maintenance, and recent assignment ordering. Use the detailed contract for those topics; keep all unrelated source requirements and TECH-REC-001 v1.1 fixes. The source remains preserved in its original numbered folder. 08 December 2026: incorporated CR-001 v2.0 and resolved Stage 15B review findings.
