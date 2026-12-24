# Current requirements and source precedence

Updated 08 December 2026 after checking all Tasky folders.

CR-001 v2.0 governs Entity Name, active-only management dashboards, permanent read-only completed history and authorized history after employee deletion. TECH-REC-002 v1.1 and its historical contracts define the selected implementation design. TECH-REC-001 v1.1 and its companions govern unrelated corrections, including initial manager OTP, five-minute split-verification proof, parent-locked reply numbering without a stored counter, and controlled email retry jitter. The owner-approved 11 December 2026 password policy is 8–128 characters, without mandatory composition rules.

The original RTF/DOCX/PNG files remain preserved evidence and are not current where they conflict with these corrections. Required local notification/outbox/revision persistence is atomic; only external post-commit delivery failure is retried without reversing a committed business operation. Current Assigner controls operations; creator identity is historical. Ordinary Under Review edits, deletion, reassignment and recovery remain prohibited. CR-001 authorized completed details expose historical creator information without granting operational authority.

Read [full-folder findings](</Users/mac/Desktop/Tasky/Document Reconciliation/FULL_FOLDER_RECHECK.md>) and the current corrected documents below.

- [Current CR-001 contracts](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>)
- [Corrected API specification](</Users/mac/Desktop/Tasky/API Documentation/v1.1/API_DES_001_REVISED_v1.1.md>)
- [Complete endpoint registry](</Users/mac/Desktop/Tasky/API Documentation/v1.1/ENDPOINT_REGISTRY.json>)
- [Corrected LLD sections](</Users/mac/Desktop/Tasky/Task Document/System Architecture(LLD)/v1.2/CR-001 Reconciled LLD.md>)

## CR-002 approved amendment

The owner approved collaborative assignment, task-based query reading including existing conversations, participant-based query interaction, assignee transfer as amended by CR-003 and retention of management responsibility after role change. CR-002 supersedes conflicting historical assignment and private-query visibility rules. The approved transfer resets the task to Assigned, retains the current assigner and uses no reason or remarks. Deletion of an employee who manages unfinished tasks requires an operator-selected eligible successor. The owner approved any active employee as successor, provided they are neither the deleted employee nor an assignee of an affected task. Pending completion submitters must not become their own reviewer. Existing CR-001 completed-task safeguards remain applicable. See the CR-002 conflict entries and implementation records for status; this paragraph records requirements, not verification.

### Historical workflow and diagram crosswalk

Use the [approved CR-002 amendment](<CR-002 Collaborative Task Management.md>) for the following changes. Earlier diagrams and page specifications remain dated design evidence.

| Historical documents and diagrams in this folder | Current requirement |
|---|---|
| TaskAssignmentWorkFlow.rtf, TaskAssignment.png, Task_Assignment_and_Visibility_Permissions.docx, Roles.png, Pages for roles.png | §§3–5 and 7. Admin assigns to Head/HOD/Member, Head to HOD/Member, HOD and Member to Head/HOD/Member. Self-assignment is excluded. Member scope includes personally assigned and currently managed tasks. |
| Query.rtf, Query reply Work Flow.rtf, Query reply.png | §6. Existing and new conversations follow task read access. Participation and task state govern writes. Notification summaries omit message content. |
| TaskLog.rtf, Dashboard Functionalities.rtf, Admin/HOD/Head/Member page specifications | §§12, 14–15 and 22. Management follows current assigner. Transfer moves personal workload without creating a task. Member has assignment queues and no Recent Activity Feed. |
| Task editing Work flow.rtf, Task Editing.png, Task Completion verification work flow.rtf, Task Completion Verification.png | §§4, 7–9. Current assigner verifies, including Member. Transfer preserves creator and age, resets eligible tasks to Assigned and records both assignment relationships. |
| Employ Management Work Flow.rtf, Employee Deletion and Transfer task.png, Employee Management.png | §§10–11 and 21. An eligible selected successor inherits unfinished management, including pending verification. A role change preserves current management. |
| Notification Workflow.rtf, Exceptional WorkFlow.rtf, Approval Workflow.rtf | §§8, 20 and 23–24. Assignee transfer requires no approval or explanation. Notify the receiver and assigner, recheck destination access and refresh affected views after commit. |
| Task Deletion Work Flow.rtf and Task Deletion.png | §28 and CR-001. Completed tasks remain permanently protected. Employee deletion preserves authorized historical snapshots. |

The [current relationship and history flow](<System Architecture(LLD)/v1.2/Reconciled History Flow.mmd>) records the revised paths.


## Personal dashboard and Organization Tasks · 12 December 2026

All four dashboard roles count an active task once when the signed-in account is its current assigner or current assignee. Transfer moves the assignee's count and successor selection moves management responsibility. An original creator without current responsibility gains no additional access. Member completion figures stay separate. Admin has no personal incoming queue. Pending registrations remain an Admin and Head account queue. Dashboard search and the four controls (Priority, Date Type, From, To) apply to task data. Show assigned-by and eligible assigned-to lists, review, applicable unassigned and registration queues, and queries awaiting a reply. Remove the schedule and activity feed. For Admin, Head and HOD, Task Log → Active Tasks shows Organization Tasks totals for the full authorized filtered list across all pages. Each role retains its existing visibility. Analytics and Workload retain their chart layouts.

Member Task Log omits the Organization Tasks section and aggregate record count. Members retain page navigation, task filters, completed history and personal dashboard metrics.

## 12 December 2026 — Management workload and active Task Log

Admin sees active workload for all active Head, HOD and Member accounts. Head and HOD see themselves and active employees eligible under CR-002 §3. Members see only themselves. Workload counts assigned unfinished tasks regardless of assigner. Head sees active HOD tasks and HODs see active Head and peer HOD tasks in Task Log, alongside existing access. Shared query reading follows task access under §6. Personal Overview and Analytics, historical access, unassigned visibility and mutation rights remain unchanged.

## AUTH-004 — Owner decision of 12 December 2026

Admin, HOD (Head), HOD and Member have equal eligibility to link their own Google identity under My Profile → Account Security → Sign-in Methods. This supersedes any role-only exclusion for protected accounts. No role can link another person's identity. Preserve the local password and allow either login method on the same account. Keep identity, permissions, role, protected status, registration history, tasks and all unrelated protected-account restrictions. Never provision a second Admin or Head, promote an applicant or bypass approval. Unlinking is outside scope.

Require explicit intent, successful local credential verification, a verified Google identity and explicit confirmation. Email equality alone grants no access. Bind to the authenticated account and session, enforce identity uniqueness, reject replay and apply the same security journal guarantees for every role. Preserve existing session scope. The exact proof, continuation, session and notification contracts remain pending.

## AUTH-004 — 12 December 2026 · Approved amendment

Admin, HOD (Head), HOD and Member may link their own verified Google identity from My Profile → Account Security → Sign-in Methods. Preserve password login, account identity, approval, protections, history and tasks. No delegated linking, automatic email-based linking, unlinking or access elevation.


## Profile password change — 12 December 2026

Owner amendment applies to the original app only. All four employee roles with a local credential verify a six-digit account email OTP before choosing and confirming a new password. No current password prompt. Reuse the existing password recovery challenge infrastructure with a distinct profile scope bound to account, session, email, account version and credential timestamp. Consume the five-minute proof once. Preserve session revocation, journal, password screening, security notifications and email. This makes access to the signed-in session and mailbox sufficient for password change. Google linking, other reauthentication and isolated demo rules remain unchanged.

## CR-003 · Assignee transfer authority · 15 December 2026

Only the current active assignee can transfer an Assigned, In Progress or Reopened task. Exclude self, current assigner, Admin and inactive or deleted accounts.

| Sender | Eligible destinations |
|---|---|
| Admin | None |
| HOD (Head) | HOD, Member |
| HOD | Head, another HOD, Member |
| Member | Another Member |

Open Task Detail → Transfer Task → search employees → select employee → Continue → confirm. Each immediate transfer resets status to Assigned. Repeated transfers are allowed. No explanation or approval is required. The current assigner still verifies completion. Previous assignees retain only independent access. Task creation and manager reassignment permissions are unchanged.

[Approved scope and workflow](<CR-003 Transfer Authority.md>)

## CR-004 · Temporary employee chat · 17 December 2026

[Owner requirements](<CR-004 Internal Employee Chat.md>) §§1–37 govern Chat. All approved active roles can message another active employee. Only participants see their own exchange. Search by name or role, select, send plain text of 1–2,000 Unicode code points, then display sent or read. No task-derived access, self chat, archive, manual deletion, email or uploads. Each message expires independently after 24 hours. The owner approved immediate bilateral purge after employee deletion. Role changes preserve the employee ID and messages.

| Sender | Admin | Head | HOD | Member |
|---|---|---|---|---|
| Admin | Self excluded | Yes | Yes | Yes |
| Head | Yes | Self excluded | Yes | Yes |
| HOD | Yes | Yes | Other HOD | Yes |
| Member | Yes | Yes | Yes | Other Member |

Notification registry addition CHAT_UNREAD is a derived recipient-only presentation event. One sender row groups unread live messages. The notice contains the employee name and count. Opening it selects the peer and rechecks eligibility and lifetime. Read or expired items disappear. The business notification enum, mark-all and clear operations apply only to business events.


## CR-005 · Personal task reminders · 18 December 2026

The owner-approved source is [CR-005](<CR-005 Personal Task Reminders.md>). Assignment and viewing rights are unchanged.

| Active role | Own current assignment | Managed, visible or previous assignment only |
| --- | --- | --- |
| Admin | No | No |
| HOD (Head) | Yes | No |
| HOD | Yes | No |
| Member | Yes | No |

Only Assigned, In Progress and Reopened qualify. My Tasks and Task Details use one dialog. Setting a reminder never opens the task. One pending reminder per employee and task can be changed or cancelled. Retain through metadata edits and eligible role changes. End it on submission, closure, reassignment, transfer, unassignment, completion, deletion or lost eligibility. Returning to the task requires a fresh reminder. Trigger once to the owner in the existing bell, latest five and Notifications page. No email, shared history, dashboard, task schedule or chat changes.

## CR-006 v1.1
[Task deadlines](<CR-006 Task Deadlines.md>) are optional and separate from CR-005. Only current assigners may change them. Transfers always retain them.
