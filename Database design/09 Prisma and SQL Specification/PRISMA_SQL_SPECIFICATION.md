# COMPLETE PRISMA SCHEMA AND SQL MIGRATION SPECIFICATION

## Document Information

| Parameter | Details |
|---|---|
| Document ID | DB-DES-009 |
| Version | 1.0 |
| Development Stage | 13.9 |
| Document Status | Finalized Implementation Specification |
| Database | PostgreSQL 18.x |
| ORM | Prisma |
| Backend | NestJS |
| Application Architecture | Modular Monolith |
| Application Tables | 25 |
| Previous Stage | Migration and Seeding Strategy |
| Next Stage | Database Acceptance Testing Specifications |

---

# 1. Objective

The objective of this stage is to consolidate the approved database architecture into a consistent implementation specification covering Prisma models, PostgreSQL physical definitions, migration dependencies, integrity enforcement, database access and initialization.

The database implementation shall preserve every approved business workflow and authorization restriction.

# 2. Final Technical Architecture

| Component | Selected Architecture |
|---|---|
| Database engine | PostgreSQL 18.x |
| ORM | Prisma |
| Application schema | app |
| Primary identifiers | Native UUIDv7 |
| Readable identifiers | Independent BIGINT sequences |
| Timestamp precision | TIMESTAMPTZ(3) |
| Calendar dates | DATE |
| Business enums | Native PostgreSQL enums |
| Standard indexes | B-tree |
| Text search | pg_trgm and selective GIN |
| Conditional uniqueness | Partial unique indexes |
| Cross-table integrity | Foreign keys and deferred constraint triggers |
| Concurrency | Optimistic and pessimistic locking |
| Transaction isolation | READ COMMITTED by default |
| Migration management | Prisma Migrate |
| Advanced SQL | Version-controlled custom migrations |
| Application tables | 25 |
| Additional business entities | None |

# 3. Database Implementation Files

The database package shall contain the following implementation files:

```text
packages/database/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   │   ├── migration_lock.toml
│   │   └── migration directories
│   └── seeds/
│       ├── system.seed.ts
│       ├── development.seed.ts
│       ├── testing.seed.ts
│       └── performance.seed.ts
├── src/
│   ├── client/
│   ├── repositories/
│   ├── transactions/
│   ├── errors/
│   └── types/
├── scripts/
│   ├── bootstrap/
│   ├── verify/
│   └── recovery/
├── prisma.config.ts
└── package.json
```

# 4. Prisma Model Naming

Prisma models shall use PascalCase.

Prisma fields shall use camelCase.

PostgreSQL tables and columns shall use snake_case.

Prisma mapping attributes shall preserve the approved physical database names.

Example:

```prisma
model AccountIdentity {
  id        String    @id @default(dbgenerated("uuidv7()")) @db.Uuid
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)
  deletedAt DateTime? @map("deleted_at") @db.Timestamptz(3)

  account Account?

  @@map("account_identities")
}
```

This example illustrates the required mapping convention. The complete model shall additionally contain its applicable inverse relationships.

# 5. Prisma Model Registry

| Prisma Model | PostgreSQL Table |
|---|---|
| AccountIdentity | account_identities |
| Account | accounts |
| PasswordCredential | password_credentials |
| GoogleIdentity | google_identities |
| Session | sessions |
| OtpChallenge | otp_challenges |
| EmailChangeRequest | email_change_requests |
| RegistrationRequest | registration_requests |
| Task | tasks |
| AssignmentRelationship | assignment_relationships |
| TaskReassignmentHistory | task_reassignment_history |
| CompletionSubmission | completion_submissions |
| TaskQuery | task_queries |
| QueryReply | query_replies |
| Notification | notifications |
| NotificationEffectTask | notification_effect_tasks |
| NotificationEventReceipt | notification_event_receipts |
| EmailOutbox | email_outbox |
| EmailDeliveryAttempt | email_delivery_attempts |
| SynchronizationRevision | synchronization_revisions |
| IdempotencyRecord | idempotency_records |
| RateLimitCounter | rate_limit_counters |
| EmployeeDeletionRecord | employee_deletion_records |
| TaskDeletionRecord | task_deletion_records |
| DeletionReconciliationRecord | deletion_reconciliation_records |

# 6. Prisma Data Type Mapping

| Logical Type | Prisma Type | PostgreSQL Type |
|---|---|---|
| UUID | String | UUID |
| Short text | String | VARCHAR(n) |
| Long text | String | TEXT |
| Integer | Int | INTEGER |
| Large integer | BigInt | BIGINT |
| Boolean | Boolean | BOOLEAN |
| Timestamp | DateTime | TIMESTAMPTZ(3) |
| Calendar date | DateTime | DATE |
| Structured payload | Json | JSONB |
| Encrypted binary payload | Bytes | BYTEA |
| Business enumeration | Prisma enum | PostgreSQL enum |

BIGINT values exposed through APIs shall be serialized as decimal strings.

# 7. Schema Configuration

The Prisma datasource shall use PostgreSQL.

The database connection shall be supplied through the approved environment configuration.

The selected Prisma version shall determine the exact datasource and generator configuration syntax.

The generated Prisma Client shall remain accessible only to authorized backend and worker packages.

Frontend applications shall not import Prisma Client.

# 8. Native Enumeration Definitions

The following definitions establish the logical Prisma enum values. Physical enum type mappings shall follow the approved PostgreSQL naming convention.

```prisma
enum AccountRole {
  ADMIN
  HEAD
  HOD
  MEMBER
}

enum AccountStatus {
  PENDING
  REJECTED
  ACTIVE
}

enum SessionScope {
  RESTRICTED_APPLICANT
  EMPLOYEE
}

enum AuthenticationMethod {
  LOCAL
  GOOGLE
}

enum OtpPurpose {
  REGISTRATION
  PASSWORD_RECOVERY
  EMAIL_CHANGE
}

enum OtpStatus {
  ACTIVE
  CONSUMED
  INVALIDATED
  SUPERSEDED
  ATTEMPTS_EXHAUSTED
}

enum EmailChangeStatus {
  PENDING
  COMPLETED
  SUPERSEDED
  INVALIDATED
  EXPIRED
}

enum RegistrationStatus {
  PENDING
  APPROVED
  REJECTED
}

enum TaskPriority {
  NORMAL
  URGENT
}

enum TaskStatus {
  ASSIGNED
  IN_PROGRESS
  UNDER_REVIEW
  REOPENED
  COMPLETED
}

enum AssignmentCreationSource {
  INITIAL_ASSIGNMENT
  ORDINARY_REASSIGNMENT
  EMPLOYEE_DELETION_TRANSFER
  UNASSIGNED_RECOVERY
  ASSIGNER_TRANSFER
}

enum AssignmentClosureSource {
  ORDINARY_REASSIGNMENT
  EMPLOYEE_DELETION_TRANSFER
  EMPLOYEE_DELETION_UNASSIGNMENT
  ASSIGNER_TRANSFER
  COMPLETED_ASSIGNEE_DELETION
}

enum ReassignmentSource {
  ORDINARY_REASSIGNMENT
  EMPLOYEE_DELETION_TRANSFER
}

enum CompletionStatus {
  PENDING
  ACCEPTED
  REJECTED
  SUPERSEDED
}

enum QueryStatus {
  OPEN
  RESOLVED
}

enum NotificationCategory {
  TASK_MANAGEMENT
  COMPLETION_VERIFICATION
  PRIVATE_QUERIES
  REGISTRATION
  EMPLOYEE_MANAGEMENT
  ACCOUNT_SECURITY
}

enum NotificationDestinationType {
  NONE
  TASK
  COMPLETION
  QUERY
  REGISTRATION
  EMPLOYEE_PROFILE
  EMAIL_CHANGE
  ACCOUNT_SECURITY
  TASK_COLLECTION
}

enum EmailOutboxStatus {
  PENDING
  PROCESSING
  RETRY_SCHEDULED
  ACCEPTED
  FAILED
  CANCELLED
}

enum EmailDeliveryAttemptStatus {
  STARTED
  ACCEPTED
  FAILED
  CANCELLED
  OUTCOME_UNKNOWN
}

enum SynchronizationDomain {
  TASKS
  WORKLOAD
  COMPLETIONS
  EMPLOYEES
  REGISTRATIONS
  PRIVATE_QUERIES
  AUTHORIZATION
  PROFILE
  NOTIFICATIONS
}

enum IdempotencyScope {
  ACCOUNT
  REGISTRATION
  RECOVERY
}

enum RateLimitScope {
  IP
  ACCOUNT
  EMAIL
  SECURE_OPERATION
  GLOBAL
}

enum DeletionType {
  EMPLOYEE
  TASK
}

enum ReconciliationStatus {
  PENDING
  PERSISTED
  FAILED
}
```

Registration requested roles shall be restricted to HOD and MEMBER.

The approved event-specific notification and email enum definitions shall be maintained separately.

# 9. Notification Event Registry

The in-application notification event registry shall include:

```prisma
enum NotificationEventType {
  TASK_ASSIGNED
  TASK_MODIFIED
  TASK_REASSIGNED_FROM
  TASK_REASSIGNED_TO
  TASK_DELETED
  TASK_RECOVERED
  ASSIGNER_RESPONSIBILITIES_TRANSFERRED
  COMPLETION_SUBMITTED
  COMPLETION_ACCEPTED
  COMPLETION_REJECTED
  COMPLETION_RESUBMITTED
  PRIVATE_QUERY_CREATED
  PRIVATE_QUERY_ASSIGNER_REPLY
  PRIVATE_QUERY_EMPLOYEE_REPLY
  PRIVATE_QUERY_RESOLVED
  PRIVATE_QUERY_REOPENED
  REGISTRATION_SUBMITTED
  REGISTRATION_REAPPLIED
  EMPLOYEE_ROLE_MODIFIED
  EMPLOYEE_NAME_MODIFIED
  MANAGER_EMAIL_CHANGE_INITIATED
  EMAIL_CHANGE_COMMITTED
  EMPLOYEE_DELETION_TASK_TRANSFER
  EMPLOYEE_DELETION_TASK_UNASSIGNMENT
  PASSWORD_CHANGED
  PASSWORD_RECOVERED
}
```

Email-only events shall not automatically generate in-application notifications.

# 10. Email Event Registry

The email event registry shall represent:

- Registration verification OTP.
- Registration approval.
- Registration rejection.
- Password recovery OTP.
- Password changed.
- Password recovered.
- Email change verification OTP.
- Previous email security alert.
- New email security alert.

The final physical enum mapping shall preserve the previously approved event registry.

Manager-initiated email changes shall not immediately send verification OTPs.

The affected employee shall request the OTP through the authorized verification workflow.

# 11. Common Model Rules

Unless explicitly specified otherwise:

- Major entity primary keys shall use UUIDv7.
- Required fields shall be non-nullable.
- Optional fields shall use nullable Prisma types.
- Foreign key scalar fields shall use UUID.
- Mutable business records shall use approved integer versions.
- Initial version values shall be 1.
- Initial counters shall be 0.
- Timestamps shall use TIMESTAMPTZ(3).
- Historical immutable records shall not use automatic modification timestamps.
- Business timestamps shall be updated through the approved workflow.
- Referential actions shall be explicitly declared.

# 12. Model 01 — AccountIdentity

Physical table: account_identities.

Purpose: Preserve permanent account identity independently of the existence of a live account.

| Field | Database Type | Constraint |
|---|---|---|
| id | UUID | Primary key, UUIDv7 |
| created_at | TIMESTAMPTZ(3) | Required |
| deleted_at | TIMESTAMPTZ(3) | Nullable |

Relationships:

- One optional live account.
- Historical registration requests.
- Historical task creation and assignment references.
- Historical completion references.
- Historical private query participation.
- Notification event receipts.
- Employee deletion accountability.

Integrity rules:

- Identity UUID shall remain immutable.
- A permanently deleted identity shall not receive another live account.
- Historical references shall not be removed through live account deletion.
- Permanent identities shall not be treated as authenticated accounts.

# 13. Model 02 — Account

Physical table: accounts.

| Field | Database Type | Constraint |
|---|---|---|
| id | UUID | PK and FK to account_identities |
| full_name | VARCHAR(100) | Required |
| email | TEXT | Required |
| normalized_email | TEXT | Unique |
| role | AccountRole | Nullable |
| status | AccountStatus | Default PENDING |
| email_verified_at | TIMESTAMPTZ(3) | Nullable |
| is_system_account | BOOLEAN | Default false |
| created_at | TIMESTAMPTZ(3) | Required |
| updated_at | TIMESTAMPTZ(3) | Required |
| activated_at | TIMESTAMPTZ(3) | Nullable |
| version | INTEGER | Default 1 |

Integrity rules:

- Active accounts shall possess an approved role.
- Restricted applicants shall not possess employee authorization.
- Only approved protected accounts shall use ADMIN or HEAD.
- Exactly one protected Admin and Head shall be established during provisioning.
- Normalized email uniqueness shall apply to live accounts.
- Deleting a live account shall not delete its permanent identity.

# 14. Model 03 — PasswordCredential

Physical table: password_credentials.

| Field | Database Type | Constraint |
|---|---|---|
| account_id | UUID | PK and FK to accounts |
| password_hash | TEXT | Required |
| created_at | TIMESTAMPTZ(3) | Required |
| password_changed_at | TIMESTAMPTZ(3) | Required |

Integrity rules:

- Maximum one local credential record per account.
- Argon2id password hashes only.
- No plaintext passwords.
- Google-only accounts may have no local credential.
- Live account deletion shall remove its credential record.

# 15. Model 04 — GoogleIdentity

Physical table: google_identities.

| Field | Database Type | Constraint |
|---|---|---|
| id | UUID | Primary key |
| account_id | UUID | Unique FK to accounts |
| provider_issuer | TEXT | Required |
| provider_subject | TEXT | Required |
| linked_at | TIMESTAMPTZ(3) | Required |

Unique constraints:

- account_id.
- provider_issuer and provider_subject.

Google identity linking shall never rely solely on matching email addresses.

# 16. Model 05 — Session

Physical table: sessions.

| Field | Database Type | Constraint |
|---|---|---|
| id | UUID | Primary key |
| token_hash | TEXT | Unique |
| account_id | UUID | FK to accounts |
| scope | SessionScope | Required |
| authentication_method | AuthenticationMethod | Required |
| created_at | TIMESTAMPTZ(3) | Required |
| last_activity_at | TIMESTAMPTZ(3) | Required |
| expires_at | TIMESTAMPTZ(3) | Required |
| revoked_at | TIMESTAMPTZ(3) | Nullable |
| reauthenticated_at | TIMESTAMPTZ(3) | Nullable |

Session validation shall require:

- Existing live account.
- Valid account status.
- Appropriate session scope.
- Unexpired session.
- Nonrevoked session.
- Current authorization.

# 17. Model 06 — OtpChallenge

Physical table: otp_challenges.

| Field | Database Type |
|---|---|
| id | UUID |
| account_identity_id | UUID, nullable |
| email_change_request_id | UUID, nullable |
| operation_scope_hash | TEXT |
| purpose | OtpPurpose |
| destination_email | TEXT |
| otp_digest | TEXT |
| status | OtpStatus |
| failed_attempts | INTEGER |
| created_at | TIMESTAMPTZ(3) |
| expires_at | TIMESTAMPTZ(3) |
| consumed_at | TIMESTAMPTZ(3), nullable |
| invalidated_at | TIMESTAMPTZ(3), nullable |

Integrity rules:

- One active challenge per secure operation scope and purpose.
- Five-minute challenge validity.
- Maximum five failed attempts per challenge.
- Sixty-second resend restriction.
- Atomic challenge consumption.
- No plaintext OTP persistence.
- Pre-registration challenges may exist independently of a permanent account identity.

Expiration shall be checked independently of the stored status.

# 18. Model 07 — EmailChangeRequest

Physical table: email_change_requests.

| Field | Database Type |
|---|---|
| id | UUID |
| initiated_by_id | UUID |
| target_identity_id | UUID |
| previous_email | TEXT |
| proposed_email | TEXT |
| normalized_proposed_email | TEXT |
| status | EmailChangeStatus |
| created_at | TIMESTAMPTZ(3) |
| expires_at | TIMESTAMPTZ(3) |
| reauthenticated_at | TIMESTAMPTZ(3) |
| completed_at | TIMESTAMPTZ(3), nullable |
| invalidated_at | TIMESTAMPTZ(3), nullable |
| version | INTEGER |

Integrity rules:

- One pending request per target identity.
- Twenty-four-hour request validity.
- Previous email remains effective until successful commit.
- OTP validity shall not extend request validity.
- Manager authorization and affected employee eligibility shall be revalidated before completion.

# 19. Model 08 — RegistrationRequest

Physical table: registration_requests.

| Field | Database Type |
|---|---|
| id | UUID |
| request_id | TEXT, unique |
| applicant_identity_id | UUID |
| full_name | VARCHAR(100) |
| email | TEXT |
| requested_role | Approved registration role enum |
| status | RegistrationStatus |
| reviewed_by_id | UUID, nullable |
| rejection_reason | TEXT, nullable |
| created_at | TIMESTAMPTZ(3) |
| reviewed_at | TIMESTAMPTZ(3), nullable |
| version | INTEGER |

Integrity rules:

- Requested role shall be HOD or MEMBER.
- Maximum one pending request per permanent identity.
- Maximum one approved request per permanent identity.
- Multiple historical rejected requests are permitted.
- Historical submitted identity information shall remain immutable.
- Registration decisions shall not be overwritten.
- Reapplication shall create a new request record.

# 20. Model 09 — Task

Physical table: tasks.

| Field | Database Type |
|---|---|
| id | UUID |
| task_id | TEXT, unique |
| title | VARCHAR(200) |
| company_name | VARCHAR(150) |
| task_date | DATE |
| description | TEXT |
| original_creator_id | UUID |
| current_assigner_id | UUID |
| current_assignee_id | UUID, nullable |
| priority | TaskPriority |
| status | TaskStatus |
| created_at | TIMESTAMPTZ(3) |
| assigned_at | TIMESTAMPTZ(3) |
| last_modified_at | TIMESTAMPTZ(3) |
| updated_at | TIMESTAMPTZ(3) |
| query_counter | INTEGER |
| version | INTEGER |

Defaults:

- Priority: NORMAL.
- Status: ASSIGNED.
- Query counter: 0.
- Version: 1.

Integrity rules:

- Original creator is immutable.
- Readable Task ID is immutable.
- Current assigner is mandatory.
- Current assignee may be null only under approved lifecycle conditions.
- Task title, company and description shall satisfy approved text limits.
- Company name shall follow approved normalization.
- Completed tasks shall preserve their accepted completion submission.
- No redundant completion employee or completion date columns shall be introduced.

# 21. Model 10 — AssignmentRelationship

Physical table: assignment_relationships.

| Field | Database Type |
|---|---|
| id | UUID |
| task_id | UUID |
| assigner_id | UUID |
| employee_id | UUID |
| created_at | TIMESTAMPTZ(3) |
| closed_at | TIMESTAMPTZ(3), nullable |
| creation_source | AssignmentCreationSource |
| closure_source | AssignmentClosureSource, nullable |

Integrity rules:

- Maximum one active relationship per task.
- Active relationship is derived from closed_at being null.
- Active participants shall match current task participants.
- Closed relationships shall never become active again.
- Original relationship participants shall remain immutable.
- Completed tasks may retain their final relationship while the assignee remains current.
- Relationship activity alone shall not authorize private communication.

# 22. Model 11 — TaskReassignmentHistory

Physical table: task_reassignment_history.

| Field | Database Type |
|---|---|
| id | UUID |
| task_id | UUID |
| previous_employee_id | UUID |
| replacement_employee_id | UUID |
| performed_by_id | UUID |
| previous_status | TaskStatus |
| source | ReassignmentSource |
| created_at | TIMESTAMPTZ(3) |

Integrity rules:

- Historical records shall remain immutable.
- Previous and replacement employees shall differ.
- Ordinary reassignment and employee deletion transfer shall create records.
- Ordinary unassigned recovery shall not create reassignment history.
- Automatic current assigner transfer shall not create reassignment history.

# 23. Model 12 — CompletionSubmission

Physical table: completion_submissions.

| Field | Database Type |
|---|---|
| id | UUID |
| task_id | UUID |
| assignment_relationship_id | UUID |
| submitted_by_id | UUID |
| remarks | TEXT |
| status | CompletionStatus |
| submitted_at | TIMESTAMPTZ(3) |
| reviewed_by_id | UUID, nullable |
| reviewed_at | TIMESTAMPTZ(3), nullable |
| rejection_instructions | TEXT, nullable |
| superseded_at | TIMESTAMPTZ(3), nullable |
| version | INTEGER |

Integrity rules:

- Maximum one pending submission per task.
- Maximum one accepted submission per task.
- Under Review requires exactly one pending submission.
- Completed requires exactly one accepted submission.
- Rejection requires rejection instructions.
- Submission employee shall match the original assignment relationship employee.
- Completion date shall derive from accepted submission reviewed_at.
- Completed employee shall derive from accepted submission submitted_by_id.

# 24. Model 13 — TaskQuery

Physical table: task_queries.

| Field | Database Type |
|---|---|
| id | UUID |
| task_id | UUID |
| assignment_relationship_id | UUID |
| query_number | INTEGER |
| created_by_id | UUID |
| message | TEXT |
| status | QueryStatus |
| last_message_author_id | UUID |
| last_message_at | TIMESTAMPTZ(3) |
| last_resolved_by_id | UUID, nullable |
| last_resolved_at | TIMESTAMPTZ(3), nullable |
| last_reopened_by_id | UUID, nullable |
| last_reopened_at | TIMESTAMPTZ(3), nullable |
| created_at | TIMESTAMPTZ(3) |
| updated_at | TIMESTAMPTZ(3) |
| version | INTEGER |

Unique constraint:

- task_id and query_number.

Integrity rules:

- Query creator shall be the original assigned employee.
- Only original relationship participants may access eligible private communication.
- Historical relationships shall remain read-only.
- Query resolution and reopening shall not modify the task status.
- Awaiting reply shall derive from the latest actual message author.

# 25. Model 14 — QueryReply

Physical table: query_replies.

| Field | Database Type |
|---|---|
| id | UUID |
| query_id | UUID |
| author_id | UUID |
| reply_number | INTEGER |
| message | TEXT |
| created_at | TIMESTAMPTZ(3) |

Unique constraint:

- query_id and reply_number.

Reply numbering shall be allocated while holding the parent query lock.

No additional reply counter column shall be introduced.

Individual replies shall remain immutable.

# 26. Model 15 — Notification

Physical table: notifications.

| Field | Database Type |
|---|---|
| id | UUID |
| recipient_account_id | UUID |
| business_event_id | UUID |
| event_type | NotificationEventType |
| category | NotificationCategory |
| title | VARCHAR(200) |
| summary | VARCHAR(500) |
| destination_type | NotificationDestinationType |
| destination_task_id | UUID, nullable |
| destination_submission_id | UUID, nullable |
| destination_query_id | UUID, nullable |
| destination_registration_id | UUID, nullable |
| destination_identity_id | UUID, nullable |
| destination_email_change_id | UUID, nullable |
| affected_count | INTEGER, nullable |
| created_at | TIMESTAMPTZ(3) |
| read_at | TIMESTAMPTZ(3), nullable |

Integrity rules:

- Recipient shall reference a live account.
- Typed destination fields shall match approved destination rules.
- Destination authorization shall be revalidated during retrieval.
- Notification ownership shall not be overridden by Admin.
- Private query and completion content shall not be exposed through summaries.
- Notification deletion shall not remove independent event receipts.

# 27. Model 16 — NotificationEffectTask

Physical table: notification_effect_tasks.

| Field | Database Type |
|---|---|
| notification_id | UUID |
| task_id | UUID |

Composite primary key:

- notification_id and task_id.

Purpose:

- Associate consolidated notifications with affected tasks.
- Support authorized filtered Task Log destinations.
- Prevent duplicate task associations.

# 28. Model 17 — NotificationEventReceipt

Physical table: notification_event_receipts.

| Field | Database Type |
|---|---|
| id | UUID |
| business_event_id | UUID |
| recipient_identity_id | UUID |
| event_type | NotificationEventType |
| created_at | TIMESTAMPTZ(3) |

Unique constraint:

- business_event_id, recipient_identity_id and event_type.

Event receipts shall remain independent of notification deletion.

# 29. Model 18 — EmailOutbox

Physical table: email_outbox.

| Field | Database Type |
|---|---|
| id | UUID |
| business_event_id | UUID |
| recipient_identity_id | UUID, nullable |
| otp_challenge_id | UUID, nullable |
| event_type | Approved email event enum |
| destination_email | TEXT |
| destination_fingerprint | TEXT |
| payload | JSONB, nullable |
| protected_payload | BYTEA, nullable |
| status | EmailOutboxStatus |
| attempt_count | INTEGER |
| next_attempt_at | TIMESTAMPTZ(3), nullable |
| lease_owner | TEXT, nullable |
| lease_expires_at | TIMESTAMPTZ(3), nullable |
| lease_token | UUID, nullable |
| provider_message_id | TEXT, nullable |
| last_error_code | TEXT, nullable |
| created_at | TIMESTAMPTZ(3) |
| updated_at | TIMESTAMPTZ(3) |
| accepted_at | TIMESTAMPTZ(3), nullable |
| terminal_at | TIMESTAMPTZ(3), nullable |

Unique constraint:

- business_event_id, event_type and destination_fingerprint.

No additional channel column shall be introduced.

Provider acceptance shall not be interpreted as confirmed inbox delivery.

# 30. Model 19 — EmailDeliveryAttempt

Physical table: email_delivery_attempts.

| Field | Database Type |
|---|---|
| id | UUID |
| outbox_id | UUID |
| attempt_number | INTEGER |
| worker_id | TEXT |
| lease_token | UUID |
| status | EmailDeliveryAttemptStatus |
| started_at | TIMESTAMPTZ(3) |
| finished_at | TIMESTAMPTZ(3), nullable |
| provider_message_id | TEXT, nullable |
| provider_status_code | INTEGER, nullable |
| error_code | TEXT, nullable |
| duration_ms | INTEGER, nullable |

Unique constraint:

- outbox_id and attempt_number.

The physical foreign key column shall be outbox_id.

Attempt numbers shall remain between 1 and 5.

Uncertain external delivery outcomes shall use OUTCOME_UNKNOWN.

# 31. Model 20 — SynchronizationRevision

Physical table: synchronization_revisions.

| Field | Database Type |
|---|---|
| account_id | UUID |
| domain | SynchronizationDomain |
| revision | BIGINT |
| updated_at | TIMESTAMPTZ(3) |

Composite primary key:

- account_id and domain.

Revision values shall begin at zero and increase atomically.

Required revision updates shall occur within the originating business transaction.

# 32. Model 21 — IdempotencyRecord

Physical table: idempotency_records.

| Field | Database Type |
|---|---|
| id | UUID |
| actor_identity_id | UUID, nullable |
| scope_type | IdempotencyScope |
| scope_fingerprint | TEXT |
| operation | TEXT |
| idempotency_key | UUID |
| request_fingerprint | TEXT |
| business_event_id | UUID, nullable |
| result_reference | UUID, nullable |
| result_type | TEXT, nullable |
| response_status | INTEGER |
| safe_result | JSONB, nullable |
| created_at | TIMESTAMPTZ(3) |
| expires_at | TIMESTAMPTZ(3) |

Unique constraint:

- scope_type, scope_fingerprint, operation and idempotency_key.

Retention shall be 24 hours.

Result references shall not use unrestricted polymorphic foreign keys.

Stored results shall exclude authentication secrets and protected business content.

# 33. Model 22 — RateLimitCounter

Physical table: rate_limit_counters.

| Field | Database Type |
|---|---|
| id | UUID |
| scope_type | RateLimitScope |
| scope_fingerprint | TEXT |
| operation | TEXT |
| window_started_at | TIMESTAMPTZ(3) |
| window_expires_at | TIMESTAMPTZ(3) |
| request_count | INTEGER |
| blocked_until | TIMESTAMPTZ(3), nullable |
| updated_at | TIMESTAMPTZ(3) |

Unique constraint:

- scope_type, scope_fingerprint, operation and window_started_at.

Rate-limit updates shall be atomic and shared across API replicas.

# 34. Model 23 — EmployeeDeletionRecord

Physical table: employee_deletion_records.

| Field | Database Type |
|---|---|
| id | UUID |
| deleted_identity_id | UUID, unique |
| employee_name | VARCHAR(100) |
| employee_role | AccountRole |
| deleted_by_id | UUID |
| transferred_task_count | INTEGER |
| unassigned_task_count | INTEGER |
| assigner_transfer_count | INTEGER |
| deleted_at | TIMESTAMPTZ(3) |

Records shall contain only approved minimal deletion accountability.

Records shall remain immutable.

Deleted employees shall not be restorable through these records.

# 35. Model 24 — TaskDeletionRecord

Physical table: task_deletion_records.

| Field | Database Type |
|---|---|
| id | UUID |
| deleted_task_uuid | UUID, unique |
| deleted_task_id | TEXT, unique |
| task_title | VARCHAR(200) |
| current_assigner_id | UUID |
| current_assignee_id | UUID, nullable |
| task_status | TaskStatus |
| deleted_by_id | UUID |
| deleted_at | TIMESTAMPTZ(3) |

The deleted_task_uuid field shall not reference the deleted live task.

Records shall not contain:

- Task description.
- Completion remarks.
- Private query content.
- Private query replies.
- Restorable task snapshots.

# 36. Model 25 — DeletionReconciliationRecord

Physical table: deletion_reconciliation_records.

| Field | Database Type |
|---|---|
| id | UUID |
| business_event_id | UUID, unique |
| deletion_type | DeletionType |
| employee_deletion_id | UUID, nullable, unique |
| task_deletion_id | UUID, nullable, unique |
| status | ReconciliationStatus |
| external_reference | TEXT, nullable |
| created_at | TIMESTAMPTZ(3) |
| externally_persisted_at | TIMESTAMPTZ(3), nullable |
| updated_at | TIMESTAMPTZ(3) |
| last_error_code | TEXT, nullable |

Exactly one deletion reference shall be populated according to deletion_type.

Local reconciliation records alone shall not satisfy independent deletion durability requirements.

# 37. Primary Key Architecture

The database shall use:

- UUID primary keys for major entities.
- Shared primary keys for accounts and password credentials.
- Composite primary keys for notification effects.
- Composite primary keys for synchronization revisions.

No additional surrogate primary keys shall be introduced for the two composite-key tables.

# 38. Foreign Key Architecture

Permanent historical actor references shall generally target account_identities.

Live operational references shall target accounts where live account existence is required.

Task-dependent records shall reference tasks.

Assignment-dependent records shall reference assignment_relationships.

Private replies shall reference task_queries.

Email delivery attempts shall reference email_outbox.

Notification effect records shall reference notifications and tasks.

# 39. Referential Action Architecture

| Parent | Dependent | Action |
|---|---|---|
| Permanent identity | Historical records | Restrict |
| Live account | Password credentials | Cascade |
| Live account | Google identities | Cascade |
| Live account | Sessions | Cascade |
| Live account | Notifications | Cascade |
| Live account | Synchronization revisions | Cascade |
| Task | Assignment relationships | Cascade |
| Task | Reassignment history | Cascade |
| Task | Completion submissions | Cascade |
| Task | Private queries | Cascade |
| Private query | Replies | Cascade |
| Notification | Notification effects | Cascade |
| Task | Notification effects | Cascade |
| Email outbox | Delivery attempts | Cascade |

Typed notification destinations shall be invalidated transactionally before their referenced records are deleted.

The exact foreign key actions for optional security and notification references shall be reconciled with the approved data retention design.

# 40. Composite Foreign Key Architecture

Composite foreign keys shall enforce applicable same-task and original participant relationships.

Illustrative SQL:

```sql
ALTER TABLE app.assignment_relationships
ADD CONSTRAINT uq_assignment_relationship_task
UNIQUE (id, task_id);

ALTER TABLE app.assignment_relationships
ADD CONSTRAINT uq_assignment_relationship_employee
UNIQUE (id, task_id, employee_id);

ALTER TABLE app.completion_submissions
ADD CONSTRAINT fk_completion_original_assignment
FOREIGN KEY (
    assignment_relationship_id,
    task_id,
    submitted_by_id
)
REFERENCES app.assignment_relationships (
    id,
    task_id,
    employee_id
);
```

Equivalent original employee consistency shall be established for task query creation.

The final migration shall avoid redundant constraints and verify compatible cascade paths.

# 41. Required Partial Unique Indexes

The following conditional uniqueness rules shall be implemented through custom PostgreSQL migrations.

```sql
CREATE UNIQUE INDEX uq_active_assignment_per_task
ON app.assignment_relationships (task_id)
WHERE closed_at IS NULL;

CREATE UNIQUE INDEX uq_pending_completion_per_task
ON app.completion_submissions (task_id)
WHERE status = 'PENDING';

CREATE UNIQUE INDEX uq_accepted_completion_per_task
ON app.completion_submissions (task_id)
WHERE status = 'ACCEPTED';

CREATE UNIQUE INDEX uq_pending_registration_per_identity
ON app.registration_requests (applicant_identity_id)
WHERE status = 'PENDING';

CREATE UNIQUE INDEX uq_approved_registration_per_identity
ON app.registration_requests (applicant_identity_id)
WHERE status = 'APPROVED';

CREATE UNIQUE INDEX uq_pending_email_change_per_identity
ON app.email_change_requests (target_identity_id)
WHERE status = 'PENDING';

CREATE UNIQUE INDEX uq_active_otp_per_scope
ON app.otp_challenges (
    operation_scope_hash,
    purpose
)
WHERE status = 'ACTIVE';

CREATE UNIQUE INDEX uq_protected_system_role
ON app.accounts (role)
WHERE is_system_account = TRUE;
```

Expired challenges and email change requests shall be transitioned appropriately before replacement records are created.

Time-dependent predicates using the current time shall not be used for these partial unique indexes.

# 42. Ordinary Unique Constraints

Required uniqueness shall include:

- accounts.normalized_email.
- google_identities.account_id.
- google_identities(provider_issuer, provider_subject).
- sessions.token_hash.
- registration_requests.request_id.
- tasks.task_id.
- task_queries(task_id, query_number).
- query_replies(query_id, reply_number).
- notification_event_receipts(business_event_id, recipient_identity_id, event_type).
- email_outbox(business_event_id, event_type, destination_fingerprint).
- email_delivery_attempts(outbox_id, attempt_number).
- idempotency_records(scope_type, scope_fingerprint, operation, idempotency_key).
- rate_limit_counters(scope_type, scope_fingerprint, operation, window_started_at).
- employee_deletion_records.deleted_identity_id.
- task_deletion_records.deleted_task_uuid.
- task_deletion_records.deleted_task_id.
- deletion_reconciliation_records.business_event_id.
- deletion_reconciliation_records.employee_deletion_id.
- deletion_reconciliation_records.task_deletion_id.

# 43. Text Validation Constraints

Database constraints shall supplement backend validation.

| Field | Maximum Characters |
|---|---:|
| Full name | 100 |
| Email | 254, subject to applicable byte validation |
| Task title | 200 |
| Company name | 150 |
| Task description | 5,000 |
| Completion remarks | 5,000 |
| Completion rejection instructions | 5,000 |
| Registration rejection reason | 2,000 |
| Private query message | 5,000 |
| Private query reply | 5,000 |
| Notification title | 200 |
| Notification summary | 500 |

Password length validation shall occur before hashing.

The database shall not store plaintext passwords merely to enforce password length.

OTP values shall be validated before digest creation.

# 44. Numeric Validation Constraints

```sql
ALTER TABLE app.tasks
ADD CONSTRAINT ck_task_query_counter
CHECK (query_counter >= 0);

ALTER TABLE app.tasks
ADD CONSTRAINT ck_task_version
CHECK (version >= 1);

ALTER TABLE app.task_queries
ADD CONSTRAINT ck_query_number
CHECK (query_number >= 1);

ALTER TABLE app.query_replies
ADD CONSTRAINT ck_reply_number
CHECK (reply_number >= 1);

ALTER TABLE app.otp_challenges
ADD CONSTRAINT ck_otp_failed_attempts
CHECK (failed_attempts BETWEEN 0 AND 5);

ALTER TABLE app.email_outbox
ADD CONSTRAINT ck_outbox_attempt_count
CHECK (attempt_count BETWEEN 0 AND 5);

ALTER TABLE app.email_delivery_attempts
ADD CONSTRAINT ck_delivery_attempt_number
CHECK (attempt_number BETWEEN 1 AND 5);

ALTER TABLE app.synchronization_revisions
ADD CONSTRAINT ck_sync_revision
CHECK (revision >= 0);

ALTER TABLE app.rate_limit_counters
ADD CONSTRAINT ck_rate_limit_count
CHECK (request_count >= 0);
```

Equivalent nonnegative constraints shall apply to deletion counters and other approved numeric fields.

# 45. Account Lifecycle Constraints

```sql
ALTER TABLE app.accounts
ADD CONSTRAINT ck_account_role_status
CHECK (
    (
        status = 'ACTIVE'
        AND role IS NOT NULL
        AND activated_at IS NOT NULL
        AND email_verified_at IS NOT NULL
    )
    OR
    (
        status IN ('PENDING', 'REJECTED')
        AND role IS NULL
        AND activated_at IS NULL
        AND is_system_account = FALSE
    )
);

ALTER TABLE app.accounts
ADD CONSTRAINT ck_system_account_role
CHECK (
    (
        is_system_account = TRUE
        AND role IN ('ADMIN', 'HEAD')
        AND status = 'ACTIVE'
    )
    OR
    (
        is_system_account = FALSE
        AND (
            role IS NULL
            OR role IN ('HOD', 'MEMBER')
        )
    )
);
```

Permanent identity deletion consistency shall additionally require cross-table enforcement.

# 46. Assignment Lifecycle Constraints

```sql
ALTER TABLE app.assignment_relationships
ADD CONSTRAINT ck_assignment_distinct_participants
CHECK (assigner_id <> employee_id);

ALTER TABLE app.assignment_relationships
ADD CONSTRAINT ck_assignment_closure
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
);
```

Current task participant consistency shall be enforced at transaction completion.

# 47. Completion Lifecycle Constraints

```sql
ALTER TABLE app.completion_submissions
ADD CONSTRAINT ck_completion_lifecycle
CHECK (
    (
        status = 'PENDING'
        AND reviewed_by_id IS NULL
        AND reviewed_at IS NULL
        AND rejection_instructions IS NULL
        AND superseded_at IS NULL
    )
    OR
    (
        status = 'ACCEPTED'
        AND reviewed_by_id IS NOT NULL
        AND reviewed_at IS NOT NULL
        AND rejection_instructions IS NULL
        AND superseded_at IS NULL
    )
    OR
    (
        status = 'REJECTED'
        AND reviewed_by_id IS NOT NULL
        AND reviewed_at IS NOT NULL
        AND rejection_instructions IS NOT NULL
        AND char_length(btrim(rejection_instructions))
            BETWEEN 1 AND 5000
        AND superseded_at IS NULL
    )
    OR
    (
        status = 'SUPERSEDED'
        AND reviewed_by_id IS NULL
        AND reviewed_at IS NULL
        AND rejection_instructions IS NULL
        AND superseded_at IS NOT NULL
    )
);
```

Timestamp ordering and required remarks constraints shall also be applied.

# 48. Deletion Reconciliation Constraint

```sql
ALTER TABLE app.deletion_reconciliation_records
ADD CONSTRAINT ck_reconciliation_destination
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
);
```

Persisted reconciliation status shall require the approved external persistence evidence.

# 49. Notification Destination Constraints

Notification destination validation shall enforce:

- NONE requires no typed destination.
- TASK requires an approved task reference.
- COMPLETION requires an approved completion reference.
- QUERY requires an approved query reference.
- REGISTRATION requires an approved registration reference.
- EMPLOYEE_PROFILE requires an approved identity reference.
- EMAIL_CHANGE requires an approved email change request reference.
- ACCOUNT_SECURITY follows its approved destination policy.
- TASK_COLLECTION uses approved affected-task associations.

Event-specific auxiliary references shall follow the approved notification mapping.

A destination type shall never authorize access independently of backend authorization.

# 50. Readable Identifier Sequences

```sql
CREATE SEQUENCE app.task_readable_id_seq
AS BIGINT
START WITH 1
INCREMENT BY 1
MINVALUE 1
NO CYCLE;

CREATE SEQUENCE app.registration_readable_id_seq
AS BIGINT
START WITH 1
INCREMENT BY 1
MINVALUE 1
NO CYCLE;
```

Production sequence allocation shall additionally enforce the independently durable reservation boundary.

The sequence definitions alone do not provide identifier non-reuse following point-in-time recovery.

# 51. Readable Identifier Formatting

```sql
CREATE FUNCTION app.format_task_id(value BIGINT)
RETURNS TEXT
LANGUAGE SQL
IMMUTABLE
STRICT
AS $$
    SELECT 'TASK-' ||
        lpad(
            value::TEXT,
            greatest(6, length(value::TEXT)),
            '0'
        );
$$;

CREATE FUNCTION app.format_request_id(value BIGINT)
RETURNS TEXT
LANGUAGE SQL
IMMUTABLE
STRICT
AS $$
    SELECT 'REQ-' ||
        lpad(
            value::TEXT,
            greatest(6, length(value::TEXT)),
            '0'
        );
$$;
```

Formatting shall preserve identifiers exceeding six digits.

Allocation shall occur only through the approved protected allocator.

# 52. Mandatory Indexing Architecture

The initial migration shall include mandatory indexes supporting:

- Account email lookup.
- Session token lookup.
- Account session retrieval.
- OTP secure scope retrieval.
- OTP expiration cleanup.
- Pending registration retrieval.
- Applicant registration history.
- Task current assigner retrieval.
- Task current assignee retrieval.
- Task status filtering.
- Task priority filtering.
- Task date filtering.
- Task creation ordering.
- Active assignment lookup.
- Completion submission history.
- Pending completion verification.
- Private query retrieval.
- Ordered query replies.
- Notification recipient retrieval.
- Unread notification retrieval.
- Email worker scheduling.
- Email lease recovery.
- Idempotency expiration.
- Rate-limit expiration.
- Deletion reconciliation processing.

The exact mandatory index manifest shall follow Stage 13.5.

# 53. Operational Index Examples

```sql
CREATE INDEX idx_tasks_assignee_status_created
ON app.tasks (
    current_assignee_id,
    status,
    created_at DESC,
    id DESC
);

CREATE INDEX idx_tasks_assigner_status_created
ON app.tasks (
    current_assigner_id,
    status,
    created_at DESC,
    id DESC
);

CREATE INDEX idx_tasks_created
ON app.tasks (
    created_at DESC,
    id DESC
);

CREATE INDEX idx_notifications_recipient_created
ON app.notifications (
    recipient_account_id,
    created_at DESC,
    id DESC
);

CREATE INDEX idx_notifications_unread
ON app.notifications (
    recipient_account_id,
    created_at DESC,
    id DESC
)
WHERE read_at IS NULL;

CREATE INDEX idx_email_outbox_ready
ON app.email_outbox (
    next_attempt_at,
    id
)
WHERE status IN ('PENDING', 'RETRY_SCHEDULED');

CREATE INDEX idx_email_outbox_expired_lease
ON app.email_outbox (
    lease_expires_at,
    id
)
WHERE status = 'PROCESSING';
```

These index definitions shall be reconciled with the approved index manifest and verified using representative execution plans.

# 54. Search Index Architecture

The pg_trgm extension shall support approved substring search operations.

Illustrative search indexes:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX idx_tasks_title_trgm
ON app.tasks
USING GIN (title gin_trgm_ops);

CREATE INDEX idx_tasks_company_trgm
ON app.tasks
USING GIN (company_name gin_trgm_ops);

CREATE INDEX idx_accounts_name_trgm
ON app.accounts
USING GIN (full_name gin_trgm_ops);
```

The extension operator class shall be schema-qualified where required by the configured search path.

Search indexes shall not replace authorization predicates.

Private content shall not become globally searchable.

# 55. Index Duplication Prevention

The migration shall inspect existing primary and unique indexes before creating supporting indexes.

An index shall not be duplicated solely because:

- A primary key already supports the same lookup.
- A unique constraint already establishes the required index.
- An existing composite index supports the same leading-column query pattern.

Additional indexes shall require execution-plan justification.

# 56. Database Function Registry

The custom SQL implementation shall maintain functions for:

- Readable Task ID formatting.
- Readable Request ID formatting.
- Protected identifier allocation.
- Immutable task identity enforcement.
- Permanent identity protection.
- Historical registration snapshot protection.
- Assignment relationship immutability.
- Historical record protection.
- Task assignment consistency.
- Task completion consistency.

Business authorization and external service communication shall remain outside database triggers.

# 57. Immutable Task Identity Trigger

```sql
CREATE FUNCTION app.protect_task_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.task_id IS DISTINCT FROM OLD.task_id
       OR NEW.original_creator_id
          IS DISTINCT FROM OLD.original_creator_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
        RAISE EXCEPTION
            'Immutable task identity modification'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_task_identity
BEFORE UPDATE ON app.tasks
FOR EACH ROW
EXECUTE FUNCTION app.protect_task_identity();
```

# 58. Assignment Relationship Protection Trigger

```sql
CREATE FUNCTION app.protect_assignment_relationship()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.task_id IS DISTINCT FROM OLD.task_id
       OR NEW.assigner_id IS DISTINCT FROM OLD.assigner_id
       OR NEW.employee_id IS DISTINCT FROM OLD.employee_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.creation_source
          IS DISTINCT FROM OLD.creation_source
    THEN
        RAISE EXCEPTION
            'Immutable assignment relationship modification'
            USING ERRCODE = '23514';
    END IF;

    IF OLD.closed_at IS NOT NULL
       AND (
           NEW.closed_at IS DISTINCT FROM OLD.closed_at
           OR NEW.closure_source
              IS DISTINCT FROM OLD.closure_source
       )
    THEN
        RAISE EXCEPTION
            'Historical assignment relationship modification'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_assignment_relationship
BEFORE UPDATE ON app.assignment_relationships
FOR EACH ROW
EXECUTE FUNCTION app.protect_assignment_relationship();
```

# 59. Historical Record Protection

Immutable update protection shall apply to:

- Task reassignment history.
- Private query replies.
- Employee deletion records.
- Task deletion records.
- Notification event receipts where applicable.

Historical immutability shall not prevent approved task-dependent cascade deletion.

The implementation shall distinguish unauthorized modification from authorized retention and deletion operations.

# 60. Deferred Assignment Consistency

A deferred constraint trigger shall verify the final transaction state.

For every existing affected task:

- If current_assignee_id is null, no active relationship shall exist.
- If current_assignee_id is not null, exactly one active relationship shall exist.
- The active relationship assigner shall match current_assigner_id.
- The active relationship employee shall match current_assignee_id.

Both task modifications and assignment relationship modifications shall schedule the consistency check.

Deleted tasks shall not cause invalid deferred checks after authorized cascade deletion.

# 61. Deferred Completion Consistency

A deferred constraint trigger shall verify:

| Task Status | Pending Submissions | Accepted Submissions |
|---|---:|---:|
| ASSIGNED | 0 | 0 |
| IN_PROGRESS | 0 | 0 |
| UNDER_REVIEW | 1 | 0 |
| REOPENED | 0 | 0 |
| COMPLETED | 0 | 1 |

Both task modifications and completion submission modifications shall schedule the consistency check.

Historical rejected and superseded submissions shall remain permitted.

# 62. Permanent Identity Protection

The database and application workflow shall prevent:

- Replacing an existing permanent identity UUID.
- Reactivating a permanently deleted identity.
- Creating a live account against a deleted identity.
- Removing permanent identities referenced by retained historical records.
- Changing a permanent deletion timestamp through ordinary operations.

Cross-table checks shall be implemented using the approved locking protocol and justified database protections.

# 63. Query Number Allocation

Query numbering shall use an atomic task counter update.

```sql
UPDATE app.tasks
SET query_counter = query_counter + 1
WHERE id = $1
RETURNING query_counter;
```

The query record shall be created in the same transaction.

If query creation fails, the counter update shall roll back.

The task and assignment relationship shall be locked and validated before query creation.

# 64. Reply Number Allocation

Reply numbering shall use the existing parent query lock.

```sql
SELECT id
FROM app.task_queries
WHERE id = $1
FOR UPDATE;
```

After acquiring the parent lock:

```sql
SELECT COALESCE(MAX(reply_number), 0) + 1
FROM app.query_replies
WHERE query_id = $1;
```

The new reply and latest message metadata shall be persisted within the same transaction.

All reply creation paths shall follow this locking protocol.

# 65. Optimistic Version Updates

Mutable business records shall use conditional version updates.

Example:

```sql
UPDATE app.tasks
SET
    title = $2,
    version = version + 1,
    updated_at = $3,
    last_modified_at = $3
WHERE id = $1
  AND version = $4
RETURNING id, version;
```

A zero-row result shall trigger controlled conflict or existence handling after authorization validation.

This example does not independently authorize task modification.

# 66. Synchronization Revision Updates

```sql
INSERT INTO app.synchronization_revisions (
    account_id,
    domain,
    revision,
    updated_at
)
VALUES ($1, $2, 1, $3)
ON CONFLICT (account_id, domain)
DO UPDATE SET
    revision =
        app.synchronization_revisions.revision + 1,
    updated_at = EXCLUDED.updated_at;
```

The operation shall execute within the originating business transaction.

Revisions shall be updated in deterministic account and domain order.

# 67. Transactional Notification Persistence

Business transactions requiring notifications shall:

1. Validate current authorization.
2. Acquire required locks.
3. Apply the business mutation.
4. Establish the business event identity.
5. Insert independent notification event receipts.
6. Insert required notification records.
7. Insert affected-task associations.
8. Insert required email outbox records.
9. Increment synchronization revisions.
10. Persist the idempotency result.
11. Commit.

Required persistence failure shall roll back the complete transaction.

Notifications shall become visible only after successful commit.

# 68. Email Worker Claim Architecture

Email processing shall use:

- FOR UPDATE SKIP LOCKED.
- One-second polling.
- Batch size of 20.
- Concurrency of five per worker replica.
- Sixty-second leases.
- Twenty-second lease renewal.
- Unique fencing tokens.
- Maximum five delivery attempts.

Illustrative claim selection:

```sql
SELECT id
FROM app.email_outbox
WHERE status IN ('PENDING', 'RETRY_SCHEDULED')
  AND next_attempt_at <= CURRENT_TIMESTAMP
  AND attempt_count < 5
ORDER BY next_attempt_at, id
LIMIT 20
FOR UPDATE SKIP LOCKED;
```

Selection, lease establishment, attempt allocation and attempt record creation shall occur atomically.

External email delivery shall occur after the claim transaction commits.

# 69. Email Worker Fencing

Every processing completion update shall validate:

- Outbox ID.
- PROCESSING status.
- Current lease owner.
- Current lease token.
- Applicable lease validity.

A stale worker shall not overwrite a newer worker's result.

Expired leases shall undergo controlled recovery.

Unknown external outcomes shall be recorded without claiming that delivery failed definitively.

# 70. OTP Consumption Architecture

OTP verification shall use atomic challenge consumption.

The workflow shall validate:

- Secure operation scope.
- OTP purpose.
- Destination.
- Current challenge status.
- Challenge expiration.
- Attempt limits.
- Associated request validity.
- Current authorization.
- Correct protected OTP digest.

Successful consumption and its associated business operation shall commit consistently.

Failed verification attempts shall be persisted separately so that business rollback does not erase security attempt counts.

# 71. Authorization-Aware Database Access

The database repository architecture shall provide separate authorized query patterns for:

- Admin task visibility.
- Head task visibility.
- HOD task visibility.
- Member task visibility.
- Personally assigned tasks.
- Managed tasks.
- Unassigned tasks.
- Completion verification.
- Private queries.
- Registration requests.
- Employee management.
- Personal notifications.

Repositories shall not expose unrestricted generic record retrieval directly to controllers.

# 72. Hidden Completed Task Enforcement

Completed task visibility shall derive from the accepted completion submission.

If the accepted submission employee has been permanently deleted:

- The completed task shall be hidden from all employee roles.
- Admin shall not override this restriction.
- Dashboard counts shall exclude the task.
- Workload counts shall exclude the task.
- Search results shall exclude the task.
- Direct task access shall be rejected.
- Notification destinations shall be revalidated.

The current_assignee_id field alone shall not determine hidden Completed task visibility.

# 73. Private Query Authorization

Private query retrieval shall require:

- Active authenticated account.
- Current authorized task visibility.
- Original relationship participation.

Mutation shall additionally require:

- Active assignment relationship.
- Eligible task status.
- Assigned employee.
- Appropriate query lifecycle status.

Admin monitoring permissions shall not provide private query access.

# 74. Employee Workload Queries

Workload information shall use live authorized aggregation.

The database shall not maintain a separate workload statistics table.

Aggregation shall respect:

- Role visibility.
- Current assignment.
- Task status.
- Hidden Completed task exclusion.
- Unassigned task handling.
- Head-specific aggregate restrictions.

# 75. Dashboard Queries

Dashboard data shall use live grouped and conditional aggregation.

Consistent multi-query dashboard reads may use REPEATABLE READ.

Dashboard calculations shall not expose unauthorized task information through:

- Counts.
- Trends.
- Company filters.
- Employee filters.
- Priority distribution.
- Recent activities.
- Completion statistics.

# 76. Prisma Repository Architecture

Each major entity shall have an approved repository boundary.

Repositories shall:

- Accept explicit transaction context.
- Use typed Prisma queries.
- Use controlled parameterized SQL where justified.
- Return only required fields.
- Avoid unrestricted raw queries.
- Preserve transaction ownership.
- Avoid independent transaction creation within coordinated workflows.

# 77. Raw SQL Security

Custom SQL shall use parameterized execution.

User-controlled values shall never be concatenated into SQL statements.

Dynamic sort columns shall be selected from approved allowlists.

Dynamic filter structures shall be validated.

Unrestricted unsafe raw SQL execution shall be prohibited.

# 78. Transaction Configuration

| Parameter | Approved Configuration |
|---|---|
| Default isolation | READ COMMITTED |
| Consistent multi-query reads | REPEATABLE READ |
| Exceptional transactions | Selective SERIALIZABLE |
| Standard transaction timeout | 5 seconds |
| Complex transaction timeout | 30 seconds |
| Maximum retry attempts | 3 total |
| Retry behavior | Backoff and jitter |
| Lock ordering | Deterministic global ordering |
| Row ordering | Ascending primary keys |

External network requests shall not execute inside business database transactions.

# 79. Database Error Mapping

| PostgreSQL Error | Handling |
|---|---|
| 23505 | Unique constraint conflict |
| 23503 | Foreign key violation |
| 23514 | Check or integrity constraint violation |
| 23502 | Required field violation |
| 40001 | Serialization failure |
| 40P01 | Deadlock detected |
| 55P03 | Lock unavailable |
| 57014 | Query cancellation or timeout |

Only approved transient failures shall be retried.

Raw PostgreSQL errors and constraint details shall not be exposed to employees.

# 80. Runtime Database Roles

The database shall maintain:

- app_schema_owner.
- app_migrator.
- app_api.
- app_worker.
- app_monitor.
- app_backup, where applicable.

The exact role configuration shall depend on the selected PostgreSQL provider.

# 81. Runtime Privilege Principles

API and worker roles shall not:

- Own application tables.
- Create or drop application tables.
- Modify migration metadata.
- Install extensions.
- Disable integrity triggers.
- Reset readable identifier sequences.
- Modify database role definitions.
- Execute unrestricted administrative functions.

# 82. Baseline Privilege SQL

```sql
REVOKE CREATE ON SCHEMA app FROM PUBLIC;

REVOKE ALL
ON ALL TABLES IN SCHEMA app
FROM PUBLIC;

REVOKE ALL
ON ALL SEQUENCES IN SCHEMA app
FROM PUBLIC;

REVOKE EXECUTE
ON ALL FUNCTIONS IN SCHEMA app
FROM PUBLIC;

GRANT USAGE ON SCHEMA app TO app_api;
GRANT USAGE ON SCHEMA app TO app_worker;
```

Final object-level and column-level privileges shall follow the approved security matrix.

Blanket runtime write access to every table shall not be granted.

Default privileges shall be configured for the actual object-creating role.

# 83. Initial Migration Manifest

| Migration Group | Responsibility |
|---|---|
| M001 | Enums and readable identifier sequences |
| M002 | Permanent identities and live accounts |
| M003 | Authentication and security |
| M004 | Registration requests |
| M005 | Tasks and assignment relationships |
| M006 | Reassignment and completion records |
| M007 | Private queries and replies |
| M008 | Notifications and event receipts |
| M009 | Email outbox and delivery attempts |
| M010 | Synchronization, idempotency and rate limiting |
| M011 | Deletion accountability and reconciliation |
| M012 | Composite and cross-table constraints |
| M013 | Mandatory indexes and search indexes |
| M014 | Functions and integrity triggers |
| M015 | Runtime privileges |

Migration boundaries shall be finalized through actual PostgreSQL dependency testing.

# 84. Prisma Migration Workflow

```bash
pnpm exec prisma validate

pnpm exec prisma migrate dev \
  --create-only \
  --name initial_database

pnpm exec prisma migrate dev

pnpm exec prisma generate

pnpm exec prisma migrate status
```

Custom SQL shall be reviewed before migration execution.

The complete migration history shall be committed to version control.

# 85. Production Migration Execution

Production shall use:

```bash
pnpm exec prisma migrate deploy
```

Production shall prohibit routine execution of:

```bash
prisma migrate dev
prisma migrate reset
prisma db push
```

Production migration execution shall remain serialized through the deployment process.

# 86. System Seed Implementation Specification

The system seed shall establish:

- One permanent Admin identity.
- One permanent Head identity.
- One protected Admin account.
- One protected Head account.
- Two securely established local credential records.
- Eighteen synchronization revision records.

Initial expected application records: 24.

Actual client names, emails and passwords shall not be embedded in source files.

# 87. System Seed Transaction Rules

System provisioning shall:

1. Verify environment and target database.
2. Verify authorized system account owners.
3. Verify required email ownership.
4. Validate owner-established credentials.
5. Generate approved Argon2id hashes.
6. Check existing protected account state.
7. Create both system accounts atomically.
8. Create synchronization revision records.
9. Verify resulting integrity.
10. Commit.

Repeated execution shall preserve existing account information and credentials.

# 88. Development Seed Specification

The development dataset shall include:

- 1 Admin.
- 1 Head.
- 8 HODs.
- 40 Members.
- 5 pending applicants.
- 5 rejected applicants.
- 250 tasks.
- Representative completion histories.
- Representative private queries.
- Representative notifications.
- Representative employee deletion scenarios.

All records shall use synthetic information.

# 89. Performance Seed Specification

Performance testing shall use:

- 500 registered accounts.
- Approximately 100,000 tasks.
- Approximately 100,000 private queries.
- Representative historical assignment relationships.
- Representative completion submissions.
- Representative notifications.
- Representative technical records.

Exact supporting record distributions shall follow Stage 13.5.

# 90. Database Verification Scripts

Verification scripts shall inspect:

- Table existence.
- Column definitions.
- Nullability.
- Data types.
- Enum values.
- Primary keys.
- Foreign keys.
- Unique constraints.
- Check constraints.
- Partial indexes.
- Search indexes.
- Sequence configuration.
- Database functions.
- Trigger definitions.
- Database privileges.
- Migration history.
- Business integrity.

# 91. PostgreSQL Catalog Verification

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'app'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

The expected application table registry shall contain exactly 25 application tables.

Prisma migration metadata shall be classified separately.

Additional verification shall use PostgreSQL catalogs to inspect objects not fully represented by information_schema.

# 92. Assignment Integrity Verification

```sql
SELECT
    t.id,
    t.current_assignee_id,
    COUNT(ar.id) AS active_relationships
FROM app.tasks t
LEFT JOIN app.assignment_relationships ar
    ON ar.task_id = t.id
   AND ar.closed_at IS NULL
GROUP BY t.id, t.current_assignee_id
HAVING
    (
        t.current_assignee_id IS NULL
        AND COUNT(ar.id) <> 0
    )
    OR
    (
        t.current_assignee_id IS NOT NULL
        AND COUNT(ar.id) <> 1
    );
```

A valid database shall return no inconsistent records.

A separate verification shall compare active relationship participants against current task participants.

# 93. Completion Integrity Verification

```sql
SELECT
    t.id,
    t.status,
    COUNT(cs.id) FILTER (
        WHERE cs.status = 'PENDING'
    ) AS pending_count,
    COUNT(cs.id) FILTER (
        WHERE cs.status = 'ACCEPTED'
    ) AS accepted_count
FROM app.tasks t
LEFT JOIN app.completion_submissions cs
    ON cs.task_id = t.id
GROUP BY t.id, t.status
HAVING
    COUNT(cs.id) FILTER (
        WHERE cs.status = 'PENDING'
    ) <>
    CASE
        WHEN t.status = 'UNDER_REVIEW' THEN 1
        ELSE 0
    END
    OR
    COUNT(cs.id) FILTER (
        WHERE cs.status = 'ACCEPTED'
    ) <>
    CASE
        WHEN t.status = 'COMPLETED' THEN 1
        ELSE 0
    END;
```

A valid database shall return no inconsistent records.

# 94. Deleted Identity Verification

```sql
SELECT ai.id
FROM app.account_identities ai
JOIN app.accounts a
    ON a.id = ai.id
WHERE ai.deleted_at IS NOT NULL;
```

The query shall return no records.

# 95. Migration Integration Testing

The implementation shall verify:

- Fresh database migration.
- Existing database upgrade.
- Prisma Client generation.
- Custom SQL execution.
- Constraint enforcement.
- Trigger enforcement.
- Cascade deletion behavior.
- Deferred transaction validation.
- Runtime privilege restrictions.
- Seed idempotency.
- Concurrent workflow correctness.
- Schema drift detection.

# 96. Database Performance Verification

The implementation shall use:

- EXPLAIN.
- EXPLAIN ANALYZE.
- BUFFERS.
- pg_stat_statements.
- Database resource monitoring.
- Representative load testing.

Execution plans shall be evaluated using realistic data distributions.

No performance claim shall be accepted solely because an index exists.

# 97. Required Implementation Corrections

The consolidated database implementation shall preserve the following exact decisions:

1. Email delivery attempts shall use outbox_id.
2. Google identities shall enforce unique account_id.
3. Email outbox deduplication shall use business_event_id, event_type and destination_fingerprint.
4. Deletion reconciliation shall enforce unique business_event_id.
5. Unassigned recovery shall not create ordinary reassignment history.
6. Automatic current assigner transfer shall not create ordinary reassignment history.
7. Manager email change initiation shall not automatically issue an OTP.
8. Notification persistence shall occur before transaction commit.
9. Completed employee identity shall derive from the accepted submission.
10. Private query access shall remain restricted to original participants.
11. Historical relationship closure shall be irreversible.
12. Sequence formatting shall not truncate larger identifiers.
13. Independent event receipts shall survive notification deletion.
14. Required synchronization revisions shall commit with business operations.
15. Database restoration shall not automatically restore deleted employee access.

# 98. Implementation Completion Criteria

Stage 13.9 executable implementation shall be considered complete only when:

- All 25 Prisma models exist in a valid schema.prisma file.
- Every approved enum is mapped.
- Every approved field is represented.
- Every approved relationship is represented.
- Every required SQL migration exists.
- Every required database constraint exists.
- Every mandatory index exists.
- Every required trigger exists.
- Every runtime privilege is configured.
- Migration history executes against PostgreSQL.
- Prisma Client generation succeeds.
- System seed implementation succeeds.
- Development seed implementation succeeds.
- Database verification succeeds.
- All implementation discrepancies are resolved.

# 99. Outstanding Implementation Dependencies

The following shall be resolved before executable implementation is accepted:

- Exact Prisma package version.
- Complete original physical database design document.
- Exact mandatory index manifest.
- Exact database security privilege matrix.
- Exact retention and cleanup schedule.
- Complete event-specific notification destination matrix.
- Final email event enum mappings.
- Final optional foreign key deletion actions.
- Exact deferred trigger implementations.
- Provider-specific PostgreSQL configuration.
- Independently durable identifier reservation mechanism.
- Independently durable deletion reconciliation mechanism.
- Client system account provisioning information.

# 100. Final Deliverable Status

| Deliverable | Status |
|---|---|
| Complete 25-model field registry | Defined |
| Prisma naming and mapping conventions | Defined |
| Core enum definitions | Defined |
| Primary key architecture | Defined |
| Foreign key architecture | Defined |
| Composite relationship architecture | Defined |
| Unique constraint registry | Defined |
| Partial unique index SQL | Specified |
| Lifecycle constraint SQL | Specified |
| Sequence definitions | Specified |
| Identifier formatting functions | Specified |
| Operational index examples | Specified |
| Immutable trigger examples | Specified |
| Deferred trigger requirements | Defined |
| Transaction integration | Defined |
| Migration dependency manifest | Defined |
| Seed implementation requirements | Defined |
| Database verification queries | Specified |
| Complete executable Prisma schema | Pending |
| Complete executable SQL migration files | Pending |
| Actual database execution | Pending |
| Actual integration testing | Pending |

# 101. Final Design Restrictions

This stage shall not introduce:

- Additional business tables.
- Additional employee roles.
- Additional task statuses.
- Additional task fields.
- Additional frontend pages.
- General audit logging modules.
- Reporting modules.
- Task attachment functionality.
- External search infrastructure.
- Redis.
- Materialized dashboard statistics.
- Unauthorized historical record restoration.

# 102. Document Finalization

Document ID: DB-DES-009.

Version: 1.0.

Document Status: Finalized Implementation Specification.

The database implementation architecture is defined. The SQL and Prisma examples contained in this document are implementation specifications and have not been executed or validated as a complete migration package.

Stage 13.9 executable implementation remains pending until the complete source files are created, reconciled and tested.

Next Stage: 13.10 — Database Acceptance Testing Specifications.

END OF DOCUMENT