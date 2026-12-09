# DB-DES-009 current prisma sql sections

Revision 1.1 · 08 December 2026 · CR-001 v2.0 · TECH-REC-002 v1.1.

## Current requirements

Map entity_name to entityName and the explicit snapshot/timestamp columns to corresponding camelCase fields. Preserve unrelated TECH-REC-001 v1.1 schema, proof and worker contracts. Implement the specified indexes/FKs/triggers/grants before accepting runtime behavior; do not treat prose as an executable migration. Remove stored reply_counter from the target schema.

Normative details: [HISTORICAL_TASK_CONTRACTS](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>) — Physical dictionary delta; Foreign keys and protection; Query and index contracts.

## Supersession and revision history

This revision replaces every provision in this document concerning Company Name/For, hidden completed tasks after deletion, completed management analytics, historical permissions/snapshots, completed-history maintenance, and recent assignment ordering. Use the detailed contract for those topics; keep all unrelated source requirements and TECH-REC-001 v1.1 fixes. The source remains preserved in its original numbered folder. 08 December 2026: incorporated CR-001 v2.0 and resolved Stage 15B review findings.
