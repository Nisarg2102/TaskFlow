# Physical Database Design and Constraints

**Document ID:** DB-DES-004  
**Stage:** 13.4 — Physical Database Design and Constraints  
**Version:** 1.0  
**Status:** Approved at Design Level  
**Database Engine:** PostgreSQL 18.x  
**Previous Document:** DB-DES-003 — Logical Table Design and Complete Data Dictionary  
**Next Document:** DB-DES-005 — Indexing and Query Optimization

---

# 1. Document Purpose

This document defines the physical database architecture of the software by converting the approved conceptual and logical database designs into PostgreSQL-specific implementation requirements.

The physical database design establishes:

- Physical database organization.
- PostgreSQL data types.
- Primary keys.
- Foreign keys.
- Composite foreign keys.
- Unique constraints.
- Partial unique indexes.
- Check constraints.
- Database sequences.
- Native PostgreSQL enums.
- Database triggers.
- Historical record protection.
- Referential integrity.
- Cross-table consistency.
- Database-level lifecycle enforcement.
- Prisma ORM integration.
- Custom SQL migration requirements.
- Database integrity acceptance requirements.

The objective is to ensure that invalid data cannot be committed through ordinary application operations, concurrent requests or accidental backend implementation errors where the applicable invariant can reasonably be enforced by the database.

This document does not introduce new business functionality.

# 2. Finalized Technical Decisions

| Decision | Approved Selection |
|---|---|
| Database engine | PostgreSQL 18.x |
| Minor version | Latest supported minor release |
| Database organization | Single database and single application schema |
| Internal identifiers | PostgreSQL-native UUIDv7 |
| Readable identifiers | Independent BIGINT sequences |
| Identifier padding | Minimum six digits |
| Enumeration storage | Native PostgreSQL enums |
| Timestamp precision | TIMESTAMPTZ(3) |
| Cross-table integrity | Declarative constraints, transactional policies and limited deferred constraint triggers |
| Immutable record protection | Database triggers and backend policies |
| Notification destination invalidation | Explicit transactional invalidation with foreign key protection |
| OTP uniqueness | One active challenge per secure operation scope and purpose |
| ORM | Prisma |
| Advanced constraints | Version-controlled custom SQL migrations |
| BIGINT API representation | Decimal strings |
| Constraint naming | Standardized naming conventions |

# 3. Database Design Principles

The physical database shall follow these principles:

1. PostgreSQL shall be the authoritative source of persistent business information.
2. Database constraints shall enforce structural integrity wherever practical.
3. Backend authorization shall remain mandatory.
4. Database constraints shall not replace role-based permission policies.
5. Multi-table business operations shall execute within controlled transactions.
6. Invalid intermediate states may exist inside a transaction only where final-state enforcement permits them.
7. Invalid final states shall not be committed.
8. Historical business references shall remain valid after employee deletion.
9. Permanent task deletion shall remove the associated business records.
10. Required notifications, revisions and outbox records shall be persisted before the business transaction commits.
11. External network operations shall not execute inside business transactions.
12. Database structures shall not introduce unapproved business features.
13. Every database constraint shall have a documented purpose.
14. All physical schema changes shall be version-controlled.

# 4. PostgreSQL Version

The software shall use PostgreSQL 18.x.

The latest supported minor release available from the selected production hosting provider shall be used.

The database engine must support:

- Native UUIDv7 generation.
- ACID transactions.
- MVCC.
- Row-level locking.
- Native enumerations.
- Partial unique indexes.
- Composite primary keys.
- Composite foreign keys.
- Deferred constraint triggers.
- JSONB.
- Database sequences.
- Point-in-time recovery.
- Encrypted database connections.
- Automated backup and recovery mechanisms.

The exact production minor version shall be pinned during infrastructure finalization.

# 5. Physical Database Organization

The software shall initially use:

- One PostgreSQL database per environment.
- One application schema within each database.
- Separate development, staging and production databases.
- Separate environment-specific database credentials.

Functional separation shall be maintained through application modules, repositories and transaction boundaries.

The following are excluded from the initial architecture:

- Database per module.
- Database per employee.
- Database per role.
- Database per company.
- Distributed business databases.
- Database sharding.
- Separate dashboard databases.

Read replicas and additional database infrastructure may be evaluated later based on measured performance and availability requirements.

# 6. Physical Table Inventory

The physical database shall contain the 25 approved logical entities.

## 6.1 Identity and Account Security

1. account_identities
2. accounts
3. password_credentials
4. google_identities
5. sessions
6. otp_challenges
7. email_change_requests

## 6.2 Registration Management

8. registration_requests

## 6.3 Task and Assignment Management

9. tasks
10. assignment_relationships
11. task_reassignment_history

## 6.4 Completion Verification

12. completion_submissions

## 6.5 Private Query Management

13. task_queries
14. query_replies

## 6.6 Notification and Email Management

15. notifications
16. notification_effect_tasks
17. notification_event_receipts
18. email_outbox
19. email_delivery_attempts

## 6.7 Infrastructure and Accountability

20. synchronization_revisions
21. idempotency_records
22. rate_limit_counters
23. employee_deletion_records
24. task_deletion_records
25. deletion_reconciliation_records

No separate company, dashboard statistics, workload statistics, role permissions or general audit log tables shall be introduced.

# 7. Physical Naming Conventions

## 7.1 Tables

Table names shall use plural snake_case.

Examples:

- account_identities
- assignment_relationships
- completion_submissions
- email_delivery_attempts

## 7.2 Columns

Column names shall use snake_case.

Examples:

- current_assigner_id
- current_assignee_id
- created_at
- normalized_email
- expected_version

## 7.3 Enum Values

Enum values shall use uppercase snake_case.

Examples:

- UNDER_REVIEW
- OUTCOME_UNKNOWN
- EMPLOYEE_DELETION_TRANSFER

## 7.4 Database Objects

| Object | Naming convention |
|---|---|
| Primary key | pk_table |
| Foreign key | fk_table_reference |
| Unique constraint | uq_table_fields |
| Check constraint | ck_table_rule |
| Standard index | idx_table_fields |
| Partial unique index | uq_table_condition |
| Sequence | entity_number_seq |
| Trigger | trg_table_purpose |
| Trigger function | fn_purpose |

Names shall remain within PostgreSQL identifier length limits and shall not depend on silent identifier truncation.

# 8. Physical Data Type Standards

| Data category | PostgreSQL data type |
|---|---|
| Internal entity identifier | UUID |
| Permanent identity identifier | UUID |
| Foreign key identifier | UUID |
| Full name | VARCHAR(100) |
| Email | TEXT |
| Task title | VARCHAR(200) |
| Company information | VARCHAR(150) |
| Task description | TEXT |
| Completion remarks | TEXT |
| Rejection instructions | TEXT |
| Query message | TEXT |
| Query reply | TEXT |
| Password hash | TEXT |
| Readable identifier | TEXT |
| Task Date | DATE |
| System timestamp | TIMESTAMPTZ(3) |
| Business version | INTEGER |
| Query counter | INTEGER |
| Reply number | INTEGER |
| Synchronization revision | BIGINT |
| Readable identifier sequence | BIGINT |
| Boolean condition | BOOLEAN |
| Fixed status | Native ENUM |
| Structured technical payload | JSONB |
| Encrypted sensitive payload | BYTEA |

Text fields shall additionally enforce the approved Stage 13.3 field limits.

JSONB shall not replace relational columns required for business relationships, permissions or integrity constraints.

# 9. Internal Identifier Generation

Major entity identifiers shall use PostgreSQL-native UUIDv7 generation.

Physical definition:

`id UUID PRIMARY KEY DEFAULT uuidv7()`

UUIDv7 shall be used for applicable entities including:

- Permanent identities.
- Registration requests.
- Tasks.
- Assignment relationships.
- Reassignment records.
- Completion submissions.
- Private queries.
- Query replies.
- Notifications.
- Email outbox events.
- Accountability records.

Shared primary keys and composite primary keys shall not generate unnecessary independent identifiers.

UUIDv7 identifiers shall:

- Remain immutable.
- Never be intentionally reused.
- Never function as authentication credentials.
- Never grant authorization merely through possession.
- Remain separate from readable business identifiers.

Session tokens, OTP values and other security secrets shall use independent cryptographically secure generation.

# 10. Readable Identifier Generation

## 10.1 Task Sequence

Sequence name: `task_number_seq`

Physical definition:

```sql
CREATE SEQUENCE task_number_seq
    AS BIGINT
    START WITH 1
    INCREMENT BY 1
    NO CYCLE;
```

Readable format:

- TASK-000001
- TASK-000002
- TASK-000003

## 10.2 Registration Request Sequence

Sequence name: `request_number_seq`

Physical definition:

```sql
CREATE SEQUENCE request_number_seq
    AS BIGINT
    START WITH 1
    INCREMENT BY 1
    NO CYCLE;
```

Readable format:

- REQ-000001
- REQ-000002
- REQ-000003

## 10.3 Formatting Rules

The numeric suffix shall have a minimum length of six digits.

The suffix shall expand automatically when the sequence exceeds six digits.

The formatting implementation shall use the greater of six and the actual numeric string length.

Fixed-length padding that truncates longer sequence values is prohibited.

Examples:

| Sequence value | Task ID |
|---|---|
| 1 | TASK-000001 |
| 100 | TASK-000100 |
| 999999 | TASK-999999 |
| 1000000 | TASK-1000000 |

## 10.4 Sequence Integrity

- Sequences shall be independent.
- Readable identifiers shall be unique.
- Readable identifiers shall be immutable.
- Sequence gaps shall be permitted.
- Deleted identifiers shall not be reused.
- Failed transactions may consume sequence values.
- Concurrent generation shall remain safe.
- Sequence values shall not silently wrap around.
- MAX(id) + 1 generation is prohibited.
- Sequences shall be reconciled during database recovery.

Recovery reconciliation must consider identifiers issued after the restored recovery point, not merely identifiers present in the restored tables.

# 11. Physical Enumeration Architecture

All approved fixed enumerations shall use native PostgreSQL enum types.

## 11.1 Employee Role

Type: employee_role

- ADMIN
- HEAD
- HOD
- MEMBER

## 11.2 Account Status

Type: account_status

- PENDING
- REJECTED
- ACTIVE

Permanent employee deletion shall not introduce an additional live account status.

The live account shall be removed, while the permanent identity and required historical records remain.

## 11.3 Registration Status

Type: registration_status

- PENDING
- APPROVED
- REJECTED

Reapplication shall create a new registration request rather than a new status.

## 11.4 Task Status

Type: task_status

- ASSIGNED
- IN_PROGRESS
- UNDER_REVIEW
- REOPENED
- COMPLETED

The following shall remain derived conditions:

- Unassigned.
- Hidden Completed.
- Historical Assignment.
- Historical Query.

## 11.5 Task Priority

Type: task_priority

- NORMAL
- URGENT

## 11.6 Completion Submission Status

Type: completion_submission_status

- PENDING
- ACCEPTED
- REJECTED
- SUPERSEDED

## 11.7 Private Query Status

Type: query_status

- OPEN
- RESOLVED

Historical queries shall not receive an additional business status.

## 11.8 Assignment Closure Source

Type: assignment_closure_source

- ORDINARY_REASSIGNMENT
- EMPLOYEE_DELETION_TRANSFER
- EMPLOYEE_DELETION_UNASSIGNMENT
- ASSIGNER_TRANSFER
- COMPLETED_ASSIGNEE_DELETION

## 11.9 Notification Category

Type: notification_category

- TASK_MANAGEMENT
- COMPLETION_VERIFICATION
- PRIVATE_QUERIES
- REGISTRATION
- EMPLOYEE_MANAGEMENT
- ACCOUNT_SECURITY

## 11.10 Notification Destination Type

Type: notification_destination_type

- NONE
- TASK
- COMPLETION
- QUERY
- REGISTRATION
- EMPLOYEE_PROFILE
- EMAIL_CHANGE
- ACCOUNT_SECURITY
- TASK_COLLECTION

## 11.11 Email Delivery Attempt Outcome

Type: email_delivery_attempt_outcome

- STARTED
- ACCEPTED
- FAILED
- CANCELLED
- OUTCOME_UNKNOWN

OUTCOME_UNKNOWN shall represent an ambiguous external delivery outcome and shall not be interpreted as a confirmed delivery failure.

## 11.12 Synchronization Domain

The synchronization domain enumeration shall represent:

- TASKS
- WORKLOAD
- COMPLETIONS
- EMPLOYEES
- REGISTRATIONS
- PRIVATE_QUERIES
- AUTHORIZATION
- PROFILE
- NOTIFICATIONS

## 11.13 Remaining Technical Enumerations

OTP purposes, OTP lifecycle states, email change request states, outbox states, reassignment sources and deletion reconciliation states shall use the corresponding approved Stage 13.3 definitions.

No additional technical or business enum values shall be introduced without documented review.

# 12. Primary Key Architecture

| Table | Primary key |
|---|---|
| account_identities | id |
| accounts | id |
| password_credentials | account_id |
| google_identities | id |
| sessions | id |
| otp_challenges | id |
| email_change_requests | id |
| registration_requests | id |
| tasks | id |
| assignment_relationships | id |
| task_reassignment_history | id |
| completion_submissions | id |
| task_queries | id |
| query_replies | id |
| notifications | id |
| notification_effect_tasks | notification_id, task_id |
| notification_event_receipts | id |
| email_outbox | id |
| email_delivery_attempts | id |
| synchronization_revisions | account_id, domain |
| idempotency_records | id |
| rate_limit_counters | id |
| employee_deletion_records | id |
| task_deletion_records | id |
| deletion_reconciliation_records | id |

Every primary key shall be non-null and unique.

Composite primary keys shall be used where the combination itself represents the logical identity of the record.

# 13. Foreign Key Architecture

Foreign keys shall enforce valid relationships between physical tables.

Three primary referential actions shall be used.

## 13.1 CASCADE

Used when dependent information has no independent retention requirement after its parent is deleted.

## 13.2 RESTRICT

Used when a referenced record must remain available to preserve required historical or business integrity.

## 13.3 SET NULL

Used only for optional relationships that may safely lose their destination reference.

SET NULL shall not independently replace required business workflow operations.

## 13.4 Foreign Key Updates

Primary identifiers shall remain immutable.

Foreign key update actions shall not permit identity reassignment through primary key modification.

## 13.5 Historical References

Historical employee references shall point to permanent account identities rather than removable live accounts.

# 14. Permanent Identity Architecture

The account identity architecture shall maintain two separate entities:

- account_identities — permanent identity.
- accounts — current live account.

The accounts primary key shall also reference account_identities.id.

Physical relationship:

`accounts.id UUID PRIMARY KEY REFERENCES account_identities(id) ON DELETE RESTRICT`

The permanent identity shall preserve the minimum information required to maintain historical relationships.

Employee deletion shall:

1. Complete all required task and assignment transitions.
2. Persist deletion accountability information.
3. Revoke active sessions.
4. Remove the live account and dependent credentials.
5. Mark the permanent identity as deleted.
6. Preserve required historical references.
7. Persist applicable notifications, revisions and reconciliation records.

These operations shall execute within the approved transactional workflow.

A permanently deleted identity shall never be reactivated through creation of another accounts record using the same identity.

A previously deleted employee who registers again shall receive a new permanent identity.

# 15. Table 01 — account_identities

## Purpose

Maintain permanent identity references independently of live account existence.

## Physical Constraints

- Primary key: id.
- Identifier type: UUID.
- Default identifier generation: uuidv7().
- Creation timestamp: TIMESTAMPTZ(3).
- Deletion timestamp: nullable TIMESTAMPTZ(3).
- Deletion timestamp must not precede creation timestamp.
- Identity identifier shall remain immutable.
- Creation timestamp shall remain immutable.
- A committed deletion marker shall not be reversed through ordinary application operations.
- Permanent identity removal shall be restricted while required historical references exist.

## Cross-Table Integrity

A deleted identity must not possess a live account.

This invariant shall be enforced using database protection and transactional policies.

# 16. Table 02 — accounts

## Purpose

Maintain live employee accounts and restricted applicant accounts.

## Physical Constraints

- Primary key: id.
- Foreign key: id references account_identities.id.
- Normalized email shall be non-null.
- Normalized email shall be unique across live accounts.
- Full name shall comply with the approved name validation policy.
- Account status shall use account_status.
- Role shall use employee_role.
- Business version shall be a positive INTEGER.
- System account designation shall be protected.
- Activation timestamp shall be required for active accounts.

## Account Lifecycle Constraint

ACTIVE accounts must possess:

- A valid assigned role.
- A valid activation timestamp.

PENDING and REJECTED accounts must possess:

- No active employee role.
- No activation timestamp.

## Protected Account Constraint

System accounts must:

- Have role ADMIN or HEAD.
- Have status ACTIVE.

Non-system accounts may possess only HOD or MEMBER as active roles.

Conditional uniqueness shall prevent multiple live default accounts for the same protected role.

The existence of the required default Admin and Head accounts shall be verified through controlled seeding and operational integrity checks.

## Unique Constraints

- uq_accounts_normalized_email
- Conditional uniqueness for protected system roles.

## Deletion Policy

Live account deletion shall occur only through authorized account lifecycle workflows.

# 17. Table 03 — password_credentials

## Purpose

Store local password authentication credentials.

## Physical Constraints

- Primary key: account_id.
- Foreign key: account_id references accounts.id.
- Referential action: ON DELETE CASCADE.
- Password hash shall be non-null.
- Password hash shall not be empty.
- Credential timestamps shall be valid.
- One local password credential record per account.

## Security Requirements

- Passwords shall be stored as Argon2id hashes.
- Plaintext passwords shall never be stored.
- Password policy validation shall occur before hashing.
- Google-only accounts shall not require a password credential record.
- Password change and recovery shall revoke the required sessions transactionally.

Database constraints shall not attempt to validate password complexity against stored hashes.

# 18. Table 04 — google_identities

## Purpose

Maintain Google authentication identity associations.

## Physical Constraints

- Primary key: id.
- Foreign key: account_id references accounts.id.
- Referential action: ON DELETE CASCADE.
- Provider issuer shall be non-null.
- Provider subject shall be non-null.
- Provider issuer and subject combination shall be unique.
- Provider identity association shall remain protected against unauthorized modification.

## Integrity Requirements

The Google issuer and subject combination shall represent the authoritative provider identity.

Provider email shall not independently determine account ownership.

Automatic account merging based solely on matching email addresses is prohibited.

# 19. Table 05 — sessions

## Purpose

Maintain backend-managed authentication sessions.

## Physical Constraints

- Primary key: id.
- Foreign key: account_id references accounts.id.
- Referential action: ON DELETE CASCADE.
- Stored session token digest shall be unique.
- Session creation timestamp shall be non-null.
- Session expiration timestamp shall be non-null.
- Expiration must occur after creation.
- Revocation timestamp, where present, must not precede creation.

## Security Requirements

- Raw session tokens shall not be stored.
- Expired or revoked sessions shall not authorize requests.
- Account authorization shall be revalidated.
- Restricted applicant sessions shall not automatically become employee sessions.
- Approval shall revoke restricted sessions.
- Employee deletion shall remove or revoke all associated sessions.

Session expiry shall be enforced at request time rather than depending solely on periodic cleanup.

# 20. Table 06 — otp_challenges

## Purpose

Maintain secure verification challenges.

## Physical Constraints

- Primary key: id.
- Identity reference may be optional for pre-registration verification.
- Verification purpose shall use the approved native enum.
- Challenge status shall use the approved native enum.
- Secure operation scope hash shall be non-null.
- OTP verification digest shall be protected.
- Expiration timestamp shall be required.
- Expiration must occur after issuance.
- Failed attempts shall remain between zero and five.
- Terminal timestamps shall be consistent with challenge status.

## Conditional Unique Index

```sql
CREATE UNIQUE INDEX uq_otp_active_scope
ON otp_challenges (
    operation_scope_hash,
    purpose
)
WHERE status = 'ACTIVE';
```

Only one active challenge may exist for the same secure operation scope and purpose.

Expired or superseded challenges shall be invalidated before replacement challenge creation.

Time-dependent partial index predicates using now() are prohibited.

## OTP Lifecycle Enforcement

- OTP validity: five minutes.
- Resend cooldown: 60 seconds.
- Maximum failed attempts: five per challenge.
- Consumed challenges shall not be reused.
- Superseded challenges shall not be reused.
- Challenges shall remain bound to their approved purpose and operation scope.
- Failed verification attempts shall be persisted independently of a rolled-back business transaction.

For email change verification, the effective challenge expiration shall not exceed the parent email change request expiration.

# 21. Table 07 — email_change_requests

## Purpose

Maintain staged email change requests.

## Physical Constraints

- Primary key: id.
- Target identity foreign key.
- Initiating identity foreign key.
- Proposed normalized email shall be non-null.
- Request status shall use the approved native enum.
- Request creation timestamp shall be required.
- Request expiration timestamp shall be required.
- Request expiration must occur after creation.
- Terminal timestamps shall correspond to terminal request states.
- Business version shall be positive where applicable.

## Conditional Unique Index

```sql
CREATE UNIQUE INDEX uq_email_change_pending
ON email_change_requests (target_identity_id)
WHERE status = 'PENDING';
```

Only one pending email change request may exist per target identity.

## Lifecycle Requirements

- Request validity shall be 24 hours.
- Expired requests shall not authorize verification.
- A replacement request shall invalidate the previous pending request.
- Resending an OTP shall not extend the parent request.
- Manager initiation shall not automatically issue the affected employee's OTP.
- The affected employee shall request the OTP separately.
- The current account email shall remain unchanged until successful verification and commit.
- Final normalized email uniqueness shall be enforced by accounts.

Proposed email addresses shall not automatically reserve permanent ownership of an email address.

# 22. Table 08 — registration_requests

## Purpose

Maintain immutable registration attempts and reviewer decisions.

## Physical Constraints

- Primary key: id.
- Applicant identity foreign key.
- Reviewer identity foreign key, nullable until decision.
- Readable Request ID shall be unique.
- Requested role shall be HOD or MEMBER.
- Registration status shall use registration_status.
- Submitted name and email snapshots shall be preserved.
- Registration timestamp shall be required.
- Review timestamp shall be consistent with decision status.
- Rejection reason shall be optional only for rejected requests.

## Conditional Unique Indexes

```sql
CREATE UNIQUE INDEX uq_registration_pending
ON registration_requests (applicant_identity_id)
WHERE status = 'PENDING';
```

```sql
CREATE UNIQUE INDEX uq_registration_approved
ON registration_requests (applicant_identity_id)
WHERE status = 'APPROVED';
```

## Lifecycle Constraint

| Field | Pending | Approved | Rejected |
|---|---|---|---|
| Reviewer | NULL | Required | Required |
| Review timestamp | NULL | Required | Required |
| Rejection reason | NULL | NULL | Optional |

## Immutability Requirements

The following shall remain immutable:

- Request ID.
- Applicant identity.
- Submitted name snapshot.
- Submitted email snapshot.
- Requested role.
- Registration timestamp.

A finalized reviewer decision shall not be overwritten.

Reapplication shall create a new registration request.

# 23. Table 09 — tasks

## Purpose

Maintain current task information and lifecycle state.

## Physical Constraints

- Primary key: id.
- Readable Task ID shall be unique.
- Original creator identity foreign key.
- Current assigner identity foreign key.
- Current assignee identity foreign key, nullable.
- Title: VARCHAR(200), non-null.
- For: VARCHAR(150), non-null.
- Task Date: DATE, non-null.
- Description: TEXT, non-null.
- Priority: task_priority, non-null.
- Status: task_status, non-null.
- Version: INTEGER, minimum one.
- Query counter: INTEGER, minimum zero.
- Generation timestamp shall be required.

## Title Constraint

```sql
CHECK (
    char_length(title) BETWEEN 1 AND 200
    AND title ~ '[^[:space:]]'
)
```

## Description Constraint

```sql
CHECK (
    char_length(description) BETWEEN 1 AND 5000
    AND description ~ '[^[:space:]]'
)
```

## Company Constraint

The For field shall:

- Contain between one and 150 characters.
- Not contain whitespace-only information.
- Be normalized before persistence.
- Use the approved uppercase company representation.
- Have unnecessary leading, trailing and repeated internal whitespace removed.

Exact Unicode normalization and whitespace behavior shall remain consistent with the shared backend validation implementation.

## Self-Assignment Constraint

```sql
CHECK (
    current_assignee_id IS NULL
    OR current_assignee_id <> current_assigner_id
)
```

## Immutable Fields

- Internal Task ID.
- Readable Task ID.
- Original creator identity.
- Original generation timestamp.

## Cross-Table Requirements

- An assigned task shall possess exactly one active assignment relationship.
- An unassigned task shall possess no active assignment relationship.
- Current task participants shall match the active relationship.
- Task completion information shall be derived from the accepted completion submission.
- Completed task visibility shall follow the accepted submission's employee identity.

## Prohibited Constraints

The database shall not introduce:

- Unique task titles.
- Unique task descriptions.
- Unique company names.
- Unique combinations of task input fields.
- Maximum employee workload limits.
- Restrictions against past or future Task Dates.

Identical intentional tasks shall remain permitted.

# 24. Table 10 — assignment_relationships

## Purpose

Maintain immutable assignment relationship history.

## Physical Constraints

- Primary key: id.
- Task foreign key.
- Assigner identity foreign key.
- Employee identity foreign key.
- Relationship creation timestamp shall be required.
- Closure timestamp shall be nullable.
- Closure source shall be nullable.
- Assigner and employee must be different identities.

## Conditional Unique Index

```sql
CREATE UNIQUE INDEX uq_assignment_active
ON assignment_relationships (task_id)
WHERE closed_at IS NULL;
```

## Composite Reference Key

```sql
UNIQUE (id, task_id, employee_id)
```

This composite key shall support completion and query integrity.

## Closure Constraint

```sql
CHECK (
    (
        closed_at IS NULL
        AND closure_source IS NULL
    )
    OR
    (
        closed_at IS NOT NULL
        AND closure_source IS NOT NULL
        AND closed_at >= created_at
    )
)
```

## Immutability Requirements

- Task identity shall remain immutable.
- Assigner identity shall remain immutable.
- Employee identity shall remain immutable.
- Relationship creation timestamp shall remain immutable.
- A closed relationship shall never become active again.
- Closure information shall not be overwritten.

Completion acceptance alone shall not close the final assignment relationship.

# 25. Table 11 — task_reassignment_history

## Purpose

Maintain required internal reassignment accountability.

## Physical Constraints

- Primary key: id.
- Task foreign key.
- Previous employee identity foreign key.
- Replacement employee identity foreign key.
- Acting identity foreign key.
- Previous task status shall use task_status.
- Reassignment source shall use the approved enum.
- Reassignment timestamp shall be required.

## Reassignment Constraint

```sql
CHECK (
    previous_employee_id <> replacement_employee_id
)
```

Previous and replacement employee references shall be required for ordinary reassignment and employee deletion transfer.

Any recovery-specific representation shall follow the approved logical data dictionary without treating NULL as an employee identity.

## Immutability Requirements

Committed reassignment history shall not be modified through ordinary application operations.

## Deletion Policy

Permanent task deletion shall remove associated reassignment history.

Employee deletion shall not remove reassignment history for retained tasks.

# 26. Table 12 — completion_submissions

## Purpose

Maintain completion submission and verification history.

## Physical Constraints

- Primary key: id.
- Task foreign key.
- Assignment relationship foreign key.
- Submitting employee identity foreign key.
- Reviewer identity foreign key, nullable.
- Completion remarks shall be non-null and non-empty.
- Submission timestamp shall be required.
- Submission status shall use completion_submission_status.
- Review information shall correspond to submission status.
- Rejection instructions shall be mandatory for rejected submissions.
- Superseded timestamp shall be required for superseded submissions.

## Composite Foreign Key

```sql
FOREIGN KEY (
    assignment_relationship_id,
    task_id,
    submitted_by_id
)
REFERENCES assignment_relationships (
    id,
    task_id,
    employee_id
)
```

## Conditional Unique Indexes

```sql
CREATE UNIQUE INDEX uq_completion_pending
ON completion_submissions (task_id)
WHERE status = 'PENDING';
```

```sql
CREATE UNIQUE INDEX uq_completion_accepted
ON completion_submissions (task_id)
WHERE status = 'ACCEPTED';
```

## Lifecycle Field Consistency

| Field | Pending | Accepted | Rejected | Superseded |
|---|---|---|---|---|
| Reviewer | NULL | Required | Required | NULL |
| Review timestamp | NULL | Required | Required | NULL |
| Rejection instructions | NULL | NULL | Required | NULL |
| Superseded timestamp | NULL | NULL | NULL | Required |

## Historical Protection

The following shall remain immutable:

- Submitting employee.
- Assignment relationship.
- Task identity.
- Original submission timestamp.
- Submitted remarks.

Finalized accepted, rejected and superseded submissions shall remain historical records.

## Deletion Policy

- Employee deletion shall preserve retained task submissions.
- Permanent task deletion shall remove all associated submissions.

# 27. Table 13 — task_queries

## Purpose

Maintain private communication queries associated with immutable assignment relationships.

## Physical Constraints

- Primary key: id.
- Task foreign key.
- Assignment relationship foreign key.
- Creating employee identity foreign key.
- Query number shall be a positive INTEGER.
- Query message shall be non-null and non-empty.
- Query status shall use query_status.
- Latest message author identity foreign key.
- Latest message timestamp shall be required.
- Latest resolution and reopening metadata shall maintain valid actor and timestamp pairs.
- Business version shall be positive.

## Unique Constraint

```sql
UNIQUE (task_id, query_number)
```

## Composite Foreign Key

```sql
FOREIGN KEY (
    assignment_relationship_id,
    task_id,
    created_by_id
)
REFERENCES assignment_relationships (
    id,
    task_id,
    employee_id
)
```

## Immutability Requirements

- Task identity.
- Assignment relationship.
- Query number.
- Creating employee.
- Original query message.
- Creation timestamp.

## Query Numbering

The task query counter shall increment atomically in the same transaction that creates a query.

The counter shall never reset when:

- A task is reassigned.
- A query is resolved.
- A query is reopened.
- Current assigner changes.
- An employee is deleted.

## Privacy Requirements

Foreign key existence shall not grant permission to access a query.

Query visibility shall remain subject to the original participant relationship, current task visibility and active account authorization.

# 28. Table 14 — query_replies

## Purpose

Maintain immutable replies within private queries.

## Physical Constraints

- Primary key: id.
- Query foreign key.
- Author identity foreign key.
- Reply number shall be a positive INTEGER.
- Reply message shall be non-null and non-empty.
- Creation timestamp shall be required.

## Unique Constraint

```sql
UNIQUE (query_id, reply_number)
```

## Reply Ordering

Reply numbers shall be allocated sequentially within each query under the approved concurrency strategy.

Reply ordering shall not depend exclusively on timestamp precision.

## Immutability Requirements

Committed replies shall not be edited or individually deleted through ordinary application operations.

## Deletion Policy

Deleting the parent query as part of permanent task deletion shall cascade to its replies.

# 29. Table 15 — notifications

## Purpose

Maintain personal in-app notifications.

## Physical Constraints

- Primary key: id.
- Recipient live account foreign key.
- Business event identifier shall be required.
- Notification event type shall use the approved enum.
- Category shall use notification_category.
- Destination type shall use notification_destination_type.
- Safe notification title shall be required.
- Safe notification summary shall be required.
- Creation timestamp shall be required.
- Read timestamp shall be nullable.
- Read timestamp must not precede creation.
- Bulk count, where present, shall be positive.
- Typed destination references shall be optional individually but consistent with destination type.

## Recipient Deletion Policy

Recipient account deletion shall cascade to personal notifications.

## Destination Requirements

Only the reference applicable to the destination type shall be populated.

A NONE destination shall not retain active navigation references.

TASK_COLLECTION shall use notification_effect_tasks associations.

ACCOUNT_SECURITY may navigate to the existing authorized security interface without requiring an unrelated entity reference.

## Notification Privacy

Notification persistence shall not grant access to its referenced business entity.

Current authorization shall be checked when rendering protected previews and opening destinations.

# 30. Table 16 — notification_effect_tasks

## Purpose

Maintain exact affected task associations for consolidated notifications.

## Physical Constraints

Composite primary key:

```sql
PRIMARY KEY (notification_id, task_id)
```

Foreign keys:

- notification_id references notifications.id.
- task_id references tasks.id.

Both relationships shall use ON DELETE CASCADE.

## Integrity Requirements

- Duplicate task associations shall be prohibited.
- Associations shall correspond to consolidated notification destinations.
- Deleted tasks shall be removed from the association set.
- Only currently authorized affected tasks shall be exposed to the recipient.
- The displayed count shall not reveal inaccessible tasks.

When all applicable destinations become unavailable, the notification shall remain informational where permitted by the approved notification policy.

# 31. Table 17 — notification_event_receipts

## Purpose

Maintain minimal deduplication information independently of personal notification deletion.

## Physical Constraints

- Primary key: id.
- Business event identifier shall be required.
- Recipient identity shall be required.
- Notification event type shall be required.
- Creation timestamp shall be required.

## Unique Constraint

The combination of:

- Business event identifier.
- Recipient identity.
- Notification event type.

shall be unique for the corresponding logical in-app event.

## Retention Requirements

Deleting a notification or clearing all notifications shall not automatically remove the associated deduplication receipt.

Receipts shall contain only the information necessary to preserve deduplication guarantees.

Exact retention and cleanup periods shall be finalized during database security and retention design.

# 32. Table 18 — email_outbox

## Purpose

Maintain durable external email delivery events.

## Physical Constraints

- Primary key: id.
- Business event identifier shall be required.
- Email event type shall be required.
- Destination information shall be protected.
- Processing status shall use the approved native enum.
- Attempt count shall remain between zero and five.
- Creation timestamp shall be required.
- Next eligible processing timestamp shall follow the approved retry policy.
- Processing lease fields shall be consistent.
- Sensitive payload shall be stored separately as encrypted BYTEA.
- Technical structured payload shall use JSONB where appropriate.

## Deduplication Constraint

A stable combination of business event, event type, channel and destination identity shall prevent duplicate logical email events.

The destination deduplication representation shall not expose plaintext OTP values or other authentication secrets.

## Processing Lease Constraint

PROCESSING events shall possess:

- Lease owner.
- Lease token.
- Lease expiration timestamp.

Non-processing states shall not retain an active processing lease.

## Terminal State Requirements

Terminal events shall possess the applicable terminal timestamp.

Provider-accepted events shall possess a provider acceptance timestamp.

Provider acceptance shall not be represented as guaranteed inbox delivery.

## Sensitive Payload Requirements

- OTP payloads shall be encrypted.
- Sensitive payloads shall be removed when no longer required.
- Expired, consumed or superseded OTP events shall not be intentionally dispatched.
- Email change OTP events shall additionally respect parent request expiration.
- Passwords shall never be included in outbox payloads.

# 33. Table 19 — email_delivery_attempts

## Purpose

Maintain technical email delivery attempt history.

## Physical Constraints

- Primary key: id.
- Foreign key: email_outbox_id references email_outbox.id.
- Referential action: ON DELETE CASCADE.
- Attempt number shall remain between one and five.
- Attempt outcome shall use email_delivery_attempt_outcome.
- Start timestamp shall be required.
- Finish timestamp shall correspond to attempt outcome.

## Unique Constraint

```sql
UNIQUE (email_outbox_id, attempt_number)
```

## Outcome Consistency

| Outcome | Finish timestamp |
|---|---|
| STARTED | NULL |
| ACCEPTED | Required |
| FAILED | Required |
| CANCELLED | Required |
| OUTCOME_UNKNOWN | Required |

## Additional Requirements

- Finish timestamp must not precede start timestamp.
- Technical error information shall be sanitized.
- Authentication secrets shall not be recorded.
- Ambiguous provider outcomes shall remain distinguishable from confirmed failures.
- Stale lease owners shall not overwrite newer processing results.

Lease fencing and concurrent worker enforcement shall be finalized in Stage 13.6.

# 34. Table 20 — synchronization_revisions

## Purpose

Maintain account-specific change detection revisions.

## Physical Constraints

Composite primary key:

```sql
PRIMARY KEY (account_id, domain)
```

- account_id references accounts.id.
- Referential action: ON DELETE CASCADE.
- Domain shall use the approved native enum.
- Revision shall use BIGINT.
- Initial revision shall be non-negative.
- Revision shall never decrease through ordinary application operations.

## Revision Constraint

```sql
CHECK (revision >= 0)
```

## Transactional Requirements

Applicable revisions shall be incremented atomically inside the corresponding business transaction.

Revision updates shall include authorized scopes affected by:

- Newly accessible information.
- Modified information.
- Removed information.
- Lost authorization.
- Changed notification state.

The API shall represent BIGINT revisions as decimal strings.

# 35. Table 21 — idempotency_records

## Purpose

Prevent duplicate execution of retried business operations.

## Physical Constraints

- Primary key: id.
- Actor scope shall be required.
- Operation identifier shall be required.
- Idempotency key shall be required.
- Canonical request fingerprint shall be required.
- Creation timestamp shall be required.
- Expiration timestamp shall be required.
- Expiration must occur after creation.
- Stored result information shall contain only approved non-sensitive data.

## Unique Constraint

The combination of:

- Actor scope.
- Operation identifier.
- Idempotency key.

shall be unique.

## Retention

The approved idempotency protection window shall be 24 hours.

Expired records shall be removed through controlled cleanup.

## Integrity Requirements

- Same key and same canonical payload shall not create duplicate business effects.
- Same key and different canonical payload shall produce a conflict.
- Replays shall revalidate current authorization.
- Stored results shall not expose previously authorized protected information.
- Passwords, OTP values and session tokens shall not be stored.
- Unknown transaction outcomes shall be reconciled before safe retry.

# 36. Table 22 — rate_limit_counters

## Purpose

Maintain shared technical rate limiting across application replicas.

## Physical Constraints

- Primary key: id.
- Rate limiting policy identifier shall be required.
- Secure subject or operation scope shall be required.
- Applicable time window identifier shall be required.
- Counter shall be non-negative.
- Expiration timestamp shall be required.

## Unique Constraint

The approved combination of policy, scope and time window shall be unique.

## Operational Requirements

- Counter increments shall be atomic.
- Concurrent application replicas shall share the same authoritative counter.
- Expired counters shall be cleaned up.
- Technical rate limiting shall not create unapproved business waiting periods.
- Sensitive subject information shall be minimized or protected.

Exact limits, window algorithms and cleanup intervals shall be finalized during security and concurrency design.

# 37. Table 23 — employee_deletion_records

## Purpose

Maintain minimal internal employee deletion accountability.

## Physical Constraints

- Primary key: id.
- Deleted employee permanent identity foreign key.
- Acting identity foreign key.
- Approved employee name snapshot.
- Approved role snapshot.
- Deletion timestamp shall be required.
- Transferred task count shall be non-negative.
- Unassigned task count shall be non-negative.
- Assigner transfer count shall be non-negative.

## Count Constraint

```sql
CHECK (
    transferred_task_count >= 0
    AND unassigned_task_count >= 0
    AND assigner_transfer_count >= 0
)
```

## Unique Constraint

A permanent employee identity shall not possess multiple committed employee deletion records.

## Historical Protection

Deletion accountability information shall remain immutable.

It shall not provide employee restoration functionality.

# 38. Table 24 — task_deletion_records

## Purpose

Maintain minimal internal permanent task deletion accountability.

## Physical Constraints

- Primary key: id.
- Deleted internal Task ID shall be retained as an independent identifier.
- Readable Task ID shall be retained.
- Approved title snapshot shall be retained.
- Current assigner identity reference shall be retained.
- Previous assignee identity reference may be nullable.
- Deletion actor identity foreign key.
- Previous task status shall use task_status.
- Deletion timestamp shall be required.

## Unique Constraints

- Deleted internal Task ID shall be unique.
- Deleted readable Task ID shall be unique.

## Referential Protection

The deleted Task ID shall not use a mandatory foreign key to the tasks table.

The accountability record must survive permanent removal of the task.

## Excluded Information

The accountability record shall not retain:

- Task description.
- Completion remarks.
- Rejection instructions.
- Private query messages.
- Private query replies.
- Restorable task payloads.

# 39. Table 25 — deletion_reconciliation_records

## Purpose

Maintain technical information required to reconcile committed permanent deletions following database recovery.

## Physical Constraints

- Primary key: id.
- Deletion type shall use the approved native enum.
- Employee deletion record reference shall be optional.
- Task deletion record reference shall be optional.
- Reconciliation status shall use the approved native enum.
- Creation timestamp shall be required.
- External durability confirmation shall be required for the applicable persisted state.

## Reference Consistency

```sql
CHECK (
    (
        deletion_type = 'EMPLOYEE'
        AND employee_deletion_id IS NOT NULL
        AND task_deletion_id IS NULL
    )
    OR
    (
        deletion_type = 'TASK'
        AND task_deletion_id IS NOT NULL
        AND employee_deletion_id IS NULL
    )
)
```

## Conditional Uniqueness

Each deletion accountability record shall have at most one corresponding logical reconciliation record.

## Independent Durability

This PostgreSQL table shall not replace the independently durable deletion reconciliation mechanism.

The external durability mechanism must survive recovery of the primary database to an earlier point in time.

Exact external persistence, failure handling and recovery coordination shall be finalized during infrastructure and recovery design.

# 40. Consolidated Referential Action Matrix

| Parent | Dependent | Action |
|---|---|---|
| account_identities | accounts | RESTRICT |
| account_identities | Historical identity references | RESTRICT |
| accounts | password_credentials | CASCADE |
| accounts | google_identities | CASCADE |
| accounts | sessions | CASCADE |
| accounts | notifications | CASCADE |
| accounts | synchronization_revisions | CASCADE |
| tasks | assignment_relationships | CASCADE |
| tasks | task_reassignment_history | CASCADE |
| tasks | completion_submissions | CASCADE |
| tasks | task_queries | CASCADE |
| task_queries | query_replies | CASCADE |
| notifications | notification_effect_tasks | CASCADE |
| tasks | notification_effect_tasks | CASCADE |
| email_outbox | email_delivery_attempts | CASCADE |
| Business destination entities | Optional notification destinations | Explicit invalidation with FK protection |
| Deletion accountability records | deletion_reconciliation_records | RESTRICT |

Composite relationship references shall use referential actions compatible with the complete task deletion workflow.

A restrictive child relationship must not accidentally prevent an otherwise authorized permanent task deletion.

The complete SQL migration shall verify the combined cascade graph.

# 41. Consolidated Unique Constraint Registry

The physical schema shall enforce the following unconditional uniqueness requirements.

| Entity | Unique information |
|---|---|
| accounts | Normalized email |
| password_credentials | Account identity |
| google_identities | Provider issuer and subject |
| sessions | Session token digest |
| registration_requests | Readable Request ID |
| tasks | Readable Task ID |
| assignment_relationships | Composite relationship reference key |
| task_queries | Task ID and query number |
| query_replies | Query ID and reply number |
| notification_effect_tasks | Notification ID and task ID |
| notification_event_receipts | Business event, recipient and event type |
| email_outbox | Logical email delivery event key |
| email_delivery_attempts | Outbox ID and attempt number |
| synchronization_revisions | Account ID and domain |
| idempotency_records | Actor scope, operation and idempotency key |
| rate_limit_counters | Policy, scope and time window |
| employee_deletion_records | Deleted employee identity |
| task_deletion_records | Deleted internal Task ID |
| task_deletion_records | Deleted readable Task ID |

Nullable unique key components shall be handled explicitly.

The schema shall not accidentally permit duplicate logical records through PostgreSQL's ordinary NULL uniqueness behavior.

# 42. Consolidated Partial Unique Index Registry

The following lifecycle-dependent uniqueness requirements shall be enforced.

## 42.1 Registration

- One pending registration per applicant.
- One approved registration per applicant.

## 42.2 Assignment

- One active assignment relationship per task.

## 42.3 Completion

- One pending completion submission per task.
- One accepted completion submission per task.

## 42.4 Email Change

- One pending email change request per target identity.

## 42.5 OTP

- One active OTP challenge per secure operation scope and purpose.

## 42.6 Protected Accounts

- At most one live protected system account per protected role.

## 42.7 Deletion Reconciliation

- At most one reconciliation record per employee deletion record.
- At most one reconciliation record per task deletion record.

All partial unique indexes shall use stable predicates based on stored row values.

Time-dependent predicates shall not be used.

# 43. Composite Foreign Key Architecture

Composite foreign keys shall prevent cross-entity mismatches that ordinary foreign keys cannot detect.

## 43.1 Completion Submission

A completion submission shall reference a relationship belonging to:

- The same task.
- The same submitting employee.

## 43.2 Private Query

A private query shall reference a relationship belonging to:

- The same task.
- The same creating employee.

## 43.3 Structural Integrity

A valid identifier from an unrelated task shall not satisfy a composite relationship constraint.

## 43.4 Authorization Boundary

Composite foreign keys shall enforce structural identity consistency.

They shall not determine whether:

- A participant is currently authorized.
- A relationship is still active.
- A task is currently editable.
- A completion may be verified.
- A historical query may be accessed.

These remain application policy responsibilities.

# 44. Task and Assignment Consistency

The following final-state invariants shall be enforced.

## 44.1 Assigned Task

A task with a current assignee shall possess exactly one active assignment relationship.

The relationship shall match:

- Task identity.
- Current assigner.
- Current assignee.

## 44.2 Unassigned Task

A task without a current assignee shall possess no active assignment relationship.

## 44.3 Completed Task

Completion acceptance shall not independently close the final assignment relationship.

If the completed employee is subsequently permanently deleted:

- The applicable relationship shall be closed.
- The current assignee reference shall be cleared where required.
- The accepted submission shall remain.
- Completed visibility shall be derived from the accepted submission's employee identity.

## 44.4 Historical Relationships

Historical relationships shall never be reopened.

A new assignment between previously associated participants shall create a new relationship.

## 44.5 Enforcement

Deferred constraint triggers and backend transactions shall validate final assignment consistency before commit.

# 45. Task and Completion Consistency

The following matrix shall define valid final database states.

| Task status | Pending submissions | Accepted submissions |
|---|---:|---:|
| ASSIGNED | 0 | 0 |
| IN_PROGRESS | 0 | 0 |
| UNDER_REVIEW | 1 | 0 |
| REOPENED | 0 | 0 |
| COMPLETED | 0 | 1 |

Rejected and superseded historical submissions may coexist with these states.

## 45.1 Unassigned Under Review

An unassigned UNDER_REVIEW task shall retain exactly one pending completion submission.

Direct recovery shall remain prohibited.

The current assigner must first accept or reject the pending submission.

## 45.2 Employee Deletion Transfer

During the approved employee deletion transfer workflow:

- A pending submission may become SUPERSEDED.
- The task may return to ASSIGNED.
- A new assignment relationship shall be established.

## 45.3 Current Assigner Transfer

Automatic current assigner transfer shall preserve:

- Task status.
- Existing pending completion submission.
- Existing accepted or rejected historical information.

A pending submission may legitimately reference a historical assignment relationship after automatic assigner transfer.

The database shall not incorrectly require every pending submission to reference the currently active relationship.

## 45.4 Enforcement

Task status and completion submission consistency shall be validated using deferred constraint triggers and transaction policies.

# 46. Notification Destination Consistency

| Destination | Required reference |
|---|---|
| NONE | No active destination reference |
| TASK | Task ID |
| COMPLETION | Completion submission ID |
| QUERY | Query ID |
| REGISTRATION | Registration request ID |
| EMPLOYEE_PROFILE | Employee identity ID |
| EMAIL_CHANGE | Email change request ID |
| ACCOUNT_SECURITY | Authorized security interface |
| TASK_COLLECTION | Affected task associations |

Exactly the applicable typed reference shall be populated.

Unrelated destination references shall remain null.

## 46.1 Permanent Task Deletion

The workflow shall:

1. Identify affected notification destinations.
2. Invalidate direct task destinations.
3. Invalidate destinations referencing associated completions.
4. Invalidate destinations referencing associated private queries.
5. Remove affected task collection associations.
6. Update destination type where required.
7. Permanently delete the task and dependent business records.

All required changes shall execute in the same transaction.

## 46.2 Foreign Key Protection

Foreign keys shall provide structural protection.

Automatic SET NULL shall not be allowed to leave an invalid destination type and reference combination.

## 46.3 Authorization Loss

Loss of authorization shall not necessarily require permanent destination deletion.

The notification read service shall revalidate access and safely suppress protected previews and navigation.

# 47. Notification Event Enumeration Registry

The following mappings shall be used.

| Event ID | Physical enum value |
|---|---|
| N001 | TASK_ASSIGNED |
| N002 | TASK_MODIFIED |
| N003 | TASK_REASSIGNED_FROM |
| N004 | TASK_REASSIGNED_TO |
| N005 | TASK_DELETED |
| N006 | TASK_RECOVERED |
| N007 | ASSIGNER_RESPONSIBILITIES_TRANSFERRED |
| N008 | COMPLETION_SUBMITTED |
| N009 | COMPLETION_ACCEPTED |
| N010 | COMPLETION_REJECTED |
| N011 | COMPLETION_RESUBMITTED |
| N012 | PRIVATE_QUERY_CREATED |
| N013 | PRIVATE_QUERY_ASSIGNER_REPLY |
| N014 | PRIVATE_QUERY_EMPLOYEE_REPLY |
| N015 | PRIVATE_QUERY_RESOLVED |
| N016 | PRIVATE_QUERY_REOPENED |
| N017 | REGISTRATION_SUBMITTED |
| N018 | REGISTRATION_REAPPLIED |
| N019 | REGISTRATION_APPROVED |
| N020 | REGISTRATION_REJECTED |
| N021 | REGISTRATION_OTP |
| N022 | EMPLOYEE_ROLE_MODIFIED |
| N023 | EMPLOYEE_NAME_MODIFIED |
| N024 | MANAGER_EMAIL_CHANGE_INITIATED |
| N025 | EMAIL_CHANGE_COMMITTED |
| N026 | EMPLOYEE_DELETION_TASK_TRANSFER |
| N027 | EMPLOYEE_DELETION_TASK_UNASSIGNMENT |
| N028 | PASSWORD_CHANGED |
| N029 | PASSWORD_RECOVERED |
| N030 | PASSWORD_RECOVERY_OTP |
| N031 | SELF_EMAIL_CHANGE_OTP |
| N032 | PREVIOUS_EMAIL_SECURITY_ALERT |
| N033 | NEW_EMAIL_SECURITY_ALERT |

The event registry shall distinguish in-app events from external email delivery events.

## 47.1 Manager-Initiated Email Change

N024 initiation shall persist the affected employee's in-app notification.

The OTP email outbox record shall be persisted separately when the affected employee requests verification.

The email delivery event shall retain its own technical delivery identity while remaining associated with the approved logical workflow.

## 47.2 Silent Events

The following shall not generate notification or email outbox records:

- N034 — Own name modification.
- N035 — Login.
- N036 — Logout.

# 48. Database Trigger Architecture

The database shall use limited integrity-focused triggers.

Triggers shall be divided into four groups.

## 48.1 Group 1 — Immutable Record Protection

Applicable protection shall include:

- Permanent identifiers.
- Readable identifiers.
- Original task creator.
- Original generation timestamp.
- Historical assignment participants.
- Closed assignment relationships.
- Submitted registration snapshots.
- Finalized registration decisions.
- Submitted completion content.
- Finalized completion decisions.
- Original private query messages.
- Committed query replies.
- Deletion accountability records.

Triggers shall prevent prohibited updates while permitting explicitly approved lifecycle transitions and permanent task deletion.

## 48.2 Group 2 — Permanent Identity Protection

Triggers shall prevent:

- Reactivation of deleted permanent identities.
- Unauthorized reversal of deletion markers.
- Creation of live accounts for deleted identities.
- Unauthorized removal or modification of protected system account designations.

## 48.3 Group 3 — Assignment Consistency

Deferred constraint triggers shall validate:

- Current task assigner.
- Current task assignee.
- Active relationship count.
- Active relationship participant consistency.
- Unassigned task relationship consistency.

## 48.4 Group 4 — Completion Consistency

Deferred constraint triggers shall validate:

- Pending submission count.
- Accepted submission count.
- Task status and submission consistency.
- Required final-state lifecycle invariants.

# 49. Deferred Constraint Trigger Requirements

Applicable constraint triggers shall use:

`DEFERRABLE INITIALLY DEFERRED`

The trigger implementation shall validate the final committed state rather than reject legitimate intermediate transaction states.

Example reassignment operation:

1. Lock the applicable task.
2. Close the existing relationship.
3. Update current assignment information.
4. Create the replacement relationship.
5. Persist required historical information.
6. Persist required notifications.
7. Increment applicable revisions.
8. Persist idempotency information.
9. Validate deferred constraints.
10. Commit.

Triggers shall be attached to all relevant mutation paths so that changes to either the parent or dependent table cannot bypass the final-state invariant.

Deferred triggers shall not be treated as a substitute for concurrency locking.

The implementation shall coordinate parent-row locking and transaction ordering to prevent concurrent transactions from independently validating incompatible states.

# 50. Trigger Responsibility Restrictions

Database triggers shall not:

- Perform external HTTP requests.
- Send emails.
- Implement frontend behavior.
- Determine notification recipient eligibility.
- Replace role-based authorization.
- Perform complex employee deletion workflows.
- Automatically create new business tasks.
- Automatically resolve private queries.
- Automatically approve registration requests.
- Introduce unapproved business lifecycle transitions.

Triggers shall protect integrity, not become an independent business application layer.

# 51. Database Enforcement and Backend Enforcement

| Requirement | Enforcement |
|---|---|
| Primary key uniqueness | Database |
| Foreign key existence | Database |
| Normalized email uniqueness | Database |
| Readable ID uniqueness | Database |
| Valid enum values | Database |
| Required fields | Database |
| Field length limits | Database and backend |
| Positive versions | Database |
| Non-negative counters | Database |
| One pending registration | Database |
| One active assignment | Database |
| One pending completion | Database |
| One accepted completion | Database |
| One pending email change | Database |
| One active OTP per scope | Database |
| Cross-task relationship integrity | Database |
| Historical immutability | Database and backend |
| Deleted identity reactivation prevention | Database and backend |
| Task and relationship consistency | Deferred triggers and backend |
| Task and completion consistency | Deferred triggers and backend |
| Assignment hierarchy | Backend transaction |
| Current assigner authorization | Backend transaction |
| Role modification eligibility | Backend transaction |
| Employee deletion eligibility | Backend transaction |
| Private query visibility | Backend |
| Completion verification authority | Backend transaction |
| Notification recipient eligibility | Backend transaction |
| Notification preview authorization | Backend |
| OTP expiration | Backend and worker |
| Session expiration | Backend |
| Password policy | Backend |
| Email verification ownership | Backend transaction |
| Workload visibility | Backend |
| Dashboard visibility | Backend |

# 52. Timestamp Architecture

System timestamps shall use:

`TIMESTAMPTZ(3)`

Standard creation timestamp definition:

`created_at TIMESTAMPTZ(3) NOT NULL DEFAULT now()`

## 52.1 Timestamp Standards

| Property | Standard |
|---|---|
| Database timestamp precision | Milliseconds |
| Database session timezone | UTC |
| API timestamp representation | ISO 8601 |
| Display timezone | Asia/Kolkata |
| Display date | DD/MM/YYYY |
| Task Date storage | DATE |

## 52.2 Timestamp Integrity

Where applicable:

- Updated timestamp must not precede creation.
- Review timestamp must not precede submission.
- Closure timestamp must not precede relationship creation.
- Expiration must follow issuance.
- Delivery finish timestamp must not precede start.
- Deletion timestamp must not precede identity creation.

## 52.3 Timestamp Generation

System timestamps shall be server-managed.

The backend shall not accept unauthorized client-provided system timestamps.

The updated_at field shall be explicitly maintained by approved mutation implementations.

A default value alone shall not be considered automatic update behavior.

## 52.4 Expiration Validation

Security expiration checks shall use an appropriate current-time reference.

Transaction-start timestamps shall not be used in a manner that incorrectly allows an expired challenge or request to commit after a prolonged transaction.

# 53. Version Architecture

Business versions shall use INTEGER.

Initial version:

`version INTEGER NOT NULL DEFAULT 1`

Constraint:

`CHECK (version >= 1)`

Versioned business mutations shall:

1. Validate the expected version.
2. Revalidate current authorization.
3. Validate current business state.
4. Apply the approved mutation.
5. Increment the version atomically.
6. Persist required transactional side effects.

No-change operations shall not unnecessarily increment business versions.

Exact version participation and conflict handling shall follow the approved logical model and Stage 13.6 concurrency design.

# 54. Counter Architecture

Operational counters shall use INTEGER where approved.

Applicable counters include:

- Task query counter.
- Query reply number.
- OTP failed attempts.
- Email delivery attempts.
- Rate limiting counters.
- Deletion accountability counts.

Counters shall never silently become negative or wrap around.

## 54.1 Query Counter

Minimum value: zero.

## 54.2 Reply Number

Minimum value: one.

## 54.3 OTP Failed Attempts

Permitted range: zero through five.

## 54.4 Email Attempt Count

Permitted range: zero through five.

## 54.5 Email Attempt Number

Permitted range: one through five.

# 55. BIGINT Architecture

BIGINT shall be used for:

- Synchronization revisions.
- Task number sequence.
- Registration request number sequence.

## Numeric Limits

| Data type | Maximum positive value |
|---|---:|
| INTEGER | 2,147,483,647 |
| BIGINT | 9,223,372,036,854,775,807 |

BIGINT values exposed through API contracts shall be represented as decimal strings.

Example:

```json
{
  "revision": "9007199254740993"
}
```

JavaScript Number conversion shall not be used where it may lose precision.

The frontend shall compare revisions using a precision-safe representation.

# 56. Text Validation and Normalization

Database validation shall enforce approved structural text limits.

Backend validation shall enforce the complete normalization and business validation policies.

## 56.1 Full Name

- Minimum one character.
- Maximum 100 characters.
- No whitespace-only values.
- Approved Unicode names shall remain supported.
- Control characters shall be rejected.
- Duplicate names shall remain permitted.

## 56.2 Task Title

- Minimum one character.
- Maximum 200 characters.
- Leading and trailing whitespace removed.
- Duplicate titles permitted.

## 56.3 Company Information

- Minimum one character.
- Maximum 150 characters.
- Uppercase normalized representation.
- Repeated unnecessary internal whitespace collapsed.

## 56.4 Task Description

- Minimum one character.
- Maximum 5000 characters.
- Plain multiline text.
- Meaningful internal whitespace preserved.
- Whitespace-only values rejected.

## 56.5 Remaining Text Fields

Completion remarks, rejection instructions, query messages, replies, registration rejection reasons and notification text shall follow the approved Stage 13.3 limits.

Database and backend length semantics shall be reconciled for Unicode text to avoid inconsistent validation.

# 57. Transactional Persistence Requirements

Required business effects shall be persisted inside the same PostgreSQL transaction.

Applicable transactional records include:

- Primary business entity changes.
- Assignment relationship changes.
- Completion submission changes.
- Query and reply changes.
- Required historical records.
- Required in-app notifications.
- Notification event receipts.
- Required external email outbox events.
- Synchronization revisions.
- Idempotency records.
- Required deletion accountability records.
- Local deletion reconciliation records.

Required in-app notifications and outbox events shall be persisted before commit.

They shall become available to other transactions after successful commit.

External email delivery shall occur afterward.

If required persistence fails before commit, the entire business operation shall roll back.

A post-commit email delivery failure shall not reverse a successfully committed business operation.

# 58. Employee Deletion Referential Integrity

Permanent employee deletion shall not directly rely on cascading account removal to implement business transitions.

The workflow shall explicitly:

1. Revalidate deletion authority.
2. Identify affected personal assignments.
3. Identify affected current assigner responsibilities.
4. Apply approved transfer or unassignment decisions.
5. Preserve or supersede completion submissions according to the approved rules.
6. Close affected assignment relationships.
7. Create replacement relationships where applicable.
8. Transfer applicable current assigner responsibilities.
9. Preserve historical private query relationships.
10. Persist deletion accountability.
11. Persist required notifications and revisions.
12. Revoke sessions.
13. Remove the live account.
14. Mark the permanent identity as deleted.
15. Persist applicable reconciliation and idempotency information.
16. Validate final-state constraints.
17. Commit.

Historical records referencing the permanent identity shall remain intact.

# 59. Permanent Task Deletion Referential Integrity

Permanent task deletion shall:

1. Revalidate current assigner authority.
2. Revalidate permitted task status.
3. Validate expected version.
4. Persist minimal deletion accountability.
5. Invalidate applicable notification destinations.
6. Persist required deletion notifications.
7. Remove task collection associations.
8. Remove associated completion submissions.
9. Remove private queries and replies.
10. Remove assignment relationships.
11. Remove reassignment history.
12. Remove the task.
13. Increment applicable synchronization revisions.
14. Persist applicable reconciliation and idempotency records.
15. Validate final-state constraints.
16. Commit.

Dependent business record deletion may use approved database cascades.

The physical cascade graph shall be tested as a complete operation.

No private query content or restorable task payload shall survive in the task deletion accountability record.

# 60. Database Recovery Integrity

Database recovery shall preserve the approved permanent deletion semantics.

Recovery procedures shall verify:

- Restored permanent identity states.
- Live account consistency.
- Previously committed employee deletions.
- Previously committed task deletions.
- Readable identifier sequence high-water marks.
- Restored session validity.
- Restored notification destination consistency.
- Restored outbox processing state.
- Restored assignment relationships.
- Restored completion submission consistency.

Restored sessions shall be invalidated according to the approved recovery policy.

The independently durable deletion reconciliation mechanism shall be consulted before restored application access is reopened.

A restored database shall not silently resurrect previously deleted employees or tasks.

# 61. Prisma ORM Integration

Prisma shall represent the physical relational schema wherever supported.

## 61.1 Prisma Responsibilities

- Model definitions.
- Scalar fields.
- Native PostgreSQL type mappings.
- Primary keys.
- Composite primary keys.
- Standard foreign key relationships.
- Composite foreign keys where supported.
- Standard unique constraints.
- Native enums.
- Supported indexes.
- Referential actions.
- Database-generated defaults.

PostgreSQL-native UUIDv7 defaults shall be mapped without replacing them with unintended application-side UUID generation.

## 61.2 Custom SQL Responsibilities

Version-controlled custom SQL migrations shall implement features requiring additional PostgreSQL-specific support.

These include:

- Partial unique indexes where required.
- Check constraints.
- Deferred constraint triggers.
- Immutable record triggers.
- Permanent identity protection triggers.
- Advanced database functions.
- Readable identifier sequences.
- Additional PostgreSQL-specific integrity definitions.

## 61.3 Schema Authority

The complete database integrity specification shall consist of:

- Approved Prisma schema.
- Version-controlled SQL migrations.
- Database constraint registry.
- Trigger definitions.
- Approved migration history.

The Prisma schema alone shall not be treated as the complete physical database specification.

# 62. Migration Integrity Requirements

Database migrations shall:

- Be version-controlled.
- Be reproducible.
- Be tested against a clean database.
- Be tested against an existing populated database.
- Preserve custom constraints.
- Preserve custom triggers.
- Preserve approved sequences.
- Preserve enum integrity.
- Preserve historical references.
- Avoid accidental destructive changes.

Generated migrations shall be reviewed before deployment.

Production schema changes shall not rely on uncontrolled schema synchronization.

Manual production schema changes shall be prohibited except through an approved emergency procedure with subsequent migration reconciliation.

# 63. Database Constraint Error Handling

The backend shall translate database integrity errors into safe application errors.

| PostgreSQL error category | Application handling |
|---|---|
| Unique constraint violation | Conflict or applicable business error |
| Foreign key violation | Conflict, unavailable entity or integrity error |
| Check constraint violation | Validation or business rule error |
| Not-null violation | Validation or internal integrity error |
| Serialization failure | Controlled transaction retry where safe |
| Deadlock detection | Controlled retry or temporary failure |
| Trigger-raised integrity violation | Appropriate conflict or integrity error |
| Unexpected database failure | Safe internal server error |

Raw database errors shall not be exposed to users.

Constraint names may be used internally for reliable error mapping.

Technical logs shall include safe diagnostic information and request identifiers without exposing credentials, OTP values or private communication content.

# 64. Physical Database Acceptance Testing

The proposed physical database testing scope contains 110 scenarios.

These scenarios define design-level acceptance requirements and have not yet been executed.

## 64.1 Identity and Account Integrity — 8 Tests

1. Reject duplicate permanent identity identifiers.
2. Reject live accounts without permanent identities.
3. Reject duplicate normalized live email addresses.
4. Reject active accounts without valid roles.
5. Reject restricted accounts possessing active employee roles.
6. Reject invalid protected system account roles.
7. Reject reactivation of deleted permanent identities.
8. Preserve historical identity references after live account deletion.

## 64.2 Physical Data Types and Field Constraints — 12 Tests

9. Generate valid UUIDv7 entity identifiers.
10. Reject invalid enum values.
11. Reject missing mandatory fields.
12. Reject empty task titles.
13. Reject task titles exceeding 200 characters.
14. Reject company information exceeding 150 characters.
15. Reject task descriptions exceeding 5000 characters.
16. Reject whitespace-only mandatory descriptions.
17. Reject invalid business versions.
18. Reject negative operational counters.
19. Preserve millisecond timestamp precision.
20. Preserve BIGINT precision in API serialization.

## 64.3 Primary and Foreign Key Enforcement — 10 Tests

21. Reject duplicate primary keys.
22. Reject orphan password credentials.
23. Reject orphan Google identities.
24. Reject orphan sessions.
25. Reject orphan assignment relationships.
26. Reject orphan completion submissions.
27. Reject orphan private queries.
28. Reject orphan query replies.
29. Reject orphan notification task associations.
30. Reject orphan email delivery attempts.

## 64.4 Conditional Uniqueness — 7 Tests

31. Reject multiple pending registrations for one applicant.
32. Reject multiple approved registrations for one applicant.
33. Reject multiple active assignment relationships for one task.
34. Reject multiple pending completion submissions for one task.
35. Reject multiple accepted completion submissions for one task.
36. Reject multiple pending email change requests for one target.
37. Reject multiple active OTP challenges for the same scope and purpose.

## 64.5 Registration Lifecycle Integrity — 6 Tests

38. Reject pending requests containing finalized review information.
39. Reject approved requests without reviewer information.
40. Reject rejected requests without review timestamps.
41. Reject registration requests for protected roles.
42. Reject modification of immutable registration snapshots.
43. Reject unauthorized modification of finalized decisions.

## 64.6 Task and Assignment Integrity — 12 Tests

44. Reject duplicate readable Task IDs.
45. Reject modification of readable Task IDs.
46. Reject modification of original creator identity.
47. Reject self-assignment.
48. Reject invalid relationship participant combinations.
49. Reject reopening of closed assignment relationships.
50. Reject invalid relationship closure metadata.
51. Reject committed assigned tasks without active relationships.
52. Reject unassigned tasks possessing active relationships.
53. Reject active relationship and task participant mismatches.
54. Permit valid atomic reassignment.
55. Preserve final assignment relationships after completion acceptance.

## 64.7 Completion Lifecycle Integrity — 10 Tests

56. Reject completion submissions referencing unrelated tasks.
57. Reject completion submissions referencing incorrect employees.
58. Reject pending submissions containing finalized review information.
59. Reject accepted submissions without required review information.
60. Reject rejected submissions without rejection instructions.
61. Reject superseded submissions without supersession timestamps.
62. Reject UNDER_REVIEW tasks without pending submissions.
63. Reject COMPLETED tasks without accepted submissions.
64. Permit valid unassigned UNDER_REVIEW tasks.
65. Preserve pending submissions during automatic current assigner transfer.

## 64.8 Private Query Integrity — 7 Tests

66. Reject duplicate query numbers within a task.
67. Reject queries referencing unrelated assignment relationships.
68. Reject queries with incorrect creating employee references.
69. Reject duplicate reply numbers within a query.
70. Reject modification of immutable query messages.
71. Reject modification of committed reply content.
72. Preserve historical queries after assignment relationship closure.

## 64.9 Notification Destination Integrity — 8 Tests

73. Reject notifications without valid recipient accounts.
74. Reject incompatible destination reference combinations.
75. Reject NONE destinations retaining active entity references.
76. Reject duplicate consolidated task associations.
77. Reject duplicate logical notification event receipts.
78. Preserve deduplication receipts after personal notification deletion.
79. Safely invalidate destinations during permanent task deletion.
80. Remove personal notifications during recipient account deletion.

## 64.10 OTP and Email Change Integrity — 8 Tests

81. Reject OTP challenges with invalid expiration timestamps.
82. Reject OTP failed-attempt counters exceeding five.
83. Reject reuse of consumed OTP challenges.
84. Reject use of superseded OTP challenges.
85. Reject verification after parent email change request expiration.
86. Preserve parent request expiration during OTP resend.
87. Prevent manager initiation from automatically issuing an affected employee OTP.
88. Reject conflicting committed normalized email ownership.

## 64.11 Outbox and Delivery Attempt Integrity — 8 Tests

89. Reject duplicate logical email outbox events.
90. Reject attempt counts exceeding five.
91. Reject duplicate attempt numbers for one outbox event.
92. Reject PROCESSING events without required lease information.
93. Reject invalid delivery attempt timestamp combinations.
94. Preserve OUTCOME_UNKNOWN as a distinct technical outcome.
95. Prevent stale lease owners from overwriting newer results.
96. Prevent dispatch of invalidated OTP events.

## 64.12 Deletion and Recovery Integrity — 8 Tests

97. Preserve historical employee references after deletion.
98. Reject duplicate committed employee deletion records.
99. Remove task-dependent business records during permanent task deletion.
100. Preserve minimal task deletion accountability.
101. Reject invalid deletion reconciliation reference combinations.
102. Prevent restoration of deleted employees during recovery reconciliation.
103. Prevent restoration of deleted tasks during recovery reconciliation.
104. Prevent readable identifier reuse following recovery.

## 64.13 Prisma and Migration Compatibility — 6 Tests

105. Apply the complete schema to a clean PostgreSQL 18 database.
106. Verify PostgreSQL-native UUIDv7 generation through Prisma.
107. Verify native enum mappings.
108. Verify custom check constraints remain active.
109. Verify partial unique indexes and deferred triggers remain active.
110. Verify migration reproducibility and schema drift detection.

Additional tests for protected-role uniqueness, sequence expansion beyond six digits, nullable unique keys, Unicode length semantics and the complete cascade graph shall be included in the detailed database acceptance specification.

# 65. Implementation Deliverables

The physical database implementation shall ultimately produce:

1. Complete Prisma schema.
2. PostgreSQL enum definitions.
3. Physical table definitions.
4. Primary key definitions.
5. Foreign key definitions.
6. Composite foreign key definitions.
7. Unique constraint definitions.
8. Partial unique index definitions.
9. Check constraint definitions.
10. Database sequence definitions.
11. Immutable record trigger functions.
12. Permanent identity protection triggers.
13. Deferred assignment consistency triggers.
14. Deferred completion consistency triggers.
15. Version-controlled SQL migrations.
16. Database constraint error mapping.
17. Database integrity tests.
18. Migration compatibility tests.
19. Recovery integrity tests.

These implementation artifacts shall be prepared during the corresponding later database design stages.

# 66. Explicitly Excluded Database Structures

The physical database design shall not introduce:

- Dynamic role management tables.
- Custom permission assignment tables.
- Company master tables.
- Task template tables.
- Recurring task tables.
- Task deadline tables.
- Attachment tables.
- Subtask tables.
- Task dependency tables.
- Task reminder tables.
- Employee suspension tables.
- Employee restoration tables.
- Task restoration tables.
- Dashboard statistics tables.
- Employee ranking tables.
- General business audit log tables.
- Offline synchronization databases.
- Separate notification databases.

Only approved business entities and necessary technical persistence structures shall be maintained.

# 67. Remaining Technical Dependencies

The following shall be finalized in subsequent database design stages.

## Stage 13.5 — Indexing and Query Optimization

- Standard query performance indexes.
- Composite indexes.
- Search indexes.
- Dashboard aggregation optimization.
- Employee workload query optimization.
- Notification retrieval optimization.
- Outbox processing indexes.
- Pagination strategy.
- Query execution plan analysis.

## Stage 13.6 — Transaction and Concurrency Design

- Exact transaction isolation levels.
- Global lock acquisition order.
- Row locking strategy.
- Deadlock handling.
- Serialization retry policy.
- Atomic counter implementation.
- Worker lease fencing.
- Deferred trigger concurrency coordination.

## Stage 13.7 — Database Security and Data Retention

- Database user privileges.
- Database credential management.
- Sensitive field encryption.
- Encryption key management.
- OTP retention.
- Session retention.
- Notification receipt retention.
- Email outbox retention.
- Technical rate limit cleanup.
- Historical information retention.

## Stage 13.8 — Migration and Seeding Strategy

- Migration execution order.
- Default Admin and Head account creation.
- Environment-specific seeding.
- Initial database configuration.
- Migration recovery procedures.

## Stage 13.9 — Complete Prisma Schema and SQL Migrations

- Exact physical column definitions.
- Complete native enum definitions.
- Executable SQL constraints.
- Complete trigger functions.
- Complete Prisma models.
- Prisma version compatibility verification.

## Stage 13.10 — Database Acceptance Testing Specifications

- Detailed test inputs.
- Expected results.
- Concurrency test cases.
- Database recovery tests.
- Migration compatibility tests.
- Test execution requirements.

## Stage 13.11 — Final Database Design Review

- Cross-document consistency review.
- Schema integrity review.
- Business requirement coverage.
- Security review.
- Implementation readiness review.

# 68. Document Limitations and Verification Status

This document finalizes the approved physical database design decisions and the constraint requirements for all 25 entities.

The following limitations remain:

- The complete standalone Stage 13.3 data dictionary was not available for direct inspection during preparation of this document.
- Exact column-by-column reconciliation against that document remains required.
- Previously approved text limits not reproduced in the available context have been referenced rather than replaced with newly invented limits.
- Remaining technical enum definitions must be copied from the approved logical data dictionary before executable schema generation.
- Additional constraint details, including protected-role uniqueness, timestamp consistency and nullable uniqueness handling, are implementation safeguards derived from existing business requirements.
- The exact PostgreSQL minor version and Prisma version remain unverified.
- SQL examples are design specifications, not a complete executable migration.
- Trigger functions have not been implemented.
- Independent durable deletion reconciliation remains an infrastructure dependency.
- No physical database has been created or modified.
- No migrations have been executed.
- No acceptance tests have been executed.

The document shall not be interpreted as production implementation approval.

# 69. Final Approval Statement

Database Design Stage 13.4 — Physical Database Design and Constraints establishes the approved physical architecture for the software.

The finalized design includes:

- PostgreSQL 18.x.
- Single database and single application schema.
- 25 physical database entities.
- Native UUIDv7 identifiers.
- Independent BIGINT readable identifier sequences.
- Native PostgreSQL enumerations.
- Millisecond timestamp precision.
- Declarative database constraints.
- Composite foreign keys.
- Conditional uniqueness.
- Historical record protection.
- Limited deferred constraint triggers.
- Explicit notification destination invalidation.
- Secure OTP challenge uniqueness.
- Prisma integration with custom SQL migrations.
- Precision-safe BIGINT API representation.
- Standardized database naming conventions.

No additional business functionality has been introduced.

**Stage 13.4 Status: Approved at Design Level.**

**Implementation Status: Pending.**

**Production Approval: Pending implementation, reconciliation and successful testing.**

**Next Stage: 13.5 — Indexing and Query Optimization.**

---

End of Document — DB-DES-004
