# DB-DES-006 current transactions sections

Revision 1.1 · 08 December 2026 · CR-001 v2.0 · TECH-REC-002 v1.1.

## Current requirements

Retain canonical idempotency-first lock order. Completion atomically captures evidence and commits task/submission/effects/revisions; deletion-before-acceptance uses terminal identity evidence. Retain exactly one accepted submission. All child writes coordinate through parent task locks. Update assigned_at only for actual employee assignments and responsibility_since only for actual assigner changes.

Normative details: [HISTORICAL_TASK_CONTRACTS](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>) — Completion and employee deletion transactions; Recent task ordering; Synchronization.

## Supersession and revision history

This revision replaces every provision in this document concerning Company Name/For, hidden completed tasks after deletion, completed management analytics, historical permissions/snapshots, completed-history maintenance, and recent assignment ordering. Use the detailed contract for those topics; keep all unrelated source requirements and TECH-REC-001 v1.1 fixes. The source remains preserved in its original numbered folder. 08 December 2026: incorporated CR-001 v2.0 and resolved Stage 15B review findings.
