# CR-003 — Extension of Task Transfer Authority

## 1. Owner decision

Extend the existing CR-002 task transfer functionality to HOD and HOD (Head).

Previously, only Members were permitted to transfer tasks currently assigned to them to other Members.

The updated transfer permission matrix is:

- Admin: No task transfer authority as an assignee.
- HOD (Head): May transfer personally assigned tasks to eligible HODs and Members.
- HOD: May transfer personally assigned tasks to eligible HOD (Head), other HODs and Members.
- Member: May transfer personally assigned tasks to other eligible Members only.

Self-transfer is prohibited. Transfer to Admin is prohibited.

Do not modify the existing task generation or assigner-based reassignment permission matrix.

## 2. Transfer eligibility

Only the current assignee of a task may initiate a transfer.

Organizational visibility, management authority or administrative privileges alone must not grant transfer authority over another employee's assigned tasks.

The recipient must be an active, eligible employee.

Prevent transfers to the current assigner to avoid self-assignment and self-verification.

Do not apply the original assigner's task generation candidate matrix as an additional transfer restriction. Transfer eligibility must follow the approved transfer-specific matrix.

## 3. Eligible statuses

Allow transfers only for:

- Assigned
- In Progress
- Reopened

Prohibit transfers for:

- Under Review
- Completed
- Unassigned

## 4. Transfer behaviour

Preserve all existing CR-002 transfer behaviour.

- Direct transfer without recipient approval.
- No transfer reason.
- Unlimited repeated eligible transfers.
- Reset task status to Assigned.
- Preserve the existing Task ID.
- Preserve the original creator.
- Preserve the current assigner.
- Preserve the completion verification authority.
- Preserve entity name, title, description, priority and task date.
- Preserve previous completion submissions and rejection instructions.
- Preserve existing query and assignment history.
- Record every transfer in the existing assignment history mechanism.

Previous assignee access must be recalculated according to existing authorization policies. Do not revoke independently authorized organizational or management visibility.

## 5. Frontend changes

Extend the existing Transfer Task functionality to eligible HOD and HOD (Head) accounts.

Reuse the existing transfer dialog and shared components.

Display the Transfer Task action only when the logged-in employee is the current assignee and the task is eligible for transfer.

The recipient dropdown must:

- Display eligible employees according to the transfer-specific permission matrix.
- Display employee name and role.
- Support employee search.
- Exclude the current assignee.
- Exclude the current assigner.
- Exclude Admin.
- Exclude deleted or otherwise ineligible employees.

Do not introduce a transfer reason field or recipient approval workflow.

Maintain the existing white and maroon TaskFlow design system.

## 6. Backend changes

Extend the existing transfer endpoint, authorization policy and candidate selection logic.

Reuse the existing transactional transfer mechanism.

Enforce role eligibility, current-assignee ownership, recipient eligibility, task status and concurrency protections on the backend.

Revalidate all conditions inside the transaction.

Preserve existing optimistic concurrency, idempotency, assignment history, notification and synchronization mechanisms.

Do not introduce duplicate transfer endpoints or separate role-specific transfer implementations.

## 7. Dashboard and synchronization

Ensure that a successful transfer correctly updates:

- My Tasks — Assigned to Me.
- Managed by Me.
- Task Log.
- Dashboard KPI counts.
- Employee workload.
- Recently Assigned to Me.
- Task status distribution.
- Assignment history.
- Query access.
- Existing notification destinations.

Recalculate visibility for the previous and new assignees.

Organization-wide task counts must not increase or decrease solely because of a transfer. Role-scoped counts must reflect the resulting authorization scope.

Do not change the original task generation date or reset task age.

## 8. Testing

Execute actual live browser and backend integration tests covering every permitted and prohibited transfer combination.

Verify:

- HOD to HOD.
- HOD to HOD (Head).
- HOD to Member.
- HOD (Head) to HOD.
- HOD (Head) to Member.
- Member to Member.
- Prohibited Member to HOD or Head.
- Prohibited transfer to Admin.
- Prohibited self-transfer.
- Prohibited transfer to current assigner.
- Transfer by a non-assignee.
- Every eligible and prohibited task status.
- Repeated transfers across different roles.
- Concurrent transfer attempts.
- Stale task versions.
- Recipient deletion or role change during transfer.
- Previous assignee visibility.
- Existing query access and history.
- Dashboard and workload synchronization.
- Completion verification by the unchanged current assigner.

Perform regression testing of all existing CR-001 and CR-002 functionality.

## 9. Documentation and execution

Update the existing requirements, role permission matrix, workflows, HLD, LLD, API contracts, decision records, requirements traceability and test registers.

Reuse existing database structures wherever possible.

Do not reset, reseed or delete existing application data.

Implement the approved changes and execute tests rather than stopping after documentation updates.

Record actual implementation results, test evidence and unresolved blockers.

Do not introduce unrelated functionality or modify existing business rules beyond this transfer authority extension.
