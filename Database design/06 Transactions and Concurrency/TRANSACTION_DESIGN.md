# TRANSACTION AND CONCURRENCY DESIGN

## Document Information

| Parameter | Details |
|---|---|
| Document ID | DB-DES-006 |
| Document Name | Transaction and Concurrency Design |
| Version | 1.0 |
| Development Stage | 13.6 |
| Document Status | Approved Design |
| Database | PostgreSQL 18.x |
| ORM | Prisma |
| Backend | NestJS |
| Architecture | Modular Monolith |
| Total Database Tables | 25 |
| Previous Stage | Indexing and Query Optimization |
| Next Stage | Database Security and Data Retention |

---

# 1. Introduction

This document defines the transaction management, concurrency control, database locking, race condition prevention, idempotency, transactional notification persistence, email worker coordination and database failure handling architecture of the software.

The software shall maintain correct and consistent business information when multiple employees, application replicas and background workers perform operations simultaneously.

All database mutations shall preserve the approved functional requirements, role-based authorization policies, task lifecycle rules, historical relationships, security requirements and database integrity constraints.

# 2. Objectives

The objectives of this document are:

- Maintain database atomicity.
- Prevent inconsistent business states.
- Prevent race conditions.
- Prevent lost database updates.
- Prevent duplicate task generation.
- Prevent duplicate registration requests.
- Prevent conflicting registration decisions.
- Prevent conflicting completion decisions.
- Prevent invalid employee assignments.
- Prevent unauthorized concurrent mutations.
- Maintain historical assignment relationships.
- Preserve private query confidentiality.
- Ensure atomic employee deletion.
- Ensure atomic task deletion.
- Maintain reliable notification persistence.
- Prevent duplicate logical notification events.
- Support concurrent email workers.
- Prevent stale worker updates.
- Ensure atomic OTP consumption.
- Maintain synchronization revision consistency.
- Handle database deadlocks.
- Handle uncertain transaction outcomes.
- Support multiple application replicas.
- Preserve database integrity during failures.
- Establish transaction and concurrency acceptance criteria.

# 3. Approved Technical Decisions

| Component | Approved Decision |
|---|---|
| Transaction architecture | PostgreSQL ACID transactions |
| Default isolation | READ COMMITTED |
| Consistent multi-query reads | REPEATABLE READ |
| Exceptional isolation | Selective SERIALIZABLE |
| Concurrency architecture | Hybrid optimistic and pessimistic locking |
| Optimistic locking | Integer version fields |
| Pessimistic locking | PostgreSQL row-level locking |
| Lock ordering | Global deterministic ordering |
| Same-type lock ordering | Ascending primary keys |
| Transaction ownership | Centralized workflow coordinator |
| Transaction propagation | Explicit Prisma transaction context |
| Standard transaction timeout | 5 seconds |
| Complex transaction timeout | 30 seconds |
| Maximum transaction attempts | 3 total attempts |
| Idempotency storage | PostgreSQL |
| Idempotency validity | 24 hours |
| Employee deletion | Single atomic local transaction |
| Query numbering | Atomic counters |
| Reply numbering | Atomic counters |
| Readable identifiers | Independent BIGINT sequences |
| Notification persistence | Transactional |
| Email processing | Transactional outbox |
| Worker claiming | FOR UPDATE SKIP LOCKED |
| Worker lease | 60 seconds |
| Lease renewal | Every 20 seconds |
| Worker ownership | Fencing tokens |
| Maximum email attempts | 5 |
| Email retry delays | 5, 15, 45 and 120 seconds |
| OTP consumption | Atomic |
| Failed OTP attempts | Separately committed security updates |
| Synchronization revisions | Atomic BIGINT increments |
| Error handling | Centralized error mapping |
| Acceptance testing | 160 planned scenarios |
| Additional requirements | None |

# 4. Transaction Management Principles

Every critical business mutation shall execute within a controlled database transaction.

A transaction shall include all database operations required to establish a complete and valid business outcome.

The transaction shall not commit partially completed business operations.

The following principles shall apply:

1. Every critical business operation shall have an explicit transaction boundary.
2. Required database mutations shall execute within the same transaction.
3. Authorization shall be revalidated against current database state.
4. Lifecycle conditions shall be revalidated before mutation.
5. Required notifications shall be persisted transactionally.
6. Required email outbox events shall be persisted transactionally.
7. Required synchronization revisions shall be updated transactionally.
8. Applicable idempotency results shall be persisted transactionally.
9. External network operations shall execute outside database transactions.
10. A successful response shall not be returned before successful commit.
11. Database constraints shall remain the final integrity protection.
12. Post-commit delivery failures shall not reverse committed business operations.

# 5. ACID Transaction Properties

## 5.1 Atomicity

All required changes belonging to one business operation shall succeed together or fail together.

For example, task generation shall not succeed if its required assignment relationship or notification cannot be persisted.

## 5.2 Consistency

Every committed transaction shall satisfy:

- Primary key constraints.
- Foreign key constraints.
- Unique constraints.
- Conditional unique constraints.
- Check constraints.
- Approved lifecycle invariants.
- Approved authorization requirements.
- Cross-table consistency requirements.

## 5.3 Isolation

Concurrent transactions shall not create invalid business states.

Isolation shall be achieved through:

- Transaction isolation levels.
- Row-level locking.
- Optimistic version checks.
- Conditional database updates.
- Database uniqueness constraints.
- Transactional business validation.

## 5.4 Durability

Successfully committed database changes shall remain durable according to the configured PostgreSQL infrastructure.

Durability shall additionally depend on the approved replication, backup, recovery and independently durable reconciliation architecture.

A successful local commit alone shall not be interpreted as protection against every infrastructure failure or restoration to an earlier recovery point.

# 6. Standard Transaction Lifecycle

The standard transaction lifecycle shall be:

```text
Receive API Request
        |
Authenticate Request
        |
Validate Request Structure
        |
Begin Database Transaction
        |
Reserve or Resolve Idempotency Key
        |
Acquire Required Database Locks
        |
Revalidate Authentication and Authorization
        |
Revalidate Business State
        |
Validate Expected Versions
        |
Execute Business Mutations
        |
Persist Required Notifications
        |
Persist Required Email Outbox Events
        |
Update Synchronization Revisions
        |
Persist Idempotency Result
        |
Validate Database Constraints
        |
Commit Transaction
        |
Return Successful Response
```

If any required operation fails before commit:

```text
Operation Failure
        |
Rollback Entire Transaction
        |
Classify Failure
        |
Retry Only If Eligible
        |
Otherwise Return Controlled Error
```

# 7. Transaction Ownership Architecture

The application workflow coordinator shall own the transaction boundary for cross-module business operations.

Controllers shall not independently coordinate database transactions.

Repositories shall not independently commit operations belonging to an existing business transaction.

The architecture shall be:

```text
Controller
    |
Application Workflow Coordinator
    |
Transaction Manager
    |
Shared Transaction Context
    |
Application Services
    |
Domain Policies
    |
Repositories
    |
PostgreSQL
```

# 8. Transaction Context Propagation

Every service and repository participating in a business transaction shall receive the same explicit Prisma transaction context.

The transaction context shall be passed to:

- Authentication services.
- Authorization services.
- Account security services.
- Registration services.
- Employee services.
- Task services.
- Assignment services.
- Completion services.
- Private query services.
- Notification services.
- Outbox services.
- Synchronization services.
- Idempotency services.
- Deletion reconciliation services.

A repository shall not silently use the global Prisma client when a transaction context is required.

Nested business operations shall participate in the existing transaction instead of opening independently committed transactions.

# 9. Transaction Isolation Levels

| Isolation Level | Approved Usage |
|---|---|
| READ COMMITTED | Default business operations |
| REPEATABLE READ | Consistent multi-query retrieval |
| SERIALIZABLE | Exceptional predicate-based integrity requirements |
| READ UNCOMMITTED | Not used |

# 10. READ COMMITTED Isolation

READ COMMITTED shall be the default transaction isolation level.

It shall be used for:

- Task generation.
- Task modification.
- Task reassignment.
- Task deletion.
- Task opening.
- Completion submission.
- Completion verification.
- Registration decisions.
- Employee modification.
- Employee deletion.
- Private query operations.
- Account security operations.
- Notification mutations.
- Synchronization updates.
- Email outbox processing.

READ COMMITTED shall be combined with appropriate row locks, version checks, database constraints and transactional revalidation.

READ COMMITTED alone shall not be considered sufficient to prevent every race condition.

# 11. REPEATABLE READ Isolation

REPEATABLE READ shall be used where multiple database queries must represent one consistent database snapshot.

Applicable operations may include:

- Dashboard aggregation.
- Related employee workload calculations.
- Multi-query business summaries.
- Consistent list and count retrieval.
- Complex authorized read operations.

A single SQL statement may be preferred when it can produce the required consistent result efficiently.

Read transactions shall remain short-lived.

Snapshot consistency shall not be interpreted as permission to retain protected data indefinitely after access is revoked.

# 12. SERIALIZABLE Isolation

SERIALIZABLE isolation shall be used selectively.

It may be required when a business invariant depends on a changing set of records and cannot be safely protected using existing constraints or explicit locking protocols.

Transactions using SERIALIZABLE shall support controlled serialization-failure retries.

SERIALIZABLE shall not be enabled globally without a demonstrated requirement.

# 13. Hybrid Concurrency Architecture

The software shall use both:

1. Optimistic concurrency control.
2. Pessimistic concurrency control.

Optimistic concurrency shall detect stale client submissions.

Pessimistic concurrency shall protect critical database records and multi-record business operations.

Both mechanisms may be applied within the same transaction.

# 14. Optimistic Concurrency Control

Approved mutable business records shall use integer version fields.

A client mutation requiring stale-state protection shall provide the expected version.

The backend shall compare the expected version against the current authoritative version.

A successful versioned mutation shall increment the applicable version.

A stale version shall not silently overwrite a newer committed state.

# 15. Version-Based Update Example

Initial task:

| Field | Value |
|---|---|
| Task ID | TASK-000125 |
| Title | Site Inspection |
| Version | 5 |

Employee Session A submits an update using version 5.

The transaction succeeds and increments the version to 6.

Employee Session B submits another update using version 5.

The transaction shall reject the stale update.

Illustrative SQL:

```sql
UPDATE tasks
SET
    title = :new_title,
    version = version + 1,
    updated_at = CURRENT_TIMESTAMP
WHERE id = :task_id
AND version = :expected_version;
```

The production implementation shall additionally enforce current authorization and lifecycle requirements.

# 16. Optimistic Conflict Handling

When an authorized mutation encounters an outdated version:

- The mutation shall not commit.
- Required notifications shall not be created.
- Synchronization revisions shall not be incremented.
- Existing business information shall remain unchanged.
- The backend shall return an appropriate conflict response.
- The frontend shall refresh the latest authorized state.

The recommended HTTP response shall be:

```text
409 Conflict
```

Unauthorized or unavailable resources shall follow the approved access-control error policy instead of exposing their current versions.

# 17. Version Increment Requirements

Versions shall increment when the applicable record undergoes an actual versioned mutation.

Versions shall not increment for:

- Ordinary record retrieval.
- Dashboard retrieval.
- Search.
- Filtering.
- Notification preview.
- Unchanged form submission.
- Failed business operations.
- Rolled-back transactions.
- Idempotent replay of a committed operation.

The exact versioned fields and mutation mappings shall remain consistent with the approved logical and physical database design.

# 18. Pessimistic Concurrency Control

Pessimistic locking shall protect critical records during concurrent mutations.

The primary mechanism shall be PostgreSQL row-level locking.

Illustrative SQL:

```sql
SELECT id, status, version
FROM tasks
WHERE id = :task_id
FOR UPDATE;
```

The transaction shall acquire the required lock before relying on mutable business state.

After acquiring the lock, the transaction shall retrieve or revalidate the latest relevant committed information.

# 19. Pessimistic Locking Requirements

Pessimistic locking shall be applied where necessary to:

- Employee deletion.
- Employee role modification.
- Task generation eligibility.
- Task reassignment.
- Unassigned task recovery.
- Task deletion.
- Completion decisions.
- Registration decisions.
- OTP verification.
- Email change verification.
- Private query numbering.
- Private query reply numbering.
- Email outbox claiming.
- Other approved critical mutations.

Locks shall be held only for the duration necessary to complete the transaction.

Database locks shall not be held while waiting for:

- User confirmation.
- Form completion.
- Email delivery.
- Google authentication.
- External API responses.
- Manual administrator intervention.

# 20. Global Lock Acquisition Order

The approved application-level lock ordering shall be:

| Order | Record Group |
|---:|---|
| 1 | Idempotency operation records |
| 2 | Permanent account identities |
| 3 | Live accounts |
| 4 | Password credentials and Google identities |
| 5 | Sessions |
| 6 | Registration requests |
| 7 | Email change requests |
| 8 | OTP challenges |
| 9 | Tasks |
| 10 | Assignment relationships |
| 11 | Task reassignment history |
| 12 | Completion submissions |
| 13 | Private queries |
| 14 | Query replies |
| 15 | Notification event receipts |
| 16 | Notifications |
| 17 | Notification effect task relationships |
| 18 | Email outbox events |
| 19 | Email delivery attempts |
| 20 | Synchronization revisions |
| 21 | Employee deletion records |
| 22 | Task deletion records |
| 23 | Deletion reconciliation records |

Rate-limit counters shall normally be handled through separate short security transactions.

Password credentials and Google identities shall use a consistent internal table ordering whenever both require locking.

The lock order shall apply to conflicting locks, not merely the order in which application methods are called.

# 21. Same-Type Record Lock Ordering

When multiple records of the same type require locking, the records shall be locked in ascending primary key order.

For composite primary keys, a deterministic ordering of all key components shall be used.

For example:

```text
Task A
Task B
Task C
```

Concurrent workflows requiring these tasks shall acquire their locks in the same deterministic order.

# 22. Lock Discovery and Revalidation

Complex workflows may require an initial non-locking discovery of affected records.

After acquiring the required locks, the workflow shall revalidate the discovered record set.

If additional required records would violate the established lock ordering, the transaction shall restart safely rather than acquire locks in an inconsistent order.

Implicit foreign key locks, cascading deletes, database triggers and uniqueness checks shall be included in the final lock dependency review.

The application-level ordering shall not be interpreted as a guarantee that PostgreSQL deadlocks can never occur.

# 23. Approved Transaction Configuration

| Configuration | Initial Value |
|---|---:|
| Standard transaction execution timeout | 5 seconds |
| Complex transaction execution timeout | 30 seconds |
| Connection acquisition timeout | 5 seconds |
| Standard lock timeout | 2 seconds |
| Standard statement timeout | 5 seconds |
| Complex statement timeout | 30 seconds |
| Maximum automatic attempts | 3 |
| First retry base delay | 100 ms |
| Second retry base delay | 200 ms |
| Retry jitter | 0–100 ms |
| Idempotency validity | 24 hours |
| External email request timeout | 10 seconds |
| Worker lease duration | 60 seconds |
| Worker lease renewal interval | 20 seconds |

These are approved initial configuration values.

Actual settings shall be coordinated with Prisma, PostgreSQL, API gateway and infrastructure timeouts.

Performance testing may require controlled configuration adjustments.

# 24. Transaction Timeout Handling

If a transaction exceeds its applicable execution timeout:

- The transaction shall be cancelled or rolled back where possible.
- Partial business changes shall not be committed.
- Acquired locks shall be released.
- The failure shall be classified.
- An eligible retry may be performed.
- An uncertain commit shall be reconciled before retrying.

Individual statement and lock timeouts shall remain within the available transaction execution budget.

Complex transaction timeouts shall not be used as a substitute for query optimization.

# 25. Authentication Transaction Design

Authentication shall establish sessions only for eligible accounts.

The authentication workflow shall:

1. Retrieve the applicable account and credential information.
2. Verify credentials securely.
3. Begin the required session creation transaction.
4. Lock or otherwise protect the relevant account state.
5. Revalidate account eligibility.
6. Revalidate the credential state used during authentication.
7. Create the approved session record.
8. Commit the session transaction.
9. Return the authenticated session.

Password hashing and verification shall not unnecessarily extend database lock duration.

External Google identity verification shall occur outside the database transaction.

# 26. Session Creation and Employee Deletion

Session creation and employee deletion shall participate in compatible account-locking protocols.

If session creation commits first, a subsequent employee deletion shall revoke or remove that session.

If employee deletion commits first, subsequent session creation shall fail.

A deleted employee shall not retain a usable session.

# 27. Logout Transaction Design

Logout shall revoke or remove the authenticated session according to the approved session architecture.

Logout shall not modify unrelated employee sessions.

Repeated logout requests shall not recreate a session.

No business notification shall be generated for logout.

# 28. Password Change Transaction Design

Password change shall atomically perform:

- Current account validation.
- Current credential state validation.
- Approved password replacement.
- Revocation of all applicable account sessions.
- Required in-app notification for active employees.
- Required security email event.
- Applicable synchronization revision updates.
- Applicable idempotency persistence.

The new password hash may be calculated before acquiring long-lived database locks.

The transaction shall revalidate the credential state before replacing it.

No plaintext password shall be persisted in transaction logs, idempotency records, notifications or email events.

# 29. Password Recovery Transaction Design

Successful password recovery shall atomically perform:

1. Account validation.
2. OTP challenge validation.
3. OTP consumption.
4. Password credential replacement.
5. Session revocation.
6. Required security notification persistence.
7. Required email outbox persistence.
8. Applicable revision updates.
9. Applicable idempotency persistence.

Active employees shall receive the approved in-app and email notifications.

Restricted applicants shall receive only the approved email notification.

Password recovery shall not grant employee permissions to pending or rejected applicants.

# 30. Google Authentication Concurrency

Google authentication shall use the approved unique issuer and subject association.

Concurrent authentication attempts shall not:

- Create duplicate Google identity associations.
- Automatically merge unrelated accounts.
- Bypass registration approval.
- Associate a provider identity with multiple live accounts.
- Recreate deleted employee access.

Database uniqueness constraints and transactional validation shall protect provider identity association.

# 31. Initial Registration Transaction

Initial registration shall atomically establish the required:

- Permanent account identity.
- Live account.
- Applicable credential or provider association.
- Registration request.
- Registration state.
- Required Admin and Head notifications.
- Applicable synchronization revisions.
- Applicable idempotency result.

Where registration verification is required, the appropriate verified state shall be validated and consumed or associated according to the approved registration workflow.

Pre-registration OTP issuance may occur in a separate earlier transaction.

A registration request shall not be created with an invalid verification state.

# 32. Registration Reapplication Transaction

Registration reapplication shall atomically perform:

- Restricted applicant authentication.
- Current applicant state validation.
- Existing pending request validation.
- Approved name and requested role validation.
- Required email verification validation.
- New registration request creation.
- Applicant state update.
- Required reviewer notifications.
- Synchronization revision updates.
- Applicable idempotency persistence.

Historical rejected registration requests shall remain unchanged.

Only one pending registration request per permanent applicant identity shall be permitted.

# 33. Registration Approval Transaction

Registration approval shall atomically perform:

1. Reviewer authentication.
2. Reviewer authorization validation.
3. Applicant account locking.
4. Registration request locking.
5. Pending state validation.
6. Registration approval.
7. Live account activation.
8. Approved role establishment.
9. Restricted session revocation.
10. Required approval email event persistence.
11. Required synchronization revision updates.
12. Applicable idempotency persistence.

The approved applicant shall authenticate again before receiving employee access.

# 34. Registration Rejection Transaction

Registration rejection shall atomically perform:

- Reviewer authorization validation.
- Applicant account locking.
- Registration request locking.
- Pending state validation.
- Rejection decision persistence.
- Optional rejection reason persistence.
- Restricted applicant state update.
- Required rejection email event.
- Applicable synchronization revisions.
- Applicable idempotency persistence.

The rejection email shall not contain the protected rejection reason.

# 35. Concurrent Registration Decisions

If Admin and Head simultaneously review the same registration request, the transaction shall enforce:

```text
Pending Registration Request
        |
Concurrent Approval and Rejection
        |
Account and Request Locking
        |
First Valid Committed Decision Wins
        |
Other Transaction Revalidates State
        |
Conflicting Decision Rejected
```

Only one final decision shall be committed.

The losing transaction shall not generate duplicate account activation, notification or email events.

# 36. Task Generation Transaction

Task generation shall atomically perform:

1. Acting employee validation.
2. Current generation permission validation.
3. Selected assignee locking and eligibility validation.
4. Task field validation.
5. Internal UUIDv7 generation.
6. Readable Task ID allocation.
7. Task creation.
8. Initial Assigned status establishment.
9. Original creator establishment.
10. Current assigner establishment.
11. Current assignee establishment.
12. Initial assignment relationship creation.
13. Required assignee notification.
14. Synchronization revision updates.
15. Idempotency result persistence.

The task shall become available only after successful commit.

# 37. Concurrent Task Generation

Multiple independent task generation requests may succeed concurrently.

The software shall not impose a workload-based assignment restriction.

The following shall remain permitted:

- Multiple tasks assigned to the same eligible employee.
- Identical task titles.
- Identical company names.
- Intentionally identical task information submitted using distinct operation keys.

Repeated submission of the same logical operation using the same idempotency key shall not create multiple tasks.

# 38. Task Generation and Employee Eligibility

Task generation shall participate in the shared account-locking protocol.

The acting employee and selected assignee shall remain eligible at the operation's serialization point.

Concurrent employee deletion or role modification shall not permit an invalid assignment to commit.

An earlier successful assignment candidate retrieval shall not guarantee current eligibility.

# 39. Deliberate Task Opening Transaction

Only the approved deliberate task-opening operation shall initiate an opening-related lifecycle transition.

The transaction shall:

- Validate the acting employee.
- Lock the relevant task.
- Validate the current assignment relationship.
- Validate the current assignee.
- Validate the applicable task status.
- Apply the approved transition.
- Update applicable version information.
- Update synchronization revisions.

Ordinary GET requests, list retrieval, prefetching, dashboard retrieval and notification previews shall not independently modify task status.

Repeated opening of an already opened task shall not create unnecessary mutations.

# 40. Task Modification Transaction

Task modification shall atomically perform:

- Current assigner authorization validation.
- Task locking.
- Expected version validation.
- Editable lifecycle state validation.
- Approved field validation.
- Actual change detection.
- Task field update.
- Version increment.
- Last modification timestamp update.
- Required assignee notification.
- Synchronization revision updates.
- Applicable idempotency persistence.

Ordinary modification shall remain limited to Assigned, In Progress and Reopened tasks.

Under Review and Completed tasks shall not be modified through this operation.

An unchanged submission shall not generate notifications or version increments.

# 41. Task Reassignment Transaction

Ordinary task reassignment shall atomically perform:

1. Current assigner validation.
2. Relevant account locking.
3. Task locking.
4. Expected version validation.
5. Lifecycle validation.
6. Replacement employee eligibility validation.
7. Existing assignment relationship closure.
8. Current assignee replacement.
9. Assigned status establishment.
10. New assignment relationship creation.
11. Reassignment history persistence.
12. Required previous and replacement employee notifications.
13. Synchronization revision updates.
14. Idempotency result persistence.

The original task identity and original creator shall remain unchanged.

Reassignment to the same employee shall be rejected without business side effects.

# 42. Unassigned Task Recovery Transaction

Unassigned task recovery shall atomically perform:

- Current assigner authorization validation.
- Replacement employee eligibility validation.
- Task locking.
- Expected version validation.
- Unassigned condition validation.
- Lifecycle validation.
- Current assignee establishment.
- Assigned status establishment.
- New assignment relationship creation.
- Required notification persistence.
- Synchronization revision updates.
- Applicable idempotency persistence.

An unassigned Under Review task shall not be directly recovered.

Its pending completion submission shall first be accepted or rejected according to the approved workflow.

Completed tasks shall not be recovered.

# 43. Permanent Task Deletion Transaction

Permanent task deletion shall atomically perform:

1. Current assigner authorization validation.
2. Task locking.
3. Expected version validation.
4. Deletable lifecycle state validation.
5. Minimal deletion accountability persistence.
6. Applicable notification destination invalidation.
7. Required dependent business record deletion.
8. Task deletion.
9. Local deletion reconciliation persistence.
10. Required informational notification persistence.
11. Synchronization revision updates.
12. Applicable idempotency persistence.

The approved independent durable deletion reconciliation protocol shall additionally be satisfied before deletion is acknowledged as fully successful.

Completed and Under Review tasks shall not be ordinarily deleted.

# 44. Completion Submission Transaction

Completion submission shall atomically perform:

- Current employee authorization validation.
- Task locking.
- Current assignment relationship validation.
- Submission-eligible lifecycle validation.
- Mandatory completion remarks validation.
- Pending submission uniqueness validation.
- Completion submission creation.
- Under Review status establishment.
- Required current assigner notification.
- Synchronization revision updates.
- Applicable idempotency persistence.

The task shall not enter Under Review without a valid pending completion submission.

# 45. Completion Acceptance Transaction

Completion acceptance shall atomically perform:

1. Current assigner authorization validation.
2. Task locking.
3. Pending submission locking.
4. Expected state and version validation.
5. Under Review status validation.
6. Pending submission acceptance.
7. Reviewer identity persistence.
8. Approval timestamp persistence.
9. Completed task status establishment.
10. Required notification to the eligible active employee.
11. Synchronization revision updates.
12. Applicable idempotency persistence.

The accepted completion submission shall remain the authoritative source of completion information.

The final assignment relationship may remain active while its employee remains the current assignee.

Completed status shall independently prevent further private query communication.

# 46. Completion Rejection Transaction

Completion rejection shall atomically perform:

- Current assigner authorization validation.
- Task locking.
- Pending submission locking.
- Under Review state validation.
- Mandatory rejection instructions validation.
- Pending submission rejection.
- Reviewer and decision timestamp persistence.
- Reopened status establishment.
- Required notification to the eligible active employee.
- Synchronization revision updates.
- Applicable idempotency persistence.

Rejected completion submissions shall remain historical.

# 47. Completion Resubmission Transaction

Completion resubmission shall create a new pending submission according to the approved lifecycle.

Previous rejected submissions shall not be overwritten or reused.

The transaction shall atomically:

- Validate current employee authority.
- Validate the current relationship.
- Validate submission eligibility.
- Create the new submission.
- Establish Under Review status.
- Notify the current assigner.
- Update synchronization revisions.
- Persist applicable idempotency information.

# 48. Concurrent Completion Decisions

Concurrent acceptance and rejection of the same submission shall be serialized through the task and submission locking protocol.

The first valid committed decision shall win.

A conflicting transaction shall not:

- Reverse the committed decision.
- Create another accepted submission.
- Reopen an already completed task.
- Generate duplicate decision notifications.

# 49. Completion Verification After Assigner Transfer

Automatic current assigner transfer shall preserve the applicable pending completion submission.

The new current assigner shall receive verification authority according to the approved business rules.

The submission's original assignment relationship may remain historical.

Verification authority shall not require the current assigner to be an original private query participant.

# 50. Private Query Creation Transaction

Private query creation shall atomically perform:

1. Acting employee validation.
2. Task locking.
3. Current assignment relationship validation.
4. Communication-eligible task status validation.
5. Current assigned employee validation.
6. Task query counter increment.
7. Query number allocation.
8. Private query creation.
9. Latest message author establishment.
10. Latest message timestamp establishment.
11. Required assigner notification.
12. Synchronization revision updates.
13. Applicable idempotency persistence.

Private query creation shall not modify the task lifecycle status.

# 51. Atomic Task Query Numbering

Each task shall maintain its approved internal query counter.

Illustrative SQL:

```sql
UPDATE tasks
SET query_counter = query_counter + 1
WHERE id = :task_id
RETURNING query_counter;
```

The counter increment and private query creation shall execute in the same transaction.

If query creation fails, the counter increment shall roll back.

The unique constraint on Task ID and query number shall prevent duplicate numbering.

Query numbering shall not reset after task reassignment or current assigner transfer.

# 52. Private Query Reply Transaction

Private query reply creation shall atomically perform:

- Acting employee validation.
- Task locking.
- Assignment relationship validation.
- Query locking.
- Original participant validation.
- Current communication eligibility validation.
- Open query status validation.
- Reply number allocation.
- Reply creation.
- Latest message author update.
- Latest message timestamp update.
- Applicable query version update.
- Required counterpart notification.
- Synchronization revision updates.
- Applicable idempotency persistence.

The transaction shall reject replies to historical relationships, resolved queries or communication-ineligible tasks.

# 53. Atomic Reply Numbering

Each private query shall maintain an internal reply counter.

The query shall be locked before allocating the next reply number.

The following shall commit together:

- Reply counter increment.
- Reply record creation.
- Latest message metadata update.
- Applicable query version update.
- Required notification.
- Synchronization revisions.

The composite uniqueness constraint on Query ID and reply number shall provide additional integrity protection.

The counter shall not be calculated using an unprotected maximum existing reply number.

# 54. Private Query Resolution Transaction

Private query resolution shall atomically perform:

- Original participant validation.
- Task and relationship validation.
- Query locking.
- Open status validation.
- Resolved status establishment.
- Latest resolution actor persistence.
- Latest resolution timestamp persistence.
- Required counterpart notification.
- Synchronization revision updates.

Resolution shall not replace the latest actual message author.

# 55. Private Query Reopening Transaction

Private query reopening shall atomically perform:

- Original participant validation.
- Task and relationship validation.
- Query locking.
- Resolved status validation.
- Open status establishment.
- Latest reopening actor persistence.
- Latest reopening timestamp persistence.
- Required counterpart notification.
- Synchronization revision updates.

Reopening shall not create a new query number.

Reopening shall not replace the latest actual message author.

# 56. Private Query Communication Freezing

Assignment relationship closure shall prevent further communication under the historical relationship.

The freezing operation shall occur within the originating business transaction.

Applicable events include:

- Ordinary task reassignment.
- Employee deletion with transfer.
- Employee deletion without transfer.
- Automatic current assigner transfer.
- Task unassignment.

Historical relationships shall never become active again.

If the same participants are assigned together later, a new assignment relationship shall be established.

# 57. Private Query Concurrency Protection

Private query mutations shall coordinate with task and assignment relationship mutations.

If a reply commits before relationship closure, the reply shall remain part of the historical conversation.

If relationship closure commits first, the subsequent reply shall be rejected.

The same principle shall apply to concurrent task completion and private query communication.

# 58. Employee Name Modification Transaction

Employee name modification shall atomically perform:

- Acting employee authorization validation.
- Target account locking.
- Expected version validation.
- Name validation.
- Actual change detection.
- Name update.
- Applicable version update.
- Required manager-initiated modification notification.
- Synchronization revision updates.

Historical registration snapshots shall remain unchanged.

Own-name modification shall not generate a notification.

# 59. Employee Role Modification Transaction

Employee role modification shall atomically perform:

1. Acting employee authorization validation.
2. Target account locking.
3. Relevant Head account locking.
4. Expected version validation.
5. Protected role validation.
6. Approved role transition validation.
7. Personally assigned unfinished task validation.
8. Affected managed task discovery and locking.
9. Required automatic current assigner transfers.
10. Required assignment relationship changes.
11. Employee role update.
12. Required role modification notification.
13. Required consolidated transfer notifications.
14. Synchronization revision updates.
15. Applicable idempotency persistence.

The role modification shall fail if the employee has personally assigned unfinished tasks according to the approved business rule.

Generated or managed unfinished tasks shall not independently block an otherwise eligible role modification.

# 60. Automatic Current Assigner Transfer

When required by employee deletion or HOD demotion, unfinished managed tasks shall transfer to Head.

The transaction shall preserve:

- Internal Task ID.
- Readable Task ID.
- Original creator.
- Current assignee where applicable.
- Task status.
- Task information.
- Pending completion submission where applicable.
- Historical completion submissions.

The existing assignment relationship shall close when required.

A new relationship shall be created for an assigned task using the new current assigner.

Unassigned tasks shall remain without an active assignment relationship.

Completed tasks shall retain their historical current assigner.

Automatic current assigner transfer shall not create ordinary employee reassignment history.

# 61. Employee Deletion Transaction Architecture

Employee deletion shall be implemented as one atomic local business transaction.

The software shall not delete an employee through independently committed per-task updates.

The deletion transaction shall coordinate:

- Account identities.
- Live accounts.
- Sessions.
- Credentials.
- Registration information.
- Tasks.
- Assignment relationships.
- Reassignment history.
- Completion submissions.
- Private query access.
- Notifications.
- Synchronization revisions.
- Employee deletion accountability.
- Local deletion reconciliation information.

# 62. Employee Deletion Preparation

Before starting the final deletion transaction, the software may retrieve:

- Target employee information.
- Authorized affected task information.
- Permitted replacement employees.
- Approved restricted aggregate counts.
- Selected task transfer decisions.

The preparation response shall not be considered a permanent reservation of the affected records.

The final transaction shall independently revalidate all selections.

Head's restricted access to personally assigned HOD tasks shall remain limited to the approved aggregate information.

# 63. Shared Account-Locking Protocol

Every operation capable of creating or changing employee eligibility or task assignment shall participate in the shared account-locking protocol.

Applicable operations include:

- Task generation.
- Task reassignment.
- Unassigned task recovery.
- Employee role modification.
- Employee deletion.
- Session creation.
- Account security mutations where applicable.
- Automatic current assigner transfer.

This protocol shall prevent new conflicting task assignments from being created while employee deletion is processing.

Locking only existing tasks shall not be considered sufficient.

# 64. Employee Deletion Execution Sequence

The approved deletion workflow shall:

1. Authenticate the acting Admin or Head.
2. Identify the target employee.
3. Identify selected replacement employees.
4. Identify the applicable Head account.
5. Acquire required identity and account locks.
6. Revalidate acting employee authority.
7. Revalidate target deletion eligibility.
8. Revalidate replacement eligibility.
9. Discover and lock affected tasks.
10. Recalculate the affected task set.
11. Detect stale transfer selections.
12. Transfer unfinished current assigner responsibilities where required.
13. Transfer selected personally assigned tasks.
14. Unassign remaining applicable tasks.
15. Close affected assignment relationships.
16. Create required replacement relationships.
17. Persist required reassignment history.
18. Preserve or supersede completion submissions as applicable.
19. Preserve historical private queries.
20. Apply hidden Completed task rules.
21. Revoke applicable sessions.
22. Invalidate applicable account security operations.
23. Remove live account information.
24. Establish permanent identity deletion state.
25. Persist employee deletion accountability.
26. Persist local reconciliation information.
27. Persist required consolidated notifications.
28. Update affected synchronization revisions.
29. Persist applicable idempotency information.
30. Commit the local business transaction.

This sequence describes business dependencies. Actual lock acquisition shall comply with the approved global ordering, including implicit locks.

# 65. Employee Deletion With Task Transfer

Selected eligible unfinished tasks shall transfer to approved replacement employees.

The transaction shall:

- Preserve task identity.
- Preserve original creator.
- Preserve current assigner except where automatic transfer applies.
- Establish the replacement employee.
- Reset transferred task status to Assigned.
- Close the previous assignment relationship.
- Create a new assignment relationship.
- Preserve previous completion submissions as historical.
- Supersede any applicable active pending submission.
- Persist reassignment history.
- Generate approved consolidated replacement notifications.

The replacement eligibility rules shall remain unchanged.

# 66. Employee Deletion Without Task Transfer

Applicable unfinished tasks shall become unassigned.

The transaction shall:

- Clear the current assignee.
- Preserve the existing task status.
- Close the active assignment relationship.
- Preserve historical assignment information.
- Preserve applicable pending completion submissions.
- Prevent further communication under the closed relationship.
- Notify the final current assigner according to the approved notification policy.

An unassigned Under Review task shall remain eligible for completion verification by its current assigner.

# 67. Completed Tasks During Employee Deletion

When a permanently deleted employee is the authoritative completed employee:

- The Completed task shall remain preserved internally.
- The accepted completion submission shall remain preserved.
- The permanent submitting identity shall remain preserved.
- The applicable final assignment relationship shall close.
- The current assignee shall be cleared where applicable.
- The task shall become inaccessible to all roles.

The accepted completion submission shall remain the authoritative source of the completed employee identity.

Completed tasks generated by a deleted assigner for an active completed employee shall remain visible according to the approved rules.

# 68. Employee Deletion Failure Handling

If any required local business operation fails before commit:

- The entire local transaction shall roll back.
- The employee shall not be partially deleted.
- Task transfers shall not be partially committed.
- Account information shall not be partially removed.
- Required notifications shall not become visible.
- Required synchronization revisions shall not be partially committed.

The operation shall return a controlled failure or enter the applicable uncertain-outcome reconciliation process.

# 69. Independent Durable Deletion Reconciliation

Local deletion records shall not be treated as sufficient protection against restoration to an earlier database recovery point.

The software shall maintain independently durable deletion reconciliation information outside the primary database failure domain.

The independent reconciliation architecture shall support:

- Employee deletion preservation.
- Task deletion preservation.
- Stable deletion event identifiers.
- Duplicate reconciliation prevention.
- Recovery after database restoration.
- Crash recovery between local and external persistence.
- Prevention of deleted account resurrection.
- Prevention of deleted task resurrection.

External network calls shall not occur inside the local database transaction.

Deletion acknowledgment shall depend on the approved independent durability protocol.

The exact external persistence, acknowledgment, recovery and failure-handling protocol remains a mandatory subsequent design dependency.

# 70. Email Change Initiation Transaction

Email change initiation shall atomically perform:

- Acting employee validation.
- Recent reauthentication validation.
- Target account eligibility validation.
- Proposed email validation.
- Current pending request validation.
- Previous request supersession where applicable.
- New pending email change request creation.
- Applicable notification persistence.
- Applicable OTP challenge and email outbox persistence.
- Synchronization revision updates.

A pending email change request shall remain valid for 24 hours.

The existing verified email shall remain authoritative until successful verification and commit.

# 71. Manager-Initiated Email Change

When Admin or Head initiates an authorized employee email change:

1. The manager shall satisfy recent reauthentication requirements.
2. A pending email change request shall be created.
3. The affected employee shall receive an in-app notification.
4. No OTP shall automatically be issued merely because the manager initiated the request.
5. The affected employee shall subsequently request the OTP.
6. The OTP shall be sent to the proposed new email address.

OTP issuance shall occur through a separate authorized transaction.

# 72. Self-Initiated Email Change

An eligible Admin or Head initiating their own email change may create the pending request and initial OTP challenge within the same authorized transaction.

Recent reauthentication shall remain mandatory.

The existing email shall remain unchanged until successful verification.

# 73. Email Change Verification Transaction

Email change verification shall atomically perform:

- Affected employee authentication.
- Target account locking.
- Initiator authority revalidation.
- Pending request locking.
- OTP challenge locking.
- Request expiration validation.
- OTP expiration validation.
- OTP verification.
- Proposed email uniqueness validation.
- Email replacement.
- OTP consumption.
- Request completion.
- Target session revocation.
- Required in-app notification.
- Previous and new email security events.
- Synchronization revision updates.
- Applicable idempotency persistence.

The initiating manager's sessions shall not be revoked solely because another employee's email was changed.

# 74. Concurrent Email Uniqueness Protection

The normalized email uniqueness constraint shall remain authoritative.

If two eligible accounts concurrently attempt to establish the same email address, only one valid final email update shall commit.

A pending request shall not guarantee that its proposed email remains available.

The losing operation shall not partially update its account or consume a challenge through an otherwise failed business transaction.

# 75. OTP Configuration

| Parameter | Approved Value |
|---|---:|
| OTP length | 6 digits |
| Challenge validity | 5 minutes |
| Resend cooldown | 60 seconds |
| Maximum failed attempts | 5 per challenge |
| Active challenges | One per secure scope and purpose |
| Email change request validity | 24 hours |

OTP values shall be securely generated and stored using the approved protected verification architecture.

Raw OTP values shall not be stored in ordinary business records or logs.

# 76. OTP Issuance Transaction

OTP issuance shall atomically perform:

- Operation scope validation.
- Purpose validation.
- Applicable rate-limit enforcement.
- Existing active challenge validation.
- Previous challenge invalidation where required.
- New challenge creation.
- Expiration establishment.
- Required email outbox event creation.

The OTP challenge shall not be considered issued if its required email event cannot be persisted.

# 77. OTP Resend Transaction

OTP resend shall:

- Validate the operation scope.
- Validate the resend cooldown.
- Validate the parent request where applicable.
- Invalidate the previous challenge.
- Create a replacement challenge.
- Persist the replacement email event.

The previous challenge shall not remain usable.

Resend shall not extend the parent email change request's expiration.

The effective verification deadline shall be the earlier of the OTP expiration and applicable parent request expiration.

# 78. OTP Verification Concurrency

OTP verification shall acquire the relevant challenge lock.

The transaction shall validate:

- Challenge purpose.
- Secure operation scope.
- Applicable account identity.
- Challenge expiration.
- Parent request expiration.
- Challenge consumption state.
- Challenge supersession state.
- Remaining verification attempts.
- Submitted verification value.

Only one successful consumption of a challenge shall be permitted.

Expiration checks shall use an authoritative current database time rather than relying solely on the transaction start timestamp.

# 79. Failed OTP Attempt Persistence

Failed verification attempts shall be persisted through a separately committed security outcome.

The challenge shall remain protected by the appropriate locking protocol while the failed attempt is recorded.

The failed-attempt transaction shall:

- Revalidate the challenge state.
- Increment the failed-attempt count.
- Invalidate the challenge when its maximum attempts are reached.
- Commit the security update.
- Return the appropriate verification failure.

A failed verification count shall not be rolled back merely because the API returns a verification error.

Successful OTP consumption and its associated business mutation shall remain atomic.

The implementation shall avoid opening a nested transaction that attempts to acquire a challenge lock already held by the outer transaction.

# 80. Rate-Limit Counter Concurrency

Rate-limit counters shall use atomic database operations.

The approved unique counter scope shall prevent duplicate counter records for the same applicable policy and window.

Concurrent requests shall not bypass limits through lost updates.

Rate-limit enforcement shall normally execute through separate short security transactions.

Technical rate-limit records shall not introduce additional business restrictions beyond the approved security policies.

# 81. Readable Identifier Generation

Readable Task IDs and Request IDs shall use independent PostgreSQL BIGINT sequences.

Illustrative SQL:

```sql
SELECT nextval('task_readable_id_seq');
```

```sql
SELECT nextval('registration_readable_id_seq');
```

Identifier allocation shall not use:

```sql
SELECT MAX(id) + 1;
```

# 82. Readable Identifier Formatting

| Sequence Value | Task Identifier | Request Identifier |
|---:|---|---|
| 1 | TASK-000001 | REQ-000001 |
| 25 | TASK-000025 | REQ-000025 |
| 999999 | TASK-999999 | REQ-999999 |
| 1000000 | TASK-1000000 | REQ-1000000 |

Identifiers shall use minimum six-digit padding.

The numeric component shall expand when necessary.

# 83. Sequence Rollback and Recovery

PostgreSQL sequence allocations shall not be expected to roll back with business transactions.

Sequence gaps shall be permitted.

Previously allocated readable identifiers shall not be reused.

Database restoration shall include reconciliation of sequence high-water values against independently durable information.

Local sequence state and local deletion records alone shall not guarantee non-reuse following point-in-time recovery.

The independent high-water persistence mechanism remains a mandatory recovery design dependency.

# 84. Idempotency Architecture

Idempotency shall prevent repeated execution of the same logical business mutation.

| Parameter | Approved Configuration |
|---|---|
| Storage | PostgreSQL |
| Table | idempotency_records |
| Operation key | Cryptographically secure client-generated UUID |
| Uniqueness | Actor scope, operation and key |
| Payload comparison | Canonical request fingerprint |
| Validity | 24 hours |
| Persistence | Same transaction as business mutation |
| Replay authorization | Mandatory |
| Sensitive payload storage | Prohibited |

# 85. Idempotency Key Scope

An idempotency key shall be scoped to the applicable actor and operation.

The same key used for an unrelated operation shall not incorrectly resolve another business result.

Pre-authentication operations shall use an approved secure operation scope rather than trusting an arbitrary client-provided actor identity.

# 86. Canonical Request Fingerprints

The backend shall generate a canonical fingerprint of the approved request information.

Equivalent normalized requests shall produce equivalent fingerprints where required.

For example:

- Omitted task priority defaulting to Normal.
- Explicit task priority of Normal.

These shall represent equivalent task generation inputs.

Fingerprints shall not expose plaintext passwords, OTP values or other low-entropy secrets.

Sensitive operation fingerprinting shall use an appropriately protected mechanism defined during security design.

# 87. New Idempotent Operation

For a new operation key, the transaction shall:

1. Validate the applicable actor scope.
2. Reserve the unique operation key.
3. Validate the request fingerprint.
4. Acquire required business locks.
5. Revalidate authorization.
6. Execute the business mutation.
7. Persist required side effects.
8. Persist the operation result.
9. Commit the transaction.

The reservation shall roll back if the originating business transaction rolls back.

# 88. Existing Idempotent Operation

If an existing operation key is encountered:

- The stored fingerprint shall be compared.
- Current authorization shall be revalidated.
- A compatible committed result shall be returned without repeating the mutation.
- An incompatible fingerprint shall produce a conflict.
- An inaccessible result shall not expose protected information.

Replay shall not recreate notifications, email events, tasks, registration requests or revision increments.

# 89. Concurrent Idempotency Requests

Concurrent requests using the same operation key shall be coordinated through the unique database constraint and atomic reservation logic.

Only one transaction shall execute the logical business mutation.

A conflicting insert shall be handled using a transaction-safe mechanism.

The implementation shall not attempt to continue using a PostgreSQL transaction that has already entered an aborted state.

# 90. Idempotency Fingerprint Conflict

If the same operation key is submitted with a different canonical request fingerprint:

- The operation shall not execute.
- The existing committed result shall remain unchanged.
- The backend shall return an appropriate conflict response.
- No additional business event shall be generated.

Recommended response:

```text
409 Conflict
```

# 91. Unknown Commit Outcome

An unknown commit outcome may occur when:

- A database connection fails during commit.
- An API process terminates after commit.
- A network response is lost.
- A client request times out before receiving the result.

The software shall not assume that a failed response means the database transaction rolled back.

The original idempotency key shall be retained.

The operation outcome shall be reconciled against authoritative committed database information before retrying.

# 92. Unknown Outcome Reconciliation

The reconciliation workflow shall:

1. Identify the original operation key.
2. Establish the current authoritative database connection.
3. Check the committed idempotency result.
4. Revalidate the applicable authorization.
5. Return the committed result if available.
6. Retry using the same key only when safely eligible.
7. Preserve an unresolved outcome when commitment cannot be established.

The software shall not generate a new operation key automatically to repeat an uncertain mutation.

# 93. Idempotency Expiration

Idempotency records shall remain valid for the approved 24-hour window.

Expired records shall be eligible for cleanup according to the approved retention policy.

An uncertain operation shall not be blindly repeated after its idempotency window expires.

Further reconciliation shall be required before repeating an operation whose previous outcome remains unknown.

# 94. Transactional Notification Persistence

Required in-app notifications shall be created inside the originating business transaction.

The following shall commit together where applicable:

- Business mutation.
- Notification event receipt.
- Personal notification.
- Bulk affected task associations.
- Email outbox event.
- Synchronization revisions.
- Idempotency result.

Notifications shall become visible to recipients only after successful transaction commit.

# 95. Notification Event Deduplication

Notification deduplication shall use the approved stable business event identity and recipient-specific event key.

Deleting a personal notification shall not remove its independent event receipt.

Replaying a committed operation shall not recreate a deleted notification.

Distinct legitimate business events shall remain eligible to generate separate notifications.

# 96. Notification Persistence Failure

If a required notification cannot be persisted before commit, the originating business transaction shall roll back.

If no eligible notification recipient exists according to the approved recipient policy, the absence of a notification shall not independently cause transaction failure.

Post-commit notification retrieval failure shall not reverse a committed business operation.

# 97. Notification Read-State Transaction

Individual notification read-state updates shall:

- Validate notification ownership.
- Apply the authorized update atomically.
- Preserve notification identity.
- Avoid recreating deleted notifications.
- Update applicable notification revisions only when required.

Repeated marking of an already read notification shall not produce unnecessary changes.

# 98. Mark All Notifications as Read

Mark-all-as-read shall use the approved server-defined cutoff.

The operation shall affect only notifications belonging to the authenticated recipient and included within the applicable cutoff boundary.

Notifications outside the cutoff shall remain unchanged.

The implementation shall account for concurrent notification insertion and commit ordering.

A timestamp alone shall not be assumed to provide a complete concurrency-safe cutoff.

The exact cutoff implementation shall be verified against the finalized schema and shared recipient-locking protocol.

# 99. Individual Notification Deletion

Individual notification deletion shall atomically remove the authorized personal notification and its dependent notification associations.

The independent notification event receipt shall remain preserved.

A concurrent read-state update shall not recreate the deleted notification.

# 100. Clear All Notifications

Clear-all shall use the approved server-defined cutoff and standard confirmation requirement.

The operation shall:

- Validate the recipient.
- Establish the applicable cutoff.
- Delete only eligible personal notifications.
- Preserve notifications outside the cutoff.
- Preserve independent event receipts.
- Update applicable notification revisions.

Clear-all shall not delete another employee's notifications.

# 101. Notification Destination Invalidation

When a notification destination is permanently deleted or otherwise requires explicit invalidation, the originating transaction shall update the applicable destination information.

Typed destination foreign keys shall remain consistent.

Notification destination invalidation shall not expose private information or recreate deleted business records.

Current authorization shall additionally be revalidated when resolving a notification destination.

# 102. Bulk Notification Concurrency

Bulk notifications shall be consolidated according to the approved recipient and event-type policy.

The transaction shall atomically persist:

- Stable logical event identity.
- Eligible recipient.
- Consolidated notification.
- Applicable affected task associations.
- Independent deduplication receipt.
- Synchronization revision update.

Affected task counts displayed later shall reflect current authorized information.

# 103. Transactional Email Outbox Architecture

Required external email events shall be persisted within the originating business transaction.

Actual email delivery shall occur asynchronously after commit.

The outbox architecture shall preserve business transaction success independently of subsequent provider availability.

No external email provider request shall occur inside the originating business transaction.

# 104. Email Worker Configuration

| Parameter | Approved Value |
|---|---:|
| Initial worker replicas | 2 |
| Polling interval | 1 second |
| Maximum claim batch | 20 |
| Processing concurrency per replica | 5 |
| Initial combined processing concurrency | 10 |
| Maximum delivery attempts | 5 |
| Processing lease duration | 60 seconds |
| Lease renewal interval | 20 seconds |
| Provider request timeout | 10 seconds |
| Worker ownership | Unique fencing token |

Workers shall claim only the number of events they can process or safely maintain under valid leases.

# 105. Email Outbox Claiming

Concurrent workers shall claim eligible events using:

```sql
FOR UPDATE SKIP LOCKED
```

Illustrative SQL:

```sql
SELECT id
FROM email_outbox
WHERE status IN (
    'PENDING',
    'RETRY_SCHEDULED'
)
AND next_attempt_at <= clock_timestamp()
ORDER BY next_attempt_at, id
LIMIT :available_capacity
FOR UPDATE SKIP LOCKED;
```

The claim transaction shall atomically establish:

- Processing lifecycle state.
- Worker ownership.
- Fencing token.
- Lease expiration.
- Applicable processing metadata.

The claim transaction shall commit before external delivery begins.

# 106. Worker Lock Ordering

Email worker transactions shall remain short and independent of external provider calls.

When an OTP-related email requires challenge or parent request validation, the worker shall respect the global lock ordering.

The worker shall not hold an outbox lock and subsequently acquire an earlier-ranked business lock in a conflicting order.

Claiming, eligibility validation, lease renewal and result persistence may use separate short transactions.

# 107. Email Delivery Attempt Allocation

Each delivery attempt shall receive a unique sequential attempt number within its outbox event.

Attempt allocation shall occur transactionally.

The approved composite uniqueness constraint shall prevent duplicate attempt numbers.

A durable attempt record shall be established before initiating the corresponding external provider request.

An uncertain provider request shall not be treated as a confirmed non-attempt merely because its result was not recorded.

# 108. Email Worker Delivery Lifecycle

```text
Poll Eligible Outbox Events
        |
Claim Available Event
        |
Establish Lease and Fencing Token
        |
Commit Claim Transaction
        |
Validate Current Event Eligibility
        |
Allocate Delivery Attempt
        |
Commit Attempt Preparation
        |
Send External Provider Request
        |
Receive Provider Result
        |
Begin Result Transaction
        |
Validate Current Lease and Fencing Token
        |
Persist Attempt Outcome
        |
Update Outbox Lifecycle State
        |
Commit Result Transaction
```

External delivery shall occur without holding database transaction locks.

# 109. Worker Lease Architecture

Every processing claim shall establish a 60-second lease.

The lease shall identify the currently authorized processing owner.

A worker shall renew its lease every 20 seconds while continuing eligible processing.

Lease renewal shall require:

- Matching event identity.
- Matching processing state.
- Matching fencing token.
- Valid current ownership.

A worker that has lost its lease shall not continue performing authorized database updates for that claim.

# 110. Worker Fencing Tokens

Every successful claim or reclaim shall establish a new fencing token.

A worker's database updates shall require the current valid token.

Illustrative SQL:

```sql
UPDATE email_outbox
SET status = 'PROVIDER_ACCEPTED'
WHERE id = :event_id
AND status = 'PROCESSING'
AND fencing_token = :current_token
AND lease_expires_at > clock_timestamp();
```

An outdated worker shall not overwrite the state established by a newer worker.

# 111. Expired Lease Recovery

An expired processing lease shall make the applicable event eligible for controlled recovery.

The recovery transaction shall:

- Validate the expired lease.
- Determine the previous attempt state.
- Preserve existing attempt history.
- Establish the appropriate unknown outcome where necessary.
- Revalidate retry eligibility.
- Enforce the maximum attempt limit.
- Establish a new claim when eligible.
- Generate a new fencing token.

An expired lease shall not automatically establish that the previous external email request failed.

# 112. Email Retry Policy

| Failed Attempt | Base Delay Before Next Attempt |
|---:|---:|
| 1 | 5 seconds |
| 2 | 15 seconds |
| 3 | 45 seconds |
| 4 | 120 seconds |
| 5 | Terminal failure |

Controlled jitter shall be added to retry delays.

The maximum of five attempts shall include the initial attempt.

Permanent provider failures shall not be retried unnecessarily.

The exact email retry jitter distribution shall be finalized in the executable worker configuration.

# 113. Email Delivery Eligibility

Before each external delivery attempt, the worker shall revalidate:

- Current event lifecycle state.
- Processing ownership.
- Fencing token.
- Lease validity.
- Remaining attempt eligibility.
- Applicable OTP validity.
- Applicable OTP supersession state.
- Applicable OTP consumption state.
- Applicable parent request validity.

An expired, superseded or consumed OTP shall not be intentionally dispatched.

A provider request already initiated before invalidation may still complete because the database and external provider do not share an atomic transaction.

OTP verification shall independently reject invalid challenges.

# 114. Unknown Email Delivery Outcomes

The approved OUTCOME_UNKNOWN technical attempt state shall represent delivery attempts whose provider outcome cannot be established.

Applicable situations include:

- Provider request timeout.
- Connection failure after request transmission.
- Worker termination after sending.
- Lease expiration during delivery.
- Failure to persist the provider response.

Unknown outcomes shall be reconciled where supported.

Stable provider idempotency keys shall be used where supported and applicable.

A new attempt shall not blindly assume that the previous request was never accepted.

# 115. Email Delivery Guarantees

The email architecture shall provide durable logical event persistence and controlled delivery attempts.

It shall not claim exactly-once external email delivery.

Lease fencing shall protect database ownership but cannot prevent every duplicate external provider request.

Provider acceptance shall remain distinct from confirmed inbox delivery.

External delivery failure shall not reverse the committed originating business operation.

# 116. Synchronization Revision Architecture

Synchronization revisions shall remain account-specific and domain-specific.

The nine approved domains shall be:

1. Tasks.
2. Workload.
3. Completions.
4. Employees.
5. Registrations.
6. Private Queries.
7. Profile.
8. Authorization.
9. Notifications.

Revision updates shall execute within the originating business transaction.

# 117. Atomic Revision Increments

Revision increments shall use atomic database operations.

Illustrative SQL:

```sql
UPDATE synchronization_revisions
SET revision = revision + 1
WHERE account_id = :account_id
AND domain = :domain;
```

The implementation shall not use an unprotected read-modify-write sequence.

Revision values shall use BIGINT storage.

API responses shall represent BIGINT revisions as decimal strings.

# 118. Concurrent Revision Updates

If two successful transactions affect the same revision record, both increments shall be preserved.

Example:

| Operation | Revision |
|---|---:|
| Initial revision | 100 |
| Transaction A commits | 101 |
| Transaction B commits | 102 |

Failed transactions shall not leave committed revision increments.

Idempotent replays shall not generate duplicate increments.

# 119. Revision Authorization

Revision updates shall affect only the applicable account and domain combinations.

The revision architecture shall preserve:

- Previous authorized scopes.
- Newly authorized scopes.
- Access-loss invalidation.
- Private query participant restrictions.
- Notification ownership.
- Restricted applicant permissions.

A global private query revision shall not expose private activity to unauthorized employees.

# 120. Deadlock Prevention

Deadlock prevention shall use:

- Deterministic lock ordering.
- Deterministic same-type record ordering.
- Short transactions.
- Appropriate indexes.
- Limited lock scope.
- Explicit transaction ownership.
- No external network operations inside transactions.
- Controlled multi-record workflows.
- Consistent worker locking.
- Reviewed foreign key and trigger behavior.

Deadlock prevention shall reduce risk but shall not be interpreted as eliminating all possible deadlocks.

# 121. Deadlock Detection

PostgreSQL native deadlock detection shall identify conflicting transactions.

When PostgreSQL aborts a transaction because of a deadlock:

- The entire transaction shall roll back.
- Required business side effects shall not remain partially committed.
- The failure shall be classified as potentially retryable.
- The applicable retry policy shall be evaluated.

# 122. Automatic Transaction Retry Policy

The software shall permit a maximum of three total transaction attempts.

| Attempt | Retry Configuration |
|---|---|
| Initial attempt | Immediate |
| Second attempt | 100 ms base delay plus jitter |
| Third attempt | 200 ms base delay plus jitter |

The retry jitter shall range from 0 to 100 milliseconds.

Retries shall execute the entire eligible transaction.

The original operation identity and idempotency key shall remain unchanged.

# 123. Retry Eligibility

Automatic retries may apply to:

- PostgreSQL deadlock failures.
- Serialization failures.
- Eligible lock timeout failures.
- Other explicitly classified transient failures with established rollback.

Retries shall not automatically apply to:

- Authorization failures.
- Invalid credentials.
- Invalid OTP submissions.
- Stale client versions.
- Invalid lifecycle transitions.
- Ordinary business conflicts.
- Invalid replacement employee selections.
- Unresolved commit outcomes.
- Unexpected integrity defects.

# 124. Retry Revalidation

Every retry shall revalidate:

- Authentication state.
- Acting employee authority.
- Target account eligibility.
- Expected versions.
- Current task lifecycle.
- Current assignment relationships.
- Current registration state.
- Current completion submission state.
- Current OTP state.
- Idempotency status.

A retry shall not reuse stale authorization or business decisions from the failed transaction.

# 125. Database Error Classification

| PostgreSQL SQLSTATE | Meaning | Handling |
|---|---|---|
| 40001 | Serialization failure | Retry when eligible |
| 40P01 | Deadlock detected | Retry when eligible |
| 23505 | Unique violation | Resolve expected conflict or integrity failure |
| 23503 | Foreign key violation | Revalidate reference or classify integrity defect |
| 23514 | Check violation | Reject invalid state or classify integrity defect |
| 55P03 | Lock unavailable | Controlled retry when safe |
| 57014 | Statement cancelled | Rollback and classify |
| 25P02 | Aborted transaction | Rollback entire transaction |
| Connection-related failure | Database connectivity problem | Reconcile uncertain commit where applicable |

Unexpected database constraint failures shall not automatically be treated as ordinary user validation errors.

# 126. Application Error Mapping

| Error Category | Recommended HTTP Status |
|---|---:|
| Authentication required | 401 |
| Prohibited operation | 403 |
| Unavailable or inaccessible resource | 404 |
| Invalid request structure | 400 |
| Invalid business input | 422 |
| Version conflict | 409 |
| Lifecycle conflict | 409 |
| Idempotency fingerprint conflict | 409 |
| Rate limit exceeded | 429 |
| Temporary database unavailability | 503 |
| Unexpected technical failure | 500 |

The final API error contract shall be defined during API design.

Raw PostgreSQL errors, SQL statements, stack traces and protected database information shall not be exposed to users.

# 127. Prisma Transaction Implementation Pattern

Illustrative implementation:

```typescript
await prisma.$transaction(
  async (tx) => {
    const reservation =
      await idempotencyService.reserveOrResolve(
        tx,
        operation
      );

    if (reservation.isReplay) {
      return replayService.authorizeAndResolve(
        tx,
        reservation
      );
    }

    await lockingService.acquireRequiredLocks(
      tx,
      operation
    );

    await authorizationService.revalidate(
      tx,
      operation
    );

    const result =
      await businessService.execute(
        tx,
        operation
      );

    await notificationService.persistRequired(
      tx,
      result
    );

    await outboxService.persistRequired(
      tx,
      result
    );

    await revisionService.incrementAffected(
      tx,
      result
    );

    await idempotencyService.complete(
      tx,
      operation,
      result
    );

    return result;
  },
  {
    isolationLevel:
      Prisma.TransactionIsolationLevel.ReadCommitted,
    maxWait: 5000,
    timeout: 5000,
  }
);
```

This example defines the intended architecture.

It is not the final executable implementation.

Individual workflows shall include their applicable lock ordering, retry handling, timeout configuration, database constraints and reconciliation requirements.

# 128. Transaction Management Components

| Component | Responsibility |
|---|---|
| TransactionManager | Transaction lifecycle |
| TransactionContext | Explicit transaction client |
| TransactionRetryPolicy | Retry classification |
| DatabaseErrorMapper | Safe database error translation |
| LockingService | Deterministic locking |
| ConcurrencyPolicy | Version and state validation |
| WorkflowCoordinator | Cross-module transaction ownership |
| IdempotencyService | Duplicate operation prevention |
| ReplayService | Authorized committed result resolution |
| NotificationService | Transactional notification persistence |
| OutboxService | Transactional email event persistence |
| RevisionService | Atomic revision increments |
| ProcessingLeaseService | Worker lease management |
| DeletionReconciliationService | Durable deletion coordination |

# 129. Database Constraint Integration

Transaction management shall operate together with:

- Primary key constraints.
- Foreign key constraints.
- Composite foreign keys.
- Unique constraints.
- Partial unique indexes.
- Check constraints.
- Immutable record protection triggers.
- Approved limited deferred constraint triggers.

Application-level validation shall not replace database integrity constraints.

Deferred constraint failures occurring at commit shall cause the transaction to fail.

# 130. Concurrent Operation Scenario Registry

| No. | Concurrent Operations | Required Outcome |
|---:|---|---|
| 1 | Two task modifications | First valid committed update wins |
| 2 | Task modification and reassignment | Revalidate version and authority |
| 3 | Task modification and deletion | No mutation of deleted task |
| 4 | Two task reassignments | One valid reassignment for expected version |
| 5 | Task generation and assignee deletion | No invalid assignment |
| 6 | Task generation and assignee role modification | Revalidate eligibility |
| 7 | Task generation and assigner demotion | Revalidate generation permission |
| 8 | Independent task generations | Both may succeed |
| 9 | Duplicate task generation | One logical task |
| 10 | Task opening and reassignment | Validate current relationship |
| 11 | Task opening and deletion | No invalid transition |
| 12 | Two completion submissions | One pending submission |
| 13 | Completion submission and reassignment | Preserve valid lifecycle |
| 14 | Completion submission and modification | No ordinary edit after Under Review |
| 15 | Completion acceptance and rejection | One final decision |
| 16 | Completion acceptance and employee deletion | Preserve hidden Completed rules |
| 17 | Completion rejection and employee deletion | Preserve correct task state |
| 18 | Completion verification and assigner transfer | Revalidate current authority |
| 19 | Two registration approvals | One activation |
| 20 | Registration approval and rejection | One committed decision |
| 21 | Duplicate registration reapplication | One pending request |
| 22 | Two role modifications | Validate version and eligibility |
| 23 | Role modification and task assignment | Prevent invalid assignment |
| 24 | Role modification and deletion | No mutation of deleted account |
| 25 | Two employee deletions | One logical deletion |
| 26 | Employee deletion and reassignment | Preserve valid references |
| 27 | Employee deletion and query reply | No unauthorized communication |
| 28 | Employee deletion and login | No usable deleted-account session |
| 29 | Employee deletion and session creation | Revalidate account state |
| 30 | Two private query creations | Unique query numbers |
| 31 | Two private query replies | Unique reply numbers |
| 32 | Query reply and resolution | Revalidate query status |
| 33 | Query resolution and reopening | Validate latest query state |
| 34 | Query reply and task completion | No communication after completion |
| 35 | Query reply and relationship closure | No historical relationship mutation |
| 36 | Two password changes | Revalidate credential state |
| 37 | Password change and recovery | Prevent stale credential overwrite |
| 38 | Two OTP verifications | One successful consumption |
| 39 | OTP resend and verification | Reject superseded challenge |
| 40 | OTP verification and expiration | Reject expired challenge |
| 41 | Two accounts requesting same email | One final unique email establishment |
| 42 | Email change and employee deletion | No mutation of deleted account |
| 43 | Email verification and request supersession | Only current request eligible |
| 44 | Notification read and deletion | No notification recreation |
| 45 | Clear all and new notification | Preserve notifications outside cutoff |
| 46 | Mark all as read and new notification | Preserve notifications outside cutoff |
| 47 | Two workers claiming same event | One valid claim owner |
| 48 | Expired lease and new worker claim | Reject stale worker updates |
| 49 | Concurrent revision increments | No lost increments |
| 50 | Concurrent rate-limit requests | Atomic limit enforcement |

# 131. Transaction Failure Behavior

| Failure | Required Behavior |
|---|---|
| Business validation failure | No business commit |
| Authorization failure | No unauthorized mutation |
| Required notification failure | Rollback |
| Required outbox persistence failure | Rollback |
| Required revision failure | Rollback |
| Required idempotency failure | Rollback |
| Deferred constraint failure | Rollback |
| Confirmed transaction timeout | Rollback and classify |
| Deadlock | Rollback and eligible retry |
| Serialization failure | Rollback and eligible retry |
| Unknown commit | Reconcile before retry |
| Post-commit email failure | Preserve business commit |
| Post-commit retrieval failure | Preserve business commit |
| External reconciliation failure | Do not falsely acknowledge full deletion durability |

# 132. Transaction Monitoring

The technical monitoring architecture shall observe:

- Transaction execution duration.
- Database connection acquisition duration.
- Lock waiting duration.
- Deadlock frequency.
- Serialization failure frequency.
- Transaction retry frequency.
- Transaction timeout frequency.
- Rollback frequency.
- Version conflict frequency.
- Idempotency replay frequency.
- Unknown commit outcomes.
- Email worker lease expiration.
- Email worker retry frequency.
- Stale fencing token rejection.
- Outbox backlog.
- Deletion reconciliation backlog.

Monitoring shall remain restricted to authorized technical operators.

No additional employee-facing transaction monitoring module shall be introduced.

# 133. Transaction Logging Security

Transaction diagnostics shall not expose:

- Plaintext passwords.
- OTP values.
- Raw session tokens.
- Sensitive email payloads.
- Private query messages.
- Private query replies.
- Protected completion remarks.
- Protected rejection instructions.
- Database credentials.
- Authentication secrets.

Technical logs shall use safe operation identifiers, error classifications, request correlation identifiers and sanitized metadata.

# 134. Prohibited Transaction Anti-Patterns

The following shall be prohibited:

1. External API calls inside database transactions.
2. Sending required emails before business commit.
3. Independent repository commits within one business workflow.
4. Using the global Prisma client inside a required transaction.
5. Updating tasks without current authorization validation.
6. Relying solely on cached frontend permissions.
7. Checking uniqueness only in application code.
8. Allocating identifiers using maximum existing values.
9. Holding database locks while waiting for user input.
10. Retrying uncertain operations using new idempotency keys.
11. Automatically retrying ordinary business conflicts.
12. Performing employee deletion through separate per-task commits.
13. Persisting required synchronization revisions after business commit.
14. Allowing stale workers to overwrite current processing state.
15. Silently ignoring required notification persistence failures.
16. Reusing historical assignment relationships.
17. Continuing execution inside an aborted PostgreSQL transaction.
18. Treating provider acceptance as confirmed inbox delivery.
19. Treating local deletion records as independent durable recovery protection.
20. Returning success before the applicable commit and acknowledgment requirements are satisfied.

# 135. Transaction and Concurrency Acceptance Testing

The following 160 scenarios define the approved transaction and concurrency testing scope.

These are planned acceptance scenarios.

They have not been executed.

# 136. Group A — Transaction Atomicity

| Test ID | Test Scenario |
|---|---|
| TXN-001 | Verify complete task generation transaction |
| TXN-002 | Verify rollback when assignment relationship creation fails |
| TXN-003 | Verify rollback when required notification creation fails |
| TXN-004 | Verify rollback when email outbox persistence fails |
| TXN-005 | Verify rollback when synchronization revision update fails |
| TXN-006 | Verify rollback when idempotency persistence fails |
| TXN-007 | Verify rollback on deferred constraint failure |
| TXN-008 | Verify transaction context propagation |
| TXN-009 | Verify repositories cannot independently commit |
| TXN-010 | Verify post-commit email failure preserves business mutation |
| TXN-011 | Verify post-commit retrieval failure preserves business mutation |
| TXN-012 | Verify no success response before successful commit |

# 137. Group B — Optimistic Concurrency

| Test ID | Test Scenario |
|---|---|
| TXN-013 | Verify valid expected task version |
| TXN-014 | Verify stale task version rejection |
| TXN-015 | Verify concurrent task modification |
| TXN-016 | Verify concurrent profile modification |
| TXN-017 | Verify concurrent role modification |
| TXN-018 | Verify stale completion decision rejection |
| TXN-019 | Verify unchanged form submission |
| TXN-020 | Verify failed mutation does not increment version |
| TXN-021 | Verify idempotent replay does not increment version |
| TXN-022 | Verify unauthorized version information is not exposed |

# 138. Group C — Pessimistic Locking

| Test ID | Test Scenario |
|---|---|
| TXN-023 | Verify task row locking |
| TXN-024 | Verify account row locking |
| TXN-025 | Verify registration request locking |
| TXN-026 | Verify completion submission locking |
| TXN-027 | Verify private query locking |
| TXN-028 | Verify OTP challenge locking |
| TXN-029 | Verify deterministic same-type lock ordering |
| TXN-030 | Verify cross-table lock ordering |
| TXN-031 | Verify lock release after rollback |
| TXN-032 | Verify no external network waiting inside transactions |

# 139. Group D — Task Lifecycle Concurrency

| Test ID | Test Scenario |
|---|---|
| TXN-033 | Verify concurrent independent task generation |
| TXN-034 | Verify duplicate task generation prevention |
| TXN-035 | Verify task generation during assignee deletion |
| TXN-036 | Verify task generation during assignee role modification |
| TXN-037 | Verify task generation during assigner demotion |
| TXN-038 | Verify task modification and reassignment conflict |
| TXN-039 | Verify task modification and deletion conflict |
| TXN-040 | Verify concurrent task reassignment |
| TXN-041 | Verify task opening and reassignment |
| TXN-042 | Verify task opening and deletion |
| TXN-043 | Verify task modification during completion submission |
| TXN-044 | Verify recovery of eligible unassigned task |
| TXN-045 | Verify direct Under Review recovery rejection |
| TXN-046 | Verify Completed task mutation rejection |
| TXN-047 | Verify readable identifier uniqueness under concurrent generation |

# 140. Group E — Registration Concurrency

| Test ID | Test Scenario |
|---|---|
| TXN-048 | Verify concurrent initial registration |
| TXN-049 | Verify normalized email uniqueness |
| TXN-050 | Verify concurrent registration reapplication |
| TXN-051 | Verify one pending request per applicant |
| TXN-052 | Verify concurrent registration approvals |
| TXN-053 | Verify concurrent approval and rejection |
| TXN-054 | Verify approval and restricted session revocation |
| TXN-055 | Verify registration decision replay does not duplicate events |

# 141. Group F — Employee Deletion and Role Modification

| Test ID | Test Scenario |
|---|---|
| TXN-056 | Verify atomic employee deletion |
| TXN-057 | Verify employee deletion with task transfer |
| TXN-058 | Verify employee deletion without task transfer |
| TXN-059 | Verify mixed transfer and unassignment |
| TXN-060 | Verify automatic current assigner transfer |
| TXN-061 | Verify employee deletion rollback |
| TXN-062 | Verify concurrent employee deletion requests |
| TXN-063 | Verify employee deletion during task reassignment |
| TXN-064 | Verify employee deletion during login |
| TXN-065 | Verify employee deletion during session creation |
| TXN-066 | Verify stale deletion selection rejection |
| TXN-067 | Verify role modification with personally assigned unfinished tasks |
| TXN-068 | Verify role modification during task assignment |
| TXN-069 | Verify role modification during employee deletion |
| TXN-070 | Verify hidden Completed tasks after employee deletion |

# 142. Group G — Completion Verification

| Test ID | Test Scenario |
|---|---|
| TXN-071 | Verify atomic completion submission |
| TXN-072 | Verify concurrent completion submissions |
| TXN-073 | Verify atomic completion acceptance |
| TXN-074 | Verify atomic completion rejection |
| TXN-075 | Verify concurrent acceptance and rejection |
| TXN-076 | Verify completion resubmission |
| TXN-077 | Verify completion verification after assigner transfer |
| TXN-078 | Verify completion acceptance during employee deletion |
| TXN-079 | Verify completion rejection during employee deletion |
| TXN-080 | Verify accepted completion uniqueness |

# 143. Group H — Private Query Concurrency

| Test ID | Test Scenario |
|---|---|
| TXN-081 | Verify atomic private query creation |
| TXN-082 | Verify concurrent query numbering |
| TXN-083 | Verify query counter rollback |
| TXN-084 | Verify concurrent reply numbering |
| TXN-085 | Verify reply counter rollback |
| TXN-086 | Verify reply and resolution concurrency |
| TXN-087 | Verify resolution and reopening concurrency |
| TXN-088 | Verify reply during relationship closure |
| TXN-089 | Verify reply during task completion |
| TXN-090 | Verify private query mutation during employee deletion |

# 144. Group I — OTP and Account Security

| Test ID | Test Scenario |
|---|---|
| TXN-091 | Verify atomic OTP issuance |
| TXN-092 | Verify concurrent OTP verification |
| TXN-093 | Verify OTP resend and verification conflict |
| TXN-094 | Verify OTP expiration during verification |
| TXN-095 | Verify separately committed failed OTP attempts |
| TXN-096 | Verify maximum failed attempt enforcement |
| TXN-097 | Verify concurrent password changes |
| TXN-098 | Verify password change and recovery conflict |
| TXN-099 | Verify concurrent email uniqueness conflict |
| TXN-100 | Verify email change during employee deletion |
| TXN-101 | Verify email verification during request supersession |
| TXN-102 | Verify atomic rate-limit counter enforcement |

# 145. Group J — Idempotency and Unknown Commit Outcomes

| Test ID | Test Scenario |
|---|---|
| TXN-103 | Verify new idempotency key reservation |
| TXN-104 | Verify identical request replay |
| TXN-105 | Verify different fingerprint conflict |
| TXN-106 | Verify concurrent identical operation keys |
| TXN-107 | Verify reservation rollback |
| TXN-108 | Verify replay authorization |
| TXN-109 | Verify replay after access loss |
| TXN-110 | Verify unknown commit reconciliation |
| TXN-111 | Verify lost response after successful commit |
| TXN-112 | Verify safe retry using original key |
| TXN-113 | Verify expired idempotency window handling |
| TXN-114 | Verify replay does not duplicate side effects |

# 146. Group K — Notification Concurrency

| Test ID | Test Scenario |
|---|---|
| TXN-115 | Verify transactional notification creation |
| TXN-116 | Verify notification event deduplication |
| TXN-117 | Verify concurrent notification read updates |
| TXN-118 | Verify notification read and deletion concurrency |
| TXN-119 | Verify mark-all cutoff behavior |
| TXN-120 | Verify clear-all cutoff behavior |
| TXN-121 | Verify bulk notification atomicity |
| TXN-122 | Verify notification destination invalidation |

# 147. Group L — Email Worker Concurrency

| Test ID | Test Scenario |
|---|---|
| TXN-123 | Verify concurrent worker event claiming |
| TXN-124 | Verify SKIP LOCKED behavior |
| TXN-125 | Verify atomic claim establishment |
| TXN-126 | Verify unique fencing tokens |
| TXN-127 | Verify lease renewal |
| TXN-128 | Verify expired lease recovery |
| TXN-129 | Verify stale worker update rejection |
| TXN-130 | Verify atomic delivery attempt numbering |
| TXN-131 | Verify maximum five delivery attempts |
| TXN-132 | Verify approved retry delays |
| TXN-133 | Verify permanent failure handling |
| TXN-134 | Verify OUTCOME_UNKNOWN handling |
| TXN-135 | Verify expired OTP delivery rejection |
| TXN-136 | Verify superseded or consumed OTP delivery rejection |
| TXN-137 | Verify provider acceptance and business commit independence |

# 148. Group M — Synchronization Revisions

| Test ID | Test Scenario |
|---|---|
| TXN-138 | Verify atomic revision increments |
| TXN-139 | Verify concurrent increments without lost updates |
| TXN-140 | Verify revision rollback |
| TXN-141 | Verify revision authorization scope |
| TXN-142 | Verify idempotent replay does not duplicate increments |

# 149. Group N — Deadlocks and Retries

| Test ID | Test Scenario |
|---|---|
| TXN-143 | Verify PostgreSQL deadlock detection |
| TXN-144 | Verify complete rollback after deadlock |
| TXN-145 | Verify eligible deadlock retry |
| TXN-146 | Verify serialization failure retry |
| TXN-147 | Verify maximum three transaction attempts |
| TXN-148 | Verify retry backoff and jitter |
| TXN-149 | Verify authorization revalidation during retry |
| TXN-150 | Verify business conflicts are not automatically retried |

# 150. Group O — Database Failure and Recovery

| Test ID | Test Scenario |
|---|---|
| TXN-151 | Verify database failure before commit |
| TXN-152 | Verify database connection loss during commit |
| TXN-153 | Verify application termination after commit |
| TXN-154 | Verify standard transaction timeout |
| TXN-155 | Verify complex transaction timeout |
| TXN-156 | Verify sequence gaps after rollback |
| TXN-157 | Verify readable identifier recovery reconciliation |
| TXN-158 | Verify independently durable employee deletion reconciliation |
| TXN-159 | Verify independently durable task deletion reconciliation |
| TXN-160 | Verify concurrent business and worker recovery without integrity violations |

# 151. Acceptance Test Summary

| Test Group | Scenarios |
|---|---:|
| Transaction atomicity | 12 |
| Optimistic concurrency | 10 |
| Pessimistic locking | 10 |
| Task lifecycle concurrency | 15 |
| Registration concurrency | 8 |
| Employee deletion and role modification | 15 |
| Completion verification | 10 |
| Private query concurrency | 10 |
| OTP and account security | 12 |
| Idempotency and unknown commits | 12 |
| Notification concurrency | 8 |
| Email worker concurrency | 15 |
| Synchronization revisions | 5 |
| Deadlocks and retries | 8 |
| Database failure and recovery | 10 |
| Total | 160 |

# 152. Transaction Acceptance Criteria

The transaction and concurrency implementation shall be considered acceptable when:

1. Critical business mutations are atomic.
2. Database constraints remain enforced.
3. Concurrent operations preserve valid business states.
4. Stale versions cannot silently overwrite committed changes.
5. Employee deletion remains locally atomic.
6. Invalid employee assignments cannot commit.
7. Registration decisions remain mutually exclusive.
8. Completion decisions remain mutually exclusive.
9. Private query numbering remains unique.
10. Reply numbering remains unique.
11. Historical relationships cannot be reactivated.
12. Unauthorized private communication cannot commit.
13. OTP challenges cannot be consumed more than once.
14. Failed OTP attempts remain durably recorded.
15. Email uniqueness remains enforced.
16. Idempotent operations do not duplicate business records.
17. Unknown commit outcomes are safely reconciled.
18. Required notifications are persisted transactionally.
19. Required email events are persisted transactionally.
20. Concurrent email workers preserve valid processing ownership.
21. Stale workers cannot overwrite current processing state.
22. Email attempt limits remain enforced.
23. Synchronization increments are not lost.
24. Deadlock recovery remains controlled.
25. Database errors are safely mapped.
26. Transaction durations satisfy approved performance requirements.
27. Independent deletion durability requirements are satisfied.
28. Readable identifiers are not reused after recovery.
29. No unresolved critical concurrency or integrity defect remains.
30. All applicable critical acceptance scenarios pass.

# 153. Requirements That Shall Remain Unchanged

Transaction and concurrency implementation shall not modify:

- Approved employee roles.
- Role hierarchy.
- Task assignment permissions.
- Task lifecycle statuses.
- Current assigner authority.
- Original creator immutability.
- Employee deletion permissions.
- Employee role modification rules.
- Task reassignment rules.
- Unassigned task recovery rules.
- Hidden Completed task rules.
- Private query participation.
- Historical relationship restrictions.
- Completion verification rules.
- Registration approval and reapplication.
- Password security requirements.
- Email change verification requirements.
- OTP configuration.
- Notification ownership.
- Notification categories.
- Notification event policies.
- Synchronization polling intervals.
- Approved database indexing architecture.
- Backup and recovery requirements.
- Approved frontend functionality.

No new business functionality shall be introduced through concurrency control.

# 154. Database Schema Impact

The approved database architecture shall continue to contain 25 tables.

The transaction architecture shall use the existing approved entities.

Required implementation elements include:

- Integer version fields.
- Task query counter.
- Internal query reply counter.
- BIGINT synchronization revisions.
- Idempotency operation keys.
- Canonical request fingerprints.
- Email processing leases.
- Worker fencing tokens.
- Delivery attempt numbers.
- OTP lifecycle information.
- Independent readable identifier sequences.

The approved reply counter shall be reconciled with the finalized logical data dictionary and physical schema.

No additional database table is introduced by this document.

# 155. Implementation Dependencies

## Stage 13.7 — Database Security and Data Retention

The following shall be finalized:

- Database privileges.
- Sensitive transaction information protection.
- Secure idempotency fingerprinting.
- OTP storage protection.
- Session protection.
- Email payload encryption.
- Technical record retention.
- Cleanup eligibility.
- Deletion reconciliation security.

## Stage 13.8 — Migration and Seeding Strategy

The following shall be finalized:

- Migration transaction boundaries.
- Migration locking.
- Schema deployment ordering.
- Migration failure recovery.
- Sequence initialization.
- Seed transaction design.
- Recovery reconciliation procedures.

## Stage 13.9 — Complete Prisma Schema and SQL Migrations

The following shall be implemented:

- Exact version field definitions.
- Counter definitions.
- Partial unique constraints.
- Composite integrity constraints.
- Custom SQL locking queries.
- Deferred constraint triggers.
- Immutable record protection.
- Sequence definitions.
- Worker ownership fields.
- Exact transaction-compatible database mappings.

## Stage 13.10 — Database Acceptance Testing Specifications

The following shall be prepared:

- Executable transaction tests.
- Concurrent integration tests.
- Failure injection tests.
- Deadlock simulation.
- Serialization failure simulation.
- Unknown commit simulation.
- Worker lease tests.
- OTP race condition tests.
- Recovery reconciliation tests.
- Performance and contention measurements.

## Stage 13.11 — Final Database Design Review

The following shall be reviewed:

- Transaction boundary completeness.
- Cross-module consistency.
- Lock dependency consistency.
- Database constraint integration.
- Authorization correctness.
- Worker concurrency correctness.
- Recovery architecture.
- Acceptance testing results.

# 156. Infrastructure Dependencies

The transaction architecture shall additionally depend on:

- PostgreSQL provider capabilities.
- Connection pool configuration.
- Database replication architecture.
- Database failover behavior.
- Application replica configuration.
- Worker replica configuration.
- API gateway timeouts.
- Database connection limits.
- Independent durable deletion reconciliation storage.
- Independent readable identifier high-water preservation.
- Monitoring and alerting infrastructure.

These infrastructure dependencies shall be finalized during the applicable infrastructure design stage.

# 157. Design Limitations and Verification Status

The following limitations shall remain explicitly documented:

- This document defines the approved transaction and concurrency architecture.
- No executable database transaction implementation has been completed by this document.
- Representative SQL and TypeScript examples have not been executed.
- The complete physical schema has not been independently reconciled against every transaction operation.
- The global lock ordering requires implementation-level verification.
- Implicit foreign key, cascade and trigger locking requires review.
- Notification cutoff concurrency requires an exact executable protocol.
- The internal reply counter requires reconciliation with the existing data dictionary.
- Timeout configurations remain subject to performance testing.
- Email retry jitter requires final executable configuration.
- Provider-specific unknown delivery reconciliation remains dependent on provider capabilities.
- Independently durable deletion reconciliation requires a complete external persistence and recovery protocol.
- Readable identifier non-reuse after restoration requires independently durable high-water preservation.
- None of the 160 acceptance scenarios have been executed.
- No project source files have been modified.
- No database records have been modified.

# 158. Final Approval

The following 18 decisions are approved:

1. READ COMMITTED by default, REPEATABLE READ for consistent multi-query reads and selective SERIALIZABLE.
2. Hybrid optimistic and pessimistic concurrency control.
3. Deterministic global lock ordering and ascending primary key ordering.
4. Centralized workflow coordinator with explicit Prisma transaction context.
5. Five-second standard and thirty-second complex transaction timeouts.
6. Maximum three transaction attempts with backoff and jitter.
7. PostgreSQL-backed idempotency with 24-hour validity and canonical fingerprints.
8. Single atomic local employee deletion transaction with shared account-locking protocol.
9. Atomic query and reply counters with composite uniqueness constraints.
10. Independent PostgreSQL BIGINT readable identifier sequences.
11. Required notification persistence within originating business transactions.
12. Transactional email outbox with FOR UPDATE SKIP LOCKED.
13. Sixty-second worker leases, twenty-second renewal and fencing tokens.
14. Maximum five email delivery attempts with approved retry delays.
15. Atomic OTP consumption and separately committed failed verification attempts.
16. Atomic BIGINT synchronization revision increments.
17. Centralized database error mapping and controlled transaction retries.
18. A planned acceptance specification containing 160 transaction and concurrency scenarios.

Additional requirements: None.

# 159. Final Document Status

| Parameter | Status |
|---|---|
| Transaction architecture | Approved |
| Transaction isolation | Approved |
| Optimistic concurrency | Approved |
| Pessimistic concurrency | Approved |
| Lock ordering architecture | Approved |
| Transaction ownership | Approved |
| Employee deletion transaction | Approved local design |
| Task transaction architecture | Approved |
| Registration transaction architecture | Approved |
| Completion transaction architecture | Approved |
| Private query transaction architecture | Approved |
| Account security transaction architecture | Approved |
| Idempotency architecture | Approved |
| Notification transaction architecture | Approved |
| Email worker concurrency | Approved |
| Synchronization architecture | Approved |
| Deadlock recovery | Approved |
| Error handling | Approved |
| Acceptance testing specification | Defined |
| Executable implementation | Pending |
| Actual acceptance testing | Pending |
| Stage 13.6 | Completed at design level |

Document ID: DB-DES-006

Version: 1.0

Final Status: Approved Design

Next Stage: 13.7 — Database Security and Data Retention

END OF DOCUMENT