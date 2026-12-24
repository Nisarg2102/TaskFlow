# CR-006 — Final Approved Amendment
## Deadline Modification Authority and Transfer Behaviour

**Project:** TaskFlow  
**Change Request:** CR-006  
**Version:** 1.1  
**Decision:** Option A — Approved  
**Status:** Authorized for implementation

## 1. Authoritative decision

The client has explicitly approved Option A.

Only the current assigner of a task has authority to add, edit or remove its deadline, subject to existing task lifecycle restrictions.

The current assignee must never receive deadline modification authority through task transfer.

This amendment supersedes all previous conflicting or conditional instructions in CR-006.

Do not request further approval regarding this resolved permission conflict.

## 2. Final business requirements

| Requirement | Final decision |
|---|---|
| Deadline requirement | Optional |
| Deadline format | Date and time |
| Time zone | IST |
| Deadline-day notification | 9:00 AM IST |
| Advance notification | One day before deadline |
| Overdue notification | Once on first overdue day |
| Notify assigner when overdue | Yes |
| Deadline addition | Current assigner only |
| Deadline modification | Current assigner only |
| Deadline removal | Current assigner only |
| Modification history | Latest modification only |
| Completion measurement | Completion submission time |
| Under Review | Suspend assignee deadline alerts |
| Rejection after deadline | Require a new future deadline |
| Transfer | Automatically retain existing deadline |
| Reassignment | Retain existing deadline or set a new deadline |
| Past deadline selection | Prohibited |
| Dashboard indicators | No additional indicators |
| Deadline filters | My Tasks and Task Log |
| Notification channels | In-app only |

## 3. Deadline modification authorization

Implement a centralized backend authorization policy for deadline modification.

The actor must be the current assigner of the task.

The following must not independently grant deadline modification authority:

- Admin role.
- HOD (Head) role.
- HOD role.
- Member role.
- Original task creation.
- Current task assignment.
- Historical task assignment.
- Historical task management.
- Task visibility.
- Task transfer permission.

An Admin who is not the current assigner must not receive an independent override.

Preserve existing status-based editing restrictions.

| Task status | Ordinary deadline modification |
|---|---|
| Assigned | Allowed for current assigner |
| In Progress | Allowed for current assigner |
| Reopened | Allowed for current assigner |
| Under Review | Not allowed |
| Completed | Not allowed |

The approved rejection workflow may atomically replace an expired deadline when rejecting a completion submission.

## 4. Final transfer behaviour

During an authorized task transfer, automatically retain the existing deadline.

The transferring employee must not be able to:

- Add a deadline.
- Edit a deadline.
- Remove a deadline.
- Extend a deadline.
- Shorten a deadline.
- Replace an expired deadline.

These restrictions apply to every role permitted to transfer tasks under CR-002 and CR-003.

Preserve the existing transfer permission matrix.

### Case A — Task without deadline

Transfer the task without introducing a deadline.

The task must continue to have no deadline.

### Case B — Task with future deadline

Transfer the task while retaining the exact existing deadline timestamp.

### Case C — Task with overdue deadline

Allow the transfer if otherwise authorized.

Retain the existing overdue deadline.

Do not reject a transfer merely because its existing deadline is in the past.

The prohibition on past deadline selection applies to newly selected deadlines, not existing retained deadlines.

## 5. Transfer data integrity

A transfer must not modify:

- Deadline timestamp.
- Deadline revision.
- Latest deadline modification timestamp.
- Latest deadline modification actor.
- Latest deadline modification action.
- Historical completion deadline snapshots.
- Historical completion timeliness results.

A transfer changes the current assignment relationship, not the deadline itself.

Do not treat transfer as a deadline modification.

Preserve all existing transfer-related task identity, status, history and notification rules.

## 6. Transfer API contract

Do not introduce deadline modification fields into the transfer request contract.

If a shared contract already exposes such fields, ensure the transfer-specific validation rejects them.

Reject transfer requests attempting to:

- Set a new deadline timestamp.
- Set the deadline to null.
- Remove an existing deadline.
- Replace the existing deadline.
- Modify deadline revision or modification metadata.

Do not silently ignore unauthorized deadline modification attempts.

Use the existing API validation and error response conventions.

A rejected transfer request must not partially transfer the task or modify its deadline.

Enforce this restriction at the backend and transaction layers, not merely through frontend controls.

## 7. Transfer dialog UI

Extend the existing Transfer Task dialog with read-only deadline information.

For a task with a deadline, display:

Current Deadline  
25 December 2026, 5:00 PM IST

Supporting information:

The existing deadline will remain unchanged after transfer.

For a task without a deadline, display:

Current Deadline  
No deadline

Do not display:

- Set new deadline option.
- Edit deadline button.
- Remove deadline button.
- Deadline date picker.
- Deadline time picker.
- Deadline extension controls.

Preserve the existing employee selection, transfer confirmation and cancellation behaviour.

Use the existing white and maroon TaskFlow design system.

## 8. Deadline notifications after transfer

After a successful transfer:

- Invalidate pending assignee deadline alerts for the previous assignment relationship.
- Re-evaluate applicable deadline alerts for the new current assignee.
- Preserve the existing deadline revision.
- Preserve previously delivered notifications according to existing retention rules.
- Do not send new deadline alerts to the previous assignee.
- Do not reset the unchanged current assigner's notification delivery state.

Apply the previously documented notification scheduling and deduplication rules.

For an overdue task, apply the proposed CR-006 recipient-change behaviour, subject to the remaining notification edge-case reconciliation.

Do not duplicate notifications simply because the assignment relationship changed.

All notification changes must remain consistent with the successful transfer transaction.

## 9. Final reassignment behaviour

Reassignment remains a current-assigner operation under existing authorization rules.

The authorized current assigner must have two options:

1. Keep existing deadline — default.
2. Set a new deadline.

### Existing task with deadline

The current assigner may retain the existing deadline or replace it with a valid future deadline.

### Existing task without deadline

The current assigner may retain the absence of a deadline or add a valid future deadline.

### Existing overdue task

The current assigner may retain the overdue deadline or replace it with a valid future deadline.

Do not automatically extend or remove deadlines.

Deadline removal remains available through the ordinary authorized deadline modification workflow.

## 10. Reassignment transaction

When the current assigner chooses to retain the existing deadline:

- Preserve deadline timestamp.
- Preserve deadline revision.
- Preserve latest deadline modification information.
- Reconcile notification recipients.

When the current assigner sets a genuinely new deadline:

- Validate the new deadline against authoritative server time.
- Update the deadline timestamp.
- Increment the deadline revision.
- Update latest modification information.
- Invalidate obsolete pending deadline alerts.
- Schedule applicable notifications for the new deadline.
- Preserve historical completion evidence.

Perform the reassignment and deadline replacement atomically.

If either operation fails, roll back the entire transaction.

Do not change existing reassignment eligibility, task identity, history or status transition rules.

## 11. Reassignment dialog UI

Display the existing deadline.

Provide:

- Keep existing deadline.
- Set a new deadline.

Keep existing deadline must be selected by default.

When Set a new deadline is selected, display:

- Deadline Date.
- Deadline Time.
- IST indication.
- Existing validation messages.

Both date and time must be required when replacing or adding a deadline.

Do not expose these controls to unauthorized users.

## 12. Management ownership changes

When the current assigner changes through an existing approved employee deletion or management ownership transfer workflow:

- Preserve the existing deadline.
- Preserve the deadline revision.
- Preserve latest deadline modification information.
- Revoke the previous assigner's deadline modification authority.
- Grant the new current assigner the applicable deadline modification authority.
- Reconcile future notification recipients.

Do not grant deadline modification authority based on historical ownership.

Do not change existing management ownership rules.

## 13. Mandatory security and concurrency tests

Verify the following:

1. Current assignee transfers a task without a deadline.
2. Current assignee transfers a task with a future deadline.
3. Current assignee transfers a task with an overdue deadline.
4. Deadline remains identical after transfer.
5. Deadline revision remains identical after transfer.
6. Latest deadline modification information remains unchanged after transfer.
7. Transfer request containing a new deadline is rejected.
8. Transfer request attempting deadline removal is rejected.
9. Unauthorized deadline modification cannot occur through generic task update endpoints.
10. Transfer dialog contains no deadline editing controls.
11. Current assigner reassigns a task while retaining its deadline.
12. Current assigner reassigns a task with a new future deadline.
13. Current assigner adds a deadline during reassignment.
14. Past replacement deadline is rejected.
15. Unauthorized reassignment is rejected.
16. Reassignment failure rolls back deadline modification.
17. Deadline modification failure rolls back reassignment.
18. Previous assignee stops receiving future deadline alerts.
19. New assignee receives applicable deadline alerts.
20. Transfer does not create a new deadline revision.
21. Concurrent transfer and deadline modification preserve the latest valid committed deadline.
22. Concurrent reassignment and deadline notification processing do not generate stale or duplicate alerts.
23. Management ownership changes revoke previous assigner modification authority.
24. Completed task immutability remains intact.
25. CR-005 personal reminders remain independent.

Execute applicable tests through the actual application, API and isolated database.

Test all relevant roles using separate browser sessions.

Do not mark unexecuted tests as passed.

## 14. Original prompt reconciliation

Update the previously supplied CR-006 implementation directive.

Specifically reconcile:

- Section 3 — Approved business requirements.
- Section 9 — Role-based authorization.
- Section 17 — Transfer behaviour.
- Section 18 — Reassignment behaviour.
- Section 21 — Recipient changes.
- Section 25 — API contract changes.
- Section 28 — Concurrency and transaction integrity.
- Section 31 — Transfer and reassignment UI.
- Section 36 — Security requirements.
- Section 39 — Required testing.
- Section 44 — Final acceptance criteria.

Remove every conditional instruction suggesting that the transferring assignee might receive deadline modification authority.

Remove the previously unresolved Option A versus Option B permission conflict.

Record Option A as explicitly approved.

Preserve every unrelated approved requirement from the original CR-006 directive.

## 15. Documentation updates

Update the authoritative CR-006 documentation to version 1.1.

Reconcile the existing:

- Requirements Matrix.
- Decision Log.
- Conflict Register.
- API Contract Register.
- Database Schema Register.
- Implementation Plan.
- Test Register.
- Security Register.
- Development Status.
- Changelog.
- Session Handover.

Mark the transfer-related deadline permission conflict as RESOLVED.

Record the resolution:

Only the current assigner can modify deadlines. Task transfers automatically retain the existing deadline. Reassignment permits the current assigner to retain or replace the deadline.

Do not create duplicate authoritative documents.

## 16. Implementation authorization

Proceed with the previously approved four implementation batches:

- CR006-01 — Requirements and contract reconciliation.
- CR006-02 — Database and backend.
- CR006-03 — Frontend implementation.
- CR006-04 — Integration and verification.

Do not restart completed work.

Do not request further confirmation regarding Option A.

Do not modify unrelated business requirements.

Do not reset or reseed existing databases.

Do not deploy to the client's production hosting environment.

Continue all unaffected approved work.

Report any remaining substantive conflicts, infrastructure limitations or unapproved business interpretations separately.

This amendment takes precedence over all earlier conflicting CR-006 instructions.
## Consolidated directive and implementation trace

The following integrates the owner-supplied v1.0 directive with v1.1. Option A is final throughout §§3, 9, 17, 18, 21, 25, 28, 31, 36, 39 and 44. All other v1.0 requirements remain in force. The earlier exclusion of deadlines in CR-005 §36 still applies to the reminder system itself.

| Original sections | Current requirement and implementation | Evidence location |
|---|---|---|
| 1–8, 29 | Optional IST date and time for every authorized creator. Omission or null leaves no deadline. Independent of Task Date, age and priority. No dashboard or scoring changes. GenerateTaskForm → createTaskRequestSchema → TasksService → app.tasks. | tests/e2e/deadline-checks.ts and tests/e2e/creation-banner.ts |
| 9–12, 26, 30, 36 | Only current assigner edits Assigned, In Progress or Reopened. Retain only latest ADDED, UPDATED or REMOVED and actor identity. Task lock and expected version precede deadlineChange. TaskDetailView uses existing edit capability. Server and database reject newly selected nonfuture instants. | apps/api/test/deadline.spec.ts and six browser sessions |
| 13–16, 32 | capture_deadline stores immutable evidence at server submission. Earlier or equal is ON_TIME, later LATE, missing NOT_APPLICABLE. Under Review pauses assignee work. On rejection retain future or absent deadline. Expired requires replacement with instructions in same transaction. Acceptance cancels alerts and retains accepted evidence. | CompletionsService, TaskDetailView and tests/e2e/deadline-checks.ts |
| 17–18, 21, 28, 31 | Transfer retains even overdue values with strict validation in controller and transaction. Reassign permits current assigner to retain or replace. Previous ownership grants no rights. Current parties determine future delivery. | task-transfer.service.ts, tasks.service.ts, schedule_deadline, tests/e2e/deadline-checks.ts |
| 19–22, 27, 35 | TaskDeadlines polls every second, up to 20 due rows per transaction. In-app TASK_MANAGEMENT with TASK destination. Advance at T−24h and day at 09:00 Asia/Kolkata to current assignee. First cycle strictly after T to both, assigner alone when unassigned. Pending late submission permits only outstanding assigner alert. No catch-up before assignment or after expiry for obsolete reminders. A genuine change generates a fresh cycle. | apps/worker/src/jobs/task-deadlines.ts, notifications.service.ts and tests/database/postgres.test.ts |
| 23–25, 33–34 | Active NONE, HAS, TODAY, UPCOMING, OVERDUE. Last three apply only to actionable work. History NONE, ON_TIME, LATE uses accepted snapshot. No dashboard indicators or new task status. Same visibility, pagination, cursor digest, cache scopes and role permissions. | tasks.repository.ts, tasks.api.ts, task-log-view.tsx, my-tasks-view.tsx and shared schemas |
| 37–45 | Local Testcontainers and browser fixtures only. Retain 30-day backups, one-hour RPO, four-hour RTO, chat exclusions and independent deletion reconciliation. Pause restored dispatch until assignment, revision and delivery reconciliation. No production release based on local evidence. | tests/database/cr002-upgrade.test.ts, tests/database/restore-point.sh and docs/development/TEST_REGISTER.md |

### Delivery and recovery

app.deadline_jobs holds pending work only. Deadlines use UTC instants at millisecond precision. Due-day and advance cannot coincide in IST since T−24h always falls on the previous calendar date. Past slots are skipped. Status and recipient changes replace pending work transactionally. Reusing a cycle UUID across transfers lets notification_event_receipts enforce uniqueness by revision, event and recipient even after a user clears a notification. Reassignment and employee deletion keep the same revision unless the deadline changes. Notification previews for inaccessible tasks omit task information.

Before starting any restored worker set DEADLINE_RECOVERY_PAUSED=1 and REMINDER_RECOVERY_PAUSED=1. Reconcile deletions, current relationships, accepted submissions and latest deadline cycles against independent evidence. Restore missing delivery receipts, rebuild eligible pending jobs and verify pending owners before resuming. A point-in-time snapshot alone cannot establish post-snapshot edits or deliveries. Stage 16 needs an independent record of committed current deadline cycles and receipt keys plus a monitored restore drill. No new provider has been selected.
