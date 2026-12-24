# LLD v1.1 reconciliation review

Prepared 8 December 2026.

**Decision: conditional design approval remains appropriate. Production approval is not supported yet.** The ten correction decisions and final reconciliation have been integrated into a new local master. The original RTF and business-flow image files are unchanged.

## Changes completed

- Preserved the original 48 master chapter numbers and unaffected architecture sections.
- Replaced superseded functional sections with all ten detailed correction specifications, keeping their acceptance-case identifiers.
- Made manager-initiated email change issue its first OTP during initiation. Both request and challenge expiry are revalidated during final verification; resend never extends request expiry.
- Made mandatory notification/outbox persistence occur before commit; authorized visibility and external delivery occur afterward.
- Completed Correction 10 §§141–156 from the supplied reconciliation, including 12 additional acceptance cases.
- Removed the old 12-character active password rule, optional browser persistence wording and overly broad optimistic-update permission. Clarified deliberate duplicate task submissions versus idempotent replay.
- Added four editable replacement architecture diagrams inside the master and as a separate file.
- Corrected two password-example character counts without changing the policy.

## Correction coverage

| Correction | Integrated master chapter | Specified cases |
|---|---|---:|
| COR-001 Password policy | §9 | 26 |
| COR-002 Notification transactions | §26 | 38 |
| COR-003 Unassigned Under Review recovery | §14; cross-reference §15 | 50 |
| COR-004 Private queries | §16 | 110 |
| COR-005 Cache and synchronization | §34; aligned §33 | 110 |
| COR-006 Deletion and reassignment | §12; cross-references §§11,14 | 46 |
| COR-007 Profile permissions | §19; security dependencies §9 | 90 |
| COR-008 Task generation | §12; cross-reference §35 | 104 |
| COR-009 Registration reapplication | §10 | 124 |
| COR-010 Notification events | §18; worker cross-reference §20 | 176 |
| Original master cases | §40 | 35 |
| **Total** | **Specified, not executed** | **909** |

## Consistency findings

The reconciled paths agree on these consequential outcomes:

1. Deleted employee's unassigned Under Review task cannot be reassigned directly. Acceptance hides the resulting Completed task from all roles; rejection leaves it unassigned and Reopened for recovery.
2. Ordinary task editing, reassignment and deletion reject Under Review and Completed tasks. Exceptional employee-deletion transfer may reset a selected unfinished Under Review task to Assigned while preserving the previous submission as inactive history.
3. Current Assigner controls management actions. Original Creator remains historical and does not grant current management authority. HOD deletion/demotion transfers unfinished assigner responsibilities to Head without transferring Completed responsibilities.
4. Repeated assignment creates a new immutable relationship; historical private conversations never become writable again. An administrator has no privacy override.
5. Completed tasks personally assigned to deleted employees are hidden from all views and aggregates. Deleting their creator alone does not hide another active employee's task.
6. Registration reapplication creates a new request linked to the existing rejected account; permanent deletion followed by registration creates a fresh identity without inherited access.
7. Password policy is length-based with a 15-character minimum and compromised-password protection. Existing password login validation does not retroactively apply new-password creation policy.
8. Required notifications, revisions and idempotency results share the business transaction. Delivery failure is handled after commit without undoing the business change.
9. Cache invalidation covers active refetch, inactive staleness and restricted-data removal, with separate five-second business and three-second notification polling.

## Verification performed and limits

Structural checks confirmed 48 master chapters, all original correction acceptance IDs retained, 874 unique correction cases plus 35 baseline cases, and four Mermaid diagram blocks. Targeted checks confirmed removal of the identified obsolete OTP timing, post-commit notification creation and active 12-character password clauses.

These are document checks, not software tests. The replacement diagrams are Mermaid source; a rendered visual review remains pending. This consolidation does not claim a fresh visual audit of every original business-flow PNG or a line-by-line independent approval of the entire 124,000-word combined specification. A final integrated reviewer should sign off the master and rendered diagrams before moving its status to fully approved.

## Why production approval remains pending

| Gate | Evidence still required |
|---|---|
| Final integrated design review | Sign-off on consolidated requirements and rendered replacement diagrams |
| Database design | Constraints, indexes, uniqueness, transaction isolation, lock ordering, revision storage, outbox claiming and lease fencing |
| API design | Endpoint contracts, errors, idempotency/concurrency headers, pagination and synchronization cursor behavior |
| Security architecture | Reauthentication freshness, Argon2id parameters, rate limits, OTP/payload protection, session enforcement and retention rules |
| Infrastructure | Email domain configuration, worker sizing, connection pools, retry/alert settings, failover and recovery procedures |
| Implementation validation | Implemented behavior and passing unit, database integration, concurrency, privacy and end-to-end tests |
| Production validation | Security assessment, load results, migration rehearsal, backup/restore evidence, monitoring and client acceptance |

The pending detailed designs must implement the approved business decisions; they do not reopen those decisions. Do not describe 909 specified cases as 909 passed tests.

## Deliverables

- `Master LLD v1.1.md`: consolidated master with embedded corrections and replacement diagrams.
- `Revised Architecture Diagrams.md`: the four replacement diagrams for separate review.
- `Source Manifest.json`: source-extract fingerprints and final master fingerprint.

Original master: `/Users/mac/Desktop/System Architecture(LLD)/System Architecture(LLD).rtf`.
