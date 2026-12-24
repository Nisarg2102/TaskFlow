# DB-DES-004 current physical sections

Revision 1.1 · 08 December 2026 · CR-001 v2.0 · TECH-REC-002 v1.1.

## Current requirements

Enforce accepted-per-task uniqueness plus deferred exact-state checks. Protect completed rows and all required dependencies against updates, DELETE and cascade paths. Retain three-column relationship integrity; account identity FKs restrict deletion. Only the coordinator maintenance allowlist can close the deleted completed assignee relationship and clear its operational assignee reference.

Normative details: [HISTORICAL_TASK_CONTRACTS](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>) — Foreign keys and protection; Completion and employee deletion transactions.

## Supersession and revision history

This revision replaces every provision in this document concerning Company Name/For, hidden completed tasks after deletion, completed management analytics, historical permissions/snapshots, completed-history maintenance, and recent assignment ordering. Use the detailed contract for those topics; keep all unrelated source requirements and TECH-REC-001 v1.1 fixes. The source remains preserved in its original numbered folder. 08 December 2026: incorporated CR-001 v2.0 and resolved Stage 15B review findings.
