# DB-DES-008 current migrations sections

Revision 1.1 · 08 December 2026 · CR-001 v2.0 · TECH-REC-002 v1.1.

## Current requirements

Use entity_name in initial schema. Existing applied migrations require a new migration and trusted snapshot backfill before constraints/history access activation. Do not fabricate roles from current accounts. Seed evidence-bearing fixtures for live/deleted and promoted/demoted participants; no credentials or accounts are created by this document.

Normative details: [HISTORICAL_TASK_CONTRACTS](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>) — Migration and recovery; Physical dictionary delta.

## Supersession and revision history

This revision replaces every provision in this document concerning Company Name/For, hidden completed tasks after deletion, completed management analytics, historical permissions/snapshots, completed-history maintenance, and recent assignment ordering. Use the detailed contract for those topics; keep all unrelated source requirements and TECH-REC-001 v1.1 fixes. The source remains preserved in its original numbered folder. 08 December 2026: incorporated CR-001 v2.0 and resolved Stage 15B review findings.
