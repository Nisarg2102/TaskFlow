# STAGE 15B — CR-001 MASTER TECHNICAL AND DOCUMENT RECONCILIATION

## 1. Document Information

| Parameter | Details |
|---|---|
| Document ID | TECH-REC-002 |
| Version | 1.1 |
| Stage | 15B |
| Reference | CR-001 v2.0 |
| Previous Technical Baseline | TECH-REC-001 v1.1 and companion contracts |
| Architecture | Modular Monolith |
| Technology Stack | Next.js, NestJS, TypeScript, PostgreSQL, Prisma |
| Infrastructure | Stage 16 — Postponed |
| Status | Reconciled design revision; implementation pending |
| Implementation | Pending |

## 2. Purpose

This document establishes the technical changes required to implement CR-001 v2.0 consistently across the software.

The objectives are:

- Remove completed-task counts and analytics from management dashboards.
- Permanently retain completed tasks and their required historical information.
- Protect completed tasks against deletion and modification.
- Preserve authorized access to completed tasks associated with deleted employees.
- Replace Company Name with Entity Name throughout the software.
- Establish Entity Name as the primary task display field.
- Introduce separate recent assigned-to-me and assigned-by-me sections for Head and HOD.
- Reconcile all affected functional and technical documents.
- Preserve previously approved requirements unrelated to CR-001.

---

# PART A — FUNCTIONAL REQUIREMENTS RECONCILIATION

## 3. Canonical Task Classification

The existing five task statuses shall remain unchanged.

| Status | Classification |
|---|---|
| Assigned | Active |
| In Progress | Active |
| Under Review | Active |
| Reopened | Active |
| Completed | Historical |

Active and Historical are logical classifications and shall not be introduced as additional database statuses.

## 4. Management Dashboard Rules

Applicable roles:

- Admin
- Head
- HOD

The Total Tasks count shall include only authorized active tasks.

Total Tasks = Assigned + In Progress + Under Review + Reopened.

Completed tasks shall be excluded from:

- Total Tasks count.
- Status distribution.
- Priority distribution.
- Operational workload.
- Operational recent-task lists.
- Completion percentage.
- Completion rate.
- Completion trend charts.
- Completed-task summary cards.
- Completed-task comparative analytics.

Pending completion verification information shall remain available.

Task generation trends may remain because they represent task creation rather than completion analytics.

The Member dashboard shall retain its previously approved counting and analytics behavior.

## 5. Permanent Completed Task Retention

Every successfully completed task shall remain permanently stored in the existing tasks table.

Completion shall not result in:

- Task deletion.
- Movement to a separate database.
- Creation of duplicate task records.
- Automatic expiration.
- Historical data cleanup.
- Loss of assignment history.
- Loss of completion information.

Permanent retention shall include all required task-related historical dependencies.

## 6. Completed Task Protection

No application role shall be permitted to delete a completed task.

Completed tasks shall not support:

- Editing.
- Reassignment.
- Reopening.
- Recovery.
- Priority modification.
- Entity Name modification.
- Description modification.
- Task Date modification.
- Manual status modification.
- Manual deletion.
- Bulk deletion.

Approved internal relationship maintenance during employee deletion shall remain permitted only where it preserves the original historical facts.

## 7. Completed Task Information

The following information shall remain available where applicable:

- Internal task UUID.
- Readable Task ID.
- Entity Name.
- Task Title.
- Task Date.
- Description.
- Priority.
- Original creator.
- Task generation timestamp.
- Historical assigner.
- Employee who completed the task.
- Assignment timestamps.
- Assignment relationships.
- Reassignment history.
- Completion submissions.
- Completion remarks.
- Completion reviewer.
- Completion acceptance timestamp.
- Previous rejection instructions.
- Private queries.
- Private query replies.

Private communication shall remain subject to existing confidentiality restrictions.

The existing design does not preserve every previous version of editable task fields. A complete task modification audit trail is outside the current scope.

---

# PART B — ROLES AND HISTORICAL AUTHORIZATION

## 8. Historical Authorization Principles

Historical task access shall require:

- An active authenticated account.
- A currently authorized application role.
- An applicable task visibility relationship.
- Successful backend authorization.

Historical employee roles shall not grant current permissions to a user.

Current permissions shall always be evaluated using the requesting user's current role.

## 9. Completed Task Visibility Matrix

Use the exact current-role/self/completion-time-manager predicate in HISTORICAL_TASK_CONTRACTS.md §Authorization. Admin sees all completed tasks; any active employee sees their personally completed tasks regardless of subsequent role change. Head/HOD additionally see historical Member tasks and tasks they managed at acceptance. Creator/former assignment alone grants nothing. Private-query access additionally requires original participation. This replaces the ambiguous v1.0 matrix.

## 10. Historical Role Resolution

Capture the employee role at acceptance while live; after deletion, use final role evidence captured immediately before deletion with explicit DELETION_SNAPSHOT provenance. Historical classification does not grant current permissions. The exact access predicate and provenance constraints are in HISTORICAL_TASK_CONTRACTS.md.

## 11. Deleted Employee Historical Access

Completed tasks associated with deleted employees shall remain accessible to authorized active users.

Employee deletion shall not automatically hide completed tasks from all roles.

The system shall preserve:

- Historical employee identity.
- Historical employee name.
- Historical employee role.
- Historical assignment information.
- Accepted completion information.

Deleted employees shall not retain:

- Active account access.
- Authentication credentials.
- Active sessions.
- Current application permissions.

## 12. Private Query Authorization

Existing private-query confidentiality rules shall remain unchanged.

Access to a completed task shall not automatically provide access to its private queries.

Only authorized original participants shall access applicable private-query content.

Admin shall not receive an automatic private-query access override.

Historical query records shall remain read-only.

---

# PART C — BUSINESS WORKFLOW RECONCILIATION

## 13. Revised Completion Acceptance Workflow

1. The assigned employee submits completion remarks.
2. The task transitions to Under Review.
3. The authorized current assigner reviews the submission.
4. The assigner accepts the completion.
5. The backend validates the current task state and authorization.
6. Historical employee information is captured.
7. The completion submission becomes Accepted.
8. The task becomes Completed.
9. Required historical relationships are preserved.
10. Approved notification effects are generated.
11. Applicable synchronization revisions are incremented.
12. The database transaction commits.
13. The task disappears from active management totals.
14. The task disappears from operational recent-task lists.
15. The task becomes available in Completed Tasks history.
16. The completed task remains permanently protected.

All database changes required for successful completion shall occur atomically.

## 14. Completion Rejection Workflow

Completion rejection shall continue to follow the existing workflow.

- Rejection instructions remain mandatory.
- The submission becomes Rejected.
- The task becomes Reopened.
- The task remains active.
- The task remains included in management dashboard totals.
- The task does not enter Completed Tasks history.

## 15. Revised Employee Deletion Workflow

Employee deletion shall distinguish active tasks from completed tasks.

### Active tasks

Existing approved rules shall continue to apply:

- Transfer.
- Unassignment.
- Assigner responsibility transfer.
- Completion submission handling.
- Unassigned task recovery.

### Completed tasks

The software shall:

- Preserve the completed task.
- Preserve historical ownership.
- Preserve accepted completion information.
- Preserve required assignment relationships.
- Preserve historical employee identification.
- Maintain authorized historical accessibility.
- Exclude the task from transfer-selection lists.

Completed tasks shall not be transferred to replacement employees.

## 16. Revised Task Deletion Workflow

Before deleting a task, the backend shall validate:

- Actor authentication.
- Actor authorization.
- Current task visibility.
- Current task status.
- Existing deletion eligibility rules.
- Expected task version.

If the task is Completed, deletion shall be rejected regardless of the actor's role.

The database shall independently prevent normal runtime deletion of completed tasks.

Existing deletion rules shall remain applicable to eligible unfinished tasks.

## 17. Role Modification Workflow

Require zero personally assigned unfinished tasks under the existing rule. Do not introduce automatic reassignment to bypass it. Preserve completed snapshots; recompute current-role access and invalidate affected protected caches. Existing managed responsibility handling remains unchanged.

---

# PART D — SCREEN AND UI/UX RECONCILIATION

## 18. Revised Task Generation Form

| Order | Field | Requirement |
|---|---|---|
| 1 | Entity Name | Mandatory |
| 2 | Task Title | Mandatory |
| 3 | Task Date | Mandatory |
| 4 | Description | Mandatory |
| 5 | Assign To | Mandatory |
| 6 | Priority | Normal by default |

Existing assignment eligibility and task generation rules shall remain unchanged.

## 19. Entity Name Validation

Entity Name shall:

- Be mandatory.
- Contain a maximum of 150 characters.
- Remove leading and trailing whitespace.
- Collapse repeated whitespace.
- Be normalized to uppercase.
- Reject empty normalized values.
- Permit duplicate values.

Entity Name shall not be a unique identifier.

## 20. Universal Task Display Hierarchy

Every task-related display shall use the following hierarchy:

1. Entity Name.
2. Task Title.
3. Readable Task ID.
4. Status and Priority.
5. Remaining contextual information.

Entity Name shall receive the primary visual emphasis.

Task Title shall receive secondary visual emphasis.

Task ID shall remain the authoritative readable task identifier.

## 21. Affected Interfaces

The revised hierarchy shall apply to:

- Generate Task.
- Dashboard.
- My Tasks.
- Task Log.
- Completed Tasks.
- Task Details.
- Task Modification.
- Task Reassignment.
- Completion Verification.
- Private Query task references.
- Workload task lists.
- Notifications containing task references.
- Employee deletion task-selection lists.
- Unassigned task recovery.
- Search results.
- Confirmation dialogs.
- Task cards.
- Task tables.

Notification safe-preview and confidentiality restrictions shall remain applicable.

## 22. Task Log Structure

The existing Task Log page shall provide two views.

### Active Tasks

- Default view.
- Displays authorized unfinished tasks.
- Supports existing operational filters and actions.

### Completed Tasks

- Displays authorized completed tasks.
- Supports historical search and filtering.
- Displays historical employee information.
- Supports pagination.
- Provides read-only task details.
- Does not provide edit, reassignment or deletion actions.

No separate sidebar page shall be introduced.

## 23. Completed Tasks List Columns

| Order | Column |
|---|---|
| 1 | Entity Name |
| 2 | Task Title |
| 3 | Task ID |
| 4 | Assigned By |
| 5 | Completed By |
| 6 | Task Date |
| 7 | Completion Date |
| 8 | Priority |
| 9 | View Details |

Historical employee names shall remain displayable after account deletion.

Deleted employees shall receive an appropriate historical status indication.

## 24. Completed Tasks Search

Searchable fields:

- Entity Name.
- Task Title.
- Task ID.

Available filters:

- Historical assigner.
- Employee who completed the task.
- Task Date range.
- Completion Date range.
- Priority.

Filter options shall be restricted to authorized historical records.

Default ordering shall be completion acceptance timestamp descending, followed by task UUID descending.

## 25. Head Dashboard

The Head dashboard shall include:

- Total active tasks.
- Assigned tasks.
- In Progress tasks.
- Under Review tasks.
- Reopened tasks.
- Active-task status distribution.
- Active-task priority distribution.
- Action Required.
- Recently Assigned to Me.
- Recently Assigned by Me.
- Authorized workload information.
- Pending registration information.
- Employee-management information.
- Private-query information.
- Other unaffected approved dashboard components.

Completed-task analytics shall not be displayed.

## 26. HOD Dashboard

The HOD dashboard shall include:

- Total active tasks.
- Assigned tasks.
- In Progress tasks.
- Under Review tasks.
- Reopened tasks.
- Active-task status distribution.
- Active-task priority distribution.
- Action Required.
- Recently Assigned to Me.
- Recently Assigned by Me.
- Authorized Member workload information.
- Private-query information.
- Other unaffected approved dashboard components.

Completed-task analytics shall not be displayed.

## 27. Recently Assigned to Me

Applicable roles:

- Head.
- HOD.

Selection criteria:

- Current assignee equals the authenticated employee.
- Task status is active.
- Task is authorized for the employee.

Display a maximum of five records by default.

Each record shall contain:

- Entity Name.
- Task Title.
- Task ID.
- Assigned By.
- Task Date.
- Assignment timestamp.
- Priority.
- Current status.

Sort by the latest applicable assignment timestamp descending, followed by task UUID descending.

View All shall navigate to the applicable My Tasks view.

## 28. Recently Assigned by Me

Applicable roles:

- Head.
- HOD.

Selection criteria:

- Current assigner equals the authenticated employee.
- Task status is active.
- Task is authorized for the employee.

Include:

- Directly generated tasks.
- Inherited unfinished tasks.
- Eligible unassigned tasks currently managed by the employee.

Display a maximum of five records by default.

Each record shall contain:

- Entity Name.
- Task Title.
- Task ID.
- Assigned To or Unassigned.
- Task Date.
- Relevant assignment or responsibility-transfer timestamp.
- Priority.
- Current status.

Sort by GREATEST(tasks.assigned_at, tasks.assigner_responsibility_since) descending, followed by task UUID descending. Unassignment does not reset either timestamp. See HISTORICAL_TASK_CONTRACTS.md for all update rules.

View All shall navigate to the applicable Managed by Me view.

---

# PART E — DATABASE DESIGN RECONCILIATION

## 29. Database Architecture

The existing PostgreSQL relational database architecture shall remain in use.

The existing 25-table design shall be retained where possible.

No separate completed-task table, archive database or Entity Management table shall be introduced.

Completed tasks shall remain in the existing tasks table.

## 30. Canonical Naming Registry

| Layer | Previous name | Updated name |
|---|---|---|
| PostgreSQL | company_name | entity_name |
| Prisma | companyName | entityName |
| API | companyName | entityName |
| Frontend | companyName | entityName |
| UI | Company Name / For | Entity Name |
| Search | Company filter | Entity filter |
| Dashboard | Company distribution | Entity distribution |

All affected references shall use the revised naming consistently.

## 31. Tasks Table Modification

Existing table: app.tasks.

Required changes:

| Column | Data type | Requirement |
|---|---|---|
| entity_name | VARCHAR(150) | NOT NULL |
| assigner_responsibility_since | TIMESTAMPTZ(3) | NOT NULL |

The company_name column shall be replaced by entity_name.

The assigner_responsibility_since column shall record when the current assigner acquired management responsibility.

It shall be initialized during task generation and updated when management responsibility is transferred.

Ordinary reassignment of the assigned employee shall not reset this timestamp unless the current assigner also changes.

All existing task identifiers and unrelated columns shall remain unchanged.

## 32. Historical Employee Snapshot Design

Apply the exact Physical dictionary delta and Completion identity and display sections of HISTORICAL_TASK_CONTRACTS.md. They define types, nullability, source events, identity bindings and deletion-before-acceptance fallback. Accepted completion remains authoritative; reviewer snapshots are also preserved for rejected submissions.

## 33. Historical Assignment Information

Capture immutable assigner and employee name/role snapshots at relationship creation as defined in HISTORICAL_TASK_CONTRACTS.md. The accepted historicalAssigner references that original relationship assigner, which may differ from the current reviewer after responsibility transfer.

## 34. Permanent Account Identities

Retain permanent identity FKs. Add minimal deletion-evidence fields and event-specific creator/query/reply snapshots from HISTORICAL_TASK_CONTRACTS.md. Capture deletion evidence before removing live account information. No credentials or global historical employee directory are introduced.

## 35. Completed Task Integrity Rules

Every completed task shall have:

- A valid accepted completion submission.
- A valid historical completion employee identity.
- A valid historical reviewer identity.
- A valid completion acceptance timestamp.
- Required completion snapshots.
- Preserved task information.
- Preserved required historical relationships.

There shall be exactly one accepted completion submission for a completed task.

Previous rejected or superseded submissions may remain associated with the task.

## 36. Database-Level Protection

The database shall implement protection against:

- Direct deletion of completed tasks.
- Bulk deletion of completed tasks.
- Invalid status changes from Completed.
- Unauthorized changes to completed business fields.
- Deletion of accepted completion submissions.
- Deletion of required historical assignment records.
- Cascading deletion from employee accounts.

A database trigger shall reject deletion of completed tasks through normal application database operations.

Related historical records shall receive corresponding protection.

Runtime database roles shall not have permission to disable these protections.

Schema-owner and disaster-recovery access shall remain separately controlled.

## 37. Completed Task Immutability

All completed business fields and required history are immutable. The only completed linkage maintenance is the restricted employee-deletion exception defined in HISTORICAL_TASK_CONTRACTS.md: clear the deleted current assignee, close their still-open relationship once, and increment version/updated_at. Do not transfer completed assigner responsibility or modify accepted facts.

## 38. Foreign Key Reconciliation

Historical identity references shall point to permanent identity records where required.

Employee deletion shall not cascade into:

- Completed tasks.
- Accepted completion submissions.
- Required assignment history.
- Required reassignment history.
- Historical private queries.
- Historical query replies.

Existing cascading deletion of eligible unfinished tasks shall remain subject to approved task deletion rules.

## 39. Active Task Query Contract

Management dashboard repositories shall apply the following status condition before aggregation:

    status IN (
        'ASSIGNED',
        'IN_PROGRESS',
        'UNDER_REVIEW',
        'REOPENED'
    )

The actual repository query shall additionally enforce role-based task visibility.

Dashboard totals shall be derived from current task states.

No manually maintained active-task counter shall be introduced.

## 40. Completed Task Query Contract

Completed Tasks repositories shall apply:

    status = 'COMPLETED'

The query shall join the accepted completion submission and required historical relationships.

Authorization shall be applied before:

- Returning records.
- Counting records.
- Applying pagination.
- Returning filter options.
- Returning historical employee information.

## 41. Database Index Strategy

The following indexes shall be considered for implementation and verified against actual query plans.

| Index purpose | Proposed strategy |
|---|---|
| Active tasks | Partial index restricted to active statuses |
| Completed tasks | Partial index restricted to COMPLETED |
| Entity Name search | PostgreSQL trigram GIN index |
| Task Title search | PostgreSQL trigram GIN index |
| Task ID lookup | Existing unique index |
| Recent assigned-to-me | Assignee and assignment timestamp composite index |
| Recent assigned-by-me | Assigner and responsibility timestamp composite index |
| Completion date | Accepted submission timestamp index |
| Historical employee search | Completion employee identity index |
| Historical assigner search | Historical assigner identity index |
| Historical role filtering | Completion role index where justified |

Existing indexes shall be reviewed to avoid unnecessary duplication.

Final index definitions shall be validated using EXPLAIN ANALYZE and representative datasets.

## 42. Historical Pagination

Use keyset pagination by accepted reviewed_at DESC then task UUID DESC, limit 25 default/100 maximum. The authenticated cursor, date semantics, response envelope and authorization-before-pagination rules are specified in HISTORICAL_TASK_CONTRACTS.md §API and pagination.

## 43. Long-Term Storage Planning

The database shall support continuously increasing historical task volume.

For capacity planning, an illustrative workload of:

- 80 employees.
- Seven tasks per employee per working day.
- 250 working days per year.
- 20 KB estimated task-related data per task.

Produces:

| Duration | Estimated tasks | Estimated task data |
|---|---:|---:|
| 1 year | 140,000 | 2.8 GB |
| 5 years | 700,000 | 14 GB |
| 10 years | 1,400,000 | 28 GB |
| 20 years | 2,800,000 | 56 GB |

These figures exclude additional index overhead, backups, WAL, database bloat and unrelated application data.

The workload is an illustrative capacity-planning scenario, not a confirmed client usage forecast.

## 44. Database Scaling Strategy

Initial architecture:

- Single PostgreSQL relational database.
- Appropriate indexing.
- Connection pooling.
- Server-side pagination.
- Query optimization.
- Storage monitoring.
- Autovacuum and database maintenance.

Database partitioning, read replicas or additional storage architecture shall be considered only when measured workload and performance justify them.

No premature database sharding shall be introduced.

---

# PART F — TRANSACTION AND SYNCHRONIZATION RECONCILIATION

## 45. Completion Acceptance Transaction

The completion acceptance transaction shall:

1. Validate actor authentication and authorization.
2. Acquire applicable account and task locks.
3. Revalidate task state.
4. Validate the pending completion submission.
5. Validate expected version.
6. Capture historical employee information.
7. Persist required completion snapshots.
8. Mark the submission Accepted.
9. Transition the task to Completed.
10. Preserve required relationships.
11. Create approved notification effects.
12. Increment synchronization revisions.
13. Commit atomically.

Any failure before commit shall roll back the entire transaction.

## 46. Concurrent Completion and Deletion

Completion acceptance and task deletion shall follow the same approved task-locking protocol.

If completion commits first:

- Subsequent deletion shall be rejected.

If eligible deletion commits first:

- Subsequent completion acceptance shall fail because the task no longer exists.

The system shall not permit a successfully completed task to be deleted through a concurrent runtime operation.

## 47. Concurrent Completion and Employee Deletion

Follow canonical locks and revalidation. If completion commits first, deletion preserves its immutable snapshots. If employee deletion commits first without transfer, later acceptance uses retained DELETION_SNAPSHOT evidence. Missing evidence fails atomically with HISTORY_EVIDENCE_MISSING. Transfer continues to supersede the pending submission. See HISTORICAL_TASK_CONTRACTS.md.

## 48. Synchronization Domains

Completion acceptance shall update applicable existing synchronization domains:

- TASKS.
- WORKLOAD.
- COMPLETIONS.
- NOTIFICATIONS.

Employee deletion and role modification shall additionally update affected existing authorization and employee domains.

No new synchronization domain is required solely for completed-task history.

## 49. Frontend Synchronization

Following successful completion acceptance, applicable frontend queries shall be invalidated:

- Active Task Log.
- Completed Tasks.
- My Tasks.
- Dashboard overview.
- Status distribution.
- Priority distribution.
- Workload.
- Recently Assigned to Me.
- Recently Assigned by Me.

The existing revision-based synchronization and polling architecture shall remain unchanged.

---

# PART G — API CONTRACT RECONCILIATION

## 50. API Naming Standard

All affected API requests and responses shall use entityName.

The companyName field shall be removed from the new canonical API contract.

All related DTOs, schemas, filters and validation errors shall use Entity Name terminology.

## 51. Task Generation API

Endpoint:

POST /api/v1/tasks

Request fields:

- entityName.
- title.
- taskDate.
- description.
- assigneeId.
- priority.

Existing authentication, authorization, idempotency and validation requirements shall remain applicable.

## 52. Task List API

Endpoint:

GET /api/v1/tasks

Additional query parameters:

| Parameter | Purpose |
|---|---|
| view | active or completed |
| search | Entity Name, Task Title or Task ID |
| entityName | Entity filter |
| historicalAssignerId | Historical assigner filter |
| completedEmployeeId | Completion employee filter |
| taskDateFrom | Task Date start |
| taskDateTo | Task Date end |
| completedFrom | Completion Date start |
| completedTo | Completion Date end |
| priority | Priority filter |
| limit | Page size |
| cursor | Historical pagination cursor |

Default view: active.

Incompatible filter combinations shall be rejected through existing validation conventions.

## 53. Completed Task Response Contract

Completed task responses shall provide applicable:

- id.
- taskId.
- entityName.
- title.
- taskDate.
- description.
- priority.
- status.
- createdAt.
- historicalAssigner.
- completedEmployee.
- completionReviewer.
- completedAt.
- completionRemarks.
- historical employee deletion indicators.
- authorized historical relationship information.

Private query content shall remain available only through separately authorized query contracts.

## 54. Task Deletion API

Endpoint:

DELETE /api/v1/tasks/{taskId}

Completed-task deletion shall be rejected.

For a visible task where the operation conflicts with the Completed state, the response shall be:

- HTTP 409 Conflict.
- Error code: TASK_COMPLETED_IMMUTABLE.

Invisible tasks shall continue to follow the existing HTTP 404 authorization policy.

## 55. Dashboard Overview API

Endpoint:

GET /api/v1/dashboard/overview

For Admin, Head and HOD:

- totalTasks shall represent active tasks.
- Completed-task count fields shall not be returned.
- Status totals shall contain only active statuses.

Member responses shall preserve existing approved counting behavior.

## 56. Dashboard Distribution API

Endpoint:

GET /api/v1/dashboard/distributions

Management distributions shall exclude completed tasks.

Entity-based distributions shall replace company-based distributions.

## 57. Dashboard Trends API

Endpoint:

GET /api/v1/dashboard/trends

Management responses shall not include historical completion trend analytics.

Authorized task generation trends may remain.

Member-specific behavior shall remain unchanged.

## 58. Dashboard Completion API

Endpoint:

GET /api/v1/dashboard/completions

For management roles, the endpoint shall provide only applicable operational completion verification information.

Completed-task counts, historical completion totals and completion-rate analytics shall not be returned.

## 59. Recent Tasks API

Endpoint:

GET /api/v1/dashboard/recent-tasks

Query parameter:

scope

Supported values:

- assigned-to-me.
- assigned-by-me.
- existing general recent-task scope where applicable.

Head and HOD shall support both new scopes.

Default result limit: five.

Operational recent-task responses for management roles shall exclude completed tasks.

## 60. Entity Distribution API

Previous endpoint:

GET /api/v1/dashboard/companies

Revised endpoint:

GET /api/v1/dashboard/entities

All related response fields shall use entity terminology.

The endpoint replacement shall not independently increase the API operation count.

## 61. API Inventory Reconciliation

The complete source API-DES-001 is present in API Documentation/API Documentation.rtf. Its registry contains 88 unique operations. Renaming DASH-13 preserves the count; adding OPS-03 recovery status from TECH-REC-001 v1.1 yields 89. API Documentation/v1.1 contains the complete reconciled registry and source-derived revision. Preserve standard success/data/meta envelopes and existing unaffected endpoint contracts.

---

# PART H — SECURITY RECONCILIATION

## 62. Historical Data Authorization

Every historical task request shall enforce backend authorization.

Authorization shall apply to:

- Completed Tasks list.
- Completed Task Details.
- Historical employee filters.
- Completion information.
- Assignment history.
- Reassignment history.
- Historical search results.
- Private query references.

Frontend visibility shall not be treated as a security boundary.

## 63. Historical Employee Privacy

Historical employee information shall be limited to information necessary for legitimate task-history purposes.

The software shall not preserve historical copies of:

- Passwords.
- Password hashes solely for task history.
- Session tokens.
- OTP values.
- Authentication secrets.
- Unnecessary personal information.

Historical names, roles and permanent identity references shall be preserved only as required.

## 64. Search Security

Search queries shall:

- Use parameterized database operations.
- Apply authorization before returning results.
- Prevent unauthorized historical record counts.
- Prevent unauthorized employee filter enumeration.
- Enforce pagination limits.
- Apply existing rate-limiting policies.

## 65. Completed Task Database Security

Runtime database roles shall not have permission to:

- Disable completed-task protection triggers.
- Modify protected schema definitions.
- Bypass historical integrity constraints.
- Truncate protected business tables.
- Perform unrestricted schema-owner operations.

Controlled maintenance shall use separately authorized database roles.

## 66. Private Query Protection

Permanent task retention shall not weaken private-query confidentiality.

Historical task visibility and private-query visibility shall remain separate authorization decisions.

No additional role shall gain private-query access through CR-001.

---

# PART I — RETENTION, CLEANUP AND RECOVERY

## 67. Permanent Retention Policy

| Data category | Retention |
|---|---|
| Completed tasks | Indefinite |
| Accepted completion submissions | Indefinite with parent task |
| Required assignment relationships | Indefinite with parent task |
| Required reassignment history | Indefinite with parent task |
| Historical employee snapshots | Indefinite where required |
| Completed-task private queries | Indefinite with parent task |
| Completed-task query replies | Indefinite with parent task |
| Sessions | Existing retention policy |
| OTP challenges | Existing retention policy |
| Idempotency records | Existing retention policy |
| Rate-limit counters | Existing retention policy |
| Email delivery records | Existing retention policy |
| Notifications | Existing retention policy |

Applicable legal and privacy obligations shall be reviewed before production deployment.

## 68. Cleanup Restrictions

No automated cleanup operation shall delete:

- Completed tasks.
- Accepted completion submissions.
- Required historical assignment records.
- Required historical employee snapshots.
- Required historical private-query records.

Existing temporary-data cleanup policies shall remain unchanged.

## 69. Backup and Recovery Requirements

Permanent retention shall be supported by:

- Database backups.
- Point-in-time recovery.
- Encrypted backup storage.
- Independent recovery safeguards.
- Periodic restoration testing.
- Historical integrity verification.
- Storage capacity monitoring.

Backup retention and permanent business-data retention shall be treated as separate requirements.

## 70. Completed Task Recovery Protection

Restoring an older database backup shall not silently discard acknowledged completed-task records.

The existing general recovery point objective of one hour does not independently guarantee zero loss of completed tasks.

Stage 16 shall define a suitable durability and recovery protocol for acknowledged completed-task records and their required dependencies.

Production readiness shall remain conditional on successful recovery verification.

---

# PART J — MIGRATION RECONCILIATION

## 71. Entity Name Migration

If the database has not been implemented, the initial schema shall use entity_name directly.

If the database already exists, a version-controlled migration shall rename company_name to entity_name.

Illustrative SQL:

    ALTER TABLE app.tasks
    RENAME COLUMN company_name TO entity_name;

Existing values and task identifiers shall remain unchanged.

Previously applied migrations shall not be rewritten.

## 72. Historical Snapshot Migration

Where historical data already exists:

1. Add required snapshot columns.
2. Backfill from reliable existing records.
3. Identify missing historical information.
4. Validate snapshot completeness.
5. Resolve inconsistent records.
6. Introduce applicable constraints.
7. Enable completed-task protection.
8. Verify historical authorization.

Missing historical information shall not be fabricated.

Current employee roles shall not automatically be represented as historical roles unless supported by reliable records.

## 73. Migration Verification

Migration verification shall confirm:

- Existing task UUIDs remain unchanged.
- Existing readable Task IDs remain unchanged.
- Entity Name values are preserved.
- Completed tasks remain stored.
- Historical relationships remain valid.
- Accepted completion records remain intact.
- Historical snapshots are valid.
- Completed-task deletion protection operates correctly.
- Dashboard totals remain correct.
- Historical search remains functional.

---

# PART K — EXISTING TECHNICAL CORRECTIONS

## 74. Previous Reconciliation Authority

TECH-REC-001 v1.1, CONTRACT_COMPLETION.md, SCHEMA_CONTRACT_AMENDMENTS.md and ACCEPTANCE_CORRECTIONS.md remain authoritative for unrelated technical requirements. CR-001 changes are governed by this v1.1 and HISTORICAL_TASK_CONTRACTS.md.

## 75. Manager-Initiated Email Change

Manager initiation atomically creates the pending request, initial OTP challenge, encrypted OTP outbox, approved notification/receipt, revisions and idempotent result. Only the affected employee verifies or requests a controlled resend. No separate initial issuance request is required. Preserve the v1.1 lifetimes and authorization.

## 76. Private Query Reply Numbering

There is no task_queries.reply_counter column. Lock the parent query after all earlier canonical locks; revalidate permission/state/version, allocate COALESCE(MAX(reply_number),0)::bigint+1 under that lock, check integer bounds and insert with all effects atomically. Retain UNIQUE(query_id,reply_number), positive numbering and rollback behavior from TECH-REC-001 v1.1.

## 77. Email Worker Retry Schedule

Use base delays 5, 15, 45 and 120 seconds with independent uniform jitter from zero to 20 percent of the applicable base, persisted once as next_attempt_at. Maximum five reserved delivery attempts. Polling does not redraw jitter. Database transaction retry jitter remains separate. Retain v1.1 lease, attempt and unknown-outcome contracts.

## 78. OTP and Verification Proof Consumption

Email changes consume OTP atomically with the email change. For registration/password recovery split verification, successful verification consumes OTP and issues the purpose-bound five-minute proof; final execution atomically consumes that proof with the business operation. Preserve proof invalidation, single-use, identity bindings and explicit nullable-field constraints from TECH-REC-001 v1.1 SCHEMA_CONTRACT_AMENDMENTS.md. Do not reuse the OTP or extend its validity; the proof has its separately defined lifetime.

## 79. Worker SQL and Schema Contracts

Use notifications.recipient_account_id, email_delivery_attempts.outbox_id, email_outbox.lease_token, ACCEPTED outbox status, tasks.task_id and tasks.entity_name. No stored reply counter exists. Retain v1.1 worker SQL contracts and cleanup grants; apply the CR-001 schema delta in HISTORICAL_TASK_CONTRACTS.md.

## 80. Outstanding Infrastructure Dependencies

The following requirements shall remain subject to Stage 16:

- Independent deletion durability.
- Identifier sequence recovery.
- Credential and role reconciliation after restoration.
- Completed-task recovery durability.
- Backup and recovery verification.
- Infrastructure security configuration.

These requirements shall not be represented as implemented or verified merely because they are documented.

---

# PART L — ACCEPTANCE TEST RECONCILIATION

## 81. CR-001 Acceptance Test Registry

| Test ID | Acceptance scenario |
|---|---|
| CR001-001 | Admin total excludes completed tasks |
| CR001-002 | Head total excludes completed tasks |
| CR001-003 | HOD total excludes completed tasks |
| CR001-004 | Under Review remains included |
| CR001-005 | Accepted completion reduces applicable active total |
| CR001-006 | Rejected completion remains active |
| CR001-007 | Completed task remains stored |
| CR001-008 | Completed task remains searchable |
| CR001-009 | Completed task remains read-only |
| CR001-010 | Unauthorized historical access is denied |
| CR001-011 | Cleanup preserves completed history |
| CR001-012 | Entity Name is mandatory |
| CR001-013 | Entity Name replaces Company Name |
| CR001-014 | Entity Name is displayed first |
| CR001-015 | Duplicate Entity Names are permitted |
| CR001-016 | Task identifiers remain unchanged |
| CR001-017 | Head assigned-to-me list is correct |
| CR001-018 | Head assigned-by-me list is correct |
| CR001-019 | HOD assigned-to-me list is correct |
| CR001-020 | HOD assigned-by-me list is correct |
| CR001-021 | Inherited unfinished tasks appear correctly |
| CR001-022 | Reassigned-away tasks are excluded |
| CR001-023 | Completed tasks are excluded from operational recent lists |
| CR001-024 | Recent-task ordering is deterministic |
| CR001-025 | Member dashboard counting remains unchanged |
| CR001-026 | Private-query confidentiality is preserved |
| CR001-027 | Dashboard synchronization reflects completion |
| CR001-028 | Entity Name search respects authorization |
| CR001-029 | Existing history survives field rename |
| CR001-030 | Completion does not create duplicate tasks |
| CR001-031 | Admin cannot delete completed tasks |
| CR001-032 | Head cannot delete completed tasks |
| CR001-033 | HOD cannot delete completed tasks |
| CR001-034 | Member cannot delete completed tasks |
| CR001-035 | Direct API deletion is rejected |
| CR001-036 | Runtime database deletion is rejected |
| CR001-037 | Employee deletion preserves completed tasks |
| CR001-038 | Authorized deleted-employee history remains accessible |
| CR001-039 | Unauthorized deleted-employee history is inaccessible |
| CR001-040 | Historical employee identification remains available |
| CR001-041 | Deleted employee cannot access software |
| CR001-042 | Completed tasks are not transferred |
| CR001-043 | Management completion trend charts are absent |
| CR001-044 | Management completion-rate widgets are absent |
| CR001-045 | Management status distribution excludes Completed |
| CR001-046 | Management priority distribution excludes completed tasks |
| CR001-047 | Historical employee filters operate correctly |
| CR001-048 | Completed-task retention survives recovery |
| CR001-049 | Bulk deletion preserves completed tasks |
| CR001-050 | Historical authorization remains correct after role changes |

## 82. Additional Technical Acceptance Scenarios

| Test ID | Acceptance scenario |
|---|---|
| CR001-051 | Completion snapshot captures employee name |
| CR001-052 | Completion snapshot captures employee role |
| CR001-053 | Employee rename does not modify historical snapshots |
| CR001-054 | Employee promotion does not modify historical classification |
| CR001-055 | Employee demotion does not modify historical classification |
| CR001-056 | Accepted completion snapshots cannot be modified |
| CR001-057 | Accepted completion submission cannot be deleted |
| CR001-058 | Required historical relationships cannot be deleted |
| CR001-059 | Concurrent completion and deletion preserve integrity |
| CR001-060 | Concurrent completion and employee deletion preserve integrity |
| CR001-061 | Failed completion transaction rolls back snapshots |
| CR001-062 | Duplicate completion acceptance remains safe |
| CR001-063 | Historical pagination remains deterministic |
| CR001-064 | Historical filter options respect authorization |
| CR001-065 | Entity Name search uses appropriate indexes |
| CR001-066 | Dashboard performance remains acceptable with large history |
| CR001-067 | Responsibility transfer updates recent-task ordering |
| CR001-068 | Unassigned managed tasks appear correctly |
| CR001-069 | Completed status cannot be manually reversed |
| CR001-070 | Recovery preserves acknowledged completed-task history |

Total CR-001 planned acceptance scenarios: 70.

Executed scenarios: 0 verified.

These scenarios shall be reconciled with existing database, API, security and frontend acceptance registries to avoid duplicate coverage reporting.

---

# PART M — DOCUMENT RECONCILIATION

## 83. Affected Development Documents

| Stage | Document | Required modification |
|---|---|---|
| 1 | Requirement Gathering | Revised business requirements |
| 2 | Competitor Research | No expected modification |
| 3 | Functional Requirements | CR-001 functional changes |
| 4 | Roles and Permissions | Historical authorization |
| 5 | Business Workflows | Completion and deletion workflows |
| 6 | Exceptional Scenarios | Historical and concurrent operations |
| 7 | Screen and Page Planning | Completed Tasks and dashboard sections |
| 8 | UI/UX Design | Entity Name hierarchy |
| 9 | Non-Functional Requirements | Retention and historical performance |
| 10 | Technology Stack | No expected modification |
| 11 | High-Level Design | Historical data architecture |
| 12 | Low-Level Design | Policies, repositories and transactions |
| 13 | Database Design | Schema, indexes and integrity |
| 14 | API Design | Revised API contracts |
| 15 | Security Architecture | Historical access protection |
| 15A | Master Technical Reconciliation | Canonical consistency |
| 16 | Infrastructure | Storage and recovery requirements |
| 17 | Project Structure | Incorporate revised modules |
| 18 | Development Planning | Incorporate implementation tasks |

## 84. Database Document Reconciliation

| Document | Required revision |
|---|---|
| DB-DES-001 | Database requirements and permanent retention |
| DB-DES-002 | Historical entity relationships |
| DB-DES-003 | Entity Name and snapshot fields |
| DB-DES-004 | Integrity constraints and protection triggers |
| DB-DES-005 | Historical indexes and query optimization |
| DB-DES-006 | Transactions and synchronization |
| DB-DES-007 | Retention, security and cleanup |
| DB-DES-008 | Migrations and seed data |
| DB-DES-009 | Physical schema and repository contracts |
| DB-DES-010 | Acceptance test specifications |
| DB-DES-011 | Final database design reconciliation |
| TECH-REC-001 | Master technical consistency |
| TECH-REC-002 | CR-001 technical baseline |

## 85. Document Version Control

Supplied originals remain immutable historical evidence. Versioned current replacement sections in CURRENT_DESIGN and the LLD v1.2 reconciliation define affected behavior, with explicit precedence and revision history. Unrelated provisions remain incorporated from the earlier baseline; old hidden-completed rules, changed field names, affected dashboard semantics and conflicting tests are superseded throughout. Integration into unavailable source documents is recorded separately, not claimed complete.

## 86. Canonical Document Authority

CR-001 v2.0 governs business changes. TECH-REC-002 v1.1 and HISTORICAL_TASK_CONTRACTS.md define their current technical resolution. TECH-REC-001 v1.1 and companion contracts govern unrelated corrections. Earlier specifications govern only unaffected provisions. Supplied TECH-REC-002 v1.0 and its review are historical evidence.

## 87. Reconciliation Status

Resolved design decisions and replacement sections are listed in CHANGELOG.md and CURRENT_DESIGN/README.md. Runtime implementation and tests remain pending. Remaining source-document merge and Stage 16 durability verification remain explicit evidence gates. Document verification must not be described as runtime test success.

## 88. Scope Exclusions

CR-001 shall not introduce:

- Separate archive database.
- Separate Entity Management module.
- Additional employee roles.
- New task statuses.
- Full task modification audit trail.
- File attachments.
- External reporting module.
- Redis infrastructure.
- WebSocket infrastructure.
- Microservices.
- Database sharding.
- Unnecessary new API modules.

## 89. Final Architecture Summary

| Component | Final direction |
|---|---|
| Frontend | Next.js and TypeScript |
| Backend | NestJS and TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Architecture | Modular monolith |
| Task storage | Existing tasks table |
| Completed-task retention | Indefinite |
| Completed-task deletion | Prohibited |
| Historical employee information | Preserved through required snapshots |
| Dashboard management totals | Active tasks only |
| Primary task display | Entity Name |
| Historical task access | Role-based |
| Background processing | Existing worker architecture |
| Synchronization | Existing revision-based polling |
| Infrastructure | Stage 16 pending |

## 90. Stage Completion Criteria

The reviewed technical decisions are resolved in this revision. Local affected specifications are reconciled through versioned replacement sections; unaffected baseline provisions remain in force. Complete external source-document integration remains pending where originals are unavailable, and implementation/testing are subsequent work. Do not label all Stage 1–15 originals rewritten or production ready.

## 91. Next Development Stage

Stage 17 — Project Structure and Codebase Architecture.

The project structure shall incorporate:

- Entity Name contracts.
- Active and completed task repositories.
- Historical authorization policies.
- Completed-task protection.
- Historical employee snapshots.
- Revised dashboard services.
- Recent assigned-to-me queries.
- Recent assigned-by-me queries.
- Historical search and pagination.
- Revised acceptance test organization.

Stage 16 shall remain postponed until infrastructure planning is resumed.

END OF DOCUMENT
## Revision history

08 December 2026 — v1.1: reconciled CR-001 v2.0, restored TECH-REC-001 v1.1 unrelated contracts, resolved historical access and snapshots, defined maintenance, ordering, APIs and acceptance extensions. Read HISTORICAL_TASK_CONTRACTS.md as the normative detailed contract.

Source availability recheck, 08 December 2026: both API-DES-001 and SEC-DES-001 are present in top-level Tasky folders. See Document Reconciliation/FULL_FOLDER_RECHECK.md for coverage and remaining legacy/visual integration work.
