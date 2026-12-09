# INDEXING AND QUERY OPTIMIZATION

## Document Information

| Parameter | Details |
|---|---|
| Document ID | DB-DES-005 |
| Document Name | Indexing and Query Optimization |
| Version | 1.0 |
| Development Stage | 13.5 |
| Document Status | Approved Design |
| Database | PostgreSQL 18.x |
| ORM | Prisma |
| Backend | NestJS |
| Database Architecture | Single Database, Single Application Schema |
| Total Database Tables | 25 |
| Previous Stage | Physical Database Design and Constraints |
| Next Stage | Transaction and Concurrency Design |

---

# 1. Introduction

This document defines the indexing, database query optimization, search, pagination, aggregation, connection management, performance monitoring and database performance testing architecture of the software.

The database shall support efficient business operations while preserving the approved authorization rules, data integrity constraints, historical relationships, security requirements and transactional consistency.

The software shall initially support approximately 40–50 users while remaining capable of supporting the approved future scalability requirements.

The indexing architecture shall follow a measurement-driven approach. Additional infrastructure and indexes shall not be introduced without a demonstrated requirement.

# 2. Objectives

The objectives of this document are:

- Improve database record retrieval performance.
- Optimize authentication and session validation.
- Optimize task retrieval, filtering and sorting.
- Optimize employee management.
- Optimize registration request management.
- Optimize employee workload calculations.
- Optimize dashboard aggregations.
- Optimize completion verification.
- Optimize private query retrieval.
- Optimize notification retrieval.
- Optimize synchronization revision polling.
- Optimize email outbox processing.
- Prevent unnecessary database queries.
- Prevent N+1 query patterns.
- Maintain bounded database connection usage.
- Preserve authorization during optimized retrieval.
- Prevent unnecessary index storage overhead.
- Maintain acceptable database write performance.
- Support future scalability.
- Establish measurable database performance acceptance criteria.

# 3. Approved Technical Decisions

| Decision | Approved Selection |
|---|---|
| Primary indexing architecture | B-tree, composite, partial and unique indexes with selective GIN |
| Search architecture | PostgreSQL pg_trgm |
| Search debounce | 300 milliseconds |
| Maximum search input | 200 characters |
| Minimum search input | 1 character |
| Pagination | Hybrid offset and cursor pagination |
| Sorting | Deterministic sorting with unique tie-breakers |
| Dashboard aggregation | Live authorized database queries |
| Employee workload | Live grouped aggregation |
| Primary database access | Prisma |
| Advanced database access | Controlled parameterized SQL |
| Connection pooling | Controlled per-process connection pools |
| Initial connection planning budget | 45 connections |
| Query monitoring | pg_stat_statements, execution plans and database metrics |
| Index implementation | Mandatory indexes initially; additional indexes based on testing |
| Performance testing | Approved synthetic dataset |
| Redis | Deferred |
| Materialized views | Deferred |
| Table partitioning | Deferred |
| External search engine | Deferred |
| Additional requirements | None |

# 4. Performance and Scalability Requirements

| Parameter | Target |
|---|---:|
| Initial users | 40–50 |
| Future registered users | 500 |
| Normal concurrent load | 50 users |
| Peak concurrent load | 100 users |
| Stress testing load | 200 users |
| Task testing dataset | 100,000 records |
| Private query testing dataset | 100,000 records |
| Standard API response p95 | ≤ 500 ms |
| Dashboard API response p95 | ≤ 1 second |
| Search response | ≤ 1 second |
| Employee workload retrieval | ≤ 1 second |
| Notification polling interval | 3 seconds |
| Synchronization revision polling interval | 5 seconds |
| Email worker polling interval | 1 second |
| Unexpected server error rate | Less than 0.1% |

These values represent approved performance targets.

Actual performance shall be established through implementation, execution-plan analysis and load testing.

# 5. Database Index Types

## 5.1 B-tree Index

B-tree indexes shall be the primary database index type.

They shall support:

- Equality conditions.
- Range conditions.
- Chronological sorting.
- Identifier lookup.
- Foreign key retrieval.
- Composite filtering.
- Pagination.
- Date-based filtering.

## 5.2 Composite Index

Composite indexes shall support frequently executed queries involving multiple columns.

Examples include:

- Current assignee and generation timestamp.
- Current assigner and generation timestamp.
- Current assignee and task status.
- Recipient and notification creation timestamp.
- Registration status and registration timestamp.
- Account and synchronization domain.

Column ordering shall be selected according to actual query conditions and execution plans.

## 5.3 Unique Index

Unique indexes shall enforce approved uniqueness requirements.

Examples include:

- Normalized live account email.
- Readable Task ID.
- Readable Request ID.
- Google issuer and subject.
- Session token digest.
- Task query number.
- Query reply number.
- Idempotency operation key.
- Notification event receipt key.
- Email delivery attempt number.

Uniqueness requirements shall not be removed for performance reasons.

## 5.4 Partial Index

Partial indexes shall index records satisfying specific lifecycle conditions.

Examples include:

- Unread notifications.
- Unfinished tasks.
- Unassigned tasks.
- Active assignment relationships.
- Pending registration requests.
- Pending completion submissions.
- Accepted completion submissions.
- Active OTP challenges.
- Pending email change requests.
- Retry-ready email outbox events.
- Expired processing lease candidates.

Time-dependent eligibility shall be evaluated using query conditions rather than volatile expressions in index predicates.

## 5.5 Partial Unique Index

Partial unique indexes shall enforce conditional uniqueness.

Examples include:

- One protected Admin account.
- One protected Head account.
- One pending registration request per applicant.
- One active assignment relationship per task.
- One pending completion submission per task.
- One accepted completion submission per task.
- One pending email change request per target.
- One active OTP challenge per secure operation scope and purpose.

The predicates shall follow the approved physical database constraints.

## 5.6 GIN Index

GIN indexes using PostgreSQL trigram operator classes shall support approved substring search requirements.

They shall be introduced selectively for frequently searched text fields.

## 5.7 Expression Index

Expression indexes shall support normalized search expressions where appropriate.

For example:

```sql
lower(title)
```

The production query expression shall match the indexed expression.

## 5.8 Covering Index

Covering indexes using included columns may be introduced when execution plans demonstrate a meaningful reduction in heap access.

Sensitive information shall not be included unnecessarily.

## 5.9 Deferred Index Types

The following index types shall not be introduced initially without a demonstrated requirement:

- BRIN.
- Hash.
- GiST.
- SP-GiST.

# 6. General Indexing Principles

The following principles shall apply:

1. Frequently accessed identifiers shall be indexed.
2. Frequently joined foreign keys shall be evaluated for indexing.
3. Frequently executed filter combinations shall be supported by suitable composite indexes.
4. Primary key and unique constraint indexes shall not be duplicated.
5. Standalone indexes on low-selectivity fields shall not be introduced without justification.
6. Partial indexes shall be preferred where a small lifecycle-specific subset is frequently accessed.
7. Indexes shall not be created for every database column.
8. Indexes shall support approved authorization conditions.
9. Indexes shall not expose unnecessary sensitive information.
10. Redundant and overlapping indexes shall be consolidated.
11. Index storage overhead shall be monitored.
12. Write performance shall be evaluated alongside read performance.
13. Index effectiveness shall be verified through execution plans.
14. Mandatory integrity indexes shall be retained regardless of usage statistics.
15. Additional performance indexes shall require measurable justification.

# 7. Index Naming Convention

Index names shall follow the approved physical database naming conventions.

| Prefix | Purpose |
|---|---|
| pk_ | Primary key |
| uq_ | Unique constraint or unique index |
| idx_ | Standard performance index |
| fk_ | Foreign key constraint |
| ck_ | Check constraint |

Illustrative names:

```text
idx_tasks_assignee_created
idx_tasks_assigner_created
idx_tasks_unassigned_assigner
idx_notifications_unread
idx_completion_accepted_date
idx_outbox_ready
```

Partial and composite indexes shall use descriptive names indicating their purpose.

The final names shall remain consistent with DB-DES-004 and PostgreSQL identifier length restrictions.

# 8. Index Implementation Classification

Indexes shall be classified into three categories.

## 8.1 Mandatory Integrity Indexes

Indexes required to enforce primary keys, unique constraints and conditional uniqueness.

These shall be implemented during the initial database migrations.

## 8.2 Baseline Performance Indexes

Indexes required for critical and frequently executed business operations.

These shall be included in the initial database implementation.

## 8.3 Conditional Performance Indexes

Indexes that may improve performance but require execution-plan and workload verification.

These shall be evaluated during performance testing.

The following table-wise registry describes the approved indexing design. Column names shall be reconciled with the finalized logical and physical database definitions before SQL migration generation.

# 9. Table 1 — account_identities

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Permanent identity ID | Primary key | Mandatory |
| Deleted timestamp | Partial B-tree | Conditional |

## Supported Operations

- Permanent identity lookup.
- Historical relationship validation.
- Deleted identity identification.
- Recovery reconciliation.
- Historical referential integrity.

The deleted timestamp index shall be considered for records having a non-null deletion timestamp.

No personal name or email search index shall be introduced because permanent identity records shall contain only approved minimal identity information.

# 10. Table 2 — accounts

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Account identity ID | Primary key | Mandatory |
| Normalized email | Unique B-tree | Mandatory |
| Protected Admin role | Partial unique | Mandatory |
| Protected Head role | Partial unique | Mandatory |
| Active role, full name, ID | Composite partial B-tree | Baseline |
| Normalized full name | GIN trigram | Conditional |
| Normalized email | GIN trigram | Conditional |

## Supported Operations

- Email-based authentication.
- Account lookup.
- Email uniqueness validation.
- Employee Management.
- Employee name search.
- Employee email search.
- Role-based filtering.
- Active employee retrieval.
- Assignment candidate retrieval.
- Employee counts.
- Role modification.
- Employee deletion.

The account primary key shall remain the shared permanent identity UUID.

Normalized email uniqueness shall apply across existing live accounts, including restricted applicant accounts.

Historical deleted identity records shall not prevent legitimate reuse of an email address.

# 11. Table 3 — password_credentials

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Account ID | Primary key | Mandatory |

## Supported Operations

- Password authentication.
- Password change.
- Password recovery.
- Credential replacement.
- Account deletion.

Password hashes shall not receive independent search indexes.

No additional performance index is initially required.

# 12. Table 4 — google_identities

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Association primary key | Primary key | Mandatory |
| Issuer and subject | Composite unique | Mandatory |
| Account ID | Unique | Mandatory |

## Supported Operations

- Google authentication.
- Provider identity lookup.
- Existing account association validation.
- Duplicate Google identity prevention.
- Account deletion.

The account uniqueness requirement shall preserve the approved one-to-zero-or-one Google association relationship.

Where the finalized physical model uses the account ID itself as the primary key, an additional duplicate account uniqueness index shall not be created.

# 13. Table 5 — sessions

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Session ID | Primary key | Mandatory |
| Session token digest | Unique | Mandatory |
| Account ID | B-tree | Baseline |
| Expiration timestamp | B-tree | Baseline |

## Supported Operations

- Session authentication.
- Session validation.
- Logout.
- Account-wide session revocation.
- Password change session invalidation.
- Email change session invalidation.
- Registration approval session invalidation.
- Employee deletion.
- Expired session cleanup.

Session validation shall use indexed token digest lookup.

Raw session tokens shall never be stored or indexed.

# 14. Table 6 — otp_challenges

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Challenge ID | Primary key | Mandatory |
| Secure operation scope and purpose | Partial unique | Mandatory |
| Associated identity | B-tree | Baseline |
| Expiration timestamp | B-tree | Baseline |
| Associated email change request | B-tree | Baseline, where modeled |

## Supported Operations

- Registration verification.
- Password recovery verification.
- Email change verification.
- OTP resend.
- Challenge invalidation.
- Challenge expiration.
- Account deletion reconciliation.

Pre-registration verification challenges may exist without a permanent account identity.

Active challenge uniqueness shall be based on the approved explicit lifecycle conditions.

Expiration shall be checked independently during retrieval, verification and email delivery.

OTP values shall not be searchable.

# 15. Table 7 — email_change_requests

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Request ID | Primary key | Mandatory |
| Target identity for pending requests | Partial unique | Mandatory |
| Target identity and creation timestamp | Composite B-tree | Baseline |
| Initiating identity | B-tree | Baseline |
| Pending expiration timestamp | Partial B-tree | Baseline |

## Supported Operations

- Pending email change retrieval.
- Email change verification.
- Request supersession.
- Request expiration.
- Initiator authorization revalidation.
- Employee deletion.
- Target account eligibility validation.

Only the approved pending request shall remain eligible for verification.

The indexing design shall not change the approved email change OTP issuance workflow.

# 16. Table 8 — registration_requests

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Internal request ID | Primary key | Mandatory |
| Readable Request ID | Unique | Mandatory |
| Applicant identity for pending requests | Partial unique | Mandatory |
| Applicant identity for approved requests | Partial unique | Mandatory |
| Applicant identity and creation timestamp | Composite B-tree | Baseline |
| Status, creation timestamp and ID | Composite B-tree | Baseline |
| Requested role and creation timestamp | Composite B-tree | Conditional |
| Reviewer identity | B-tree | Baseline |
| Decision timestamp | B-tree | Conditional |
| Normalized submitted name | GIN trigram | Conditional |
| Normalized submitted email | GIN trigram | Conditional |

## Supported Operations

- Registration request retrieval.
- Pending request validation.
- Registration approval.
- Registration rejection.
- Registration reapplication.
- Previous registration attempt retrieval.
- Request Log search.
- Status filtering.
- Requested role filtering.
- Registration date filtering.
- Decision date filtering.
- Registration dashboard counts.

Historical registration attempts shall remain associated with the original permanent applicant identity.

Historical searches shall use approved immutable registration snapshots.

# 17. Table 9 — tasks

The tasks table shall receive particular optimization attention because it supports the majority of business operations.

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Internal Task ID | Primary key | Mandatory |
| Readable Task ID | Unique | Mandatory |
| Original creator identity | B-tree | Baseline |
| Current assigner, generation timestamp, ID | Composite B-tree | Baseline |
| Current assignee, generation timestamp, ID | Composite B-tree | Baseline |
| Generation timestamp and ID | Composite B-tree | Baseline |
| Task Date and ID | Composite B-tree | Baseline |
| Current assignee and status | Composite B-tree | Baseline |
| Current assigner and status | Composite B-tree | Baseline |
| Status and generation timestamp | Composite B-tree | Conditional |
| Priority and generation timestamp | Composite B-tree | Conditional |
| Normalized For field | B-tree | Baseline |
| Normalized title | GIN trigram | Conditional |
| Normalized For field | GIN trigram | Conditional |
| Unassigned unfinished tasks | Partial B-tree | Baseline |
| Unfinished employee assignments | Partial B-tree | Baseline candidate |
| Unfinished managed tasks | Partial B-tree | Conditional |
| Urgent unfinished tasks | Partial B-tree | Conditional |
| Tasks awaiting verification | Partial B-tree | Conditional |

## Supported Operations

- Task Log.
- My Tasks.
- Managed by Me.
- Task Details.
- Task generation.
- Task modification.
- Task reassignment.
- Unassigned task recovery.
- Task deletion.
- Employee workload.
- Assignment candidate workload.
- Dashboard aggregation.
- Company distribution.
- Task age.
- Recent Tasks.
- Completion verification.
- Employee deletion workflows.
- Current assigner transfer.

Overlapping full and partial indexes shall be evaluated together.

The final migration shall not automatically implement every candidate index if a smaller index set satisfies the same workload.

# 18. Table 10 — assignment_relationships

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Relationship ID | Primary key | Mandatory |
| Task ID for active relationships | Partial unique | Mandatory |
| Relationship ID, Task ID and employee identity | Composite unique | Mandatory where referenced |
| Task ID and relationship creation timestamp | Composite B-tree | Baseline |
| Employee identity and Task ID | Composite B-tree | Baseline |
| Assigner identity and Task ID | Composite B-tree | Baseline |

## Supported Operations

- Current relationship lookup.
- Historical relationship retrieval.
- Reassignment.
- Current assigner transfer.
- Private query authorization.
- Completion submission validation.
- Employee deletion.
- Task deletion.

Active relationship state shall be derived from the absence of a closing timestamp.

Completed status shall independently prevent communication even when the final assignment relationship remains active.

# 19. Table 11 — task_reassignment_history

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| History record ID | Primary key | Mandatory |
| Task ID and creation timestamp | Composite B-tree | Baseline |
| Previous employee identity | B-tree | Baseline |
| Replacement employee identity | B-tree | Baseline |
| Acting identity | B-tree | Conditional |

## Supported Operations

- Reassignment history retrieval.
- Historical employee references.
- Internal accountability.
- Task deletion cascade.
- Referential integrity.

This table shall not introduce a separate employee-facing audit module.

# 20. Table 12 — completion_submissions

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Submission ID | Primary key | Mandatory |
| Task ID for pending submissions | Partial unique | Mandatory |
| Task ID for accepted submissions | Partial unique | Mandatory |
| Task ID and submission timestamp | Composite B-tree | Baseline |
| Assignment relationship ID | B-tree | Baseline |
| Submitting identity and submission timestamp | Composite B-tree | Baseline |
| Reviewing identity | B-tree | Conditional |
| Accepted review timestamp and Task ID | Partial composite B-tree | Baseline |
| Pending submission timestamp and Task ID | Partial composite B-tree | Baseline |

## Supported Operations

- Completion submission.
- Completion resubmission.
- Completion verification.
- Completion rejection.
- Accepted completion retrieval.
- Completion history.
- Completion trends.
- Hidden Completed task evaluation.
- Employee deletion.
- Task deletion.

The accepted completion submission shall remain the authoritative source of:

- Completed employee identity.
- Completion approval timestamp.
- Completion approval information.

These values shall not be duplicated in the tasks table solely for query optimization.

# 21. Table 13 — task_queries

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Query ID | Primary key | Mandatory |
| Task ID and query number | Composite unique | Mandatory |
| Assignment relationship ID and status | Composite B-tree | Baseline |
| Creating identity | B-tree | Conditional |
| Latest message author identity | B-tree | Conditional |
| Relationship ID and latest message timestamp for open queries | Partial composite B-tree | Baseline |
| Resolution actor identity | B-tree | Conditional |
| Reopening actor identity | B-tree | Conditional |

## Supported Operations

- Private query retrieval.
- Task-specific query ordering.
- Relationship-specific query retrieval.
- Open and resolved query filtering.
- Awaiting-my-reply calculation.
- Historical query access.
- Query resolution.
- Query reopening.
- Task deletion.

Private query messages shall not receive general full-text or trigram search indexes.

# 22. Table 14 — query_replies

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Reply ID | Primary key | Mandatory |
| Query ID and reply number | Composite unique | Mandatory |
| Author identity | B-tree | Conditional |

## Supported Operations

- Sequential reply retrieval.
- Chronological conversation display.
- Reply pagination.
- Historical author references.
- Task query deletion.

The composite unique index shall support query-specific reply retrieval.

An additional standalone query ID index shall not be created if the composite index adequately supports the same operations.

# 23. Table 15 — notifications

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Notification ID | Primary key | Mandatory |
| Recipient, creation timestamp and ID | Composite B-tree | Baseline |
| Recipient, creation timestamp and ID for unread records | Partial composite B-tree | Baseline |
| Recipient, category and creation timestamp | Composite B-tree | Baseline |
| Typed destination foreign keys | Selective B-tree | Baseline or conditional |
| Safe searchable title | GIN trigram | Conditional |
| Safe searchable summary | GIN trigram | Conditional |

## Supported Operations

- Notification bell.
- Latest five notifications.
- Total notification count.
- Unread notification count.
- Notification center.
- Read and unread filtering.
- Category filtering.
- Notification search.
- Mark as read.
- Mark all as read.
- Individual deletion.
- Clear all.
- Destination invalidation.

Notification search shall operate only on information the recipient is currently authorized to receive.

Indexes shall not permit matching protected information that is no longer available through the notification preview policy.

# 24. Table 16 — notification_effect_tasks

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Notification ID and Task ID | Composite primary key | Mandatory |
| Task ID and Notification ID | Reverse composite B-tree | Baseline |

## Supported Operations

- Bulk notification task associations.
- Authorized affected task retrieval.
- Task deletion.
- Notification deletion.
- Destination invalidation.

Affected task counts and destination results shall include only currently authorized information.

# 25. Table 17 — notification_event_receipts

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Receipt ID | Primary key | Mandatory |
| Business event, recipient identity and event type | Composite unique | Mandatory |
| Creation timestamp | B-tree | Baseline |

Additional delivery channel or destination identity components shall be included in the deduplication key wherever required by the approved physical model.

## Supported Operations

- Business event deduplication.
- Notification replay prevention.
- Notification creation validation.
- Receipt retention cleanup.

Deleting a personal notification shall not delete its independent event receipt.

# 26. Table 18 — email_outbox

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Outbox event ID | Primary key | Mandatory |
| Logical delivery event key | Unique | Mandatory |
| Next attempt timestamp and ID for ready states | Partial composite B-tree | Baseline |
| Lease expiration timestamp and ID for processing states | Partial composite B-tree | Baseline |
| OTP challenge reference | B-tree | Baseline |
| Terminal lifecycle timestamp | Partial B-tree | Baseline |

## Supported Operations

- Email event creation.
- Email event deduplication.
- Ready event retrieval.
- Retry scheduling.
- Worker batch claiming.
- Expired lease recovery.
- OTP event cancellation.
- Terminal event cleanup.

The worker shall not repeatedly scan terminal email events.

Encrypted sensitive payloads shall not receive search indexes.

# 27. Table 19 — email_delivery_attempts

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Attempt ID | Primary key | Mandatory |
| Outbox event ID and attempt number | Composite unique | Mandatory |
| Attempt outcome | B-tree | Conditional |

## Supported Operations

- Delivery attempt history.
- Retry evaluation.
- Provider acceptance tracking.
- Failed attempt tracking.
- Unknown delivery outcome reconciliation.
- Technical monitoring.

The OUTCOME_UNKNOWN state shall remain supported.

Outcome-based indexes shall be introduced only if operational monitoring requires them.

# 28. Table 20 — synchronization_revisions

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Account ID and synchronization domain | Composite primary key | Mandatory |

## Supported Operations

- Account-specific revision retrieval.
- Domain-specific revision retrieval.
- Atomic revision increment.
- Account deletion.
- Authorization invalidation.

The composite primary key shall support retrieval of all approved synchronization domains belonging to a live account.

No additional index is initially required.

# 29. Table 21 — idempotency_records

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Record ID | Primary key | Mandatory |
| Actor scope, operation and idempotency key | Composite unique | Mandatory |
| Expiration timestamp | B-tree | Baseline |

## Supported Operations

- Idempotent mutation processing.
- Replay detection.
- Duplicate operation prevention.
- Unknown commit reconciliation.
- Expired record cleanup.

The approved 24-hour idempotency window shall remain unchanged.

No sensitive request payload shall be indexed.

# 30. Table 22 — rate_limit_counters

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Counter ID | Primary key | Mandatory |
| Policy, secure scope and window | Composite unique | Mandatory |
| Expiration timestamp | B-tree | Baseline |

## Supported Operations

- Authentication rate limiting.
- OTP rate limiting.
- Password recovery rate limiting.
- Registration rate limiting.
- Other approved security operation limits.
- Atomic counter retrieval and updates.
- Expired counter cleanup.

The exact counter key shall include all scope and operation components required by the approved physical model.

# 31. Table 23 — employee_deletion_records

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Record ID | Primary key | Mandatory |
| Deleted permanent identity | Unique | Mandatory |
| Acting identity | B-tree | Conditional |
| Deletion timestamp | B-tree | Baseline |

## Supported Operations

- Employee deletion accountability.
- Deleted identity lookup.
- Historical actor references.
- Recovery reconciliation.

These records shall remain internal and shall not introduce a historical employee browsing interface.

# 32. Table 24 — task_deletion_records

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Record ID | Primary key | Mandatory |
| Deleted internal Task ID | Unique | Mandatory |
| Deleted readable Task ID | Unique | Mandatory |
| Deletion timestamp | B-tree | Baseline |
| Referenced permanent identities | Selective B-tree | Conditional |

## Supported Operations

- Permanent task deletion accountability.
- Deleted task identification.
- Readable identifier reconciliation.
- Recovery reconciliation.

The deleted Task ID shall not reference a nonexistent live task through a foreign key.

The unique index in this table shall not be treated as sufficient by itself to prevent identifier reuse across restored database states.

# 33. Table 25 — deletion_reconciliation_records

## Index Registry

| Indexed Information | Index Type | Classification |
|---|---|---|
| Reconciliation record ID | Primary key | Mandatory |
| Employee deletion reference | Partial unique | Mandatory |
| Task deletion reference | Partial unique | Mandatory |
| Reconciliation status and creation timestamp | Composite B-tree | Baseline |
| External reconciliation identifier | Unique where applicable | Mandatory |

## Supported Operations

- Employee deletion reconciliation.
- Task deletion reconciliation.
- Pending reconciliation retrieval.
- Recovery processing.
- External event deduplication.
- Recovery completion validation.

Local reconciliation indexes shall not replace the approved independently durable deletion reconciliation mechanism.

# 34. Representative PostgreSQL Index Definitions

The following definitions establish the intended SQL implementation patterns.

They are representative definitions and shall be reconciled with the exact approved physical column and enum names during Stage 13.9.

## 34.1 My Tasks

```sql
CREATE INDEX idx_tasks_assignee_created
ON tasks (
    current_assignee_id,
    created_at DESC,
    id DESC
);
```

## 34.2 Managed by Me

```sql
CREATE INDEX idx_tasks_assigner_created
ON tasks (
    current_assigner_id,
    created_at DESC,
    id DESC
);
```

## 34.3 Unassigned Unfinished Tasks

```sql
CREATE INDEX idx_tasks_unassigned_assigner
ON tasks (
    current_assigner_id,
    created_at DESC,
    id DESC
)
WHERE current_assignee_id IS NULL
AND status <> 'COMPLETED';
```

## 34.4 Unfinished Employee Workload

```sql
CREATE INDEX idx_tasks_unfinished_assignee
ON tasks (
    current_assignee_id,
    status
)
WHERE current_assignee_id IS NOT NULL
AND status <> 'COMPLETED';
```

## 34.5 Active Assignment Relationship

```sql
CREATE UNIQUE INDEX uq_assignment_relationship_active
ON assignment_relationships (task_id)
WHERE closed_at IS NULL;
```

## 34.6 Unread Notifications

```sql
CREATE INDEX idx_notifications_unread
ON notifications (
    recipient_id,
    created_at DESC,
    id DESC
)
WHERE read_at IS NULL;
```

## 34.7 Accepted Completion Date

```sql
CREATE INDEX idx_completion_accepted_date
ON completion_submissions (
    reviewed_at,
    task_id
)
WHERE status = 'ACCEPTED';
```

## 34.8 Ready Email Outbox Events

```sql
CREATE INDEX idx_outbox_ready
ON email_outbox (
    next_attempt_at,
    id
)
WHERE status IN (
    'PENDING',
    'RETRY_SCHEDULED'
);
```

## 34.9 Processing Lease Recovery

```sql
CREATE INDEX idx_outbox_processing_lease
ON email_outbox (
    lease_expires_at,
    id
)
WHERE status = 'PROCESSING';
```

## 34.10 Task Title Search

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX idx_tasks_title_trgm
ON tasks
USING GIN (
    lower(title) gin_trgm_ops
);
```

These SQL examples have not been executed and do not constitute the final migration files.

# 35. Composite Index Column Ordering

Composite index ordering shall reflect frequently executed query patterns.

The general preferred ordering is:

1. Frequently used equality conditions.
2. Additional equality conditions.
3. Range conditions or sorting columns.
4. Unique deterministic tie-breaker where required.

Example:

```sql
CREATE INDEX idx_tasks_assignee_status_created
ON tasks (
    current_assignee_id,
    status,
    created_at DESC,
    id DESC
);
```

This index may efficiently support:

- Assignee-specific retrieval.
- Assignee and status filtering.
- Assignee and status with chronological sorting.
- Assignee and status with generation date filtering.

It shall not automatically be assumed to provide efficient global status-only or date-only retrieval.

The PostgreSQL query planner, data distribution, selectivity and actual execution plans shall determine the final suitability.

# 36. Database Query Execution Architecture

The database query execution workflow shall be:

```text
Frontend Request
    ↓
NestJS Controller
    ↓
Request Validation
    ↓
Authentication
    ↓
Authorization Policy
    ↓
Authorized Query Scope
    ↓
Application Read Service
    ↓
Repository
    ↓
Prisma or Parameterized SQL
    ↓
PostgreSQL Query Planner
    ↓
Database Tables and Indexes
    ↓
Authorized Result Projection
    ↓
Response DTO
    ↓
Frontend
```

Authorization shall be incorporated into database retrieval before pagination and aggregation.

The frontend shall not be responsible for removing unauthorized database records.

# 37. Search Architecture

The approved search architecture shall use PostgreSQL B-tree indexes combined with selective pg_trgm GIN indexes.

No external search engine shall be introduced initially.

The search implementation shall support:

- Exact identifier matching.
- Partial identifier matching where required.
- Case-insensitive text search.
- Employee name search.
- Employee email search.
- Task title search.
- Company search.
- Registration snapshot search.
- Authorized notification search.

Fuzzy matching, automatic spelling correction and relevance-based ranking are not additional approved functional requirements.

# 38. PostgreSQL Trigram Extension

The PostgreSQL pg_trgm extension shall support optimized substring searches.

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

Illustrative indexed search:

```sql
SELECT id, title
FROM tasks
WHERE lower(title) LIKE '%inspection%';
```

The production implementation shall use parameterized search values.

User-provided wildcard characters shall be escaped where literal substring matching is intended.

Search expressions shall match the corresponding index expressions.

The hosting provider shall be evaluated for extension availability during infrastructure design.

# 39. Searchable Fields

| Module | Approved Searchable Information |
|---|---|
| Task Log | Task ID, Title, For, Current Assigner, Assignee |
| My Tasks | Task ID, Title, For |
| Employee Management | Employee ID, Name, Email |
| Request Log | Request ID, Submitted Name, Submitted Email |
| Assignment Candidates | Employee Name and approved role information |
| Notifications | Authorized safe title and summary |

Search shall remain within approved module-specific scopes.

No global cross-module search feature shall be introduced.

# 40. Protected and Non-Searchable Information

The general search architecture shall not expose or index the following information for user-facing search:

- Password hashes.
- OTP values.
- Raw session tokens.
- Sensitive authentication payloads.
- Encrypted email outbox payloads.
- Private query messages.
- Private query replies.
- Protected completion remarks.
- Protected rejection instructions.
- Internal deletion accountability content.
- Idempotency payload information.
- Technical security secrets.

Technical lookup indexes on secure digests and identifiers shall remain permitted where required for authentication, verification or integrity.

# 41. Search Request Configuration

| Parameter | Approved Value |
|---|---:|
| Frontend debounce | 300 ms |
| Minimum search input | 1 character |
| Maximum search input | 200 characters |
| General default page size | 25 records |
| General maximum page size | 100 records |

The frontend shall:

- Debounce rapidly changing search input.
- Cancel obsolete requests where possible.
- Ignore outdated responses.
- Preserve the current authorized filter scope.
- Reset pagination appropriately when search criteria change.
- Display only the latest valid response.

The backend shall independently validate search length and request parameters.

Empty search shall return the authorized filtered list.

One-character and two-character searches shall remain supported.

Short searches may not benefit significantly from trigram indexes and shall use appropriate bounded query strategies.

# 42. Search Authorization

Search shall not expose unauthorized information through:

- Returned records.
- Result counts.
- Pagination totals.
- Search suggestions.
- Employee names.
- Task identifiers.
- Notification previews.
- Error messages.
- Protected relationship metadata.

Authorization shall be applied before calculating search totals.

Search queries shall use the same approved visibility rules as ordinary module retrieval.

# 43. Pagination Architecture

The approved pagination architecture shall use a hybrid approach.

Offset pagination shall be used where conventional page-number navigation is required.

Cursor pagination shall be used for suitable chronological or sequential retrieval.

The pagination implementation shall remain consistent with the approved UI designs.

# 44. Module-Wise Pagination Strategy

| Module | Pagination Strategy |
|---|---|
| Task Log | Offset pagination initially |
| My Tasks | Offset pagination initially |
| Employee Management | Offset pagination |
| Request Log | Offset pagination |
| Notifications | Cursor pagination |
| Completion history | Cursor pagination where required |
| Private queries | Cursor pagination where required |
| Query replies | Sequential reply-number cursor |
| Assignment candidate search | Bounded paginated retrieval |
| Email outbox processing | Ordered batch retrieval |
| Dashboard Recent Tasks | Fixed limit of five |
| Notification bell | Fixed limit of five |

No additional visible pagination controls shall be introduced without alignment with the approved screen designs.

# 45. Approved Pagination Limits

| Module | Default Limit | Maximum Limit |
|---|---:|---:|
| Task Log | 25 | 100 |
| My Tasks | 25 | 100 |
| Employee Management | 25 | 100 |
| Request Log | 25 | 100 |
| Notifications | 25 | 100 |
| Private queries | 20 | 50 |
| Query replies | 50 | 100 |
| Completion history | 20 | 50 |
| Assignment candidate search | 25 | 50 |
| Recent Tasks | 5 | 5 |
| Notification bell | 5 | 5 |

These limits shall apply to individual retrieval requests.

They shall not restrict the total number of tasks, queries, replies, notifications or registration attempts an authorized user may create.

# 46. Offset Pagination

Offset pagination shall support conventional page-number navigation.

Illustrative SQL:

```sql
SELECT id, title, status
FROM authorized_tasks
ORDER BY created_at DESC, id DESC
LIMIT 25
OFFSET 50;
```

The authorized_tasks expression represents an authorized query scope, not a new physical table.

Offset pagination shall validate:

- Page number.
- Page size.
- Maximum permitted page size.
- Sort field.
- Sort direction.
- Authorized filter conditions.

Deep offset performance shall be evaluated using the approved testing dataset.

Offset pagination may experience shifting results when concurrent insertions or deletions occur.

Deterministic sorting shall not be interpreted as a guarantee of an immutable result snapshot across multiple requests.

# 47. Cursor Pagination

Cursor pagination shall retrieve subsequent records using a stable ordering boundary.

Illustrative SQL:

```sql
SELECT id, created_at, read_at
FROM notifications
WHERE recipient_id = :account_id
AND (created_at, id) < (
    :cursor_created_at,
    :cursor_id
)
ORDER BY created_at DESC, id DESC
LIMIT 25;
```

Cursor information shall be validated by the backend.

Cursor retrieval shall:

- Reapply current authorization.
- Preserve compatible filter and sorting conditions.
- Reject malformed cursor information.
- Avoid treating cursor values as authorization credentials.
- Support deterministic chronological retrieval.

The exact cursor encoding and API response format shall be finalized during API design.

# 48. Deterministic Sorting

Every paginated query shall use deterministic ordering.

Example:

```sql
ORDER BY created_at DESC, id DESC
```

The unique tie-breaker shall prevent ambiguous ordering when multiple records share the same timestamp.

| Information | Default Ordering |
|---|---|
| Tasks | Generation timestamp and ID |
| Registration requests | Registration timestamp and ID |
| Notifications | Creation timestamp and ID |
| Completion submissions | Submission timestamp and ID |
| Private queries | Query number |
| Query replies | Reply number |
| Assignment history | Creation timestamp and ID |
| Email outbox events | Next eligible attempt timestamp and ID |

User-selected sorting shall include an appropriate deterministic tie-breaker.

Nullable sort fields shall use an explicitly defined null ordering policy where necessary.

# 49. Sorting Security

Dynamic sorting shall use backend-controlled allowlists.

User-provided sort column names shall not be directly concatenated into SQL statements.

The backend shall validate:

- Requested sort field.
- Sort direction.
- Module compatibility.
- Authorization requirements.
- Pagination compatibility.

Unsupported sorting requests shall be rejected using the approved API validation architecture.

# 50. Authorization-Aware Query Architecture

Database optimization shall preserve all approved role-based access rules.

| Role | Primary Task Retrieval Scope |
|---|---|
| Admin | All authorized visible tasks |
| Head | Personally assigned tasks, authorized Member tasks and managed unassigned tasks |
| HOD | Personally assigned tasks, authorized Member tasks and managed unassigned tasks |
| Member | Personally assigned tasks |

All approved current assigner, historical visibility and employee deletion rules shall additionally apply.

Admin visibility shall not override:

- Hidden Completed task restrictions.
- Private query participant restrictions.
- Personal notification ownership.
- Protected account security information.
- Current assigner mutation authority.

# 51. Restricted Aggregate Access

Head's approved restricted access to unfinished personally assigned HOD task counts shall use a dedicated aggregate query.

The query shall return only the approved aggregate count within the permitted employee deletion or role modification workflow.

It shall not retrieve or expose:

- Individual Task IDs.
- Task titles.
- Task descriptions.
- Company names.
- Individual task priorities.
- Individual task statuses.
- Task Details destinations.

The restricted aggregate shall not become available through general Dashboard, Task Log or Employee Management retrieval.

# 52. Hidden Completed Task Optimization

Completed tasks associated with permanently deleted employees shall remain inaccessible to every role.

The authoritative completed employee identity shall be derived from the Accepted completion submission.

The query shall evaluate:

```text
Completed Task
    ↓
Accepted Completion Submission
    ↓
Submitting Permanent Identity
    ↓
Permanent Identity Deletion State
    ↓
Approved Visibility Decision
```

The current assignee field shall not be the sole source of this visibility decision.

The hidden Completed task restriction shall apply to:

- Task Log.
- My Tasks.
- Managed by Me.
- Dashboard totals.
- Completion trends.
- Company distribution.
- Employee workload.
- Recent Tasks.
- Search results.
- Notification destinations.
- Authorized aggregate counts.

No additional hidden-task flag shall be introduced initially.

# 53. Task Log Query Optimization

Task Log retrieval shall combine approved authorization conditions with user-selected search, filtering, sorting and pagination.

| Filter | Retrieval Strategy |
|---|---|
| Status | Enum condition |
| Priority | Enum condition |
| Current Assignee | Indexed identity condition |
| Current Assigner | Indexed identity condition |
| For | Normalized company condition |
| Task Date | Date range |
| Completion Date | Accepted submission review date |
| Assigned to Me | Current assignee condition |
| Managed by Me | Current assigner condition |
| All Accessible | Authorized role-specific scope |
| Search | Indexed identifier and text conditions |

Task Log queries shall retrieve only required list fields.

Full task descriptions, private conversations and completion remarks shall not be retrieved unnecessarily.

# 54. My Tasks Query Optimization

My Tasks shall primarily use the current employee identity.

```sql
WHERE current_assignee_id = :employee_id
```

The query shall additionally apply:

- Active account authorization.
- Approved task visibility.
- Hidden Completed restrictions.
- Status filtering.
- Priority filtering.
- Date filtering.
- Search.
- Sorting.
- Pagination.

Retrieving the My Tasks list shall not change task status.

Only the approved deliberate task-opening operation may initiate the corresponding lifecycle transition.

# 55. Managed by Me Query Optimization

Managed by Me shall primarily use the current assigner identity.

```sql
WHERE current_assigner_id = :employee_id
```

The query shall include:

- Currently managed assigned tasks.
- Inherited unfinished tasks.
- Authorized unassigned tasks.
- Visible Completed tasks.

The original creator shall not be used as a replacement for current assigner authorization.

Automatic current assigner transfers shall be reflected immediately in committed database retrieval.

# 56. Employee Workload Calculation

Employee workload shall be calculated using live grouped database queries.

No separate workload statistics table shall be introduced.

The workload query shall calculate approved counts from authorized task records.

Illustrative SQL:

```sql
SELECT
    current_assignee_id,

    COUNT(*) FILTER (
        WHERE status <> 'COMPLETED'
    ) AS unfinished_count,

    COUNT(*) FILTER (
        WHERE status = 'ASSIGNED'
    ) AS assigned_count,

    COUNT(*) FILTER (
        WHERE status = 'IN_PROGRESS'
    ) AS in_progress_count,

    COUNT(*) FILTER (
        WHERE status = 'UNDER_REVIEW'
    ) AS under_review_count,

    COUNT(*) FILTER (
        WHERE status = 'REOPENED'
    ) AS reopened_count

FROM authorized_tasks

WHERE current_assignee_id IS NOT NULL

GROUP BY current_assignee_id;
```

The production query shall include the complete approved workload fields and authorization rules.

Employees having zero assigned tasks shall remain available where required.

An employee-driven aggregation or appropriate left join shall be used to preserve zero-count employees.

# 57. Employee Workload Authorization

| Role | Workload Scope |
|---|---|
| Admin | Authorized active employees |
| Head | Authorized Members and personal workload |
| HOD | Authorized Members and personal workload |
| Member | Personal workload |

The workload implementation shall not expose unauthorized employee task counts.

Head's restricted HOD aggregate exception shall remain separate from ordinary workload retrieval.

# 58. Assignment Candidate Optimization

Assignment candidate retrieval shall combine:

- Active employee status.
- Approved target roles.
- Acting employee exclusion.
- Current employee exclusion where required.
- Approved replacement eligibility.
- Employee search.
- Authorized workload information.

The software shall retrieve eligible candidates directly from the backend.

The frontend shall not receive prohibited candidates and then remove them locally.

Candidate eligibility shall be revalidated during the final mutation transaction.

An earlier successful candidate retrieval shall not guarantee that the employee remains eligible when the task is generated or reassigned.

# 59. Dashboard Aggregation Architecture

The dashboard shall use live authorized database queries.

The following shall not be introduced initially:

- Dashboard statistics tables.
- Stored workload counters.
- Precomputed dashboard records.
- Materialized dashboard views.
- Redis dashboard cache.
- Separate analytics database.

Dashboard information shall reflect committed business data.

# 60. Dashboard Query Groups

| Query Group | Information |
|---|---|
| Task overview | Total, unfinished and status counts |
| Priority overview | Normal and Urgent counts |
| Ownership overview | Assigned to Me and Managed by Me |
| Action required | Approved actionable task counts |
| Task trends | Generation and completion trends |
| Employee workload | Authorized grouped employee counts |
| Company distribution | Grouped normalized For information |
| Task age | Approved unfinished task age groups |
| My Work Today | Personally assigned tasks by Task Date |
| Completion overview | Approved submission and verification counts |
| Private query overview | Raised, received and awaiting-reply counts |
| Registration overview | Authorized registration status counts |
| Employee overview | Authorized active employee role counts |
| Recent Tasks | Latest five authorized tasks |
| Recent Activities | Approved authorized activity information |

The query grouping shall not introduce additional dashboard features.

# 61. Conditional Aggregation

Related counts shall be calculated together using conditional aggregation where appropriate.

```sql
SELECT
    COUNT(*) AS total,

    COUNT(*) FILTER (
        WHERE status = 'ASSIGNED'
    ) AS assigned,

    COUNT(*) FILTER (
        WHERE status = 'IN_PROGRESS'
    ) AS in_progress,

    COUNT(*) FILTER (
        WHERE status = 'UNDER_REVIEW'
    ) AS under_review,

    COUNT(*) FILTER (
        WHERE status = 'REOPENED'
    ) AS reopened,

    COUNT(*) FILTER (
        WHERE status = 'COMPLETED'
    ) AS completed

FROM authorized_tasks;
```

Conditional aggregation shall reduce repeated scans and unnecessary database round trips.

# 62. Aggregation Accuracy

Multiple one-to-many relationships shall not be joined without considering row multiplication.

Example:

```text
1 Task
    ├── 3 Private Queries
    └── 2 Completion Submissions

Direct combined join:
3 × 2 = 6 joined rows
```

The six joined rows shall not be counted as six tasks.

The implementation shall use:

- Separate grouped subqueries.
- Appropriate EXISTS conditions.
- Pre-aggregated query expressions.
- Correctly scoped distinct aggregation.
- Explicit relationship cardinality handling.

Task counts and completion submission counts shall remain separate metrics.

# 63. Dashboard Read Consistency

Related dashboard components shall use consistent authorized query scopes.

Where multiple statements must represent a single consistent snapshot, an appropriate short-lived read transaction or equivalent single-statement aggregation shall be considered.

The final transaction isolation requirements shall be established during Stage 13.6.

Long-running read transactions shall be avoided.

# 64. Task Age Calculation

Task age shall be derived from the original task generation timestamp.

Only authorized unfinished tasks shall be included.

| Age Group | Range |
|---|---|
| Group 1 | 0–2 days |
| Group 2 | 3–7 days |
| Group 3 | 8–15 days |
| Group 4 | 16–30 days |
| Group 5 | More than 30 days |

No stored task age column shall be introduced.

Task age shall not represent:

- Deadline.
- Overdue status.
- Employee performance ranking.
- Automatic escalation.
- Task cancellation.

The exact calendar-day or elapsed-day boundary implementation shall be kept consistent with the approved dashboard definition.

# 65. Date-Based Query Optimization

The software shall distinguish the following date concepts:

- Task Date.
- Task generation timestamp.
- Completion submission timestamp.
- Completion approval timestamp.
- Registration timestamp.
- Registration decision timestamp.

Timestamp range queries shall prefer half-open intervals.

```sql
WHERE created_at >= :start_timestamp
AND created_at < :end_timestamp
```

Unnecessary conversion of indexed timestamp columns shall be avoided.

For example:

```sql
WHERE DATE(created_at) = :selected_date
```

The backend shall convert Asia/Kolkata calendar boundaries into UTC timestamp boundaries where applicable.

Task Date shall remain a PostgreSQL DATE field and shall not require timezone conversion.

# 66. Private Query Retrieval Optimization

Private query retrieval shall require:

1. Active authenticated account.
2. Current authorized task visibility.
3. Original assignment relationship participation.
4. Approved active or historical access conditions.

Indexes shall support relationship-specific query retrieval and deterministic query numbering.

Private query retrieval shall not expose unauthorized query existence, counts, identifiers or conversation metadata.

Admin shall not receive an independent private query visibility override.

# 67. Awaiting My Reply Calculation

Awaiting-my-reply counts shall be derived from live private query information.

A query shall be counted only when:

- Query status is OPEN.
- Its assignment relationship is active.
- Its task status permits communication.
- The acting employee is an authorized original participant.
- The latest actual message author is the other participant.

Resolved queries shall not be counted.

Historical relationships shall not be counted.

Completed tasks shall not be counted.

Unassigned tasks shall not be counted.

Resolution and reopening actions shall not replace the latest actual message author.

No separate awaiting-reply Boolean or statistics table shall be introduced.

# 68. Query Reply Retrieval

Query replies shall use the approved sequential internal reply number.

Illustrative retrieval:

```sql
SELECT id, reply_number, created_at
FROM query_replies
WHERE query_id = :query_id
AND reply_number > :last_reply_number
ORDER BY reply_number ASC
LIMIT 50;
```

The production query shall enforce query access authorization before returning conversation content.

Reply ordering shall remain deterministic even when multiple replies share the same timestamp.

# 69. Completion Verification Optimization

Pending completion verification shall combine:

- Pending completion submission status.
- Current task assigner identity.
- Task status UNDER_REVIEW.
- Active reviewer authorization.

The submission's original assignment relationship may be historical following an automatic current assigner transfer.

Such a historical relationship shall not incorrectly prevent the current authorized assigner from verifying the pending submission.

Completion verification authority shall remain separate from private query participation.

# 70. Completion Trend Optimization

Completion trends shall use Accepted completion submissions.

The completion approval timestamp shall be the authoritative completion trend timestamp.

Generation trends shall use the original task generation timestamp.

The query shall exclude hidden Completed tasks.

Rejected, superseded and pending submissions shall not be incorrectly counted as accepted task completions.

# 71. Notification Bell Optimization

The notification bell shall retrieve:

- Latest five personal notifications.
- Total personal unread count.

Illustrative SQL:

```sql
SELECT
    id,
    event_type,
    category,
    created_at,
    read_at
FROM notifications
WHERE recipient_id = :account_id
ORDER BY created_at DESC, id DESC
LIMIT 5;
```

Safe title and summary information shall be produced according to the approved notification preview policy.

The unread count shall use the recipient-specific unread partial index where appropriate.

# 72. Notification Center Optimization

The notification center shall support:

- All notifications.
- Read notifications.
- Unread notifications.
- Category filtering.
- Authorized safe search.
- Cursor pagination.
- Deterministic chronological sorting.
- Individual read-state updates.
- Mark all as read.
- Individual deletion.
- Clear all.

Mark-all and clear-all operations shall preserve the approved server-defined cutoff behavior.

New notifications created after the applicable cutoff shall not be incorrectly modified or deleted.

# 73. Notification Destination Optimization

Notification destination resolution shall use approved typed destination references.

Destination information shall be revalidated against current authorization.

Bulk task destinations shall use the notification_effect_tasks relationship and return only currently authorized affected tasks.

The implementation shall avoid unnecessary individual destination queries by grouping compatible authorization checks where safe.

Deleted or inaccessible destinations shall not expose protected metadata.

# 74. Notification Search Safety

Notification search shall match only information permitted by the current notification preview policy.

The software shall not allow a user to infer inaccessible task titles, company names or private information through search matches or result counts.

If indexed stored text cannot safely support current authorized search semantics, the implementation shall use a safe alternative query strategy.

Search performance shall not override notification privacy.

# 75. Synchronization Revision Optimization

Each live account shall have account-specific revision records for the nine approved domains:

1. Tasks.
2. Workload.
3. Completions.
4. Employees.
5. Registrations.
6. Private Queries.
7. Profile.
8. Authorization.
9. Notifications.

Illustrative SQL:

```sql
SELECT domain, revision
FROM synchronization_revisions
WHERE account_id = :account_id;
```

The composite primary key shall support efficient retrieval.

Revision values shall use the approved BIGINT storage architecture and decimal-string API representation.

# 76. Synchronization Retrieval Workflow

```text
Frontend Revision Poll
    ↓
Authenticate Current Session
    ↓
Retrieve Authorized Account Revisions
    ↓
Compare Observed Revisions
    ↓
Revision Changed?
    ├── No
    │   └── Retain Valid Authorized Cache
    └── Yes
        └── Invalidate and Refetch Affected Queries
```

The synchronization endpoint shall return lightweight revision information.

It shall not retrieve complete business datasets on every poll.

All previously approved access-loss invalidation, obsolete-response rejection and cache-clearing requirements shall remain applicable.

# 77. Polling Load Analysis

Notification polling interval:

```text
3 seconds
```

Revision polling interval:

```text
5 seconds
```

Theoretical notification requests per second:

```text
Concurrent foreground polling tabs / 3
```

Theoretical revision requests per second:

```text
Concurrent foreground polling tabs / 5
```

Combined theoretical polling requests per second:

```text
Concurrent foreground polling tabs × (1/3 + 1/5)
```

| Concurrent Users, One Tab Each | Notification Requests/s | Revision Requests/s | Combined Requests/s |
|---|---:|---:|---:|
| 40 | 13.33 | 8.00 | 21.33 |
| 50 | 16.67 | 10.00 | 26.67 |
| 100 | 33.33 | 20.00 | 53.33 |
| 200 | 66.67 | 40.00 | 106.67 |
| 500 | 166.67 | 100.00 | 266.67 |

These figures represent theoretical steady-state API polling traffic.

They exclude:

- Business mutations.
- Authentication database operations.
- Data refetches.
- Network retries.
- Worker processing.
- Multiple browser tabs.
- Monitoring operations.

They shall not be interpreted as measured database queries per second.

# 78. Polling Optimization Requirements

The software shall preserve the previously approved polling behavior.

Polling shall:

- Pause when the browser is hidden or offline.
- Resume appropriately on focus or reconnection.
- Stop after logout.
- Stop after session expiration.
- Use controlled failure backoff.
- Avoid unnecessary duplicate refetches.
- Reject obsolete responses.
- Preserve authorized in-memory caching.
- Avoid generating business events.

Polling shall never independently create notifications or modify task lifecycle states.

# 79. Email Outbox Processing Configuration

| Parameter | Approved Value |
|---|---:|
| Worker polling interval | 1 second |
| Batch size | 20 |
| Processing concurrency | 5 per replica |
| Maximum attempts | 5, including initial attempt |
| Initial renewable lease duration | 60 seconds |

The worker shall use indexed retrieval of eligible events.

# 80. Email Outbox Ready Event Retrieval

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
LIMIT 20
FOR UPDATE SKIP LOCKED;
```

The production claim operation shall atomically establish:

- Processing ownership.
- Processing lifecycle state.
- Lease expiration.
- Approved fencing information.

External email delivery shall occur only after the claim transaction commits.

This retrieval example shall not be treated as the complete worker claim implementation.

# 81. Email Outbox Lease Recovery

Expired processing leases shall be retrieved using a separate indexed condition.

Illustrative condition:

```sql
WHERE status = 'PROCESSING'
AND lease_expires_at <= clock_timestamp()
```

The worker shall preserve:

- Lease ownership validation.
- Lease fencing.
- Attempt history.
- Retry eligibility.
- Unknown delivery outcome handling.
- Maximum attempt limits.
- OTP expiration and supersession rules.

Exact transaction boundaries and concurrency behavior shall be finalized in Stage 13.6.

# 82. Technical Cleanup Query Optimization

Cleanup operations shall use indexed expiration or retention timestamps.

Applicable records include:

- Expired sessions.
- Expired OTP challenges.
- Expired idempotency records.
- Expired rate-limit counters.
- Eligible notification event receipts.
- Eligible terminal email outbox records.
- Eligible email delivery attempt records.

Cleanup shall operate in controlled batches where necessary.

Retention eligibility shall be established during Stage 13.7.

Indexes shall not independently determine whether a record is legally or operationally eligible for deletion.

# 83. N+1 Query Prevention

The implementation shall avoid executing separate database queries for every record in a retrieved collection.

| Operation | Optimized Approach |
|---|---|
| Task list with employee names | Join or batch identity retrieval |
| Employee workload | Grouped aggregation |
| Registration list with reviewer information | Join or batch retrieval |
| Notification destinations | Grouped authorization checks where safe |
| Private query metadata | Grouped retrieval |
| Completion history | Controlled relationship loading |

For 50 employees, an inefficient implementation may execute one employee list query followed by 50 individual workload queries.

An optimized implementation may execute:

```text
1 employee list query
+
1 grouped workload query
=
2 database queries
```

Illustrative query-count reduction:

```text
(51 - 2) / 51 × 100
= 96.08%
```

This is an illustrative reduction in query count, not a measured latency improvement.

# 84. Prisma Query Optimization

Prisma shall remain the primary database access mechanism.

The implementation shall use:

- Explicit field selection.
- Controlled relation loading.
- Authorized where conditions.
- Bounded pagination.
- Server-side filtering.
- Server-side sorting.
- Grouped aggregation where supported.
- Batched relationship retrieval.
- Explicit transaction contexts for mutations.
- Reusable authorized query scope construction.

Illustrative implementation:

```typescript
const tasks = await prisma.task.findMany({
  where: authorizedTaskScope,

  select: {
    id: true,
    readableTaskId: true,
    title: true,
    status: true,
    priority: true,
    taskDate: true,
    createdAt: true,
  },

  orderBy: [
    { createdAt: "desc" },
    { id: "desc" },
  ],

  take: 25,
});
```

The final selected fields shall match the approved response DTO.

# 85. Prisma Relationship Loading

The software shall avoid unnecessarily loading complete related entities.

Examples of prohibited unnecessary retrieval include:

- Password credentials when displaying employee names.
- Session information when displaying task lists.
- Full private conversations when displaying Task Log.
- Completion remarks when calculating dashboard counts.
- Encrypted outbox payloads during general monitoring.
- Entire notification history when retrieving the bell summary.

Relationship loading shall retrieve only required information.

# 86. Parameterized SQL Architecture

Controlled parameterized SQL shall be permitted where Prisma alone does not provide a suitable implementation.

| Operation | Preferred Mechanism |
|---|---|
| Standard CRUD | Prisma |
| Account lookup | Prisma |
| Task Details | Prisma |
| Basic task filtering | Prisma |
| Registration management | Prisma |
| Employee management | Prisma |
| Complex dashboard aggregation | Parameterized SQL where justified |
| Advanced trigram search | Parameterized SQL where required |
| Email outbox claiming | Parameterized SQL |
| Advanced locking | Parameterized SQL |
| Execution-plan analysis | SQL |
| Database maintenance | SQL |

Raw SQL shall remain inside approved repository or infrastructure components.

Controllers shall not execute database queries directly.

# 87. SQL Injection Prevention

The following shall be prohibited:

- Concatenating user input into SQL statements.
- Directly accepting user-controlled SQL fragments.
- Directly accepting arbitrary sort column names.
- Directly accepting arbitrary table names.
- Executing unvalidated filter expressions.
- Bypassing authorization through raw SQL.
- Exposing raw database errors to the frontend.

Parameterized values and explicit identifier allowlists shall be used.

# 88. Database Connection Pooling

The software shall use controlled per-process PostgreSQL connection pools.

A new database connection shall not be created for every API request.

Each API or worker process shall use an appropriately configured shared database client or pool.

Connection pools shall be configured according to:

- Database provider limits.
- Application replica count.
- Worker replica count.
- Query execution duration.
- Transaction duration.
- Peak concurrent traffic.
- Pool waiting time.
- Operational connection requirements.

# 89. Initial Connection Planning Budget

| Component | Planned Connections |
|---|---:|
| API Replica 1 | 10 |
| API Replica 2 | 10 |
| Worker Replica 1 | 5 |
| Worker Replica 2 | 5 |
| Administration and migrations | 5 |
| Reserved operational capacity | 10 |
| Total planning budget | 45 |

The 45-connection value shall represent an initial infrastructure planning budget.

It shall not be interpreted as a measured requirement or final PostgreSQL max_connections configuration.

The final allocation shall account for:

- Provider-reserved connections.
- Deployment overlap.
- Monitoring connections.
- Migration connections.
- Temporary replica scaling.
- Database failover.
- Connection pool behavior.
- Load testing results.

# 90. Connection Pooler Strategy

An external connection pooler such as PgBouncer shall not be mandatory initially.

It may be introduced when:

- Database connection limits require it.
- Application replica scaling requires it.
- Connection pressure becomes measurable.
- Provider architecture recommends it.
- Load testing demonstrates a benefit.

Compatibility with Prisma, transaction handling and database migration operations shall be verified before adoption.

# 91. Database Caching Architecture

| Cache Layer | Approved Selection |
|---|---|
| PostgreSQL shared buffers | Native database caching |
| Operating system page cache | Native |
| Prisma application result cache | Not initially required |
| TanStack Query | Approved |
| Redis | Deferred |
| Persistent browser protected cache | Prohibited |
| CDN protected response cache | Prohibited |
| Precomputed dashboard cache | Deferred |

PostgreSQL memory configuration shall be determined during infrastructure design and performance testing.

Arbitrary memory allocation values shall not be finalized without knowledge of the selected database instance.

# 92. Query Execution-Plan Analysis

PostgreSQL execution plans shall be used to evaluate critical queries.

Illustrative SQL:

```sql
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT
    id,
    title,
    status
FROM tasks
WHERE current_assignee_id = :employee_id
ORDER BY created_at DESC, id DESC
LIMIT 25;
```

Execution-plan analysis shall be performed using representative data distributions.

EXPLAIN ANALYZE executes the underlying statement.

Write-operation analysis shall therefore be performed in controlled environments with appropriate safeguards.

# 93. Execution-Plan Evaluation Metrics

| Metric | Purpose |
|---|---|
| Planning time | Query planning overhead |
| Execution time | Actual database execution duration |
| Sequential scan | Full relation retrieval |
| Index scan | Indexed retrieval |
| Index-only scan | Potential reduced heap access |
| Bitmap scan | Selective or combined index retrieval |
| Estimated rows | Planner cardinality estimate |
| Actual rows | Observed cardinality |
| Shared buffer hits | Cached page access |
| Shared buffer reads | Page reads |
| Sort operations | Sorting overhead |
| Temporary disk usage | Large operation or memory pressure |
| Rows removed by filter | Filtering efficiency |
| Execution loops | Repeated operation overhead |

A sequential scan shall not automatically be considered a performance defect.

PostgreSQL may correctly choose a sequential scan for small tables or queries returning a large proportion of records.

# 94. Query Monitoring Architecture

The PostgreSQL pg_stat_statements extension shall be used where supported by the selected provider.

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
```

Required provider preload configuration and permissions shall be established during infrastructure design.

The monitoring architecture shall identify:

- Frequently executed queries.
- Slow queries.
- High cumulative query execution time.
- Excessive database calls.
- Expensive aggregations.
- Expensive sorting.
- Unexpected query patterns.
- High temporary storage usage.

# 95. Database Operational Metrics

| Metric | Monitoring Purpose |
|---|---|
| Active connections | Connection pressure |
| Pool waiting time | Connection availability |
| Transaction duration | Long-running operations |
| Lock waiting | Concurrency bottlenecks |
| Deadlocks | Lock ordering defects |
| Index usage | Index effectiveness |
| Table size | Storage growth |
| Index size | Index overhead |
| Dead tuples | Maintenance requirements |
| Cache hit ratio | Memory efficiency |
| Temporary disk usage | Expensive operations |
| Outbox backlog | Email processing health |
| Query execution frequency | Workload distribution |
| Query execution latency | Performance degradation |

Operational monitoring shall not introduce a new employee-facing business module.

# 96. Monitoring Security

Monitoring shall not expose:

- Passwords.
- OTP values.
- Raw session tokens.
- Private query messages.
- Completion remarks.
- Protected rejection instructions.
- Sensitive email payloads.
- Database credentials.
- Security secrets.

Monitoring access shall be restricted to authorized technical operators.

Query diagnostics shall use normalized or sanitized information wherever possible.

# 97. Index Maintenance

PostgreSQL maintenance shall include:

- Automatic vacuuming.
- Automatic statistics collection.
- Table growth monitoring.
- Index growth monitoring.
- Dead tuple monitoring.
- Index usage evaluation.
- Index bloat evaluation.
- Controlled reindexing where justified.

Autovacuum shall remain enabled.

The software shall not introduce routine full-table locking maintenance without demonstrated necessity.

# 98. Production Index Deployment

Index changes shall be maintained through version-controlled migrations.

For populated production tables, index creation shall use a deployment strategy consistent with availability requirements.

Concurrent index creation shall be considered where supported and appropriate.

The migration implementation shall account for PostgreSQL restrictions on concurrent index creation inside transaction blocks.

Failed concurrent index creation and invalid index recovery shall be handled explicitly.

Exact migration execution procedures shall be finalized during Stage 13.8.

# 99. Index Storage Overhead

Indexes introduce:

- Additional disk storage.
- Additional insert processing.
- Additional update processing.
- Additional deletion processing.
- Maintenance overhead.
- Additional write-ahead logging.

An illustrative raw index entry storage estimate is:

```text
Number of records
× Number of indexes
× Assumed average index entry size
```

Example:

```text
100,000 records
× 10 full-table indexes
× 48 bytes

= 48,000,000 bytes

≈ 45.78 MiB
```

Actual PostgreSQL index storage shall depend on:

- Index type.
- Key length.
- Page overhead.
- Fill factor.
- Deduplication.
- Partial predicates.
- GIN structures.
- Dead entries.
- Bloat.

The illustrative calculation shall not be used as the final database storage requirement.

# 100. Index Implementation Priorities

| Priority | Index Category | Timing |
|---|---|---|
| P0 | Primary keys | Initial migration |
| P0 | Unique integrity constraints | Initial migration |
| P0 | Conditional uniqueness | Initial migration |
| P0 | Authentication and session lookup | Initial migration |
| P1 | My Tasks | Initial migration |
| P1 | Managed by Me | Initial migration |
| P1 | Task Log baseline filtering | Initial migration |
| P1 | Employee workload | Initial migration |
| P1 | Notifications | Initial migration |
| P1 | Email outbox processing | Initial migration |
| P1 | Synchronization revisions | Initial migration |
| P2 | Selective trigram indexes | Implementation and performance testing |
| P2 | Dashboard-specific indexes | Performance testing |
| P2 | Additional covering indexes | Performance testing |
| P3 | BRIN indexes | Future optimization |
| P3 | Materialized views | Future optimization |
| P3 | Partitioning | Future optimization |

Mandatory integrity indexes shall not be deferred.

Conditional performance indexes shall be evaluated before implementation.

# 101. Approved Synthetic Testing Dataset

| Database Information | Testing Volume |
|---|---:|
| Registered accounts | 500 |
| Tasks | 100,000 |
| Private queries | 100,000 |
| Query replies | 300,000 |
| Assignment relationships | 150,000 |
| Completion submissions | 150,000 |
| Notifications | 500,000 |
| Registration requests | 1,000 |
| Email outbox events | 100,000 |
| Email delivery attempts | 150,000 |
| Synchronization revisions | Up to 4,500 |

These volumes represent approved synthetic performance testing targets.

They shall not be interpreted as production forecasts, record creation limits or mandatory initial database sizes.

# 102. Testing Dataset Distribution

The synthetic dataset shall include:

- All approved employee roles.
- Active employee accounts.
- Pending applicants.
- Rejected applicants.
- Historical deleted identities.
- Normal and Urgent tasks.
- All approved task statuses.
- Assigned and unassigned tasks.
- Reassigned tasks.
- Inherited tasks.
- Visible Completed tasks.
- Hidden Completed tasks.
- Historical assignment relationships.
- Pending completion submissions.
- Accepted completion submissions.
- Rejected completion submissions.
- Superseded completion submissions.
- Open private queries.
- Resolved private queries.
- Historical private queries.
- Read notifications.
- Unread notifications.
- Invalidated notification destinations.
- Pending email events.
- Retry-scheduled email events.
- Terminal email events.
- Expired technical records.
- Uneven employee workload distributions.
- Repeated company names.
- Similar employee names.
- Repeated task titles.

The dataset shall satisfy approved database integrity constraints.

# 103. Performance Testing Load Levels

## Normal Load

50 concurrent users.

The software shall satisfy approved normal operating performance requirements.

## Peak Load

100 concurrent users.

The software shall satisfy approved peak operating performance requirements.

## Stress Load

200 concurrent users.

The software shall be evaluated for:

- Performance degradation.
- Connection exhaustion.
- Error handling.
- Queue growth.
- Lock contention.
- Recovery behavior.
- Data integrity.
- Authorization correctness.

Stress testing shall not be interpreted as a guaranteed production capacity of 200 concurrent users.

# 104. Database Performance Acceptance Tests

The following 108 scenarios shall form the approved performance testing specification.

These scenarios are planned tests and have not been executed.

## Group A — Index and Schema Verification

| Test ID | Test Scenario |
|---|---|
| IDX-001 | Verify primary key indexes for all 25 tables |
| IDX-002 | Verify mandatory unique indexes |
| IDX-003 | Verify partial unique index predicates |
| IDX-004 | Verify baseline composite index definitions |
| IDX-005 | Verify required foreign key retrieval indexes |
| IDX-006 | Verify absence of unnecessary duplicate indexes |
| IDX-007 | Verify pg_trgm extension configuration |
| IDX-008 | Verify indexed search expression compatibility |
| IDX-009 | Verify mandatory index preservation after migration |
| IDX-010 | Verify database index naming consistency |

## Group B — Authentication and Account Queries

| Test ID | Test Scenario |
|---|---|
| IDX-011 | Verify normalized email lookup performance |
| IDX-012 | Verify Google issuer and subject lookup |
| IDX-013 | Verify password credential retrieval |
| IDX-014 | Verify indexed session token digest lookup |
| IDX-015 | Verify account-wide session revocation |
| IDX-016 | Verify expired session retrieval |
| IDX-017 | Verify OTP scope lookup and invalidation |
| IDX-018 | Verify pending email change request retrieval |

## Group C — Task Log and My Tasks

| Test ID | Test Scenario |
|---|---|
| IDX-019 | Verify Task Log retrieval with 100,000 tasks |
| IDX-020 | Verify My Tasks retrieval |
| IDX-021 | Verify Managed by Me retrieval |
| IDX-022 | Verify readable Task ID lookup |
| IDX-023 | Verify status filtering |
| IDX-024 | Verify priority filtering |
| IDX-025 | Verify current assignee filtering |
| IDX-026 | Verify current assigner filtering |
| IDX-027 | Verify company filtering |
| IDX-028 | Verify Task Date filtering |
| IDX-029 | Verify completion date filtering |
| IDX-030 | Verify unassigned task retrieval |
| IDX-031 | Verify inherited task retrieval |
| IDX-032 | Verify hidden Completed task exclusion |
| IDX-033 | Verify list retrieval does not change task status |

## Group D — Search, Sorting and Pagination

| Test ID | Test Scenario |
|---|---|
| IDX-034 | Verify exact identifier search |
| IDX-035 | Verify partial identifier search |
| IDX-036 | Verify task title substring search |
| IDX-037 | Verify company substring search |
| IDX-038 | Verify employee name search |
| IDX-039 | Verify employee email search |
| IDX-040 | Verify registration snapshot search |
| IDX-041 | Verify one-character and two-character searches |
| IDX-042 | Verify maximum search length validation |
| IDX-043 | Verify offset pagination and deep-page behavior |
| IDX-044 | Verify cursor pagination and malformed cursor rejection |
| IDX-045 | Verify deterministic sorting with equal timestamps |

## Group E — Dashboard Aggregation

| Test ID | Test Scenario |
|---|---|
| IDX-046 | Verify authorized total task count |
| IDX-047 | Verify status distribution |
| IDX-048 | Verify priority distribution |
| IDX-049 | Verify ownership counts |
| IDX-050 | Verify action-required counts |
| IDX-051 | Verify generation trends |
| IDX-052 | Verify accepted completion trends |
| IDX-053 | Verify company distribution |
| IDX-054 | Verify task age boundaries |
| IDX-055 | Verify My Work Today date semantics |
| IDX-056 | Verify aggregation without one-to-many row inflation |
| IDX-057 | Verify complete dashboard response performance |

## Group F — Employee Workload and Candidates

| Test ID | Test Scenario |
|---|---|
| IDX-058 | Verify grouped workload retrieval |
| IDX-059 | Verify employees with zero tasks |
| IDX-060 | Verify Admin workload authorization |
| IDX-061 | Verify Head workload authorization |
| IDX-062 | Verify HOD workload authorization |
| IDX-063 | Verify Member personal workload |
| IDX-064 | Verify restricted HOD aggregate access |
| IDX-065 | Verify assignment candidate eligibility and workload retrieval |

## Group G — Completion and Private Queries

| Test ID | Test Scenario |
|---|---|
| IDX-066 | Verify pending completion retrieval |
| IDX-067 | Verify accepted completion retrieval |
| IDX-068 | Verify completion history pagination |
| IDX-069 | Verify verification after automatic current assigner transfer |
| IDX-070 | Verify private query participant authorization |
| IDX-071 | Verify historical private query retrieval |
| IDX-072 | Verify sequential query numbering retrieval |
| IDX-073 | Verify sequential reply pagination |
| IDX-074 | Verify awaiting-my-reply calculation |
| IDX-075 | Verify private query retrieval with 100,000 queries |

## Group H — Notifications and Synchronization

| Test ID | Test Scenario |
|---|---|
| IDX-076 | Verify latest-five notification retrieval |
| IDX-077 | Verify unread notification count |
| IDX-078 | Verify notification category filtering |
| IDX-079 | Verify notification cursor pagination |
| IDX-080 | Verify authorized notification search |
| IDX-081 | Verify inaccessible destination redaction |
| IDX-082 | Verify bulk notification authorized affected task retrieval |
| IDX-083 | Verify mark-all and clear-all cutoff behavior |
| IDX-084 | Verify nine-domain revision retrieval |
| IDX-085 | Verify notification and revision polling under peak load |

## Group I — Outbox and Technical Processing

| Test ID | Test Scenario |
|---|---|
| IDX-086 | Verify ready outbox event retrieval |
| IDX-087 | Verify retry-scheduled event retrieval |
| IDX-088 | Verify expired processing lease retrieval |
| IDX-089 | Verify terminal events are excluded from ready-event retrieval |
| IDX-090 | Verify email attempt history retrieval |
| IDX-091 | Verify idempotency record lookup |
| IDX-092 | Verify rate-limit counter lookup |
| IDX-093 | Verify indexed technical record cleanup |

## Group J — Connections and Concurrent Load

| Test ID | Test Scenario |
|---|---|
| IDX-094 | Verify normal load with 50 concurrent users |
| IDX-095 | Verify peak load with 100 concurrent users |
| IDX-096 | Verify stress load with 200 concurrent users |
| IDX-097 | Verify connection pool limits |
| IDX-098 | Verify connection pool waiting time |
| IDX-099 | Verify simultaneous API and worker activity |
| IDX-100 | Verify database lock contention under concurrent load |
| IDX-101 | Verify recovery after temporary connection pressure |

## Group K — Maintenance and Regression

| Test ID | Test Scenario |
|---|---|
| IDX-102 | Verify execution-plan diagnostics |
| IDX-103 | Verify pg_stat_statements monitoring |
| IDX-104 | Verify autovacuum and statistics collection |
| IDX-105 | Verify index storage and write overhead |
| IDX-106 | Verify safe production index deployment procedure |
| IDX-107 | Verify authorization and data integrity after optimization |
| IDX-108 | Verify performance regression detection |

# 105. Acceptance Test Summary

| Test Group | Scenarios |
|---|---:|
| Index and schema verification | 10 |
| Authentication and account queries | 8 |
| Task Log and My Tasks | 15 |
| Search, sorting and pagination | 12 |
| Dashboard aggregation | 12 |
| Employee workload and candidates | 8 |
| Completion and private queries | 10 |
| Notifications and synchronization | 10 |
| Outbox and technical processing | 8 |
| Connections and concurrent load | 8 |
| Maintenance and regression | 7 |
| Total | 108 |

All critical authorization, integrity and security-related scenarios shall pass.

Performance acceptance shall be based on measured results against the approved NFR targets.

# 106. Performance Acceptance Criteria

The database performance implementation shall be considered acceptable when:

1. Mandatory database indexes are implemented.
2. Approved uniqueness requirements are preserved.
3. Standard API performance satisfies the approved p95 target.
4. Dashboard API performance satisfies the approved p95 target.
5. Search satisfies the approved response target.
6. Employee workload retrieval satisfies the approved response target.
7. Authorization remains correct.
8. Hidden Completed tasks remain inaccessible.
9. Private query privacy remains preserved.
10. Notification search does not leak protected information.
11. Pagination remains deterministic.
12. Dashboard aggregation remains accurate.
13. N+1 query patterns are eliminated from critical workflows.
14. Synchronization polling remains lightweight.
15. Email outbox retrieval excludes terminal events.
16. Database connection usage remains bounded.
17. Normal and peak load requirements are satisfied.
18. Stress behavior is evaluated and documented.
19. Index storage and mutation overhead remain acceptable.
20. No unresolved critical performance, authorization or integrity defect remains.

# 107. Performance Regression Strategy

Performance regression testing shall be conducted when changes affect:

- Database schema.
- Index definitions.
- Authorization query scopes.
- Task filtering.
- Employee workload.
- Dashboard aggregation.
- Notification retrieval.
- Synchronization revisions.
- Email outbox processing.
- Prisma query implementation.
- Database connection configuration.
- Database infrastructure.

Performance baselines shall be established after the initial implementation.

Subsequent changes shall be compared against the established baseline.

# 108. Future Optimization Strategy

| Technology | Introduction Condition |
|---|---|
| Redis | Demonstrated caching or coordination requirement |
| Materialized views | Live aggregation repeatedly exceeds approved targets |
| Read replicas | Measured primary read workload bottleneck |
| Table partitioning | Table growth and maintenance justify partitioning |
| External search engine | PostgreSQL search cannot satisfy approved requirements |
| BRIN indexes | Large physically correlated datasets justify their use |
| External connection pooler | Connection pressure or provider requirements |
| Separate analytics database | Analytics workload substantially affects business operations |

These technologies shall not be introduced during initial implementation without demonstrated necessity.

Any future adoption shall preserve authorization, transactional consistency, privacy and recovery requirements.

# 109. Requirements That Shall Remain Unchanged

Indexing and query optimization shall not modify:

- Approved employee roles.
- Role hierarchy.
- Task assignment permissions.
- Task lifecycle statuses.
- Current assigner authority.
- Task reassignment rules.
- Employee deletion rules.
- Role modification rules.
- Hidden Completed task rules.
- Private query participation.
- Completion verification rules.
- Registration approval and reapplication.
- Email change verification.
- Password security.
- Session invalidation.
- Notification ownership.
- Notification event deduplication.
- Idempotency behavior.
- Synchronization revision behavior.
- Transactional notification persistence.
- Email outbox delivery guarantees.
- Backup and recovery requirements.
- Permanent deletion reconciliation.

Optimization shall not introduce new business functionality.

# 110. Implementation Dependencies

The following items shall be completed during subsequent stages:

## Stage 13.6 — Transaction and Concurrency Design

- Transaction boundaries.
- Transaction isolation levels.
- Lock ordering.
- Row-level locking.
- Optimistic concurrency.
- Deadlock handling.
- Outbox claim atomicity.
- Lease fencing.
- Concurrent mutation handling.

## Stage 13.7 — Database Security and Data Retention

- Database access privileges.
- Technical record retention.
- Sensitive payload protection.
- Cleanup eligibility.
- Secure monitoring.
- Database encryption requirements.

## Stage 13.8 — Migration and Seeding Strategy

- Index migration ordering.
- Concurrent index deployment.
- Extension installation.
- Migration recovery.
- Seed dataset preparation.

## Stage 13.9 — Complete Prisma Schema and SQL Migrations

- Exact Prisma index definitions.
- Exact PostgreSQL index definitions.
- Custom partial indexes.
- Custom expression indexes.
- Final physical column mappings.
- Final enum mappings.
- Final index naming.
- Removal of redundant candidate indexes.

## Stage 13.10 — Database Acceptance Testing Specifications

- Executable database test cases.
- Performance test scripts.
- Synthetic data generation.
- Load testing.
- Execution-plan verification.
- Acceptance result recording.

## Stage 13.11 — Final Database Design Review

- Cross-document consistency.
- Index coverage review.
- Database security review.
- Transactional integrity review.
- Migration review.
- Performance acceptance review.

# 111. Design Limitations and Verification Status

The following limitations shall remain explicitly documented:

- This document defines the approved indexing and query optimization architecture.
- Exact physical column names shall be reconciled with the finalized logical and physical database documents.
- Representative SQL definitions have not been executed.
- No PostgreSQL migrations have been generated by this document.
- No database indexes have been physically created.
- No execution-plan analysis has been performed.
- No database performance benchmarks have been measured.
- None of the 108 performance acceptance scenarios have been executed.
- The 45-connection planning budget remains subject to infrastructure and load testing.
- PostgreSQL extension availability remains subject to provider verification.
- Conditional indexes remain subject to measured performance justification.
- Exact index storage requirements remain unmeasured.
- The final executable query implementation remains pending.
- No existing project source files have been modified.

# 112. Final Approval

The following decisions are approved:

1. B-tree, composite, partial and unique indexing architecture with selective GIN indexes.
2. PostgreSQL pg_trgm search architecture.
3. Search debounce of 300 milliseconds.
4. Maximum search length of 200 characters.
5. Minimum search length of one character.
6. Hybrid offset and cursor pagination.
7. Approved module-specific pagination limits.
8. Deterministic sorting with unique tie-breakers.
9. Live authorized dashboard aggregation.
10. Live grouped employee workload calculation.
11. Prisma with controlled parameterized SQL.
12. Controlled per-process connection pooling.
13. Initial 45-connection planning budget.
14. PostgreSQL execution-plan analysis and pg_stat_statements monitoring.
15. Mandatory initial indexes with measurement-driven additional indexes.
16. Approved synthetic performance testing dataset.
17. Deferred Redis, partitioning, materialized views and external search.
18. No additional functional requirements.

# 113. Final Document Status

| Parameter | Status |
|---|---|
| Database indexing architecture | Approved |
| Table-wise indexing registry | Approved design |
| Search architecture | Approved |
| Pagination architecture | Approved |
| Sorting architecture | Approved |
| Dashboard optimization | Approved |
| Employee workload optimization | Approved |
| Notification optimization | Approved |
| Synchronization optimization | Approved |
| Email outbox optimization | Approved |
| Connection pooling strategy | Approved planning configuration |
| Performance testing dataset | Approved |
| Performance acceptance specification | Defined |
| Actual index implementation | Pending |
| Actual performance testing | Pending |
| Stage 13.5 | Completed at design level |

Document ID: DB-DES-005

Version: 1.0

Final Status: Approved Design

Next Stage: 13.6 — Transaction and Concurrency Design

END OF DOCUMENT