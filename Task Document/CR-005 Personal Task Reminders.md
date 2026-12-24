# CR-005 — Personal Task Reminder System

## 1. Owner-approved change request

Implement a Personal Task Reminder System in TaskFlow.

The purpose of this feature is to allow employees to schedule private reminders for tasks currently assigned to them.

At the selected date and time, the employee shall receive an in-app notification through the existing TaskFlow notification system.

This feature is strictly a personal productivity mechanism.

It is not a task deadline, task scheduling system, assigner-controlled reminder, recurring notification system or employee performance monitoring mechanism.

Implement CR-005 while preserving all existing approved requirements, including CR-001, CR-002, CR-003, CR-004 and AUTH-004.

## 2. Existing architecture review

Before implementation, inspect the existing repository and authoritative project documentation.

Review:

- Task lifecycle and status transitions.
- Current assignee authorization policies.
- Task transfer and reassignment mechanisms.
- Assignment relationship identifiers.
- Employee deletion and role modification workflows.
- Task Details components.
- My Tasks components.
- Existing notification system.
- Notification event registry.
- Background worker architecture.
- PostgreSQL and Prisma schema.
- Transaction and concurrency mechanisms.
- Idempotency mechanisms.
- Frontend synchronization.
- Existing backup and recovery contracts.

Reuse existing components and infrastructure wherever possible.

Do not restart development, recreate existing modules or introduce unnecessary architecture changes.

## 3. Approved functional requirements

Implement:

- Personal task reminder creation.
- Predefined reminder time intervals.
- Custom reminder date and time.
- One active reminder per employee per task.
- One-time reminders.
- Editing a pending reminder.
- Cancelling a pending reminder.
- Displaying scheduled reminder information.
- My Tasks reminder quick action.
- Task Details reminder management.
- Automatic server-side reminder execution.
- In-app reminder notifications.
- Notification redirection to the associated task.
- Automatic cancellation when eligibility is lost.
- Recovery of missed reminders following temporary server downtime.

## 4. Explicitly excluded functionality

Do not implement:

- Admin reminder creation.
- Reminders for other employees.
- Assigner-controlled reminders.
- Reminders for tasks merely visible to an employee.
- Reminders for tasks managed by an employee but assigned to someone else.
- Multiple simultaneously active reminders for the same employee and task.
- Recurring reminders.
- Snooze functionality.
- Email reminders.
- SMS reminders.
- WhatsApp reminders.
- Browser push notifications.
- Separate reminder sidebar page.
- Calendar integration.
- Task deadlines.
- Overdue task classifications.
- Reminder-based task priority changes.
- Reminder analytics.
- Administrative reminder monitoring.
- Custom reminder message fields.
- AI-generated reminders.

Do not introduce unapproved functionality.

## 5. Role eligibility

The following roles may use personal task reminders:

- HOD (Head).
- HOD.
- Member.

Admin shall not have personal reminder functionality.

An employee may create a reminder only for a task where they are the current assignee.

Task visibility alone must not grant reminder creation authority.

Task management authority alone must not grant reminder creation authority.

Pending applicants, rejected applicants, deleted employees and unauthenticated users must not access reminder functionality.

Enforce these restrictions on the backend.

## 6. Reminder privacy

Personal reminders shall be visible only to their owner.

Admin, HOD (Head), HODs, task creators, current assigners and other employees must not access another employee's personal reminders merely because they can access the associated task.

Do not expose reminder information through:

- Other employees' task details.
- Managed by Me.
- Organization-wide Task Log responses.
- Employee Management.
- Dashboard analytics.
- Workload information.
- Task history.
- Administrative notification views.

Only the reminder owner may retrieve, create, edit or cancel their reminder.

Automatic system cancellation is permitted when eligibility is lost.

Do not notify the task assigner when an employee creates, edits, cancels or receives a personal reminder.

## 7. Eligible task statuses

Allow reminder creation and editing only for:

- Assigned.
- In Progress.
- Reopened.

Prohibit reminder creation and editing for:

- Under Review.
- Completed.
- Unassigned.
- Deleted tasks.

When a task enters Under Review, automatically cancel its pending reminder.

When a task is subsequently rejected and enters Reopened, do not restore the previous cancelled reminder.

The current assignee may create a new reminder.

Reminder operations must not change task status.

Creating a reminder from the My Tasks quick action must not implicitly open the task or trigger an Assigned-to-In Progress or Reopened-to-In Progress transition.

Preserve the existing deliberate task-opening lifecycle rules.

## 8. Reminder scheduling options

Provide the following predefined options:

- In 15 minutes.
- In 30 minutes.
- In 1 hour.
- In 3 hours.
- Tomorrow at 9:00 AM IST.
- Custom date and time.

For custom scheduling, both date and time are mandatory.

Relative time intervals must be calculated using server-authoritative time.

Tomorrow must be calculated using the existing Asia/Kolkata timezone policy.

Store the resulting reminder timestamp in UTC.

Display reminder dates and times using the existing TaskFlow date and timezone conventions.

Reject past or invalid scheduling timestamps.

Do not trust client-side timestamps as the authoritative current time.

Do not introduce an arbitrary maximum future scheduling period without owner approval.

## 9. Single active reminder rule

An employee may have only one pending reminder for a particular task.

The employee may have pending reminders for multiple different eligible tasks.

When a pending reminder already exists:

- Display the scheduled reminder.
- Provide Edit Reminder.
- Provide Cancel Reminder.
- Do not create a second pending reminder.

After a reminder is triggered or cancelled, the employee may create another reminder if the task remains eligible.

Enforce the single pending reminder rule at the database and application levels.

Handle concurrent reminder creation requests safely.

## 10. Reminder creation workflow

When an employee creates a reminder:

1. Authenticate the current session.
2. Validate employee eligibility.
3. Validate that the employee is the current task assignee.
4. Validate the current task status.
5. Validate the scheduling option.
6. Calculate or validate the future scheduled timestamp.
7. Check for an existing pending reminder.
8. Persist the reminder transactionally.
9. Return the confirmed scheduled date and time.
10. Refresh the owner's relevant reminder state.

Do not generate an immediate reminder notification when the reminder is created.

Display a normal frontend success confirmation.

Use retry-safe operations and existing idempotency mechanisms where applicable.

## 11. Reminder editing workflow

Allow the reminder owner to modify the scheduled date and time of an existing pending reminder.

Reuse the same scheduling options and validation rules as reminder creation.

Before editing:

- Authenticate the employee.
- Validate reminder ownership.
- Validate current assignment.
- Validate task status.
- Confirm that the reminder remains pending.
- Validate the new scheduled timestamp.

Update the existing pending reminder rather than creating another pending reminder.

Maintain appropriate concurrency protection.

Do not permit editing triggered or cancelled reminders.

Do not send an in-app notification merely because the reminder was edited.

If the reminder has already triggered concurrently, return the actual current state and refresh the frontend.

## 12. Reminder cancellation workflow

Allow the reminder owner to cancel their pending reminder.

Display an appropriate confirmation dialog consistent with existing TaskFlow components.

Cancellation shall prevent future reminder notification generation.

Cancellation must be idempotent.

Do not send a cancellation notification to the reminder owner, task assigner or other employees.

After cancellation, restore the Set Reminder action if the task remains eligible.

A previously generated notification must not be represented as successfully prevented by a cancellation that occurred after triggering.

## 13. Automatic cancellation rules

Automatically cancel pending reminders when:

- The task enters Under Review.
- The task becomes Completed.
- The task becomes unassigned.
- The task is transferred to another employee.
- The task is reassigned to another employee.
- The reminder owner ceases to be eligible.
- The reminder owner loses their current assignment relationship.

Remove associated reminder records when required by the existing task or employee permanent deletion contracts.

Do not transfer personal reminders to a new assignee.

Do not restore cancelled reminders if the original employee later receives the same task again.

Associate reminder eligibility with the relevant current assignment relationship so that a stale reminder cannot become valid merely because a task returns to a previous assignee.

Integrate automatic cancellation into the existing transactional task workflow coordinator.

Do not rely exclusively on periodic background cleanup for cancellation correctness.

## 14. Task modification and role changes

Retain pending reminders when the following task fields are modified:

- Entity Name.
- Task Title.
- Task Date.
- Description.
- Priority.

These modifications must not change the reminder's scheduled timestamp.

Retain a pending reminder when the employee's role changes between eligible roles, provided the employee remains the current assignee and the task remains eligible.

Do not modify existing employee role-change restrictions.

A reminder must never grant additional task permissions.

## 15. Task Details interface

Add a personal reminder action to the existing Task Details interface.

Display Set Reminder only when:

- The authenticated employee has an eligible role.
- The employee is the current assignee.
- The task has an eligible status.
- No pending reminder exists.

Use the existing Lucide icon system.

Recommended icons:

- BellPlus for Set Reminder.
- BellRing for an existing reminder.
- CalendarClock for scheduled information.
- Pencil for editing.
- BellOff for cancellation.

When a pending reminder exists, display:

- Personal Reminder.
- Scheduled date.
- Scheduled time.
- Private visibility indication.
- Edit Reminder action.
- Cancel Reminder action.

Do not expose reminder information to another authorized task viewer.

Preserve all existing task actions and layout behaviour.

## 16. My Tasks quick action

Add a reminder quick action to My Tasks — Assigned to Me.

For an eligible task without a pending reminder, display a Set Reminder icon.

For an eligible task with a pending reminder, display an active reminder icon and its scheduled time where appropriate.

Clicking the action must open the shared reminder management dialog.

Do not navigate away from My Tasks unnecessarily.

Do not change the task status merely because the reminder dialog was opened.

Do not display reminder quick actions in Managed by Me for tasks assigned to other employees.

Do not display reminder actions for ineligible statuses.

Use existing responsive table and task-list components.

Do not create a separate Reminders page or sidebar navigation item.

## 17. Reminder dialog design

Reuse existing shared dialog, button, date picker, time picker and form components.

The dialog shall contain:

- Set Personal Reminder heading.
- Task ID.
- Entity Name.
- Task Title.
- Private reminder notice.
- Predefined time interval options.
- Custom date and time option.
- Date picker when custom scheduling is selected.
- Time picker when custom scheduling is selected.
- Selected scheduled date and time confirmation.
- Set Reminder or Save Changes button.
- Cancel dialog action.

Display the following explanatory text:

"Only you will receive this reminder."

Display:

"You will be notified through TaskFlow notifications."

Do not introduce a reminder description, notes or custom message field.

Maintain the existing white and maroon TaskFlow design system.

Support existing theme behaviour and responsive layouts.

## 18. Reminder notification

Introduce a personal task reminder notification event within the existing notification architecture.

Proposed logical event name:

PERSONAL_TASK_REMINDER

Reconcile the exact event name with the existing notification registry and naming conventions.

The notification recipient shall be the reminder owner only.

The notification should contain:

- Personal Task Reminder heading.
- A generic reminder message.
- Associated Task ID.
- Entity Name and Task Title where permitted by current authorization and safe notification-preview rules.
- Notification timestamp.
- View Task action.

Example:

Personal Task Reminder

You set a reminder for this task.

SURAT RMC PRIVATE LIMITED

Prepare GST reconciliation report

TASK-000125

View Task

Do not include task descriptions, sensitive remarks or unrelated employee information.

Do not send email notifications.

Do not send browser push notifications.

Do not notify the current assigner or other employees.

## 19. Notification integration

Integrate personal task reminders with:

- Existing notification bell.
- Existing unread notification count.
- Existing latest notification dropdown.
- Existing Notifications page.
- Existing mark-as-read operations.
- Existing notification clearing behaviour.
- Existing notification polling.

Preserve the existing latest-five notification dropdown behaviour.

Reminder notifications shall use the existing in-app notification retention and clearing policy.

Do not introduce a separate notification bell.

Do not introduce a duplicate notification polling mechanism.

Do not combine personal task reminders with CR-004 temporary chat notifications or its 24-hour retention policy.

Each triggered reminder must generate at most one logical notification.

Do not consolidate reminders for different tasks in a manner that loses the individual View Task destination.

## 20. Notification destination

The View Task action must navigate to the existing task details route.

Do not create a duplicate task details page.

Revalidate current task authorization when opening the destination.

If the employee no longer has permission to access the task:

- Do not expose task details.
- Do not restore access.
- Display an appropriate unavailable-destination state.
- Preserve existing safe notification read and clearing behaviour.

If the task has been deleted, handle the unavailable destination safely.

If the task has been transferred or reassigned after notification generation, follow existing notification preview and destination authorization policies.

Do not introduce Snooze or Reschedule actions within the notification.

## 21. Server-side reminder scheduling

Use the existing background worker architecture.

Do not implement reminder scheduling through browser timers.

Reminders must remain scheduled when:

- The employee logs out.
- The browser is closed.
- The browser tab is inactive.
- The employee's device is offline.
- The frontend application is restarted.

Implement a dedicated due-reminder processing operation within the existing worker.

Recommended initial due-reminder polling interval: one second, consistent with the existing worker architecture.

Retrieve pending reminders whose scheduled timestamp is less than or equal to the authoritative current time.

Use bounded batches and appropriate database indexes.

Do not introduce a separate paid scheduling service, Redis, external queue or new worker infrastructure without approval.

## 22. Reminder execution workflow

When a reminder becomes due:

1. Select or claim the pending reminder safely.
2. Revalidate the reminder status.
3. Revalidate the employee's current eligibility.
4. Revalidate the associated task's existence.
5. Revalidate current assignee ownership.
6. Revalidate the assignment relationship.
7. Revalidate the current task status.
8. Confirm that the scheduled time has arrived.
9. Generate the in-app notification.
10. Mark the reminder as triggered.
11. Record the actual trigger timestamp.
12. Update the existing notification synchronization state.

Notification creation and reminder triggering must occur atomically.

If notification creation fails, do not permanently mark the reminder as triggered without its corresponding notification.

If the employee or task is no longer eligible, cancel the reminder without generating a notification.

Ensure retry safety.

## 23. Server downtime and missed reminders

If the API, database or background worker is temporarily unavailable when a reminder becomes due, preserve the pending reminder.

After recovery, process overdue pending reminders.

Before delivering an overdue reminder, revalidate all current eligibility conditions.

If the employee remains eligible and the task remains eligible, generate the reminder notification once.

If the task has been completed, submitted for review, transferred, reassigned, unassigned or deleted, cancel or remove the reminder without notification.

Do not silently discard missed reminders solely because the original scheduled time has passed.

Do not generate duplicate notifications after worker restart.

Do not impose an unapproved maximum lateness threshold.

Record the scheduled time and actual trigger time separately.

Process overdue reminders in bounded batches to avoid overloading the system following prolonged downtime.

## 24. Database design

Use the existing main PostgreSQL database and Prisma ORM.

Propose a dedicated PersonalTaskReminder entity or equivalent model consistent with existing naming conventions.

Recommended logical fields:

- id: Internal UUID.
- task_id: Associated task identifier.
- employee_id: Reminder owner identifier.
- assignment_relationship_id: Relevant assignment relationship identifier.
- remind_at: Scheduled UTC timestamp.
- status: Pending, Triggered or Cancelled.
- created_at: Creation timestamp.
- updated_at: Latest modification timestamp.
- triggered_at: Nullable actual trigger timestamp.
- cancelled_at: Nullable cancellation timestamp.
- version: Optimistic concurrency version where required.

Use existing UUID generation conventions.

Enforce:

- Valid task association.
- Valid employee association.
- Valid assignment relationship.
- One pending reminder per employee and task.
- Consistent status and timestamp combinations.
- Efficient due-reminder retrieval.

Use a PostgreSQL partial unique index or an equivalent concurrency-safe constraint for the single pending reminder rule.

Use an appropriate index for pending reminders ordered by scheduled timestamp.

Add a unique notification association or equivalent deduplication mechanism to prevent multiple notifications for the same reminder execution.

Do not introduce unnecessary permanent reminder history.

Triggered and cancelled record retention must be reconciled with existing notification, idempotency and recovery requirements.

Do not invent a permanent retention period without approval.

## 25. Transaction and concurrency requirements

Reuse existing transaction, locking, optimistic concurrency and idempotency mechanisms.

Protect against:

- Concurrent reminder creation.
- Concurrent reminder editing.
- Concurrent reminder cancellation.
- Multiple workers processing the same reminder.
- Reminder triggering while the task is transferred.
- Reminder triggering while the task is reassigned.
- Reminder triggering while the task enters Under Review.
- Reminder triggering while the employee is deleted.
- Reminder triggering while the task is deleted.
- Reminder triggering while eligibility changes.
- Retried requests following network failures.

Define a consistent locking order compatible with the existing task workflow coordinator.

If cancellation or an eligibility-changing operation commits before reminder execution, no reminder notification may be generated.

If reminder execution commits first, preserve the actual generated notification and apply existing notification destination safety rules.

Do not claim that a previously generated notification was prevented retroactively.

Avoid duplicate notifications and stale reminder resurrection.

## 26. API design

Implement a dedicated Personal Reminder module or an equivalent feature module within the existing NestJS modular monolith.

Provide the minimum operations required for:

- Retrieving the authenticated employee's reminder for an eligible task.
- Creating a reminder.
- Updating a pending reminder.
- Cancelling a pending reminder.

Integrate owner-scoped reminder summaries into existing My Tasks and Task Details responses where appropriate.

Avoid N+1 requests when displaying reminder quick actions for multiple tasks.

Exact API paths must follow existing conventions.

Do not expose administrative reminder listing endpoints.

Do not expose another employee's reminder records.

Do not expose reminder creation endpoints that accept arbitrary employee ownership identifiers.

Derive the reminder owner from the authenticated session.

Update OpenAPI and the existing API contract register.

Reconcile the actual API operation inventory.

## 27. Security requirements

Apply existing TaskFlow security standards.

Enforce:

- Server-side session authentication.
- CSRF protection.
- Participant and current-assignee authorization.
- Reminder ownership validation.
- Request schema validation.
- Scheduling timestamp validation.
- Rate limiting.
- Optimistic concurrency where required.
- Idempotency where required.
- Account-scoped response isolation.
- No-store policies for personal reminder responses.

Protect against IDOR, unauthorized reminder retrieval, manipulated task identifiers, manipulated owner identifiers, duplicate creation and unauthorized notification access.

Do not expose private reminder scheduling information through shared task caches or organization-wide revision payloads.

Do not grant additional permissions through reminder operations.

Preserve existing security logging without introducing unnecessary personal reminder monitoring.

## 28. Frontend synchronization

Reuse the existing TanStack Query architecture.

Refresh relevant owner-scoped reminder state after:

- Reminder creation.
- Reminder editing.
- Reminder cancellation.
- Reminder triggering.
- Task transfer.
- Task reassignment.
- Task status changes.
- Employee eligibility changes.
- Session changes.

Integrate with existing change-aware synchronization.

Reuse existing notification polling.

Do not introduce an independent continuous reminder polling loop for every task row.

Prevent stale responses from restoring cancelled or triggered reminders.

Clear personal reminder caches when the employee logs out, switches accounts or loses session eligibility.

Preserve existing account-scoped cache isolation.

Do not persist private reminder information in shared or persistent browser storage.

## 29. Backup and recovery

Personal task reminders are part of the main application database and shall follow the existing TaskFlow backup and recovery architecture.

Do not apply CR-004 temporary chat backup exclusions to personal task reminders.

Preserve existing main database backup retention, RPO and RTO requirements.

Reconcile reminder execution with existing recovery and notification deduplication contracts.

Ensure that a restored database does not blindly resurrect reminders that were cancelled, triggered or made ineligible after the restored recovery point.

Review the existing independent recovery journal and recovery reconciliation mechanisms.

If preventing duplicate notifications or resurrected reminders after point-in-time restoration requires an additional durable recovery contract, document the exact gap and obtain approval for substantive architecture changes.

Do not claim exactly-once delivery across disaster recovery without verified supporting evidence.

## 30. Error handling and exceptional states

Provide appropriate frontend states for:

- Reminder creation in progress.
- Reminder editing in progress.
- Reminder cancellation in progress.
- Invalid date.
- Invalid time.
- Past scheduling timestamp.
- Existing pending reminder conflict.
- Reminder already triggered.
- Reminder already cancelled.
- Task no longer eligible.
- Task no longer assigned to the employee.
- Task deleted.
- Session expired.
- Network failure.
- Server failure.

Use existing shared error handling and confirmation components.

Do not expose database errors, stack traces or internal exceptions.

Refresh actual server state following concurrency conflicts.

## 31. Accessibility and responsive design

Maintain existing WCAG 2.2 AA requirements.

Ensure:

- Keyboard-accessible reminder actions.
- Accessible icon labels.
- Accessible date and time controls.
- Visible focus indicators.
- Sufficient contrast.
- Appropriate dialog focus management.
- Accessible validation errors.
- Responsive My Tasks quick actions.
- Responsive reminder dialogs.
- Mobile-compatible date and time selection.

Do not rely on color alone to distinguish active reminders.

Maintain the existing white and maroon design system.

## 32. Functional testing

Perform actual live browser tests using isolated authenticated contexts for Admin, HOD (Head), HOD and Member.

Verify:

- HOD (Head) reminder creation.
- HOD reminder creation.
- Member reminder creation.
- Admin reminder restriction.
- Task Details reminder action.
- My Tasks reminder quick action.
- Every predefined scheduling option.
- Custom date and time scheduling.
- Future timestamp validation.
- Past timestamp rejection.
- Missing date rejection.
- Missing time rejection.
- Single active reminder enforcement.
- Multiple reminders across different tasks.
- Reminder editing.
- Reminder cancellation.
- Reminder creation after triggering.
- Reminder creation after cancellation.
- Notification generation.
- Notification unread count.
- Notification dropdown display.
- Notifications page display.
- View Task redirection.
- Existing notification read and clearing behaviour.

Verify that creating a reminder through My Tasks does not change task status.

Verify that excluded features are not exposed.

## 33. Task lifecycle and authorization testing

Test reminder eligibility for every task status.

Verify:

- Assigned tasks.
- In Progress tasks.
- Reopened tasks.
- Under Review restrictions.
- Completed restrictions.
- Unassigned restrictions.
- Deleted task restrictions.

Verify automatic cancellation after:

- Completion submission.
- Task acceptance.
- Task transfer.
- Task reassignment.
- Task becoming unassigned.
- Task deletion.
- Employee deletion.

Verify that a reopened task does not restore its previous cancelled reminder.

Verify that a task transferred away and subsequently returned to the same employee does not restore its previous reminder.

Verify reminder retention after permitted task modifications.

Verify eligible role changes.

Verify that Admin, assigners and other authorized task viewers cannot retrieve another employee's reminders.

Test direct API authorization bypass attempts.

## 34. Scheduling and concurrency testing

Use controlled time in isolated test environments.

Verify:

- Reminder does not trigger before its scheduled time.
- Reminder triggers after becoming due.
- Correct relative scheduling calculations.
- Tomorrow scheduling in Asia/Kolkata.
- UTC conversion.
- Date rollover.
- Month rollover.
- Year rollover.
- Worker restart.
- API restart.
- Employee logout.
- Browser closure.
- Temporary database failure.
- Missed reminder delivery after recovery.
- Missed reminder cancellation when eligibility is lost.
- Multiple concurrent worker instances.
- Concurrent reminder creation.
- Concurrent reminder editing.
- Concurrent reminder cancellation.
- Reminder triggering during task transfer.
- Reminder triggering during task reassignment.
- Reminder triggering during completion submission.
- Reminder triggering during task or employee deletion.
- Notification transaction rollback.
- Retry safety.
- Duplicate notification prevention.

Do not modify the production system clock.

Do not use production employee data for destructive tests.

## 35. Performance testing

Validate against existing capacity requirements:

- 500 registered employees.
- 100 peak concurrent users.

Test:

- Concurrent reminder creation.
- Concurrent reminder modification.
- Large numbers of pending reminders.
- Simultaneous due reminders.
- Overdue reminder backlog after downtime.
- Due-reminder query efficiency.
- Worker resource consumption.
- Notification generation throughput.
- Existing notification polling.
- My Tasks response performance.
- Task Details response performance.

Measure scheduling delay from the selected timestamp to notification persistence and frontend visibility.

Under healthy operation, target notification visibility within the existing five-second notification delivery objective.

Treat this as a measurable performance target, not a guaranteed exact delivery time.

Do not degrade existing task, authentication, dashboard, notification or chat performance.

Tune batch sizes and indexes using measured evidence.

## 36. Regression protection

Preserve all existing functionality, including:

- Authentication.
- Google account linking.
- Registration.
- Protected accounts.
- Employee management.
- Task generation.
- Task reassignment.
- Task transfer.
- Task completion.
- Task verification.
- Task Queries.
- Task Log.
- My Tasks.
- Dashboard analytics.
- Existing notifications.
- CR-001.
- CR-002.
- CR-003.
- CR-004.
- AUTH-004.

Do not introduce task deadlines or overdue classifications.

Do not modify existing task generation fields.

Do not modify the existing task status lifecycle.

Do not modify existing task assignment or transfer permissions.

Do not modify existing chat retention behaviour.

Do not reset, reseed or delete existing application data.

Use non-destructive database migrations.

## 37. Documentation updates

Update existing authoritative documentation and development control records.

Include:

- CR-005 approved requirements.
- Functional requirements.
- Role permission matrix.
- Reminder lifecycle.
- Task lifecycle integration.
- HLD.
- LLD.
- Database design.
- API contracts.
- OpenAPI.
- Notification event registry.
- Background worker contracts.
- Security requirements.
- Concurrency contracts.
- Backup and recovery contracts.
- Requirements traceability.
- Implementation plan.
- Decision log.
- Test register.
- Security register.
- Risk register.
- Blockers.
- Development status.
- Changelog.
- Session handover.

Reuse existing documentation structures.

Do not create unnecessary duplicate documents.

## 38. Implementation execution batches

Execute CR-005 in four implementation batches.

Batch CR005-01 — Requirements and technical reconciliation:

- Reconcile approved requirements.
- Review existing architecture.
- Finalize compatible database design.
- Finalize API contracts.
- Finalize notification contracts.
- Finalize scheduling and cancellation contracts.
- Identify genuine conflicts and blockers.

Batch CR005-02 — Backend and database:

- Implement non-destructive database migrations.
- Implement reminder authorization.
- Implement reminder creation, editing and cancellation.
- Implement task lifecycle cancellation integration.
- Implement background worker processing.
- Implement atomic notification generation.
- Implement concurrency and retry protection.

Batch CR005-03 — Frontend:

- Implement Task Details reminder actions.
- Implement My Tasks quick actions.
- Implement shared reminder dialog.
- Implement scheduled reminder information.
- Implement editing and cancellation.
- Integrate notifications.
- Implement synchronization.
- Implement responsive and accessible states.

Batch CR005-04 — Testing and verification:

- Execute live browser tests.
- Execute backend integration tests.
- Execute authorization tests.
- Execute scheduling tests.
- Execute concurrency tests.
- Execute performance tests.
- Execute relevant recovery tests.
- Execute regression tests.
- Update documentation and implementation evidence.

Continue through approved and technically compatible implementation work without repeatedly requesting approval for already finalized decisions.

If a genuine business conflict, infrastructure limitation or substantive architecture decision arises, record it and continue unaffected work.

Do not stop after documentation or implementation planning.

Implement the feature and execute actual tests.

## 39. Final acceptance criteria

CR-005 is functionally complete when:

- HOD (Head), HOD and Member can create personal reminders for eligible personally assigned tasks.
- Admin cannot create reminders.
- Reminder privacy is enforced.
- Predefined scheduling options work.
- Custom date and time scheduling works.
- Only one pending reminder per employee and task is permitted.
- Reminder editing and cancellation work.
- Task Details reminder management works.
- My Tasks reminder quick actions work.
- Reminder creation does not change task status.
- Automatic cancellation rules work.
- The background worker generates due reminders.
- In-app notifications are delivered only to the reminder owner.
- Notification View Task redirection works safely.
- Missed reminders are processed after recovery if still eligible.
- Duplicate notification prevention works.
- Existing application functionality remains unaffected.
- Required functional, authorization, concurrency and regression tests pass.

Production readiness additionally requires verified hosting support for continuous background processing, performance evidence and applicable recovery verification.

## 40. Final implementation report

Provide:

- Implemented functionalities.
- Files created and modified.
- Database changes.
- Migration results.
- API changes.
- Updated API operation count.
- Notification event changes.
- Background worker changes.
- Authorization controls.
- Automatic cancellation integration.
- Scheduling and recovery behaviour.
- Actual functional test results.
- Actual authorization test results.
- Actual concurrency test results.
- Live browser screenshots for all eligible roles.
- Performance results.
- Regression results.
- Updated documentation.
- Unresolved blockers.
- Remaining infrastructure requirements.

Do not invent implementation evidence.

Do not claim production readiness if required verification remains incomplete.