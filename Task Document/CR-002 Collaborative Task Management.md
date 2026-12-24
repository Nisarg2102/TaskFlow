# CR-002 — Collaborative Task Management, Internal Assignment, Shared Queries and Task Transfer

## Status: Business Decisions Approved — Proceed with Implementation

## 1. Objective

Implement CR-002 in the existing TaskFlow application.

CR-002 introduces a collaborative task management model that allows employees to generate tasks internally, transfer assigned responsibilities between Members, share task query visibility and maintain complete assignment traceability.

The implementation must follow five fundamental principles:

1. Flexible delegation.
2. Clear ownership.
3. Complete traceability.
4. Controlled permissions.
5. Minimal operational friction.

Continue from the existing repository and development progress.

Do not restart development, recreate the application, replace the existing architecture or unnecessarily redesign unaffected functionality.

All business decisions explicitly specified in this amendment are approved.

CR-002 supersedes previous requirements only where an explicit conflict exists. All other approved requirements, including CR-001, remain applicable.

---

## 2. Final Approved Business Decisions

| Requirement | Approved decision |
|---|---|
| Internal task assignment | Admin, Head, HOD and Member according to the revised permission matrix |
| Member assignment authority | Members, HODs and Head |
| Query visibility | Everyone authorized to view the task |
| Query interaction | Authorized participants only |
| Existing private queries | Shared with all authorized task viewers |
| Future queries | Shared with all authorized task viewers |
| Transfer approval | Direct transfer without approval |
| Transfer reason | No reason, remarks or explanation |
| Transfer eligibility | Superseded by [CR-003](<CR-003 Transfer Authority.md>) for Head, HOD and Member |
| Status after transfer | Reset to Assigned |
| Previous assignee access | Removed unless independently authorized |
| Repeated transfers | Allowed without an arbitrary limit |
| Completion verification | Current assigner |
| Transfer history | Visible to every authorized task viewer |
| Employee deletion with managed unfinished tasks | Mandatory selection of an eligible successor |
| Employee role modification | Preserve existing management relationships |
| Future assignments after role modification | Follow the employee's new role permissions |
| Member Recent Activity Feed | Remove |
| Completed task protection | Preserve CR-001 |
| Existing data | Preserve |

Do not request reconfirmation of these approved decisions.

If an additional business decision not covered by this amendment is discovered, record it as a conflict and continue all unaffected work.

---

# PART A — BUSINESS AND FUNCTIONAL REQUIREMENTS

## 3. Revised Role-Based Assignment Matrix

Implement the following assignment permissions.

| Assigning role | Admin | HOD (Head) | HOD | Member |
|---|---|---|---|---|
| Admin | No | Yes | Yes | Yes |
| HOD (Head) | No | No | Yes | Yes |
| HOD | No | Yes | Yes | Yes |
| Member | No | Yes | Yes | Yes |

Use the existing internal role identifiers.

HOD (Head) refers to the existing protected Head role.

### Assignment restrictions

- Self-assignment is prohibited.
- No employee can assign tasks to Admin.
- Only active, eligible employees can receive tasks.
- HODs can assign tasks to other HODs.
- Members can assign tasks to other Members.
- Members can assign tasks to HODs and Head.
- HODs can assign tasks to Head.
- Head can assign tasks to HODs and Members.
- Preserve exactly one protected Admin and one protected Head account per environment.

Do not grant administrative privileges merely because an employee can assign a task to a higher-ranking employee.

Task management authority must be based on the specific task relationship, not exclusively on organizational seniority.

For example:

If Member A generates a task and assigns it to Head, Member A remains the current assigner and Head becomes the current assignee.

Head performs the work and submits completion.

Member A reviews and accepts or rejects the submission.

This does not grant Member A any Head-level organizational privileges.

---

## 4. Revised Task Ownership Model

Every task must maintain the following distinct identities.

### Original creator

The employee who originally generated the task.

This identity is immutable.

### Current assigner

The employee currently responsible for managing the task and reviewing its completion.

This identity can change only through an approved management ownership transfer or other existing authorized workflow.

### Current assignee

The employee currently responsible for performing the task.

This identity changes through authorized reassignment, employee-initiated transfer or approved recovery workflows.

Only one current assigner and one current assignee are permitted for an assigned task.

Preserve existing approved unassigned-task scenarios.

### Ownership principles

- Generating a new task creates a new Task ID.
- Transferring an existing task preserves its Task ID.
- Changing the current assignee does not automatically change the current assigner.
- Changing an employee's organizational role does not automatically remove their existing task-specific management authority.
- Historical ownership must remain traceable.

---

## 5. Revised Task Visibility

Extend existing task visibility to support internal assignment and Member-managed tasks.

### Admin

Preserve existing authorized task visibility.

### Head

Preserve existing authorized task visibility and extend it to include tasks personally assigned to Head under CR-002.

### HOD

Preserve existing authorized task visibility and extend it to include tasks personally assigned to or managed by the HOD under CR-002.

### Member

Allow Members to view:

- Tasks currently assigned to them.
- Tasks currently managed by them.
- Completed tasks they are authorized to view under the reconciled historical visibility rules.

Do not grant Members unrestricted access to other employees' tasks.

### Previous assignee

After transferring a task, the previous assignee loses access based solely on their previous assignment relationship.

The previous assignee may continue accessing the task only if another independent authorization rule permits access.

Examples of independent authorization include:

- Current assigner authority.
- Existing management-level visibility.
- Existing approved historical visibility rules.

Previous assignment history alone must not grant task access.

Apply these rules consistently to:

- Task details.
- Task lists.
- Search results.
- Dashboard widgets.
- Query endpoints.
- Transfer history.
- Notification destinations.
- Completed task history.
- Direct URLs.
- Backend APIs.

Preserve existing broader management visibility where already approved.

Do not introduce organization-wide task visibility for Members.

---

## 6. Shared Task Queries

### 6.1 Revised query visibility

Replace participant-only query reading permissions with task-based reading permissions.

Every employee authorized to view a particular task must be able to read all queries and replies associated with that task.

This applies to:

- Existing private queries.
- Newly created queries.
- Queries from previous assignment relationships.
- Queries created before a task transfer.
- Historical query conversations.
- Completed task queries where task access is authorized.

The business decision to expose existing private queries to authorized task viewers is explicitly approved under CR-002.

Do not make queries publicly accessible or accessible to employees without task visibility.

### 6.2 Query interaction permissions

Reading and interacting with queries are separate permissions.

Every authorized task viewer can read queries.

Only authorized query participants can:

- Create queries under the existing approved creation rules.
- Reply to queries.
- Resolve queries.
- Reopen queries.

Preserve the existing participant-based interaction policy unless an explicit CR-002 requirement supersedes it.

Do not automatically grant interaction permissions to Admin, Head, HOD or Member merely because they can read the task.

For example:

Member A raises a query on a task assigned by HOD Raj.

Admin can view the task and read the query conversation.

Admin cannot reply, resolve or reopen the query solely because Admin can view it.

### 6.3 Queries after task transfer

When a task transfers from Member A to Member B:

- Existing queries remain associated with the same task.
- Member B can read all previous queries.
- Member B can create new queries under the approved current-assignment interaction rules.
- Member A loses query access unless independently authorized to view the task.
- Historical query authorship remains unchanged.
- Existing historical conversation interaction restrictions remain applicable.

Do not silently make the new assignee a participant in every historical conversation.

Preserve the existing historical query freezing rules unless a documented conflict requires a new business decision.

### 6.4 Historical query migration

Implement the revised read policy for existing and future queries.

Preserve:

- Query IDs.
- Original authors.
- Reply authors.
- Query content.
- Reply content.
- Creation timestamps.
- Reply timestamps.
- Resolution status.
- Assignment relationship references.
- Historical participant snapshots.

Do not recreate or duplicate existing query records.

Review the current composite foreign keys and participant constraints before modifying the schema.

A schema migration is not automatically required merely to broaden read permissions.

Retain existing relationship constraints where they remain compatible with the approved interaction policy.

### 6.5 Query frontend

Replace misleading private-query terminology with appropriate shared task query terminology.

Recommended section name:

Task Queries

Display:

- Query author.
- Author role where appropriate.
- Query content.
- Replies.
- Date and time.
- Query status.
- Available actions according to interaction permissions.

For authorized viewers who cannot interact, display the conversation in read-only mode.

Do not show disabled or unauthorized interaction controls unnecessarily.

---

## 7. Internal Task Generation and Member Management

Extend Member functionality to support generating and managing tasks.

### 7.1 Generate Task

Allow Members to access the existing Generate Task functionality.

Reuse the approved task generation form:

- Entity Name.
- Task Title.
- Task Date.
- Description.
- Assign To.
- Priority.

Preserve existing validation, normalization, default values and task creation rules.

The Assign To selector must retrieve eligible employees according to the revised assignment matrix.

Do not include the current employee, inactive employees, deleted employees or Admin as assignment candidates.

### 7.2 Managed by Me

Extend the existing Managed by Me functionality to Members.

Members must be able to manage tasks for which they are the current assigner.

Include applicable existing management operations:

- View managed tasks.
- Edit eligible task details.
- Reassign eligible tasks.
- Recover eligible unassigned tasks.
- Review completion submissions.
- Accept completion.
- Reject completion.
- View task queries.
- Participate in queries when authorized.
- View assignment and transfer history.

Reuse existing status restrictions and task-specific authorization rules.

Do not grant unrestricted task deletion permissions or unrelated management privileges.

Review existing task deletion rules for Member-managed tasks. If the amendment does not establish sufficient authority for a destructive operation, preserve the existing restriction and record the decision for approval.

### 7.3 Assigned to Me

Preserve existing personal task execution functionality.

All employees eligible to receive tasks must have an appropriate interface for viewing and performing their assigned tasks.

This includes Head and HOD when tasks are assigned upward.

### 7.4 Completion verification

The current assigner remains responsible for reviewing completion, regardless of organizational role.

Example:

Member A assigns a task to HOD B.

HOD B completes the work and submits completion.

Member A reviews the submission.

Member A accepts or rejects completion.

Preserve existing completion remarks, rejection instructions, submission history and lifecycle rules.

Do not create a separate completion lifecycle for Member-generated tasks.

---

## 8. Member-to-Member Task Transfer

> CR-003 supersedes the sender and recipient restrictions below. See [current transfer rules](<CR-003 Transfer Authority.md>).

### 8.1 Approved transfer model

Allow a Member who is the current assignee of an eligible task to transfer the task directly to another eligible Member.

No approval from the current assigner is required.

No acceptance from the receiving Member is required.

The transfer takes effect immediately after successful confirmation and transaction completion.

### 8.2 Transfer eligibility

| Task status | Transfer allowed |
|---|---|
| Assigned | Yes |
| In Progress | Yes |
| Reopened | Yes |
| Under Review | No |
| Completed | No |

Only the current assignee can initiate this employee transfer operation.

Both the transferring employee and receiving employee must be active Members.

Do not allow:

- Member-to-HOD transfer.
- Member-to-Head transfer.
- HOD-to-HOD assignee-initiated transfer.
- Head-initiated assignee transfer.
- Transfer to Admin.
- Self-transfer.
- Transfer to inactive or deleted employees.
- Transfer of unassigned tasks through this operation.
- Transfer during pending completion verification.
- Transfer of Completed tasks.

Existing current-assigner reassignment functionality remains a separate operation.

### 8.3 Transfer workflow

1. Member opens an eligible assigned task.
2. Member selects Transfer Task.
3. System displays eligible receiving Members.
4. Member selects the receiving employee.
5. Member confirms the transfer.
6. Backend validates current task ownership and eligibility.
7. Backend updates the current assignment relationship.
8. Backend resets the task status to Assigned.
9. Backend records the transfer history.
10. Backend generates relevant notification and synchronization events.
11. Updated task ownership becomes visible across authorized interfaces.

### 8.4 No transfer reason

Do not request, require or store a transfer reason for this operation.

Do not introduce:

- Mandatory reason fields.
- Optional reason fields.
- Remarks fields.
- Explanation fields.
- Justification validation.

The transfer interface requires only employee selection and confirmation.

Complete transfer history provides accountability.

Preserve unrelated existing reason or remarks requirements for other workflows.

### 8.5 Status after transfer

Reset the transferred task to Assigned.

Examples:

Assigned → Assigned.

In Progress → Assigned.

Reopened → Assigned.

The receiving Member begins work using the existing approved task lifecycle.

Preserve historical completion submissions and previous rejection instructions.

Do not erase historical records merely because the current status changes.

### 8.6 Repeated transfers

Allow multiple consecutive transfers.

Example:

Member A → Member B → Member C → Member D.

Every successful transfer creates a separate chronological history entry.

Do not introduce arbitrary transfer limits.

Do not allow a former assignee to initiate another transfer unless that employee becomes the current assignee again.

### 8.7 Preserve task identity and ownership

During employee-initiated transfer, preserve:

- Task ID.
- Entity Name.
- Task Title.
- Task Description.
- Task Date.
- Original generation timestamp.
- Original creator.
- Current assigner.
- Priority.
- Query history.
- Completion history.
- Previous assignment history.
- Original task age.

Update only the current assignment relationship, task status and necessary transfer-related metadata.

### 8.8 Completion after transfer

The current assigner remains the completion verification authority.

Example:

HOD Raj assigns a task to Member A.

Member A transfers the task to Member B.

Member B transfers the task to Member C.

Member C performs the work and submits completion.

HOD Raj reviews and accepts or rejects completion.

Member A and Member B do not acquire verification authority merely because they previously held or transferred the task.

---

## 9. Assignment and Transfer History

### 9.1 Required history

Maintain complete chronological records of:

- Initial assignment.
- Existing assigner-initiated reassignment.
- Member-initiated transfer.
- Applicable management ownership changes.
- Existing approved assignment relationship changes.

Distinguish the different event types.

Do not incorrectly represent an assignee-initiated transfer as a new task generation or ordinary assigner-initiated reassignment.

### 9.2 Transfer record information

Each successful transfer must record:

- Task ID.
- Previous assignee identity.
- Previous assignee name.
- Previous assignee role.
- New assignee identity.
- New assignee name.
- New assignee role.
- Transfer actor identity.
- Transfer actor name and role.
- Transfer timestamp.
- Previous assignment relationship reference.
- New assignment relationship reference.
- Transfer event type.

Preserve historical identity snapshots after employee deletion and role modification.

Do not introduce a transfer reason field.

### 9.3 History visibility

Every authorized task viewer must be able to view the complete assignment and transfer history.

Display the history wherever complete task details are available, including:

- My Tasks.
- Assigned to Me.
- Managed by Me.
- Task Log.
- Task detail pages.
- Task detail dialogs.
- Dashboard-linked task details.
- Notification-linked task details.
- Completed task details.

Use a shared history component wherever practical.

### 9.4 Frontend presentation

Use the section title:

Assignment & Transfer History

Example:

Initial Assignment

HOD Raj assigned the task to Member A.

11 Dec 2026, 10:00 AM.

Transfer #1

Member A → Member B.

Transferred by Member A.

11 Dec 2026, 11:30 AM.

Transfer #2

Member B → Member C.

Transferred by Member B.

11 Dec 2026, 02:15 PM.

Current Assignee: Member C.

Total Transfers: 2.

Display the current assignee prominently.

Use existing TaskFlow typography, maroon styling and date formatting conventions.

Do not allow normal application operations to edit or delete individual history entries.

Preserve history for the lifetime of the task, subject to existing authorized task deletion and retention rules.

Completed task history remains protected under CR-001.

---

## 10. Employee Deletion and Management Ownership Transfer

### 10.1 Revised deletion requirement

Employees of any applicable role may now manage unfinished tasks.

Before deleting an employee who is the current assigner of unfinished tasks, require selection of an eligible successor.

Do not automatically transfer management ownership to Head without the authorized operator selecting the successor.

### 10.2 Deletion workflow

When an authorized Admin or Head initiates an employee deletion:

1. Retrieve unfinished tasks currently managed by the employee.
2. Retrieve unfinished tasks currently assigned to the employee.
3. Display the applicable ownership and assignment consequences.
4. Require selection of an eligible management successor when managed unfinished tasks exist.
5. Apply existing approved assignee deletion and reassignment rules.
6. Validate the resulting task relationships.
7. Confirm the deletion operation.
8. Transfer unfinished management ownership.
9. Preserve historical records.
10. Revoke the deleted employee's access.
11. Complete the existing employee deletion workflow.

### 10.3 Successor eligibility

The successor must:

- Be an active, non-deleted employee.
- Not be the employee being deleted.
- Be authorized to manage the affected tasks.
- Be eligible under the applicable management ownership rules.
- Not create an invalid self-assignment or self-verification relationship.

Validate successor eligibility for every affected task.

Do not silently assume that assignment eligibility and management ownership inheritance eligibility are identical.

If no single eligible successor exists for the affected task set, prevent unsafe deletion and present the specific conflict for business resolution.

Do not silently invent a multi-successor or automatic fallback workflow.

### 10.4 Preserve unfinished task state

When management ownership transfers to the selected successor, preserve:

- Task ID.
- Original creator.
- Current assignee, unless affected by a separately authorized assignee deletion operation.
- Task status.
- Priority.
- Original task age.
- Existing queries.
- Assignment and transfer history.
- Completion submissions.

For Under Review tasks, the selected successor becomes responsible for reviewing the pending completion.

Do not reset task status merely because management ownership changes.

### 10.5 Completed tasks

Preserve all CR-001 protections.

Do not transfer, reopen, modify or delete Completed tasks as part of management ownership inheritance.

Preserve historical creator, assigner, assignee and completion information.

### 10.6 Existing deletion permissions

Preserve the existing rules defining:

- Who can delete employees.
- Which employee roles can be deleted.
- Protected Admin and Head accounts.
- Existing assignee transfer and no-transfer options.
- Existing historical task visibility.
- Existing account revocation and deletion reconciliation.

CR-002 adds mandatory management successor selection where unfinished managed tasks exist.

It does not grant Members or HODs new employee deletion authority.

---

## 11. Employee Role Modification

### 11.1 Approved rule

Preserve existing task management relationships when an employee's role changes.

Apply the new organizational role permissions to future task generation and assignment.

Example:

HOD A manages 20 unfinished tasks.

HOD A becomes a Member.

Employee A continues managing those 20 tasks.

Employee A can continue reviewing and accepting or rejecting their completion.

The current assigner remains unchanged.

### 11.2 Preserve existing management relationships

Do not automatically transfer unfinished managed tasks to Head merely because an employee changes role.

Supersede the previous automatic management ownership inheritance rule triggered by HOD demotion.

Preserve:

- Existing current assigner relationships.
- Existing task management authority.
- Current assignees.
- Task statuses.
- Query history.
- Completion submissions.
- Assignment and transfer history.

### 11.3 Apply new role permissions

After role modification:

- Future assignments follow the new role permission matrix.
- Organizational permissions follow the new role.
- Unauthorized administrative capabilities are revoked.
- Task-specific existing management authority remains.
- Historical role snapshots remain unchanged.

Preserve existing approved role modification eligibility restrictions unless explicitly superseded.

In particular, do not silently remove the existing restriction involving unfinished tasks personally assigned to the employee as an assignee.

Reconcile session invalidation, permission refresh and synchronization according to existing security requirements.

---

# PART B — FRONTEND IMPLEMENTATION

## 12. Member Navigation and Pages

Extend Member navigation to support task generation.

Expected Member navigation:

1. Dashboard.
2. Generate Task.
3. My Tasks.
4. Task Log.
5. Notifications.
6. My Profile.

Use the existing navigation architecture.

Do not introduce a separate Managed by Me page if the existing My Tasks structure already supports this section.

### My Tasks

Provide:

- Assigned to Me.
- Managed by Me.

Reuse existing task tables, filters, detail components and permission-aware actions.

### Generate Task

Reuse the existing Generate Task page and form.

Update employee selection according to the approved assignment matrix.

### Task Log

Extend task visibility to include authorized Member-managed tasks.

Preserve existing Active and Completed sections and applicable filters.

### Task Details

Add or update:

- Current assigner information.
- Current assignee information.
- Transfer Task action where eligible.
- Assignment & Transfer History.
- Shared Task Queries.
- Completion verification actions for authorized current assigners.

Do not expose immutable internal creator information unnecessarily if existing UI specifications keep it internal.

---

## 13. Transfer Task Interface

Implement a clean transfer dialog.

Display:

- Task ID.
- Entity Name.
- Task Title.
- Current assignee.
- Eligible receiving Member selector.
- Cancel button.
- Confirm Transfer button.

Suggested confirmation text:

The selected employee will become responsible for this task. The task status will reset to Assigned, and the transfer will be recorded in task history.

Do not display a transfer reason field.

Provide:

- Searchable employee selection where consistent with existing components.
- Loading state.
- Confirmation state.
- Error handling.
- Duplicate submission prevention.
- Successful transfer feedback.

If the previous assignee loses task visibility after the transfer, close or redirect away from the now-unauthorized task details.

Do not continue displaying cached task content after authorization is lost.

---

## 14. Member Dashboard

### 14.1 Remove Recent Activity Feed

Remove the Recent Activity Feed exclusively from the Member dashboard.

Do not delete underlying history or activity records.

Do not remove notifications.

Do not modify other role dashboards solely to remove this section.

### 14.2 Extend Member dashboard functionality

Add or adapt existing widgets to support Member task management responsibilities.

Include applicable:

- Recently Assigned to Me.
- Recently Assigned by Me.
- Approvals Awaiting Me.
- Managed task information.
- Assigned task information.
- Action Required.
- Existing personal task status information.

Ensure that tasks requiring execution and tasks requiring management are clearly distinguishable.

Do not introduce unrestricted employee analytics for Members.

Do not introduce individual productivity scores.

Preserve the existing dashboard design system and responsive behavior.

Avoid unnecessary new dashboard sections or visual clutter.

---

## 15. Head, HOD and Admin Frontend

### Head

Update:

- Generate Task candidate selection.
- Assigned to Me.
- Managed by Me.
- Completion submission for personally assigned tasks.
- Shared Task Queries.
- Assignment & Transfer History.
- Dashboard and workload information.
- Employee deletion successor selection.

### HOD

Update:

- Generate Task candidate selection.
- Assigned to Me.
- Managed by Me.
- Completion submission and verification.
- Shared Task Queries.
- Assignment & Transfer History.
- Dashboard and workload information.

### Admin

Update:

- Shared Task Queries in authorized read-only or participant mode.
- Assignment & Transfer History.
- Employee deletion successor selection.
- Dashboard and workload information.
- Task visibility and applicable management actions.

Preserve all unaffected role-specific functionality.

---

## 16. Shared Frontend Components

Review and update existing components rather than duplicating functionality.

Affected components identified in the preliminary analysis include:

- apps/web/src/features/dashboard/role-dashboard-view.tsx
- apps/web/src/features/tasks/task-detail-view.tsx
- apps/web/src/features/tasks/task-log-view.tsx
- apps/web/src/features/tasks/my-tasks-view.tsx
- apps/web/src/features/tasks/generate-task-form.tsx
- apps/web/src/features/queries/private-queries-panel.tsx

Also inspect:

- Role navigation.
- Route guards.
- Employee selection components.
- Task action menus.
- Task tables.
- Completion verification components.
- Notification destination handling.
- Employee deletion dialogs.
- Role modification dialogs.
- Dashboard data hooks.
- Query cache invalidation.
- Shared task contracts.

Verify actual paths and component structure before modifying them.

Maintain existing TaskFlow maroon styling, typography, accessibility and responsive behavior.

Preserve the authentication pages, startup animation and unrelated profile functionality.

---

# PART C — BACKEND AND DATABASE IMPLEMENTATION

## 17. Backend Authorization

Reconcile all authorization policies with CR-002.

Review at minimum:

- apps/api/src/modules/tasks/tasks.policy.ts
- apps/api/src/modules/queries/queries.policy.ts

Separate authorization predicates for:

- Task generation.
- Assignment candidate eligibility.
- Task viewing.
- Task management.
- Task execution.
- Completion submission.
- Completion verification.
- Assignee-initiated transfer.
- Assigner-initiated reassignment.
- Query reading.
- Query creation.
- Query reply.
- Query resolution.
- Query reopening.
- Transfer history viewing.
- Employee deletion.
- Management successor selection.
- Role modification.

Do not use organizational role checks as a substitute for task-specific ownership checks.

Every protected API operation must enforce backend authorization independently of frontend visibility.

Prevent IDOR and unauthorized direct API access.

---

## 18. API Contract Changes

Complete the existing endpoint inventory before implementation.

Review and update applicable APIs for:

- Task generation.
- Assignment candidates.
- Task details.
- Task lists.
- My Tasks.
- Managed by Me.
- Task Log.
- Reassignment.
- Unassigned task recovery.
- Completion submission.
- Completion verification.
- Query retrieval.
- Query creation.
- Query replies.
- Query resolution.
- Query reopening.
- Employee deletion preview.
- Employee deletion.
- Employee role modification.
- Dashboard analytics.
- Employee workload.
- Notifications.
- Synchronization.

Introduce an assignee-initiated transfer operation.

A possible endpoint is:

POST /tasks/:taskId/transfer

Use the existing API naming and versioning conventions.

The exact endpoint path and request contract are technical implementation decisions.

The request must identify the receiving Member and include existing concurrency and idempotency information where required.

Do not include a transfer reason.

Return appropriate errors for:

- Unauthorized actor.
- Invalid receiving employee.
- Invalid task status.
- Stale task version.
- Changed assignment relationship.
- Deleted employee.
- Completed task.
- Conflicting concurrent operation.

Update API documentation, shared contracts, validation schemas and generated types.

---

## 19. Database Schema and Data Integrity

Inspect the actual Prisma schema and existing migrations.

Known schema location:

packages/database/prisma/schema.prisma

Review existing models, including:

- Task.
- AssignmentRelationship.
- TaskReassignmentHistory.
- TaskQuery.
- QueryReply.
- CompletionSubmission.
- Account and permanent account identity models.
- Notification models.
- Synchronization revisions.
- Idempotency records.
- Employee deletion records.
- Deletion reconciliation records.

Reuse existing models wherever compatible.

Do not create redundant task ownership tables or duplicate historical records unnecessarily.

### 19.1 Transfer history

Extend the existing reassignment history structure if appropriate.

Ensure support for:

- Event type.
- Transfer actor.
- Previous assignee.
- New assignee.
- Historical snapshots.
- Previous and new assignment relationships.
- Transfer timestamp.

If a separate transfer history model is technically necessary, document why the existing model cannot safely support the requirement.

### 19.2 Query relationships

Review the existing composite relationship foreign key and participant constraints.

Preserve query authorship integrity.

Do not remove database constraints merely to implement broader read access.

Broader read authorization must not weaken query creation or interaction authorization.

### 19.3 Ownership constraints

Ensure the database and backend maintain:

- One current assigner.
- One current assignee for assigned tasks.
- Existing approved unassigned states.
- Valid current assignment relationships.
- Immutable original creator.
- Consistent historical snapshots.
- Protected Completed tasks.
- No invalid self-assignment or self-verification relationships.

### 19.4 Migrations

Use additive, non-destructive migrations where possible.

Preserve all existing records.

If existing constraints conflict with the revised model:

1. Identify the exact constraint.
2. Document its previous purpose.
3. Define the replacement invariant.
4. Validate existing data.
5. Implement a safe migration.
6. Verify historical data preservation.
7. Execute migration tests on an isolated database.

Do not reset, truncate, reseed or recreate the existing application database.

---

## 20. Transaction and Concurrency Requirements

Task transfer must be atomic.

The following operations must commit together:

1. Validate current actor and receiving employee.
2. Validate current task status.
3. Validate current assignment relationship.
4. Update the assignment relationship.
5. Update the current assignee.
6. Reset task status to Assigned.
7. Create transfer history.
8. Generate notification events.
9. Update synchronization revisions.
10. Persist the applicable idempotency result.

Use the existing transaction and locking architecture.

Prevent:

- Two simultaneous transfers of the same task.
- Transfer after ownership has changed.
- Transfer during completion submission.
- Transfer during completion verification.
- Transfer during employee deletion.
- Transfer during task deletion.
- Transfer to an employee whose role changes concurrently.
- Transfer to a deleted employee.
- Duplicate history from retried requests.
- Stale task updates.

Do not report successful transfer before the transaction commits.

Preserve existing transaction retry, locking and idempotency requirements.

---

## 21. Employee Deletion Transactions

Management ownership transfer and employee deletion must be coordinated atomically under the existing deletion architecture.

Validate the selected successor before applying changes.

Revalidate all affected tasks and employee states inside the transaction.

Ensure that:

- No unfinished task loses its current management authority.
- Pending completion submissions retain an authorized reviewer.
- No invalid ownership relationship is created.
- Historical identity snapshots remain intact.
- Deleted employee access is revoked.
- Existing deletion reconciliation guarantees remain intact.

Do not weaken existing recovery or durable deletion requirements.

---

# PART D — DASHBOARDS, NOTIFICATIONS AND SYNCHRONIZATION

## 22. Dashboard and Workload Updates

Update dashboard queries and workload calculations to reflect the revised ownership model.

### Example transfer

Before:

Member A: 12 assigned active tasks.

Member B: 4 assigned active tasks.

After one transfer:

Member A: 11 assigned active tasks.

Member B: 5 assigned active tasks.

Organization-wide active task count remains unchanged.

### Required invariants

- Transfer does not generate a new task.
- Transfer does not increase total task count.
- Transfer does not reset original task age.
- Current assigner remains unchanged.
- Current assignee workload changes correctly.
- Status distribution reflects the reset to Assigned.
- Priority remains unchanged.
- Entity Name remains unchanged.
- Generation trends do not count transfers as new tasks.

Review:

- Active task counts.
- Assigned to Me.
- Managed by Me.
- Recently Assigned to Me.
- Recently Assigned by Me.
- Approvals Awaiting Me.
- Action Required.
- Employee workload.
- Employee workload ranking.
- Task status distribution.
- Task priority distribution.
- Entity-wise task distribution.
- Task age distribution.
- Task generation trends.

Use distinct task identities when calculating aggregate totals.

Avoid double-counting tasks through overlapping visibility and ownership predicates.

Preserve CR-001 management dashboard restrictions regarding Completed tasks.

Preserve the existing dashboard tabs, analytics charts and role-specific scope unless CR-002 explicitly requires changes.

---

## 23. Notifications

Extend the existing notification system to support internal assignment, employee transfer and management ownership changes.

### Transfer notifications

Recommended operational recipients:

New assignee:

A task has been transferred to you.

Current assigner:

A task you manage has been transferred from Member A to Member B.

Previous assignee:

Provide immediate successful transfer feedback.

Do not require a persistent self-notification unless consistent with the existing notification policy.

### Management ownership transfer

Notify the selected successor about newly inherited management responsibilities using the existing notification architecture.

### Query notifications

Preserve participant-based query notification behavior.

Broader query reading permissions do not mean that every authorized viewer receives notifications for every query or reply.

### Notification security

- Preserve personal notification visibility.
- Prevent duplicate notifications.
- Revalidate task access when opening notification destinations.
- Handle inaccessible destinations safely.
- Do not expose restricted task content through stale notifications.
- Preserve existing notification read and deletion functionality.

Do not introduce SMS, WhatsApp, push notifications or paid notification infrastructure.

---

## 24. Synchronization and Cache Invalidation

Use the existing synchronization architecture.

When task ownership changes, invalidate or refresh affected authorized views for:

- Previous assignee.
- New assignee.
- Current assigner.
- Relevant management viewers.
- Dashboard counts.
- Workload charts.
- Task lists.
- Task details.
- Query visibility.
- Assignment history.
- Notification destinations.

Ensure previous assignees who lose access cannot continue retrieving or viewing stale protected task data.

Clear or invalidate unauthorized cached task content after synchronization or authorization failure.

Preserve existing account-scoped query caching, revision polling and session isolation.

Do not introduce WebSockets or additional infrastructure unless separately approved.

---

# PART E — DOCUMENTATION RECONCILIATION

## 25. Complete the Outstanding Impact Analysis

The previous CR-002 review identified conflicts but did not complete the full crosscheck.

Complete the remaining documentation, source code, migration, workflow, notification, synchronization and test analysis as part of this implementation.

Do not stop after producing another preliminary impact report.

Review the existing conflict entries:

- CONFLICT-CR002-001.
- CONFLICT-CR002-002.
- CONFLICT-CR002-003.
- CONFLICT-CR002-004.

Resolve each conflict against the approved CR-002 decisions.

Do not mark conflicts resolved until the replacement requirement is documented and its implementation implications are reconciled.

Record newly discovered conflicts separately.

---

## 26. Documents Requiring Review and Updates

Identify actual existing documents and update them in place.

Review all applicable documents corresponding to:

### Business documentation

- Product vision.
- Product objectives.
- Business Requirements Document.
- Software Requirements Specification.
- Functional Requirements Specification.
- Scope definition.
- Role and permission matrix.
- Business rules catalogue.

### Workflow documentation

- Task generation workflow.
- Internal assignment workflow.
- Task execution workflow.
- Task lifecycle.
- Task completion workflow.
- Task verification workflow.
- Task rejection workflow.
- Task reassignment workflow.
- Employee-initiated transfer workflow.
- Unassigned task recovery.
- Task query workflow.
- Employee deletion workflow.
- Management ownership inheritance.
- Employee role modification.
- Historical task visibility.

### Frontend documentation

- Role-specific page specifications.
- Navigation specifications.
- Member dashboard.
- Head dashboard.
- HOD dashboard.
- Admin dashboard.
- Generate Task.
- My Tasks.
- Managed by Me.
- Task Log.
- Task details.
- Query interface.
- Transfer Task dialog.
- Assignment & Transfer History.
- Employee deletion dialog.
- UI mockups.
- Responsive design specifications.

### Technical documentation

- System architecture.
- Database schema.
- Data dictionary.
- Database constraints.
- Entity relationships.
- API contracts.
- Authorization policies.
- Security requirements.
- Transaction specifications.
- Notification event catalogue.
- Synchronization contracts.
- Historical task contracts.
- Data migration requirements.
- Recovery and deletion reconciliation requirements.

### Testing documentation

- Test plan.
- Functional test cases.
- Authorization test cases.
- Integration test cases.
- Concurrency test cases.
- Regression test cases.
- Acceptance criteria.
- User acceptance testing.
- Requirement traceability matrix.

Do not create duplicate documents because their actual names differ from this list.

Preserve document history and clearly identify superseded requirements.

Update diagrams and mockups where they conflict with CR-002.

---

## 27. Development Control Records

Review and update applicable existing development records.

- AGENTS.md.
- DOCUMENT_INDEX.md.
- REQUIREMENTS_MATRIX.md.
- CONFLICT_REGISTER.md.
- DECISION_LOG.md.
- IMPLEMENTATION_PLAN.md.
- DEVELOPMENT_STATUS.md.
- CURRENT_TASK.md.
- API_CONTRACT_REGISTER.md.
- DATABASE_SCHEMA_REGISTER.md.
- TEST_REGISTER.md.
- SECURITY_REGISTER.md.
- RISK_REGISTER.md.
- BLOCKERS.md.
- CHANGELOG.md.
- SESSION_HANDOVER.md.

Use the actual repository locations.

Record:

- Approved CR-002 requirements.
- Superseded previous requirements.
- Affected source files.
- Affected database models.
- Affected API endpoints.
- Migration decisions.
- Implementation progress.
- Test results.
- Remaining blockers.
- Security implications.
- Any newly required business decisions.

Maintain a requirement-to-implementation-to-test traceability chain.

Do not claim documentation or implementation completion without supporting evidence.

---

# PART F — EXISTING DATA AND SECURITY

## 28. Existing Data Protection

Preserve all existing:

- Employee accounts.
- Protected Admin and Head accounts.
- Password credentials.
- Task IDs.
- Active tasks.
- Completed tasks.
- Existing queries.
- Query replies.
- Assignment relationships.
- Reassignment history.
- Completion submissions.
- Notifications.
- Employee deletion records.
- Historical identity snapshots.

Do not reset the existing database.

Do not truncate tables.

Do not reseed the existing database.

Do not replace existing employees with demonstration accounts.

Do not modify protected account credentials.

Use isolated test databases for destructive tests.

If demonstration data is used, preserve the existing demonstration environment isolation and safety controls.

---

## 29. Security Requirements

Preserve existing authentication and security architecture.

Do not modify:

- Password policy of 8–128 characters.
- Google authentication.
- OTP verification.
- Registration approval.
- Session management.
- Account security.
- Protected account restrictions.
- Existing authentication guards.
- Existing secret management.

Ensure CR-002 does not introduce:

- Privilege escalation through upward assignment.
- Unauthorized task access.
- Unauthorized query interaction.
- Unauthorized historical data access.
- Unauthorized completion verification.
- Unauthorized task transfer.
- Unauthorized employee deletion.
- Unauthorized management ownership transfer.
- Stale cache exposure.
- Duplicate or conflicting task ownership.
- Completed task modification.

Treat shared historical query visibility as an explicitly approved privacy-policy change limited to authorized task viewers.

Do not expose query content in unnecessary logs, analytics payloads or notification previews.

---

# PART G — TESTING AND ACCEPTANCE

## 30. Required Test Coverage

### Assignment authorization

Test every role-to-role assignment combination in the approved matrix.

Test:

- Member-to-Member assignment.
- Member-to-HOD assignment.
- Member-to-Head assignment.
- HOD-to-HOD assignment.
- HOD-to-Head assignment.
- Self-assignment rejection.
- Assignment to Admin rejection.
- Assignment to deleted employees rejection.
- Assignment candidate authorization.

### Member management

Test:

- Member Generate Task.
- Member Managed by Me.
- Member editing eligible managed tasks.
- Member completion verification.
- Member acceptance and rejection.
- Unauthorized management of another employee's tasks.
- Higher-ranking employee submitting completion to a Member assigner.

### Shared queries

Test:

- Every authorized task viewer can read queries.
- Existing private queries are readable under the revised policy.
- Unauthorized task viewers cannot read queries.
- Non-participant viewers cannot interact.
- Authorized participants retain interaction capabilities.
- Historical query authorship remains intact.
- New assignee can read historical queries.
- Previous assignee loses access unless independently authorized.
- Completed task query protections remain applicable.

### Task transfer

Test:

- Successful Member-to-Member transfer.
- Transfer without a reason.
- Direct transfer without approval.
- Assigned status after transfer.
- Transfer from In Progress.
- Transfer from Reopened.
- Under Review transfer rejection.
- Completed task transfer rejection.
- Self-transfer rejection.
- Transfer to HOD rejection.
- Transfer to Head rejection.
- Transfer to Admin rejection.
- Transfer to deleted employee rejection.
- Transfer by a non-current assignee rejection.
- Multiple sequential transfers.
- Concurrent transfers.
- Duplicate request handling.
- Stale task version handling.
- Transfer versus completion submission.
- Transfer versus employee deletion.
- Transfer versus role modification.
- Transfer versus task deletion.

### History and ownership

Test:

- Task ID preservation.
- Original creator preservation.
- Current assigner preservation.
- Original task age preservation.
- Previous assignee snapshot preservation.
- New assignee snapshot preservation.
- Transfer actor preservation.
- Chronological transfer history.
- History visibility for authorized viewers.
- Unauthorized history access rejection.
- Historical employee deletion handling.
- Historical role modification handling.

### Employee deletion

Test:

- Deletion of an employee without managed unfinished tasks.
- Deletion of a Member managing unfinished tasks.
- Mandatory successor selection.
- Invalid successor rejection.
- Self-verification conflict prevention.
- Pending completion verification inheritance.
- Preservation of current task status.
- Preservation of historical records.
- Existing assignee deletion workflows.
- Protected Admin and Head deletion rejection.

### Employee role modification

Test:

- HOD-to-Member role modification.
- Member-to-HOD role modification.
- Existing management relationship preservation.
- Future assignment permission updates.
- Revocation of obsolete organizational permissions.
- Existing task-specific verification authority.
- Existing role modification eligibility restrictions.
- Historical role snapshot preservation.

### Dashboard and synchronization

Test:

- Member Recent Activity Feed removed.
- Other role activity feeds preserved.
- Member managed task widgets.
- Member assigned task widgets.
- Workload decreases for previous assignee.
- Workload increases for receiving assignee.
- Organization task count unchanged.
- Original task age unchanged.
- Correct status distribution.
- No duplicate dashboard counts.
- No false task generation trend increase.
- Previous assignee cache invalidation.
- Notification destination authorization.

### CR-001 regression

Verify:

- Completed tasks cannot be transferred.
- Completed tasks cannot be reopened.
- Completed tasks cannot be edited.
- Completed tasks cannot be deleted.
- Completed task history remains protected.
- Completed tasks remain excluded from prohibited management dashboard analytics.
- Existing authorized historical visibility remains intact.

### Frontend verification

Verify:

- All four role workflows.
- Navigation permissions.
- Generate Task.
- Employee selection.
- Assigned to Me.
- Managed by Me.
- Transfer Task dialog.
- Shared query read-only mode.
- Authorized query interaction.
- Transfer history presentation.
- Employee deletion successor selection.
- Role modification.
- Dashboard layout.
- Responsive behavior.
- Loading states.
- Error states.
- Empty states.
- Accessibility.

Execute actual tests.

Record test commands, exit status, passed tests, failed tests and unexecuted tests.

Do not fabricate successful verification.

---

# PART H — EXECUTION PLAN

## 31. Implementation Batches

Execute CR-002 using four coordinated batches.

### BATCH CR002-01 — Requirements and Documentation Reconciliation

- Complete the outstanding impact analysis.
- Review existing approved documents.
- Reconcile all CR-002 conflicts.
- Update functional requirements.
- Update role permission matrices.
- Update workflow specifications.
- Update historical contracts.
- Identify exact affected source files.
- Identify exact affected endpoints.
- Identify required database changes.
- Update development control records.
- Establish implementation acceptance criteria.

The approved business decisions are already provided.

Do not repeatedly request approval for these decisions.

Proceed to the next batch after completing the relevant reconciliation.

### BATCH CR002-02 — Database, Contracts and Backend

- Implement revised assignment authorization.
- Implement revised task visibility.
- Extend Member management functionality.
- Implement shared query reading.
- Preserve participant interaction restrictions.
- Implement Member-to-Member transfer.
- Implement assignment and transfer history.
- Implement management successor selection.
- Reconcile employee role modification.
- Update database constraints and migrations.
- Update shared contracts.
- Update APIs.
- Update notifications.
- Update synchronization.
- Execute backend and database tests.

### BATCH CR002-03 — Frontend and Dashboard

- Update Member navigation.
- Enable Generate Task.
- Enable Managed by Me.
- Update assignment candidate selection.
- Update completion verification.
- Implement Transfer Task dialog.
- Implement Assignment & Transfer History.
- Implement shared Task Queries.
- Update employee deletion interface.
- Update role modification interface.
- Remove Member Recent Activity Feed.
- Update dashboard and workload views.
- Execute frontend and browser tests.

### BATCH CR002-04 — Integration, Regression and Final Verification

- Execute complete affected workflow tests.
- Execute authorization tests.
- Execute concurrency tests.
- Execute migration tests.
- Execute data preservation checks.
- Execute CR-001 regression tests.
- Execute responsive and accessibility verification.
- Complete document reconciliation.
- Complete requirement traceability.
- Update development records.
- Prepare the final implementation report.

---

## 32. Execution Rules

Continue implementation without unnecessarily stopping after individual minor tasks.

Parallelize independent work only where supported and safe.

Coordinate shared contracts, migrations and authorization policies to avoid conflicting changes.

Do not run destructive database operations against existing environments.

Do not introduce new paid services or infrastructure.

Do not weaken existing security or recovery guarantees.

Do not redesign unrelated application modules.

Do not restart previously completed development stages.

If a newly discovered conflict requires a substantive business decision:

- Record the exact conflict.
- Explain why the approved CR-002 decisions do not resolve it.
- Present available options.
- Recommend a resolution.
- Continue all unaffected work.

Do not silently invent new business rules.

Do not treat previously resolved CR-002 conflicts as outstanding blockers.

---

## 33. Final Deliverables

At completion, provide a consolidated CR-002 implementation report containing:

1. Final implemented requirements.
2. Updated documentation paths.
3. Superseded requirements.
4. Resolved conflict entries.
5. Newly discovered conflicts.
6. Modified frontend files.
7. Modified backend files.
8. Updated API endpoints.
9. Updated shared contracts.
10. Database schema changes.
11. Migration files and migration results.
12. Existing data preservation verification.
13. Updated role permission matrix.
14. Updated task visibility matrix.
15. Updated workflow specifications.
16. Notification changes.
17. Synchronization changes.
18. Test commands and actual results.
19. Security verification results.
20. CR-001 regression results.
21. Screenshots of affected frontend pages.
22. Remaining limitations and blockers.
23. Updated development status.
24. Final requirement traceability summary.

Clearly distinguish:

- Implemented and verified.
- Implemented but not fully verified.
- Blocked.
- Not implemented.

Do not claim CR-002 completion until all required implementation and verification work has been completed or remaining blockers have been explicitly documented.

---

## Final Authorization

The business decisions specified in CR-002 are approved.

Complete the outstanding documentation and implementation crosscheck, reconcile existing conflicts and proceed with the four implementation batches.

Do not stop at another preliminary impact analysis.

The final application must maintain:

Flexible delegation + Clear ownership + Complete traceability + Controlled permissions + Minimal operational friction.

Begin implementation now.