# CR-001 amendment review and reconciliation requirements

Date: 08 December 2026. Governing amendment: CR-001 Version 2.0, supplied as Business Requirements Approved. Technical reconciliation and implementation remain pending.

CR-001 v2.0 supersedes conflicting earlier business rules, including Correction 12 and the deleted-assignee hiding rule retained in TECH-REC-001 v1.1. Unrelated v1.1 corrections remain applicable. This review registers the amendment and its required changes; it does not certify that the master LLD or database specifications have already been rewritten.

## Approved workflow

Management dashboards for Admin, Head and HOD count only ASSIGNED, IN_PROGRESS, UNDER_REVIEW and REOPENED tasks within the viewer's authorization. Submission and rejection leave a task active; acceptance atomically changes it to COMPLETED. Counts come from database states, never from a separate decrement counter. Management completion analytics disappear; Member dashboard counting remains unchanged.

Task Log defaults to Active Tasks and provides a separate Completed Tasks view on the same page. Completed tasks retain their original UUID and readable identifier and remain permanently in tasks. No archive table, duplicate completion task or new task status is needed. Completed details are read-only; all application roles are prohibited from modifying, reopening, transferring or deleting them.

Deleting an employee revokes access and removes live credentials while preserving the necessary task history and identification. Their completed tasks remain visible to authorized viewers. Unfinished tasks retain the existing transfer, unassignment and recovery rules. Accepting an unassigned Under Review submission from a deleted employee now produces authorized completed history, rather than an invisible task.

Entity Name replaces Company Name and For across the database, API and UI. Use entity_name / entityName, VARCHAR(150) NOT NULL, existing whitespace normalization and uppercase conversion. Duplicate values are allowed. Entity Name appears first, followed by Task Title and Task ID; it is not an identity key.

Head and HOD receive separate recent assigned-to-me and assigned-by-me lists, up to five authorized active tasks each. Managed-by-me includes eligible inherited and unassigned tasks. Current responsibility, rather than original creation alone, determines membership. Admin does not receive assigned-to-me.

## Reconciliation impact

| Existing document area | Required revision |
|---|---|
| Master LLD v1.1 and architecture diagrams | Replace hidden-completed branches, dashboard definitions, task field contracts, Task Log views, recent sections, cache invalidations and their test expectations. |
| DB-DES-001 requirements | Register permanent accessible history, active-only management counts and CR-001 precedence. |
| DB-DES-002 conceptual design and ERD | Retain tasks and permanent identities; document historical snapshot ownership and lifetime after the policy is resolved. |
| DB-DES-003 dictionary | Rename company_name; replace §21.10 and the Hidden Completed derivation; define historical names, roles and event timestamps. |
| DB-DES-004 physical constraints | Protect completed rows and required dependencies from deletion and unauthorized modification, including cascades and bulk paths. |
| DB-DES-005 indexing | Design authorized active dashboard and completed-history search plans; index accepted completion ordering and relevant historical filters. |
| DB-DES-006 transactions | Capture required historical facts atomically; reconcile employee deletion with immutable completion and relationship maintenance. |
| DB-DES-007 retention and security | Remove hide-on-deletion rule; preserve required historical dependencies indefinitely while allowing unrelated operational cleanup. |
| DB-DES-008 migrations | Initial schema uses entity_name; any already-applied schema needs a new migration. Backfill snapshots only from trustworthy historical evidence. |
| DB-DES-009 Prisma and SQL specification | Apply field rename, snapshot contracts, protective constraints/functions and indexes consistently. |
| DB-DES-010 acceptance | Replace hidden-task expectations and add the 50 CR-001 scenarios, without treating planned tests as executed. |
| DB-DES-011 approval | Reassess against the new baseline; old approval cannot certify the amended design. |
| TECH-REC-001 v1.1 companions | Preserve unrelated OTP, proof, worker, jitter and recovery corrections; revise completed-history, FK maintenance and recovery expectations. |
| API, roles, security and UI specifications | Update authorization predicates, DTOs, filters, pagination, forbidden mutations and safe notification destinations. Recalculate endpoint inventory only after actual contract changes. |

Example verified conflicts: DB-DES-003 §21.10 says deleted submitters' completed tasks are hidden; its LDB-079 test expects hiding. Master LLD contains a Hidden Completed Tasks section and tests LLD-COR-006-TC-46 and LLD-COR-005-TC-48 that require hidden access/cache removal. Those expectations are superseded. Cache updates must now refresh authorized historical identification and invalidate only access that actually became unauthorized.

## Technical decisions that remain open

### Historical authorization

CR-001 §11 expressly leaves the exact historical role-resolution policy to the revised specifications. Define whether task scope uses participant role at assignment, completion or deletion, and how the current viewer's role interacts with historical participation. Include Head/HOD promotions and demotions, deleted HOD participants, reassignment, inherited responsibility and a replacement manager with no prior relationship. The approved Admin scope is all completed tasks; it does not grant access to other people's private queries.

Do not infer that a historic HOD keeps management privileges after demotion, or that a newly appointed Head inherits private conversations. Backend task authorization and query participant authorization remain separate checks. One shared matrix must drive LLD, database projections, APIs and tests CR001-010, 026, 038, 039 and 050.

### Historical snapshots

The existing account_identities dictionary contains only id, created_at and deleted_at. Assignment relationships contain participant IDs and lifecycle timestamps but no names or roles. Those definitions alone cannot provide the new historical display and authorization contract after live account deletion.

Specify exactly which participant facts are captured, when each snapshot is taken, its immutable identity reference and which historical event supplies it. Cover creator, assigner, completing employee and reviewer. Keep names separate from authorization evidence. Never reconstruct past roles from a person's current role or invent missing names during backfill. The schema field list remains unresolved until the authorization policy is fixed.

### Completed immutability and deletion maintenance

Existing relationship closure rules include permanent deletion of a completed assignee. CR-001 permits approved deletion-related relationship maintenance but prohibits altering historical completion facts. Define a narrow allowed mutation set for live linkage/closure metadata; retain historical participants and accepted submission. A blanket prohibition on every related-row update could block legitimate employee deletion, while task-only protection could allow history deletion through a dependency cascade.

Review the three-column relationship FK and direct task cascades from TECH-REC-001 v1.1 against all deletion paths. Preserve child task/participant integrity. Database protection must cover accepted submissions, required relationships, reassignment history and applicable private-query history, not just the tasks row. Acceptance and deletion races must serialize so a task accepted first cannot subsequently be deleted.

### History pagination and analytics

CR-001 removes dashboard completion counts while requiring paginated history. Keep history pagination metadata out of dashboard analytics. A conservative technical proposal is cursor pagination with hasMore and no overall total, using accepted review timestamp descending plus task UUID as a deterministic tie-breaker. This is a proposal, not a newly approved business restriction on all list counts.

Use the unique accepted submission's review timestamp for completion date. Filter options must come from authorized historical records, not an unrestricted employee directory. Choose an explicit timezone and inclusive/exclusive date boundary contract. Each recent list also needs a unique tie-breaker and an exact definition of its assignment/responsibility-transfer timestamp.

### Synchronization and recovery

Acceptance invalidates active lists, completed history, management dashboard aggregates, workload and both recent lists in the same committed revision flow. Employee deletion refreshes authorized history without blanket eviction. Role changes must re-evaluate access to cached completed records and historical filter options.

Permanent retention is distinct from backup recovery coverage. Restore testing must demonstrate completed records and their required dependencies survive within the agreed recovery guarantees. The requirement does not make zero data loss automatic; journal/backup coverage and unresolved recovery handling still need implementation evidence.

## Acceptance additions

All 50 supplied CR001 scenarios remain planned and unexecuted. Add focused cases for acceptance versus deletion races; child-history deletion and cascades; promotion/demotion after completion; deleted employees with identical names; missing snapshot backfill evidence; deterministic pagination with equal timestamps; unauthorized historical filter options; stale caches after role change; and private queries on newly visible deleted-employee tasks. Give added cases distinct IDs rather than silently changing the supplied count of 50.

## Readiness decision

Business direction is approved in the supplied amendment. The design is not yet technically reconciled or ready for production. The exact historical access matrix and snapshot contract must be resolved, affected documents revised, protective behavior implemented, and acceptance tests executed. Document registration and this impact review are complete; no database or application changes have been executed.
