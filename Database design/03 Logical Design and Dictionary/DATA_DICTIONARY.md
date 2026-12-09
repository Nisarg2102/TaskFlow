# LOGICAL TABLE DESIGN AND COMPLETE DATA DICTIONARY

## 1. Document Information

| Property | Details |
|---|---|
| Document ID | DB-DES-003 |
| Document Name | Logical Table Design and Complete Data Dictionary |
| Development Stage | 13.3 |
| Version | 1.0 |
| Status | Finalized at Design Level |
| Database Management System | PostgreSQL |
| ORM | Prisma |
| Architecture | Modular Monolith |
| Total Database Tables | 25 |
| Previous Stage | Conceptual Database Design and Complete ERD |
| Next Stage | Physical Database Design and Constraints |
| Implementation Status | Pending |
| Production Approval | Pending Implementation and Testing |

---

## 2. Purpose

This document defines the complete logical database structure of the software.

It establishes:

- Logical table structures.
- Complete column inventories.
- Column purposes.
- Logical data types.
- Proposed PostgreSQL data types.
- Primary keys.
- Foreign keys.
- Composite keys.
- Unique fields.
- Mandatory and optional fields.
- Default values.
- Immutable fields.
- Authorized mutable fields.
- Enum definitions.
- Field validation requirements.
- Sensitive information classification.
- Authoritative information sources.
- Derived information.
- Database normalization.
- Cross-table consistency requirements.
- Entity lifecycle requirements.
- Logical database acceptance specifications.

This document shall serve as the authoritative foundation for physical database design, PostgreSQL constraints, Prisma schema development and SQL migrations.

---

## 3. Reference Documents

The logical database design shall comply with the approved versions of:

1. Functional Requirements Document.
2. Non-Functional Requirements Document.
3. Role and Permission Matrix.
4. Business Workflow Specifications.
5. Exceptional Scenario Specifications.
6. Technology Stack Specification.
7. High-Level Design.
8. Low-Level Design.
9. Approved LLD Corrections 1–10.
10. DB-DES-001 — Database Requirements Analysis and Entity Identification.
11. DB-DES-002 — Conceptual Database Design and Complete ERD.
12. Approved Stage 13.3 logical database design decisions.

---

## 4. Finalized Logical Database Decisions

| No. | Decision | Approved Approach |
|---|---|---|
| 1 | Live account primary key | Shared permanent identity UUID |
| 2 | Historical identity information | Minimal permanent identity with historical snapshots |
| 3 | Completion information | Derived from Accepted completion submission |
| 4 | Assignment relationship state | Derived from closed_at |
| 5 | Private query reply ordering | Sequential internal reply number |
| 6 | Sensitive email outbox payload | Separate encrypted sensitive payload |
| 7 | Email delivery attempt outcomes | Include OUTCOME_UNKNOWN technical state |
| 8 | Notification destination structure | Typed foreign keys and explicit destination type |
| 9 | Text field limits | All proposed field limits approved |
| 10 | Version and revision storage | Integer versions and BIGINT revisions |
| 11 | Additional requirements | None |

All ten logical database design decisions have been approved.

---

## 5. Database Design Principles

1. PostgreSQL shall remain the authoritative persistent data source.
2. Every major business entity shall possess a unique internal identity.
3. Permanent identities shall remain independent of live account existence.
4. Live accounts shall share their primary key with their permanent identity.
5. Historical business records shall reference permanent identities.
6. Historical assignment relationships shall remain immutable.
7. Current assignment information shall remain transactionally consistent.
8. Business authorization shall remain independent of foreign key existence.
9. Private query ownership shall remain restricted to original participants.
10. Completion information shall be derived from authoritative Accepted submissions.
11. Dashboard statistics shall be calculated rather than redundantly persisted.
12. Required notifications and outbox events shall be persisted before business transaction commit.
13. Notifications shall become available to recipients only after successful commit.
14. External email delivery shall occur outside business transactions.
15. Sensitive credentials shall never be stored in plaintext.
16. Database constraints shall enforce integrity wherever practical.
17. Complex cross-entity invariants shall be enforced through centralized transactional policies.
18. Historical information shall not independently grant operational access.
19. Permanent deletion shall comply with approved retention and accountability requirements.
20. No additional business functionality shall be introduced through database design.

---

## 6. Database Naming Conventions

| Component | Convention |
|---|---|
| Table names | Plural snake_case |
| Column names | snake_case |
| Primary key | id, unless an approved shared or composite key applies |
| Foreign key | Descriptive entity_id |
| Creation timestamp | created_at |
| Modification timestamp | updated_at |
| Deletion timestamp | deleted_at |
| Expiration timestamp | expires_at |
| Concurrency field | version |
| Synchronization field | revision |
| Enum values | UPPER_SNAKE_CASE |
| Boolean fields | Descriptive boolean names |
| Readable Task ID | TASK-000001 |
| Readable Request ID | REQ-000001 |

Database naming shall remain consistent across PostgreSQL, Prisma mappings, repositories and technical documentation.

---

## 7. Logical Data Type Standards

| Logical Type | Proposed PostgreSQL Type | Usage |
|---|---|---|
| Unique identifier | UUID | Internal entity identities |
| Short text | VARCHAR(n) | Approved bounded text |
| General text | TEXT | Descriptions and messages |
| Calendar date | DATE | Task Date |
| Timestamp | TIMESTAMPTZ | System event timestamps |
| Integer | INTEGER | Versions and operational counters |
| Large integer | BIGINT | Synchronization revisions |
| Boolean | BOOLEAN | True or false conditions |
| Enumeration | ENUM | Fixed permitted values |
| Structured data | JSONB | Approved technical metadata |
| Binary data | BYTEA | Protected encrypted payloads |

Exact physical enum definitions, column precision and SQL implementations shall be established during Stage 13.4.

---

## 8. Data Dictionary Terminology

| Symbol | Meaning |
|---|---|
| PK | Primary key |
| FK | Foreign key |
| UQ | Unique |
| NN | Not nullable |
| NULL | Nullable |
| IMM | Immutable after establishment |
| SYS | System-managed |
| MUT | Mutable through an authorized workflow |
| NONE | No automatic default |

Unless otherwise specified:

- Primary keys shall be immutable.
- Foreign keys representing historical relationships shall be immutable.
- System-managed fields shall not be directly accepted from unrestricted client requests.
- Nullable fields shall initially be null where applicable.
- Required business input fields shall not receive fabricated default values.
- Historical snapshots shall not change when current account information changes.

---

## 9. Complete Database Table Inventory

### Group A — Identity and Account Security

1. account_identities
2. accounts
3. password_credentials
4. google_identities
5. sessions
6. otp_challenges
7. email_change_requests

### Group B — Registration Management

8. registration_requests

### Group C — Task and Assignment Management

9. tasks
10. assignment_relationships
11. task_reassignment_history

### Group D — Completion Verification

12. completion_submissions

### Group E — Private Query Management

13. task_queries
14. query_replies

### Group F — Notification and Email Management

15. notifications
16. notification_effect_tasks
17. notification_event_receipts
18. email_outbox
19. email_delivery_attempts

### Group G — Infrastructure and Accountability

20. synchronization_revisions
21. idempotency_records
22. rate_limit_counters
23. employee_deletion_records
24. task_deletion_records
25. deletion_reconciliation_records

Total logical database tables: 25.

---

# PART A — IDENTITY AND ACCOUNT SECURITY

## 10. Table 1 — account_identities

### 10.1 Purpose

Maintain permanent internal identities independently of live applicant or employee accounts.

### 10.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Permanent identity |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Identity creation timestamp |
| deleted_at | TIMESTAMPTZ | NULL, SYS | NULL | Permanent deletion timestamp |

### 10.3 Primary Key

id

### 10.4 Mutability

- id: Immutable.
- created_at: Immutable.
- deleted_at: May be established once through permanent employee deletion.

### 10.5 Business Rules

1. Every permanent identity shall be unique.
2. Identity identifiers shall never be reused.
3. A permanently deleted identity shall not become active again.
4. A permanently deleted identity shall not possess a live account.
5. Historical records shall continue referencing permanent identities.
6. Email addresses, passwords and authentication tokens shall not be stored in this table.
7. Historical names and roles shall reside in applicable historical snapshots.
8. Permanent identity removal shall be restricted while required historical references exist.

### 10.6 Derived Conditions

- Existing identity: deleted_at is null.
- Permanently deleted identity: deleted_at is not null.

An existing identity does not independently establish employee eligibility.

### 10.7 Data Classification

Internal identity information.

---

## 11. Table 2 — accounts

### 11.1 Purpose

Maintain existing applicant and employee accounts, current profile information, current roles and account eligibility.

### 11.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, FK, IMM | Existing identity ID | Permanent identity reference |
| full_name | VARCHAR(100) | NN, MUT | NONE | Current full name |
| email | TEXT | NN, MUT | NONE | Current email address |
| normalized_email | TEXT | NN, UQ, SYS | Derived | Normalized email uniqueness |
| role | ENUM | NULL, MUT | NULL | Approved operational role |
| status | ENUM | NN, SYS | PENDING | Current account eligibility |
| email_verified_at | TIMESTAMPTZ | NULL, SYS | NULL | Current email verification time |
| is_system_account | BOOLEAN | NN, IMM | FALSE | Protected default account indicator |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Account creation |
| updated_at | TIMESTAMPTZ | NN, SYS | Current time | Latest account modification |
| activated_at | TIMESTAMPTZ | NULL, SYS | NULL | Employee activation |
| version | INTEGER | NN, SYS | 1 | Concurrency protection |

### 11.3 Primary Key

id

### 11.4 Foreign Key

id → account_identities.id

### 11.5 Unique Key

normalized_email

### 11.6 Account Status Enum

- PENDING
- REJECTED
- ACTIVE

### 11.7 Role Enum

- ADMIN
- HEAD
- HOD
- MEMBER

### 11.8 Shared Primary Key Architecture

The live account shall use the same UUID as its permanent identity.

A separate live account UUID shall not be generated.

One permanent identity may possess zero or one live account.

### 11.9 Business Rules

1. Pending and rejected applicants shall remain restricted.
2. Pending and rejected applicants shall not possess an approved operational employee role.
3. Active employees shall possess an approved role.
4. Requested roles shall be maintained in registration_requests.
5. Only approved protected accounts shall possess ADMIN or HEAD roles.
6. Default Admin and Head accounts shall be protected system accounts.
7. Normalized email addresses shall be unique across all live accounts.
8. Email modification shall update email, normalized_email and verification information atomically.
9. Profile modification shall increment the applicable version.
10. No-change profile operations shall not create unnecessary modifications.
11. Permanent employee deletion shall remove the live account.
12. Registration after permanent deletion shall establish a new permanent identity.

### 11.10 Data Classification

Private personal and confidential account information.

---

## 12. Table 3 — password_credentials

### 12.1 Purpose

Maintain established local password credentials.

### 12.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| account_id | UUID | PK, FK, IMM | NONE | Associated live account |
| password_hash | TEXT | NN, SYS | NONE | Encoded Argon2id password hash |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Credential establishment |
| password_changed_at | TIMESTAMPTZ | NN, SYS | Current time | Latest password replacement |

### 12.3 Primary Key

account_id

### 12.4 Foreign Key

account_id → accounts.id

### 12.5 Business Rules

- One account may possess a maximum of one current local credential.
- Google-only accounts shall not require a local password.
- Password hashes shall use Argon2id.
- Encoded hashes shall contain the applicable salt and hashing parameters.
- Plaintext passwords shall never be stored.
- Password confirmation shall never be stored.
- Separate password history shall not be introduced.
- Password replacement shall revoke applicable sessions.
- Account deletion shall remove the credential.

### 12.6 Approved Password Requirements

- Minimum length: 15 characters.
- Maximum length: 128 characters.
- No mandatory character composition rules.
- Spaces, passphrases and supported Unicode shall be permitted.
- Passwords shall not be silently trimmed or truncated.
- Common and compromised password checking shall be implemented.
- Password managers and paste functionality shall be supported.

Exact Argon2id parameters and password normalization rules shall be finalized during security design.

### 12.7 Data Classification

Restricted security information.

---

## 13. Table 4 — google_identities

### 13.1 Purpose

Maintain verified Google authentication associations.

### 13.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Association identity |
| account_id | UUID | FK, UQ, NN, IMM | NONE | Associated live account |
| provider_issuer | TEXT | NN, IMM | NONE | Verified provider issuer |
| provider_subject | TEXT | NN, IMM | NONE | Stable provider subject |
| linked_at | TIMESTAMPTZ | NN, IMM | Current time | Association creation |

### 13.3 Primary Key

id

### 13.4 Foreign Key

account_id → accounts.id

### 13.5 Unique Keys

- account_id
- provider_issuer + provider_subject

### 13.6 Business Rules

1. Google authentication shall use verified provider identity.
2. Provider identity shall remain independent of the application email.
3. Matching email addresses shall not automatically merge accounts.
4. One account may possess a maximum of one Google association.
5. One provider identity shall not belong to multiple live accounts.
6. Google-only accounts shall not require local credentials.
7. Google access and refresh tokens shall not be persisted for the approved authentication-only workflow.
8. Account deletion shall remove the active association.

### 13.7 Data Classification

Restricted authentication identity information.

---

## 14. Table 5 — sessions

### 14.1 Purpose

Maintain backend-managed server-side authentication sessions.

### 14.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | Generated ID | Internal session identity |
| token_hash | TEXT | NN, UQ, IMM | NONE | Protected session token representation |
| account_id | UUID | FK, NN, IMM | NONE | Authenticated account |
| scope | ENUM | NN, IMM | NONE | Session eligibility scope |
| authentication_method | ENUM | NN, IMM | NONE | Authentication method |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Session establishment |
| last_activity_at | TIMESTAMPTZ | NN, SYS | Current time | Latest tracked activity |
| expires_at | TIMESTAMPTZ | NN, SYS | Security policy | Absolute expiration |
| revoked_at | TIMESTAMPTZ | NULL, SYS | NULL | Revocation timestamp |
| reauthenticated_at | TIMESTAMPTZ | NULL, SYS | NULL | Latest successful reauthentication |

### 14.3 Primary Key

id

### 14.4 Foreign Key

account_id → accounts.id

### 14.5 Unique Key

token_hash

### 14.6 Session Scope Enum

- RESTRICTED_APPLICANT
- EMPLOYEE

### 14.7 Authentication Method Enum

- LOCAL
- GOOGLE

### 14.8 Business Rules

- Raw session tokens shall not be stored directly.
- Session secrets shall use cryptographically secure random generation.
- Internal session IDs shall not serve as authentication secrets.
- Session validity shall depend on current account eligibility.
- Restricted sessions shall not grant employee permissions.
- Registration approval shall revoke restricted sessions.
- Password change and recovery shall revoke applicable sessions.
- Committed email changes shall revoke target account sessions.
- Employee deletion shall revoke and remove sessions.
- Revoked or expired sessions shall not authorize requests.
- Current authorization shall be checked independently of cached session information.

Exact session expiration, inactivity and reauthentication freshness requirements remain pending security design.

### 14.9 Data Classification

Restricted security information.

---

## 15. Table 6 — otp_challenges

### 15.1 Purpose

Maintain temporary verification challenges for approved security workflows.

### 15.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | Generated ID | Challenge identity |
| account_identity_id | UUID | FK, NULL, IMM | NULL | Applicable permanent identity |
| email_change_request_id | UUID | FK, NULL, IMM | NULL | Applicable email change request |
| operation_scope_hash | TEXT | NN, IMM | NONE | Protected verification scope |
| purpose | ENUM | NN, IMM | NONE | Verification purpose |
| destination_email | TEXT | NN, IMM | NONE | Protected destination address |
| otp_digest | TEXT | NN, IMM | NONE | Protected OTP verifier |
| status | ENUM | NN, SYS | ACTIVE | Challenge lifecycle |
| failed_attempts | INTEGER | NN, SYS | 0 | Failed verification attempts |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Challenge issuance |
| expires_at | TIMESTAMPTZ | NN, IMM | Issuance + 5 minutes | Challenge expiration |
| consumed_at | TIMESTAMPTZ | NULL, SYS | NULL | Successful consumption |
| invalidated_at | TIMESTAMPTZ | NULL, SYS | NULL | Challenge invalidation |

### 15.3 Primary Key

id

### 15.4 Foreign Keys

- account_identity_id → account_identities.id
- email_change_request_id → email_change_requests.id

### 15.5 OTP Purpose Enum

- REGISTRATION
- PASSWORD_RECOVERY
- EMAIL_CHANGE

### 15.6 OTP Status Enum

- ACTIVE
- CONSUMED
- INVALIDATED
- SUPERSEDED
- ATTEMPTS_EXHAUSTED

### 15.7 Approved OTP Requirements

| Property | Requirement |
|---|---|
| OTP length | Six digits |
| Validity | Five minutes |
| Resend interval | 60 seconds |
| Maximum failed attempts | Five per challenge |
| Additional protection | Technical rate limiting |
| Storage | Protected verifier |
| Reusability | Single use |

### 15.8 Business Rules

1. Pre-registration challenges may exist without a permanent identity.
2. Pre-registration challenges shall be bound to a secure registration operation scope.
3. Identity-bound challenges shall reference the applicable identity.
4. Email change challenges shall reference the applicable email change request.
5. OTP values shall not be stored in plaintext.
6. A keyed cryptographic digest or equivalent secure verifier shall protect low-entropy OTP values.
7. OTP challenges shall remain purpose-specific.
8. Expired challenges shall be rejected regardless of stored status.
9. Consumed challenges shall not be reused.
10. Resending shall invalidate or supersede the previous applicable challenge.
11. Failed verification attempts shall remain recorded even when the attempted business operation fails.
12. Email delivery shall not extend OTP expiration.
13. Deleted or ineligible accounts shall not complete unauthorized verification workflows.

The exact mechanism for carrying a successful verification proof into subsequent registration or password reset operations shall be finalized during security and API design.

### 15.9 Data Classification

Restricted security and private personal information.

---

## 16. Table 7 — email_change_requests

### 16.1 Purpose

Maintain staged email modification requests.

### 16.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Email change request identity |
| initiated_by_id | UUID | FK, NN, IMM | NONE | Initiating identity |
| target_identity_id | UUID | FK, NN, IMM | NONE | Affected identity |
| previous_email | TEXT | NN, IMM | NONE | Previous email snapshot |
| proposed_email | TEXT | NN, IMM | NONE | Proposed email address |
| normalized_proposed_email | TEXT | NN, IMM | Derived | Proposed normalized email |
| status | ENUM | NN, SYS | PENDING | Request lifecycle |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Initiation timestamp |
| expires_at | TIMESTAMPTZ | NN, IMM | Creation + 24 hours | Request expiration |
| reauthenticated_at | TIMESTAMPTZ | NN, IMM | NONE | Initiator reauthentication time |
| completed_at | TIMESTAMPTZ | NULL, SYS | NULL | Successful modification |
| invalidated_at | TIMESTAMPTZ | NULL, SYS | NULL | Request invalidation |
| version | INTEGER | NN, SYS | 1 | Concurrency protection |

### 16.3 Primary Key

id

### 16.4 Foreign Keys

- initiated_by_id → account_identities.id
- target_identity_id → account_identities.id

### 16.5 Email Change Request Status Enum

- PENDING
- COMPLETED
- SUPERSEDED
- INVALIDATED
- EXPIRED

### 16.6 Business Rules

1. Every request shall identify its initiator and target.
2. Self-initiated requests may possess the same initiator and target.
3. Manager-initiated requests shall identify the distinct affected employee.
4. Recent initiator reauthentication shall be required.
5. One target shall possess a maximum of one active pending request.
6. The existing email shall remain authoritative until successful commit.
7. Manager initiation shall create the approved in-app notification.
8. Manager initiation shall not automatically issue a verification OTP.
9. The affected employee shall separately request the OTP.
10. Authorized self-initiated requests may issue the initial OTP during initiation.
11. OTP resend shall not extend the 24-hour request validity.
12. Effective verification validity shall not exceed either the challenge or request expiration.
13. Superseded requests shall not authorize email modification.
14. Current authorization and email uniqueness shall be revalidated before commit.
15. Successful email modification shall preserve the permanent identity.
16. Successful modification shall revoke target account sessions.
17. Approved security notifications shall be generated.
18. Failed modification shall not replace the existing email.

### 16.7 Data Classification

Private personal and restricted account security information.

---

# PART B — REGISTRATION MANAGEMENT

## 17. Table 8 — registration_requests

### 17.1 Purpose

Maintain initial registration requests, legitimate reapplications and historical registration decisions.

### 17.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Internal request identity |
| request_id | TEXT | UQ, NN, IMM | Generated | Readable Request ID |
| applicant_identity_id | UUID | FK, NN, IMM | NONE | Applicant identity |
| full_name | VARCHAR(100) | NN, IMM | NONE | Submitted name snapshot |
| email | TEXT | NN, IMM | NONE | Submitted email snapshot |
| requested_role | ENUM | NN, IMM | NONE | Requested role |
| status | ENUM | NN, SYS | PENDING | Registration decision status |
| reviewed_by_id | UUID | FK, NULL, SYS | NULL | Reviewing identity |
| rejection_reason | TEXT | NULL, SYS | NULL | Optional rejection reason |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Registration attempt timestamp |
| reviewed_at | TIMESTAMPTZ | NULL, SYS | NULL | Decision timestamp |
| version | INTEGER | NN, SYS | 1 | Concurrency protection |

### 17.3 Primary Key

id

### 17.4 Foreign Keys

- applicant_identity_id → account_identities.id
- reviewed_by_id → account_identities.id

### 17.5 Unique Key

request_id

### 17.6 Readable Identifier

Format: REQ-000001

Readable identifiers shall be immutable, unique and never reused.

Sequence gaps shall be permitted.

### 17.7 Registration Status Enum

- PENDING
- APPROVED
- REJECTED

### 17.8 Requested Role Values

- HOD
- MEMBER

ADMIN and HEAD shall not be valid registration-request roles.

### 17.9 Field Validation

- Full name: 1–100 characters.
- Email: Valid address, maximum 254 characters subject to applicable encoded byte-length requirements.
- Rejection reason: Optional, maximum 2000 characters.

### 17.10 Business Rules

1. Every registration request belongs to one permanent identity.
2. One applicant may possess multiple historical rejected requests.
3. One applicant may possess a maximum of one Pending request.
4. One applicant may possess a maximum of one Approved request.
5. Reapplication shall create a new request under the existing identity.
6. Previous rejected requests shall remain immutable.
7. Submitted name, email and requested role snapshots shall remain immutable.
8. Pending requests shall not possess committed review information.
9. Approved requests shall contain reviewer and decision timestamp.
10. Rejected requests shall contain reviewer and decision timestamp.
11. Rejection reasons shall remain optional.
12. Approved requests shall not contain rejection reasons.
13. Admin and Head shall not modify submitted applicant information during review.
14. First valid committed registration decision shall win.
15. Approval shall activate the existing account.
16. Approval shall revoke restricted applicant sessions.
17. Rejection shall preserve the restricted account.
18. Permanent employee deletion shall preserve registration history.
19. Default Admin and Head accounts shall not require fabricated registration requests.

### 17.11 Data Classification

Private personal and confidential registration information.

---

# PART C — TASK AND ASSIGNMENT MANAGEMENT

## 18. Table 9 — tasks

### 18.1 Purpose

Maintain authoritative task business information, current ownership and lifecycle state.

### 18.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Internal task identity |
| task_id | TEXT | UQ, NN, IMM | Generated | Readable Task ID |
| title | VARCHAR(200) | NN, MUT | NONE | Task title |
| company_name | VARCHAR(150) | NN, MUT | NONE | Normalized For field |
| task_date | DATE | NN, MUT | NONE | Selected Task Date |
| description | TEXT | NN, MUT | NONE | Task description |
| original_creator_id | UUID | FK, NN, IMM | Authenticated creator | Original Creator |
| current_assigner_id | UUID | FK, NN, SYS | Original Creator | Current Assigner |
| current_assignee_id | UUID | FK, NULL, SYS | Selected employee | Current Assignee |
| priority | ENUM | NN, MUT | NORMAL | Task priority |
| status | ENUM | NN, SYS | ASSIGNED | Current task status |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Original generation timestamp |
| assigned_at | TIMESTAMPTZ | NN, SYS | Current time | Latest actual employee assignment |
| last_modified_at | TIMESTAMPTZ | NN, SYS | Current time | Latest requirements modification |
| updated_at | TIMESTAMPTZ | NN, SYS | Current time | Latest operational mutation |
| query_counter | INTEGER | NN, SYS | 0 | Task-specific query counter |
| version | INTEGER | NN, SYS | 1 | Concurrency protection |

### 18.3 Primary Key

id

### 18.4 Foreign Keys

- original_creator_id → account_identities.id
- current_assigner_id → account_identities.id
- current_assignee_id → account_identities.id

### 18.5 Unique Key

task_id

### 18.6 Readable Identifier

Format: TASK-000001

Readable Task IDs shall remain immutable and shall never be reused, including after permanent task deletion.

### 18.7 Task Status Enum

- ASSIGNED
- IN_PROGRESS
- UNDER_REVIEW
- REOPENED
- COMPLETED

### 18.8 Task Priority Enum

- NORMAL
- URGENT

### 18.9 Field Validation

| Field | Minimum | Maximum |
|---|---:|---:|
| Title | 1 | 200 |
| For / Company name | 1 | 150 |
| Description | 1 | 5000 |

### 18.10 Task Date Requirements

- Stored as a calendar date.
- Displayed using DD/MM/YYYY.
- API representation shall use YYYY-MM-DD.
- Frontend shall initially default to the current date in Asia/Kolkata.
- Past and future dates shall be permitted.
- Task Date shall not represent a deadline.
- Future Task Date shall not delay assignment.

### 18.11 Company Name Normalization

The For field shall be normalized by:

- Trimming leading and trailing whitespace.
- Collapsing repeated internal whitespace.
- Converting to uppercase.

No company master entity shall be introduced.

### 18.12 Description Requirements

- Plain multiline text.
- Meaningful internal spaces and newlines shall be preserved.
- Empty or whitespace-only descriptions shall be rejected.
- Executable HTML shall not be supported.
- Attachments shall remain outside the approved scope.

### 18.13 Task Generation Rules

1. Every generated task shall possess exactly one eligible initial assignee.
2. Original Creator shall equal the authenticated generating employee.
3. Current Assigner shall initially equal Original Creator.
4. Initial status shall be Assigned.
5. Initial priority shall be Normal unless Urgent is selected.
6. Initial query counter shall be zero.
7. Initial version shall be one.
8. Duplicate task titles shall be permitted.
9. Legitimate identical task payloads shall be permitted.
10. Task generation shall not impose an employee workload limit.
11. Initial assignment relationship shall be created atomically.

### 18.14 Task Mutation Rules

- Original Creator shall never change.
- Readable Task ID shall never change.
- Original generation timestamp shall never change.
- Current Assigner shall change only through approved responsibility transfer.
- Current Assignee shall change only through approved assignment workflows.
- Ordinary task editing shall be permitted only in approved lifecycle states.
- Under Review tasks shall not permit ordinary editing.
- Completed tasks shall not permit ordinary editing.
- No-change edits shall not modify last_modified_at.
- Deliberate assignee opening shall perform the approved lifecycle transition.
- Ordinary retrieval shall not modify task status.
- Query numbering shall remain task-specific.
- All applicable task mutations shall maintain concurrency protection.

### 18.15 Derived Information

The following shall not be stored as redundant task columns:

- Completion date.
- Completed employee identity.
- Unassigned status.
- Hidden Completed status.
- Task age.
- Overdue status.
- Workload totals.
- Dashboard totals.

Completion information shall be derived from the unique Accepted completion submission.

### 18.16 Data Classification

Confidential business information.

---

## 19. Table 10 — assignment_relationships

### 19.1 Purpose

Maintain immutable current and historical assignment participant relationships.

### 19.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Relationship identity |
| task_id | UUID | FK, NN, IMM | NONE | Associated task |
| assigner_id | UUID | FK, NN, IMM | NONE | Relationship assigner |
| employee_id | UUID | FK, NN, IMM | NONE | Relationship employee |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Relationship establishment |
| closed_at | TIMESTAMPTZ | NULL, SYS | NULL | Relationship closure |
| creation_source | ENUM | NN, IMM | NONE | Relationship creation cause |
| closure_source | ENUM | NULL, SYS | NULL | Relationship closure cause |

### 19.3 Primary Key

id

### 19.4 Foreign Keys

- task_id → tasks.id
- assigner_id → account_identities.id
- employee_id → account_identities.id

### 19.5 Creation Source Enum

- INITIAL_ASSIGNMENT
- ORDINARY_REASSIGNMENT
- EMPLOYEE_DELETION_TRANSFER
- UNASSIGNED_RECOVERY
- ASSIGNER_TRANSFER

### 19.6 Closure Source Requirements

Closure sources shall distinguish the applicable approved operations, including:

- Ordinary reassignment.
- Employee deletion with transfer.
- Employee deletion without transfer.
- Automatic Current Assigner transfer.
- Permanent deletion of a completed assignee.

Exact enum identifiers shall be finalized during Stage 13.4.

### 19.7 Active Relationship Definition

A relationship is active when closed_at is null.

A separate is_active field shall not be introduced.

### 19.8 Business Rules

1. Every relationship shall belong to exactly one task.
2. Relationship participants shall remain immutable.
3. Assigned tasks shall possess exactly one active relationship.
4. Unassigned tasks shall possess zero active relationships.
5. Active participants shall match the task's Current Assigner and Current Assignee.
6. Historical relationships shall never become active again.
7. Returning to a previous participant pair shall create a new relationship.
8. Closing a relationship shall preserve its historical participant information.
9. Completion acceptance shall retain the final relationship while the assignee remains current.
10. Completed status shall independently prohibit communication mutations.
11. Permanent deletion of a completed assignee shall close the applicable relationship and clear the current assignee.
12. Permanent task deletion shall remove all associated relationships.

### 19.9 Data Classification

Confidential assignment and private participant-boundary information.

---

## 20. Table 11 — task_reassignment_history

### 20.1 Purpose

Maintain minimal internal accountability for employee-to-employee task reassignment.

### 20.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | History identity |
| task_id | UUID | FK, NN, IMM | NONE | Affected task |
| previous_employee_id | UUID | FK, NN, IMM | NONE | Previous assignee |
| replacement_employee_id | UUID | FK, NN, IMM | NONE | Replacement assignee |
| performed_by_id | UUID | FK, NN, IMM | NONE | Performing identity |
| previous_status | ENUM | NN, IMM | NONE | Previous task status |
| source | ENUM | NN, IMM | NONE | Reassignment source |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Reassignment timestamp |

### 20.3 Primary Key

id

### 20.4 Foreign Keys

- task_id → tasks.id
- previous_employee_id → account_identities.id
- replacement_employee_id → account_identities.id
- performed_by_id → account_identities.id

### 20.5 Reassignment Source Enum

- ORDINARY_REASSIGNMENT
- EMPLOYEE_DELETION_TRANSFER

### 20.6 Business Rules

- All committed history records shall be immutable.
- Previous and replacement employees shall differ.
- Ordinary reassignment shall create a history record.
- Employee deletion with task transfer shall create a history record.
- Automatic Current Assigner transfer shall not be classified as employee reassignment.
- Unassigned task recovery shall create a new relationship rather than fabricate a previous employee.
- Failed reassignment shall not create history.
- Permanent task deletion shall remove associated reassignment history.
- No general-purpose task audit functionality shall be introduced.

### 20.7 Data Classification

Confidential internal accountability information.

---

# PART D — COMPLETION VERIFICATION

## 21. Table 12 — completion_submissions

### 21.1 Purpose

Maintain current and historical task completion submissions and review decisions.

### 21.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Submission identity |
| task_id | UUID | FK, NN, IMM | NONE | Associated task |
| assignment_relationship_id | UUID | FK, NN, IMM | NONE | Original assignment relationship |
| submitted_by_id | UUID | FK, NN, IMM | NONE | Submitting employee |
| remarks | TEXT | NN, IMM | NONE | Completion remarks |
| status | ENUM | NN, SYS | PENDING | Submission lifecycle |
| submitted_at | TIMESTAMPTZ | NN, IMM | Current time | Submission timestamp |
| reviewed_by_id | UUID | FK, NULL, SYS | NULL | Reviewing identity |
| reviewed_at | TIMESTAMPTZ | NULL, SYS | NULL | Review decision timestamp |
| rejection_instructions | TEXT | NULL, SYS | NULL | Applicable rejection instructions |
| superseded_at | TIMESTAMPTZ | NULL, SYS | NULL | Exceptional transfer supersession |
| version | INTEGER | NN, SYS | 1 | Concurrency protection |

### 21.3 Primary Key

id

### 21.4 Foreign Keys

- task_id → tasks.id
- assignment_relationship_id → assignment_relationships.id
- submitted_by_id → account_identities.id
- reviewed_by_id → account_identities.id

### 21.5 Submission Status Enum

- PENDING
- ACCEPTED
- REJECTED
- SUPERSEDED

### 21.6 Field Validation

- Completion remarks: 1–5000 characters.
- Rejection instructions: 1–5000 characters when rejection occurs.
- Rejection instructions shall otherwise remain null.

### 21.7 Submission Lifecycle Requirements

| Submission Status | Review Information | Rejection Instructions | Superseded Timestamp |
|---|---|---|---|
| PENDING | Absent | Absent | Absent |
| ACCEPTED | Required | Absent | Absent |
| REJECTED | Required | Required | Absent |
| SUPERSEDED | Absent | Absent | Required |

### 21.8 Task and Submission Consistency

| Task Status | Pending Submissions | Accepted Submissions |
|---|---:|---:|
| ASSIGNED | 0 | 0 |
| IN_PROGRESS | 0 | 0 |
| UNDER_REVIEW | Exactly 1 | 0 |
| REOPENED | 0 | 0 |
| COMPLETED | 0 | Exactly 1 |

Historical Rejected and Superseded submissions may remain associated with the task.

### 21.9 Business Rules

1. Every submission shall reference an assignment relationship belonging to the same task.
2. The submitting employee shall match the original relationship employee.
3. Completion remarks shall remain immutable.
4. Resubmission shall create a new record.
5. Historical submissions shall not be overwritten.
6. Only the eligible Current Assigner shall perform completion verification.
7. The reviewer may differ from the original relationship assigner after approved responsibility transfer.
8. Employee deletion without transfer shall preserve applicable pending submissions.
9. Employee deletion with transfer shall supersede applicable pending submissions.
10. Automatic Current Assigner transfer shall preserve pending submissions.
11. Accepted submissions shall remain authoritative for completed employee identity.
12. Accepted submission reviewed_at shall provide the completion timestamp.
13. Permanent task deletion shall remove associated completion submissions.

### 21.10 Hidden Completed Condition

A Completed task shall become hidden from every operational role when its Accepted submission references a permanently deleted employee identity.

This condition shall remain valid even when current_assignee_id is null.

No separate hidden status or redundant completed employee field shall be introduced.

### 21.11 Data Classification

Confidential business and restricted completion information.

---

# PART E — PRIVATE QUERY MANAGEMENT

## 22. Table 13 — task_queries

### 22.1 Purpose

Maintain private task-related communication threads.

### 22.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Query identity |
| task_id | UUID | FK, NN, IMM | NONE | Associated task |
| assignment_relationship_id | UUID | FK, NN, IMM | NONE | Original participant relationship |
| query_number | INTEGER | NN, IMM | Allocated | Task-specific query number |
| created_by_id | UUID | FK, NN, IMM | NONE | Creating employee |
| message | TEXT | NN, IMM | NONE | Original query message |
| status | ENUM | NN, SYS | OPEN | Query lifecycle |
| last_message_author_id | UUID | FK, NN, SYS | Query creator | Latest actual message author |
| last_message_at | TIMESTAMPTZ | NN, SYS | Creation time | Latest actual message timestamp |
| last_resolved_by_id | UUID | FK, NULL, SYS | NULL | Latest resolution actor |
| last_resolved_at | TIMESTAMPTZ | NULL, SYS | NULL | Latest resolution timestamp |
| last_reopened_by_id | UUID | FK, NULL, SYS | NULL | Latest reopening actor |
| last_reopened_at | TIMESTAMPTZ | NULL, SYS | NULL | Latest reopening timestamp |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Query creation |
| updated_at | TIMESTAMPTZ | NN, SYS | Current time | Latest query mutation |
| version | INTEGER | NN, SYS | 1 | Concurrency protection |

### 22.3 Primary Key

id

### 22.4 Foreign Keys

- task_id → tasks.id
- assignment_relationship_id → assignment_relationships.id
- created_by_id → account_identities.id
- last_message_author_id → account_identities.id
- last_resolved_by_id → account_identities.id
- last_reopened_by_id → account_identities.id

### 22.5 Composite Unique Key

task_id + query_number

### 22.6 Query Status Enum

- OPEN
- RESOLVED

### 22.7 Field Validation

Original query message: 1–5000 characters.

### 22.8 Query Numbering

1. Each task shall maintain its own query counter.
2. Query numbering shall begin at one.
3. Query creation shall increment the task counter atomically.
4. Query numbers shall remain unique within the task.
5. Failed query creation shall roll back the counter increment.
6. Reassignment shall not reset numbering.
7. Current Assigner transfer shall not reset numbering.
8. Query replies shall not increment task query numbering.
9. Resolution and reopening shall not increment numbering.

### 22.9 Private Ownership Rules

- Every query shall reference exactly one immutable assignment relationship.
- The relationship shall belong to the same task.
- The query creator shall match the original relationship employee.
- Query participants shall be derived from the original relationship.
- No separate query_participants table shall be introduced.
- Query ownership shall not transfer to replacement employees.
- Query ownership shall not transfer to replacement assigners.
- Historical queries shall remain permanently read-only.
- Historical query access shall require current task visibility.
- Admin shall not bypass original participant restrictions.

### 22.10 Latest Message Rules

- Initial message author shall equal the query creator.
- Reply creation shall update last_message_author_id and last_message_at.
- Resolution shall not replace the latest actual message author.
- Reopening shall not replace the latest actual message author.
- Awaiting My Reply shall be calculated from the latest actual message author and applicable communication eligibility.

### 22.11 Lifecycle Rules

- Open queries may receive authorized replies.
- Open queries may be resolved by authorized participants.
- Resolved queries may be reopened by authorized participants.
- Historical relationships shall prohibit communication mutations.
- Completed tasks shall prohibit communication mutations.
- Assigned and unassigned tasks shall prohibit communication mutations.
- Query operations shall not change task status.
- Completion acceptance shall not automatically resolve queries.
- Permanent task deletion shall remove associated queries.

### 22.12 Data Classification

Private participant-restricted business information.

---

## 23. Table 14 — query_replies

### 23.1 Purpose

Maintain immutable individual replies within private task queries.

### 23.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Reply identity |
| query_id | UUID | FK, NN, IMM | NONE | Associated query |
| author_id | UUID | FK, NN, IMM | NONE | Reply author |
| reply_number | INTEGER | NN, IMM | Allocated | Internal reply ordering |
| message | TEXT | NN, IMM | NONE | Reply content |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Reply timestamp |

### 23.3 Primary Key

id

### 23.4 Foreign Keys

- query_id → task_queries.id
- author_id → account_identities.id

### 23.5 Composite Unique Key

query_id + reply_number

### 23.6 Field Validation

Reply message: 1–5000 characters.

### 23.7 Approved Reply Ordering Architecture

Sequential internal reply numbers shall establish deterministic reply ordering.

The first reply shall receive reply_number 1.

Subsequent replies shall receive increasing numbers.

Allocation shall occur while holding the applicable parent query lock.

A separate user-visible reply numbering feature shall not be introduced.

### 23.8 Business Rules

1. Every reply belongs to exactly one query.
2. Reply authors shall belong to the original assignment relationship participants.
3. Replies shall remain immutable.
4. Individual replies shall not be independently edited or deleted.
5. Reply creation shall update the parent query's latest actual message information atomically.
6. Failed reply creation shall not commit ordering or parent query changes.
7. Permanent query removal through task deletion shall remove associated replies.

### 23.9 Data Classification

Private participant-restricted communication.

---

# PART F — NOTIFICATION AND EMAIL MANAGEMENT

## 24. Table 15 — notifications

### 24.1 Purpose

Maintain personal in-app notifications for eligible recipients.

### 24.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Notification identity |
| recipient_account_id | UUID | FK, NN, IMM | NONE | Live recipient account |
| business_event_id | UUID | NN, IMM | NONE | Originating business event |
| event_type | ENUM | NN, IMM | NONE | Approved notification event |
| category | ENUM | NN, IMM | NONE | Notification category |
| title | TEXT | NN, IMM | NONE | Safe notification title |
| summary | TEXT | NN, IMM | NONE | Safe notification summary |
| destination_type | ENUM | NN, SYS | NONE | Destination classification |
| destination_task_id | UUID | FK, NULL, SYS | NULL | Task destination |
| destination_submission_id | UUID | FK, NULL, SYS | NULL | Completion destination |
| destination_query_id | UUID | FK, NULL, SYS | NULL | Private query destination |
| destination_registration_id | UUID | FK, NULL, SYS | NULL | Registration destination |
| destination_identity_id | UUID | FK, NULL, SYS | NULL | Employee identity destination |
| destination_email_change_id | UUID | FK, NULL, SYS | NULL | Email verification destination |
| affected_count | INTEGER | NULL, IMM | NULL | Original consolidated count |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Notification creation |
| read_at | TIMESTAMPTZ | NULL, SYS | NULL | Read timestamp |

### 24.3 Primary Key

id

### 24.4 Foreign Keys

- recipient_account_id → accounts.id
- destination_task_id → tasks.id
- destination_submission_id → completion_submissions.id
- destination_query_id → task_queries.id
- destination_registration_id → registration_requests.id
- destination_identity_id → account_identities.id
- destination_email_change_id → email_change_requests.id

### 24.5 Notification Category Enum

- TASK_MANAGEMENT
- COMPLETION_VERIFICATION
- PRIVATE_QUERIES
- REGISTRATION
- EMPLOYEE_MANAGEMENT
- ACCOUNT_SECURITY

### 24.6 Notification Destination Type Enum

- NONE
- TASK
- COMPLETION
- QUERY
- REGISTRATION
- EMPLOYEE_PROFILE
- EMAIL_CHANGE
- ACCOUNT_SECURITY
- TASK_COLLECTION

### 24.7 Field Validation

- Notification title: 1–200 characters.
- Notification summary: 1–500 characters.
- Affected count: Positive when applicable.

### 24.8 Destination Architecture

| Destination Type | Applicable Reference |
|---|---|
| NONE | No business destination |
| TASK | destination_task_id |
| COMPLETION | destination_submission_id |
| QUERY | destination_query_id |
| REGISTRATION | destination_registration_id |
| EMPLOYEE_PROFILE | destination_identity_id |
| EMAIL_CHANGE | destination_email_change_id |
| ACCOUNT_SECURITY | Existing authorized security interface |
| TASK_COLLECTION | notification_effect_tasks |

Destination combinations shall comply with the originating event type.

Invalidated destinations shall not retain an accessible navigation target.

Exact physical constraints and destination invalidation ordering shall be established during Stage 13.4.

### 24.9 Read State

- Unread: read_at is null.
- Read: read_at is not null.

No separate is_read field shall be introduced.

### 24.10 Business Rules

1. Every notification shall belong to exactly one live recipient.
2. Notifications shall remain personal.
3. Restricted applicants shall not receive employee notification access.
4. Notification records shall not independently grant access to business records.
5. Notification destinations shall be revalidated when accessed.
6. Notification previews shall be redacted when current access is unavailable.
7. Private query messages shall not be included in notification summaries.
8. Completion remarks and rejection instructions shall not be exposed through unsafe summaries.
9. Notification deletion shall not delete originating business records.
10. Notification deletion shall not remove deduplication receipts.
11. Opening a notification shall not independently change task status.
12. Notification read-state changes shall not change business lifecycle states.
13. Consolidated notification counts shall expose only currently authorized affected information.
14. Personal notification removal shall follow approved individual deletion and Clear All behaviour.

### 24.11 Derived Information

- Total notifications.
- Unread notifications.
- Latest five notifications.
- Read and unread filtered lists.
- Currently accessible consolidated task count.

These shall be calculated from authorized database queries.

### 24.12 Data Classification

Private recipient-owned information.

---

## 25. Table 16 — notification_effect_tasks

### 25.1 Purpose

Maintain affected task associations for consolidated notifications.

### 25.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| notification_id | UUID | PK, FK, IMM | NONE | Associated notification |
| task_id | UUID | PK, FK, IMM | NONE | Affected task |

### 25.3 Composite Primary Key

notification_id + task_id

### 25.4 Foreign Keys

- notification_id → notifications.id
- task_id → tasks.id

### 25.5 Business Rules

- Every association shall reference one notification and one task.
- Duplicate notification-task associations shall be prohibited.
- Consolidation shall occur by recipient and event type within the applicable business event.
- Notification deletion shall remove its associations.
- Task deletion shall remove affected associations.
- Each affected task shall remain independently subject to authorization.
- No additional UUID shall be required for this association table.

### 25.6 Data Classification

Confidential notification relationship information.

---

## 26. Table 17 — notification_event_receipts

### 26.1 Purpose

Maintain independent event deduplication protection.

### 26.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Receipt identity |
| business_event_id | UUID | NN, IMM | NONE | Originating business event |
| recipient_identity_id | UUID | FK, NN, IMM | NONE | Permanent recipient identity |
| event_type | ENUM | NN, IMM | NONE | Notification event type |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Receipt creation |

### 26.3 Primary Key

id

### 26.4 Foreign Key

recipient_identity_id → account_identities.id

### 26.5 Composite Unique Key

business_event_id + recipient_identity_id + event_type

### 26.6 Business Rules

1. Receipts shall remain independent of personal notification existence.
2. Successful event processing shall establish the applicable receipt.
3. Idempotent replay shall not create duplicate notifications.
4. Personal notification deletion shall preserve applicable receipts.
5. Replaying a previously processed event shall not recreate a deleted notification.
6. New legitimate business events shall possess independent event identities.
7. Receipts shall not contain private query content or completion remarks.
8. Receipt retention shall preserve the required replay protection period.

Exact retention duration shall be finalized during Stage 13.7.

### 26.7 Data Classification

Internal technical deduplication information.

---

## 27. Table 18 — email_outbox

### 27.1 Purpose

Maintain committed external email delivery events awaiting processing.

### 27.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Outbox event identity |
| business_event_id | UUID | NN, IMM | NONE | Originating business event |
| recipient_identity_id | UUID | FK, NULL, IMM | NULL | Intended recipient identity |
| otp_challenge_id | UUID | FK, NULL, IMM | NULL | Applicable OTP challenge |
| event_type | ENUM | NN, IMM | NONE | Approved email event |
| destination_email | TEXT | NN, IMM | NONE | Protected destination address |
| destination_fingerprint | TEXT | NN, IMM | Derived | Protected deduplication identifier |
| payload | JSONB | NULL, SYS | NULL | Non-sensitive template data |
| protected_payload | BYTEA | NULL, SYS | NULL | Encrypted sensitive template data |
| status | ENUM | NN, SYS | PENDING | Processing lifecycle |
| attempt_count | INTEGER | NN, SYS | 0 | Allocated processing attempts |
| next_attempt_at | TIMESTAMPTZ | NULL, SYS | Current time | Next processing eligibility |
| lease_owner | TEXT | NULL, SYS | NULL | Current processing worker |
| lease_expires_at | TIMESTAMPTZ | NULL, SYS | NULL | Processing lease expiration |
| lease_token | UUID | NULL, SYS | NULL | Processing ownership token |
| provider_message_id | TEXT | NULL, SYS | NULL | Provider acceptance reference |
| last_error_code | TEXT | NULL, SYS | NULL | Safe technical error classification |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Outbox event creation |
| updated_at | TIMESTAMPTZ | NN, SYS | Current time | Latest processing update |
| accepted_at | TIMESTAMPTZ | NULL, SYS | NULL | Provider acceptance timestamp |
| terminal_at | TIMESTAMPTZ | NULL, SYS | NULL | Terminal processing timestamp |

### 27.3 Primary Key

id

### 27.4 Foreign Keys

- recipient_identity_id → account_identities.id
- otp_challenge_id → otp_challenges.id

### 27.5 Composite Unique Key

business_event_id + event_type + destination_fingerprint

### 27.6 Outbox Status Enum

- PENDING
- PROCESSING
- RETRY_SCHEDULED
- ACCEPTED
- FAILED
- CANCELLED

### 27.7 Approved Worker Configuration

| Property | Value |
|---|---|
| Polling interval | 1 second |
| Batch size | 20 |
| Processing concurrency per replica | 5 |
| Maximum delivery attempts | 5, including initial attempt |
| Processing lease | 60 seconds, renewable |
| Retry strategy | Exponential backoff with jitter |

Exact retry intervals and lease renewal implementation shall be finalized during subsequent technical design.

### 27.8 Approved Sensitive Payload Architecture

The outbox shall maintain separate payload representations:

- payload: Non-sensitive template information.
- protected_payload: Encrypted sensitive delivery information.

Plaintext OTP values shall not be stored in ordinary JSON payloads.

Only the authorized worker shall recover the applicable protected delivery information.

Sensitive payloads shall be removed when no longer required.

Encryption algorithms, key identifiers, rotation and key management shall be finalized during security design.

### 27.9 Business Rules

1. Required outbox events shall be persisted within the originating business transaction.
2. External delivery shall occur only after successful commit.
3. Workers shall claim eligible events atomically.
4. Processing ownership shall be represented by a lease and ownership token.
5. Stale workers shall not overwrite newer processing outcomes.
6. Maximum allocated delivery attempts shall remain five.
7. Expired OTP events shall not be delivered.
8. Superseded OTP events shall not be delivered.
9. Consumed OTP events shall not be delivered.
10. Email change request expiration shall also be checked for applicable OTP events.
11. Email delivery shall not extend OTP validity.
12. External delivery failure shall not reverse committed business operations.
13. Provider acceptance shall not be represented as confirmed inbox delivery.
14. Exactly-once external delivery shall not be guaranteed.
15. Stable provider idempotency identifiers shall be used where supported.
16. Technical error information shall not expose credentials or sensitive payloads.

### 27.10 Data Classification

Restricted operational and account security information.

---

## 28. Table 19 — email_delivery_attempts

### 28.1 Purpose

Maintain separate technical email processing attempt history.

### 28.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Attempt identity |
| outbox_id | UUID | FK, NN, IMM | NONE | Associated outbox event |
| attempt_number | INTEGER | NN, IMM | Allocated | Sequential attempt number |
| worker_id | TEXT | NN, IMM | NONE | Processing worker |
| lease_token | UUID | NN, IMM | NONE | Attempt ownership token |
| status | ENUM | NN, SYS | STARTED | Attempt outcome |
| started_at | TIMESTAMPTZ | NN, IMM | Current time | Processing start |
| finished_at | TIMESTAMPTZ | NULL, SYS | NULL | Processing completion |
| provider_message_id | TEXT | NULL, SYS | NULL | Provider response reference |
| provider_status_code | INTEGER | NULL, SYS | NULL | Applicable provider response code |
| error_code | TEXT | NULL, SYS | NULL | Safe technical error |
| duration_ms | INTEGER | NULL, SYS | NULL | Processing duration |

### 28.3 Primary Key

id

### 28.4 Foreign Key

outbox_id → email_outbox.id

### 28.5 Composite Unique Key

outbox_id + attempt_number

### 28.6 Delivery Attempt Status Enum

- STARTED
- ACCEPTED
- FAILED
- CANCELLED
- OUTCOME_UNKNOWN

### 28.7 OUTCOME_UNKNOWN Definition

OUTCOME_UNKNOWN shall represent a processing attempt for which the provider's final acceptance outcome could not be established.

Applicable examples include:

- Network interruption after sending a request.
- Provider response timeout.
- Worker termination before recording the provider response.
- Other ambiguous provider outcomes.

The system shall not falsely classify an ambiguous outcome as a confirmed delivery failure.

### 28.8 Business Rules

1. Every attempt shall belong to exactly one outbox event.
2. Attempt numbers shall be unique within the event.
3. Attempt numbers shall remain within the approved maximum.
4. Attempt allocation and outbox attempt_count shall remain transactionally consistent.
5. Processing ownership shall be validated before recording an authoritative outcome.
6. Provider acceptance shall remain distinct from inbox delivery.
7. Ambiguous outcomes shall follow the approved retry and provider idempotency policy.
8. Technical attempt records shall not contain raw email bodies or OTP values.
9. Delivery attempt history shall not become a user-facing audit module.

### 28.9 Data Classification

Internal technical processing information.

---

# PART G — INFRASTRUCTURE AND ACCOUNTABILITY

## 29. Table 20 — synchronization_revisions

### 29.1 Purpose

Maintain account-specific data change revisions for authorized frontend synchronization.

### 29.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| account_id | UUID | PK, FK, IMM | NONE | Associated live account |
| domain | ENUM | PK, IMM | NONE | Synchronization domain |
| revision | BIGINT | NN, SYS | 0 | Monotonic revision |
| updated_at | TIMESTAMPTZ | NN, SYS | Current time | Latest revision update |

### 29.3 Composite Primary Key

account_id + domain

### 29.4 Foreign Key

account_id → accounts.id

### 29.5 Synchronization Domain Enum

- TASKS
- WORKLOAD
- COMPLETIONS
- EMPLOYEES
- REGISTRATIONS
- PRIVATE_QUERIES
- AUTHORIZATION
- PROFILE
- NOTIFICATIONS

### 29.6 Business Rules

1. Every revision shall belong to one live account and domain.
2. Account-domain combinations shall remain unique.
3. Revision values shall increase monotonically within their scope.
4. Revisions shall be updated atomically.
5. Required revision updates shall occur within applicable business transactions.
6. Failed business operations shall not commit revision updates.
7. Idempotent replay shall not create duplicate revision effects.
8. Private query revisions shall remain restricted to authorized participant scopes.
9. Access loss shall invalidate previously authorized data.
10. Account deletion shall remove the deleted account's revision scopes.
11. Revisions shall not contain business payloads.
12. Global revision information shall not expose private activity.

### 29.7 Approved Synchronization Configuration

- Foreground revision polling: Every five seconds.
- Foreground notification polling: Every three seconds.
- Hidden or offline clients: Polling paused.
- Focus and reconnect: Applicable synchronization resumed.
- Protected frontend cache: In-memory only.

BIGINT revision values shall be transported using a representation that preserves integer precision.

Exact API serialization shall be finalized during API design.

### 29.8 Data Classification

Internal authorization-scoped technical information.

---

## 30. Table 21 — idempotency_records

### 30.1 Purpose

Maintain temporary protection against duplicate business mutations.

### 30.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Record identity |
| actor_identity_id | UUID | FK, NULL, IMM | NULL | Authenticated actor |
| scope_type | ENUM | NN, IMM | NONE | Scope classification |
| scope_fingerprint | TEXT | NN, IMM | NONE | Protected operation scope |
| operation | TEXT | NN, IMM | NONE | Business operation identifier |
| idempotency_key | UUID | NN, IMM | NONE | Client mutation identifier |
| request_fingerprint | TEXT | NN, IMM | NONE | Canonical request fingerprint |
| business_event_id | UUID | NULL, IMM | NULL | Committed business event |
| result_reference | UUID | NULL, IMM | NULL | Applicable result identity |
| result_type | TEXT | NULL, IMM | NULL | Result classification |
| response_status | INTEGER | NN, IMM | NONE | Committed response status |
| safe_result | JSONB | NULL, IMM | NULL | Minimal replay information |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Record creation |
| expires_at | TIMESTAMPTZ | NN, IMM | Creation + 24 hours | Replay protection expiration |

### 30.3 Primary Key

id

### 30.4 Foreign Key

actor_identity_id → account_identities.id

### 30.5 Composite Unique Key

scope_type + scope_fingerprint + operation + idempotency_key

### 30.6 Idempotency Scope Enum

- ACCOUNT
- REGISTRATION
- RECOVERY

### 30.7 Approved Protection Window

24 hours.

### 30.8 Business Rules

1. Every record shall belong to a valid secure operation scope.
2. Authenticated scopes shall reference the applicable actor identity.
3. Pre-authentication scopes shall use securely established operation identifiers.
4. Publicly supplied email addresses shall not independently establish authorized scopes.
5. Identical keys and canonical payloads shall not create duplicate business effects.
6. Conflicting payload reuse shall be rejected.
7. Successful mutations and their idempotency records shall commit atomically.
8. Unknown transaction outcomes shall be reconciled using the original key.
9. Blind replay beyond the protection window shall remain prohibited.
10. Current authorization shall be revalidated during replay.
11. Stored results shall not expose deleted or inaccessible records.
12. Plaintext passwords, OTPs and session tokens shall not be persisted.
13. Sensitive request fingerprints shall use protected constructions appropriate to the operation.
14. Result references shall not establish authorization.

### 30.9 Data Classification

Restricted technical transaction protection information.

---

## 31. Table 22 — rate_limit_counters

### 31.1 Purpose

Maintain shared PostgreSQL-backed technical rate limiting.

### 31.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Counter identity |
| scope_type | ENUM | NN, IMM | NONE | Rate limiting scope |
| scope_fingerprint | TEXT | NN, IMM | NONE | Protected scope identifier |
| operation | TEXT | NN, IMM | NONE | Protected operation |
| window_started_at | TIMESTAMPTZ | NN, IMM | Policy-defined | Counting window start |
| window_expires_at | TIMESTAMPTZ | NN, SYS | Policy-defined | Counting window expiration |
| request_count | INTEGER | NN, SYS | 0 | Recorded attempts |
| blocked_until | TIMESTAMPTZ | NULL, SYS | NULL | Temporary restriction |
| updated_at | TIMESTAMPTZ | NN, SYS | Current time | Latest counter update |

### 31.3 Primary Key

id

### 31.4 Composite Unique Key

scope_type + scope_fingerprint + operation + window_started_at

### 31.5 Rate Limiting Scope Enum

- IP
- ACCOUNT
- EMAIL
- SECURE_OPERATION
- GLOBAL

### 31.6 Applicable Operations

- Login.
- Initial registration.
- Registration reapplication where technically required.
- OTP issuance.
- OTP resend.
- OTP verification.
- Password recovery.
- Email modification.
- Other approved security-sensitive operations.

### 31.7 Business Rules

- Rate limiting shall work across application replicas.
- Counter updates shall remain atomic.
- Pre-authentication rate limiting shall not require a live account.
- Protected fingerprints shall minimize exposure of personal information.
- Rate limiting shall remain technical protection.
- Technical rate limits shall not introduce unapproved business waiting periods.
- Expired counters shall be removed according to retention policy.

Exact thresholds, algorithm, counting windows and cleanup scheduling remain pending security design.

### 31.8 Data Classification

Restricted technical security information.

---

## 32. Table 23 — employee_deletion_records

### 32.1 Purpose

Maintain minimal internal accountability for permanent employee deletion.

### 32.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Deletion record identity |
| deleted_identity_id | UUID | FK, UQ, NN, IMM | NONE | Permanently deleted identity |
| employee_name | VARCHAR(100) | NN, IMM | NONE | Name snapshot |
| employee_role | ENUM | NN, IMM | NONE | Role at deletion |
| deleted_by_id | UUID | FK, NN, IMM | NONE | Performing identity |
| transferred_task_count | INTEGER | NN, IMM | 0 | Transferred tasks |
| unassigned_task_count | INTEGER | NN, IMM | 0 | Newly unassigned tasks |
| assigner_transfer_count | INTEGER | NN, IMM | 0 | Transferred assigner responsibilities |
| deleted_at | TIMESTAMPTZ | NN, IMM | Current time | Permanent deletion timestamp |

### 32.3 Primary Key

id

### 32.4 Foreign Keys

- deleted_identity_id → account_identities.id
- deleted_by_id → account_identities.id

### 32.5 Unique Key

deleted_identity_id

### 32.6 Business Rules

1. Every successful permanent employee deletion shall create one accountability record.
2. One identity shall possess a maximum of one permanent deletion record.
3. Deletion records shall remain immutable.
4. Count fields shall contain non-negative values.
5. Name and role snapshots shall preserve information at deletion.
6. The record shall survive live account removal.
7. Credentials and session information shall not be retained.
8. Restorable employee payloads shall not be retained.
9. Unnecessary email snapshots shall not be retained.
10. No employee restoration functionality shall be introduced.
11. No user-facing employee deletion audit module shall be introduced.

### 32.7 Data Classification

Private personal and confidential accountability information.

---

## 33. Table 24 — task_deletion_records

### 33.1 Purpose

Maintain minimal internal accountability for permanent task deletion.

### 33.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Deletion record identity |
| deleted_task_uuid | UUID | UQ, NN, IMM | NONE | Former internal task identity |
| deleted_task_id | TEXT | UQ, NN, IMM | NONE | Former readable Task ID |
| task_title | VARCHAR(200) | NN, IMM | NONE | Task title snapshot |
| current_assigner_id | UUID | FK, NN, IMM | NONE | Assigner at deletion |
| current_assignee_id | UUID | FK, NULL, IMM | NULL | Assignee at deletion |
| task_status | ENUM | NN, IMM | NONE | Task status at deletion |
| deleted_by_id | UUID | FK, NN, IMM | NONE | Performing identity |
| deleted_at | TIMESTAMPTZ | NN, IMM | Current time | Permanent deletion timestamp |

### 33.3 Primary Key

id

### 33.4 Foreign Keys

- current_assigner_id → account_identities.id
- current_assignee_id → account_identities.id
- deleted_by_id → account_identities.id

### 33.5 Unique Keys

- deleted_task_uuid
- deleted_task_id

### 33.6 Business Rules

1. Every successful permanent task deletion shall create one accountability record.
2. The record shall remain independent of the removed task.
3. deleted_task_uuid shall not reference the deleted task through a foreign key.
4. Deletion records shall remain immutable.
5. Task descriptions shall not be retained.
6. Private query messages and replies shall not be retained.
7. Completion remarks shall not be retained.
8. Rejection instructions shall not be retained.
9. Restorable task payloads shall not be retained.
10. No task restoration functionality shall be introduced.
11. No general-purpose deletion audit interface shall be introduced.

### 33.7 Data Classification

Confidential internal accountability information.

---

## 34. Table 25 — deletion_reconciliation_records

### 34.1 Purpose

Maintain local deletion reconciliation information supporting recovery workflows.

### 34.2 Data Dictionary

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Reconciliation identity |
| business_event_id | UUID | UQ, NN, IMM | NONE | Permanent deletion event |
| deletion_type | ENUM | NN, IMM | NONE | Deletion classification |
| employee_deletion_id | UUID | FK, UQ, NULL, IMM | NULL | Employee deletion record |
| task_deletion_id | UUID | FK, UQ, NULL, IMM | NULL | Task deletion record |
| status | ENUM | NN, SYS | PENDING | External reconciliation state |
| external_reference | TEXT | NULL, SYS | NULL | Independent durable reference |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Local record creation |
| externally_persisted_at | TIMESTAMPTZ | NULL, SYS | NULL | External durability confirmation |
| updated_at | TIMESTAMPTZ | NN, SYS | Current time | Latest processing update |
| last_error_code | TEXT | NULL, SYS | NULL | Safe technical failure information |

### 34.3 Primary Key

id

### 34.4 Foreign Keys

- employee_deletion_id → employee_deletion_records.id
- task_deletion_id → task_deletion_records.id

### 34.5 Unique Keys

- business_event_id
- employee_deletion_id, when present
- task_deletion_id, when present

### 34.6 Deletion Type Enum

- EMPLOYEE
- TASK

### 34.7 Reconciliation Status Enum

- PENDING
- PERSISTED
- FAILED

### 34.8 Business Rules

1. Every reconciliation record shall represent exactly one deletion event.
2. Exactly one deletion foreign key shall be populated.
3. EMPLOYEE records shall reference employee deletion accountability.
4. TASK records shall reference task deletion accountability.
5. Required local reconciliation records shall be created transactionally.
6. External durability confirmation shall be recorded only after successful independent persistence.
7. Reconciliation information shall contain only required recovery data.
8. Failed external reconciliation shall remain detectable.
9. Restored production access shall not be enabled before required deletion reconciliation.

### 34.9 Independent Durability Requirement

The local reconciliation table alone shall not be considered sufficient to prevent deleted information from reappearing after restoring an older backup.

An independently durable deletion reconciliation mechanism shall be required.

Its storage architecture, durability guarantees, synchronization protocol, failure handling and recovery verification remain pending infrastructure and recovery design.

### 34.10 Data Classification

Restricted recovery and accountability information.

---

# PART H — COMPLETE ENUM AND EVENT DICTIONARY

## 35. Approved Business Enums

| Enum | Values |
|---|---|
| Role | ADMIN, HEAD, HOD, MEMBER |
| AccountStatus | PENDING, REJECTED, ACTIVE |
| RegistrationStatus | PENDING, APPROVED, REJECTED |
| TaskStatus | ASSIGNED, IN_PROGRESS, UNDER_REVIEW, REOPENED, COMPLETED |
| TaskPriority | NORMAL, URGENT |
| CompletionSubmissionStatus | PENDING, ACCEPTED, REJECTED, SUPERSEDED |
| QueryStatus | OPEN, RESOLVED |
| ReassignmentSource | ORDINARY_REASSIGNMENT, EMPLOYEE_DELETION_TRANSFER |
| AssignmentCreationSource | INITIAL_ASSIGNMENT, ORDINARY_REASSIGNMENT, EMPLOYEE_DELETION_TRANSFER, UNASSIGNED_RECOVERY, ASSIGNER_TRANSFER |

Assignment closure source identifiers shall be finalized during physical database design.

---

## 36. Approved Security Enums

| Enum | Values |
|---|---|
| SessionScope | RESTRICTED_APPLICANT, EMPLOYEE |
| AuthenticationMethod | LOCAL, GOOGLE |
| OtpPurpose | REGISTRATION, PASSWORD_RECOVERY, EMAIL_CHANGE |
| OtpStatus | ACTIVE, CONSUMED, INVALIDATED, SUPERSEDED, ATTEMPTS_EXHAUSTED |
| EmailChangeStatus | PENDING, COMPLETED, SUPERSEDED, INVALIDATED, EXPIRED |

---

## 37. Approved Notification Enums

### NotificationCategory

- TASK_MANAGEMENT
- COMPLETION_VERIFICATION
- PRIVATE_QUERIES
- REGISTRATION
- EMPLOYEE_MANAGEMENT
- ACCOUNT_SECURITY

### NotificationDestinationType

- NONE
- TASK
- COMPLETION
- QUERY
- REGISTRATION
- EMPLOYEE_PROFILE
- EMAIL_CHANGE
- ACCOUNT_SECURITY
- TASK_COLLECTION

---

## 38. Notification Event Registry

The logical event registry shall preserve the approved LLD Correction 10 notification specification.

| Event ID | Event | Approved Channel |
|---|---|---|
| N001 | Task assigned | In-app |
| N002 | Task modified | In-app |
| N003 | Task reassigned from previous employee | In-app |
| N004 | Task reassigned to replacement employee | In-app |
| N005 | Task permanently deleted | In-app |
| N006 | Unassigned task recovered | In-app |
| N007 | Current Assigner responsibilities transferred | In-app |
| N008 | Initial completion submitted | In-app |
| N009 | Completion accepted | In-app |
| N010 | Completion rejected | In-app |
| N011 | Completion resubmitted | In-app |
| N012 | Private query created | In-app |
| N013 | Assigner replied to private query | In-app |
| N014 | Employee replied to private query | In-app |
| N015 | Private query resolved | In-app |
| N016 | Private query reopened | In-app |
| N017 | Initial registration submitted | In-app |
| N018 | Registration reapplication submitted | In-app |
| N019 | Registration approved | Email |
| N020 | Registration rejected | Email |
| N021 | Registration verification OTP | Email |
| N022 | Employee role modified | In-app |
| N023 | Manager modified employee name | In-app |
| N024 | Manager-initiated email change | In-app; OTP email upon separate employee request |
| N025 | Email change committed | In-app |
| N026 | Employee deletion task transfer | Consolidated in-app |
| N027 | Employee deletion task unassignment | Consolidated in-app |
| N028 | Password changed | In-app and email |
| N029 | Password recovered | In-app and email, restricted applicants email only |
| N030 | Password recovery OTP | Email |
| N031 | Self-initiated email change OTP | Email |
| N032 | Previous email security alert | Email |
| N033 | New email security alert | Email |

All recipient eligibility and authorization rules from Correction 10 shall remain applicable.

Exact physical enum identifiers and channel-specific mappings shall be finalized during Stage 13.4.

---

## 39. Silent Business Events

The following approved events shall not create notifications:

| Event ID | Event |
|---|---|
| N034 | Employee modifies own name |
| N035 | Successful login |
| N036 | Logout |

The following operations shall also remain silent unless an independently approved event occurs:

- Ordinary task viewing.
- Deliberate task opening.
- Automatic task status transition on opening.
- Notification read-state modification.
- Historical query freezing.
- No-change operations.
- Failed business mutations.
- Idempotent replay.
- Synchronization polling.

---

## 40. Approved Infrastructure Enums

### EmailOutboxStatus

- PENDING
- PROCESSING
- RETRY_SCHEDULED
- ACCEPTED
- FAILED
- CANCELLED

### EmailDeliveryAttemptStatus

- STARTED
- ACCEPTED
- FAILED
- CANCELLED
- OUTCOME_UNKNOWN

### SynchronizationDomain

- TASKS
- WORKLOAD
- COMPLETIONS
- EMPLOYEES
- REGISTRATIONS
- PRIVATE_QUERIES
- AUTHORIZATION
- PROFILE
- NOTIFICATIONS

### IdempotencyScopeType

- ACCOUNT
- REGISTRATION
- RECOVERY

### RateLimitScopeType

- IP
- ACCOUNT
- EMAIL
- SECURE_OPERATION
- GLOBAL

### DeletionType

- EMPLOYEE
- TASK

### DeletionReconciliationStatus

- PENDING
- PERSISTED
- FAILED

---

# PART I — FIELD VALIDATION AND DEFAULTS

## 41. Complete Approved Text Field Limits

| Field | Minimum | Maximum |
|---|---:|---:|
| Employee full name | 1 | 100 |
| Email address | Valid address | 254 |
| Local password | 15 | 128 |
| Task title | 1 | 200 |
| For / Company name | 1 | 150 |
| Task description | 1 | 5000 |
| Completion remarks | 1 | 5000 |
| Completion rejection instructions | 1 when required | 5000 |
| Registration rejection reason | Optional | 2000 |
| Private query message | 1 | 5000 |
| Private query reply | 1 | 5000 |
| Notification title | 1 | 200 |
| Notification summary | 1 | 500 |
| OTP | 6 digits | 6 digits |

All applicable proposed text field limits have been approved.

Password and OTP input limits apply before protected credential transformation.

Password hashes and OTP digests shall not be constrained to the corresponding plaintext input lengths.

---

## 42. Text Normalization Requirements

### Employee Full Name

- Trim leading and trailing whitespace.
- Permit supported Unicode names.
- Permit meaningful internal spaces.
- Permit applicable apostrophes and hyphens.
- Reject prohibited control characters.
- Permit duplicate employee names.

### Task Title

- Trim leading and trailing whitespace.
- Reject empty or whitespace-only values.
- Permit safe Unicode text.
- Permit duplicate titles.

### For / Company Name

- Trim leading and trailing whitespace.
- Collapse repeated internal whitespace.
- Convert to uppercase.
- Reject empty values.

### Task Description

- Preserve meaningful multiline text.
- Reject empty or whitespace-only values.
- Enforce the approved length.
- Do not support executable HTML.

### Email

- Validate applicable email syntax.
- Maintain a normalized representation for uniqueness.
- Apply consistent normalization across registration, authentication and email changes.
- Do not introduce provider-specific alias merging without an approved policy.

Exact email normalization and internationalized email support shall be finalized during security design.

### Password

- Do not trim.
- Do not silently truncate.
- Do not change case.
- Apply approved Unicode handling consistently.
- Enforce the approved password length.

---

## 43. Common Default Value Dictionary

| Field | Initial Value |
|---|---|
| Major business entity ID | UUIDv7 |
| created_at | Authoritative current timestamp |
| updated_at | Authoritative current timestamp |
| version | 1 |
| Account status | PENDING |
| System account flag | FALSE |
| Registration status | PENDING |
| Task priority | NORMAL |
| Task status | ASSIGNED |
| Task query counter | 0 |
| Assignment closed_at | NULL |
| Completion submission status | PENDING |
| Query status | OPEN |
| First reply number | 1 |
| OTP status | ACTIVE |
| OTP failed attempts | 0 |
| Email change request status | PENDING |
| Notification read_at | NULL |
| Outbox status | PENDING |
| Outbox attempt count | 0 |
| Email delivery attempt status | STARTED |
| Synchronization revision | 0 |
| Rate limit request count | 0 |
| Employee deletion counts | 0 |
| Deletion reconciliation status | PENDING |

Protected default account creation shall explicitly establish the required active account values.

---

## 44. Timestamp Standards

All system event timestamps shall use TIMESTAMPTZ.

System timestamps shall represent absolute instants and shall be stored and exchanged consistently using UTC.

Application display timezone shall be Asia/Kolkata.

Task Date shall use DATE because it represents a calendar date rather than an absolute instant.

### Timestamp Meaning

| Field | Meaning |
|---|---|
| created_at | Original record establishment |
| updated_at | Latest applicable operational mutation |
| assigned_at | Latest actual employee assignment |
| last_modified_at | Latest task requirements modification |
| submitted_at | Completion submission |
| reviewed_at | Registration or completion decision |
| closed_at | Assignment relationship closure |
| read_at | Notification read state |
| deleted_at | Permanent deletion |
| expires_at | Security or technical expiration |
| accepted_at | External provider acceptance |
| terminal_at | Terminal outbox processing |
| externally_persisted_at | Independent reconciliation confirmation |

Timestamps representing different business events shall not be treated as interchangeable.

---

# PART J — KEY AND RELATIONSHIP DICTIONARY

## 45. Complete Primary Key Inventory

| Table | Primary Key |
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
| notification_effect_tasks | notification_id + task_id |
| notification_event_receipts | id |
| email_outbox | id |
| email_delivery_attempts | id |
| synchronization_revisions | account_id + domain |
| idempotency_records | id |
| rate_limit_counters | id |
| employee_deletion_records | id |
| task_deletion_records | id |
| deletion_reconciliation_records | id |

---

## 46. Complete Logical Unique Key Inventory

| Table | Unique Key |
|---|---|
| accounts | normalized_email |
| google_identities | account_id |
| google_identities | provider_issuer + provider_subject |
| sessions | token_hash |
| registration_requests | request_id |
| tasks | task_id |
| task_queries | task_id + query_number |
| query_replies | query_id + reply_number |
| notification_event_receipts | business_event_id + recipient_identity_id + event_type |
| email_outbox | business_event_id + event_type + destination_fingerprint |
| email_delivery_attempts | outbox_id + attempt_number |
| idempotency_records | scope_type + scope_fingerprint + operation + idempotency_key |
| rate_limit_counters | scope_type + scope_fingerprint + operation + window_started_at |
| employee_deletion_records | deleted_identity_id |
| task_deletion_records | deleted_task_uuid |
| task_deletion_records | deleted_task_id |
| deletion_reconciliation_records | business_event_id |
| deletion_reconciliation_records | employee_deletion_id, when present |
| deletion_reconciliation_records | task_deletion_id, when present |

Composite primary keys shall independently enforce uniqueness for their complete key combinations.

---

## 47. Conditional Uniqueness Requirements

| Entity | Requirement |
|---|---|
| Registration requests | Maximum one Pending request per applicant |
| Registration requests | Maximum one Approved request per applicant |
| Assignment relationships | Maximum one active relationship per task |
| Completion submissions | Maximum one Pending submission per task |
| Completion submissions | Maximum one Accepted submission per task |
| Email change requests | Maximum one active pending request per target |

These requirements shall be implemented through applicable partial unique indexes and transactional policies during physical database design.

Expired email change requests shall be handled consistently before establishing replacement pending requests.

---

## 48. Cross-Table Relationship Consistency

### Assignment Relationships

Active relationship participants shall match:

- tasks.current_assigner_id
- tasks.current_assignee_id

### Completion Submissions

The referenced assignment relationship shall belong to the same task.

The submitting employee shall match the relationship employee.

### Private Queries

The referenced assignment relationship shall belong to the same task.

The creating employee shall match the relationship employee.

### Query Replies

The author shall belong to the query's original assignment relationship.

### Email Change OTP

The challenge identity, destination, purpose and request reference shall match the applicable email change operation.

### Notifications

Typed destination references shall comply with the notification event and destination type.

### Deletion Reconciliation

Exactly one applicable deletion reference shall exist.

Physical composite foreign keys and additional enforcement mechanisms shall be finalized during Stage 13.4.

---

# PART K — AUTHORITATIVE AND DERIVED INFORMATION

## 49. Complete Authoritative Source Dictionary

| Information | Authoritative Source |
|---|---|
| Permanent employee identity | account_identities.id |
| Permanent deletion condition | account_identities.deleted_at |
| Current employee name | accounts.full_name |
| Current email | accounts.email |
| Email uniqueness | accounts.normalized_email |
| Current employee role | accounts.role |
| Account eligibility | accounts.status |
| Employee activation | accounts.activated_at |
| Local authentication | password_credentials |
| Google authentication | google_identities |
| Session validity | sessions and current account eligibility |
| Registration submission snapshot | registration_requests |
| Registration decision | registration_requests.status |
| Task business information | tasks |
| Original Creator | tasks.original_creator_id |
| Current Assigner | tasks.current_assigner_id |
| Current Assignee | tasks.current_assignee_id |
| Current task status | tasks.status |
| Current relationship | assignment_relationships.closed_at |
| Historical participants | assignment_relationships |
| Reassignment accountability | task_reassignment_history |
| Completion submission | completion_submissions |
| Completion decision | completion_submissions.status |
| Completed employee | Accepted submission submitted_by_id |
| Completion timestamp | Accepted submission reviewed_at |
| Private query participants | Original assignment relationship |
| Query status | task_queries.status |
| Query numbering | tasks.query_counter |
| Reply ordering | query_replies.reply_number |
| Latest message author | task_queries.last_message_author_id |
| Notification ownership | notifications.recipient_account_id |
| Notification read state | notifications.read_at |
| Consolidated affected tasks | notification_effect_tasks |
| Notification deduplication | notification_event_receipts |
| Email processing state | email_outbox.status |
| Email attempt history | email_delivery_attempts |
| Synchronization state | synchronization_revisions |
| Idempotent mutation result | idempotency_records |
| Rate limiting state | rate_limit_counters |
| Employee deletion accountability | employee_deletion_records |
| Task deletion accountability | task_deletion_records |
| Local recovery reconciliation | deletion_reconciliation_records |

---

## 50. Complete Derived Information Dictionary

| Derived Information | Calculation Source |
|---|---|
| Employee registration date | Account creation information |
| Employee approval date | Approved registration request |
| Employee approved by | Approved request reviewer |
| Available authentication methods | Credential and Google associations |
| Active assignment relationship | Relationship with null closed_at |
| Historical relationship | Relationship with non-null closed_at |
| Completed employee | Accepted completion submission |
| Completion date | Accepted submission reviewed_at |
| Unassigned task | Unfinished task with null current assignee |
| Hidden Completed task | Accepted employee identity permanently deleted |
| Task age | Current time minus original generation timestamp |
| Employee workload | Authorized unfinished task query |
| Total tasks | Authorized task count |
| Urgent tasks | Authorized priority-filtered count |
| Normal tasks | Authorized priority-filtered count |
| Managed by Me | Current Assigner |
| Assigned to Me | Current Assignee |
| Historical query | Closed assignment relationship |
| Read-only query | Relationship, task and authorization conditions |
| Awaiting My Reply | Latest actual message author and communication eligibility |
| Unread notification | Null read_at |
| Read notification | Non-null read_at |
| Notification total | Recipient-owned record count |
| Latest five notifications | Authorized ordered query |
| Accessible affected task count | Authorized affected task associations |
| Registration totals | Authorized registration request count |
| Company analytics | Normalized For field |
| OTP expiration | expires_at and applicable request expiration |
| Email request expiration | email_change_requests.expires_at |
| Session expiration | sessions.expires_at and security policy |
| Idempotency expiration | idempotency_records.expires_at |

Derived information shall not receive separate redundant columns unless a future approved architectural change establishes a justified requirement.

---

## 51. Historical Name Resolution

Historical business references shall continue using permanent identity identifiers.

For operational displays:

- Existing employee names shall be resolved from current live account information.
- Deleted employee names shall be resolved from applicable employee deletion snapshots.
- Historical registration names shall remain based on their original submitted snapshots.
- Historical deletion snapshots shall remain unchanged.
- Original Creator shall remain internal and shall not become an additional operational ownership field.

Missing or unavailable historical display information shall be handled safely without exposing unauthorized personal information.

---

# PART L — NORMALIZATION AND MUTABILITY

## 52. Database Normalization

The logical database shall follow Third Normal Form wherever practical.

### First Normal Form

- Business values shall remain atomic.
- Repeated business relationships shall use separate records.
- Query replies shall not be stored as arrays inside query records.
- Consolidated affected tasks shall use an association table.

### Second Normal Form

- Composite-key attributes shall depend on the complete key.
- Account-domain revisions shall depend on both account and domain.
- Notification-task associations shall depend on both references.

### Third Normal Form

- Credentials shall remain separate from profile information.
- Permanent identities shall remain separate from live accounts.
- Registration snapshots shall remain separate from current employee information.
- Completion submissions shall remain separate from tasks.
- Private replies shall remain separate from query threads.
- Email processing attempts shall remain separate from outbox events.

---

## 53. Approved Controlled Redundancy

| Information | Reason |
|---|---|
| Current task assigner and assignee | Efficient operational ownership queries |
| Assignment relationship participants | Immutable historical communication boundary |
| Registration name and email snapshots | Historical submission preservation |
| Employee deletion name and role | Permanent deletion accountability |
| Task deletion title and readable ID | Minimal deletion accountability |
| Latest query message author and timestamp | Efficient Awaiting My Reply calculation |
| Normalized email | Consistent uniqueness enforcement |
| Outbox attempt count | Reliable retry enforcement |
| Notification original affected count | Original consolidated event information |
| Notification category | Efficient notification categorization |

Every controlled redundancy shall maintain an authoritative source and applicable consistency requirements.

---

## 54. Immutable Information

The following information shall remain immutable after establishment:

- Permanent identity IDs.
- Major business entity IDs.
- Readable Task IDs.
- Readable Request IDs.
- Original Creator references.
- Original task generation timestamps.
- Historical assignment participants.
- Registration submission snapshots.
- Completion submission remarks.
- Original completion relationship references.
- Original query messages.
- Query relationship references.
- Query numbers.
- Individual reply messages.
- Reply numbers.
- Reassignment history.
- Notification event identities.
- Deduplication receipt identities.
- Committed idempotency records.
- Employee deletion accountability.
- Task deletion accountability.

Authorized deletion and technical retention cleanup shall remain distinct from modification.

---

## 55. Authorized Mutable Information

The following information may change only through approved workflows:

- Current account name.
- Current account email.
- Normalized email.
- Current employee role.
- Account eligibility.
- Password hash.
- Session lifecycle.
- OTP lifecycle.
- Email change request lifecycle.
- Registration decision.
- Task editable requirements.
- Current Assigner.
- Current Assignee.
- Task status.
- Assignment relationship closure.
- Completion review decision.
- Query status.
- Latest query message information.
- Notification read state.
- Notification destination availability.
- Outbox processing state.
- Email attempt outcome.
- Synchronization revision.
- Rate limit counter.
- Reconciliation processing state.

Client requests shall not directly control system-managed values outside their approved operation contracts.

---

## 56. Version and Revision Architecture

### Business Record Version

Data type: INTEGER.

Initial value: 1.

Purpose:

- Optimistic concurrency.
- Conflicting mutation detection.
- Stale update prevention.

Applicable entities:

- accounts
- email_change_requests
- registration_requests
- tasks
- completion_submissions
- task_queries

Versions shall increase for applicable committed mutations.

No-change operations shall not create unnecessary version increments.

### Synchronization Revision

Data type: BIGINT.

Initial value: 0.

Purpose:

- Account-specific data change detection.
- Frontend synchronization.
- Authorized cache invalidation.

Versions and revisions shall remain independent.

Physical overflow protection and API serialization shall be finalized during subsequent design stages.

---

# PART M — DATA CLASSIFICATION

## 57. Data Classification Levels

### Level 1 — Internal Technical Information

Examples:

- Internal identifiers.
- Enum values.
- Technical timestamps.
- Versions.
- Revision numbers.
- Processing identifiers.

Internal classification shall not imply public accessibility.

### Level 2 — Confidential Business Information

Examples:

- Task titles.
- Company names.
- Task descriptions.
- Assignment information.
- Workload information.
- Completion information.
- Internal accountability records.

### Level 3 — Private and Personal Information

Examples:

- Employee names and email addresses.
- Registration history.
- Private query messages.
- Private query replies.
- Personal notifications.
- Email change information.

### Level 4 — Restricted Security Information

Examples:

- Password hashes.
- Session token hashes.
- OTP digests.
- Protected outbox payloads.
- Secure operation fingerprints.
- Sensitive idempotency fingerprints.
- Authentication identity associations.
- Security processing information.

---

## 58. Table-Level Classification Matrix

| Table | Highest Applicable Classification |
|---|---|
| account_identities | Level 1 |
| accounts | Level 3 |
| password_credentials | Level 4 |
| google_identities | Level 4 |
| sessions | Level 4 |
| otp_challenges | Level 4 |
| email_change_requests | Level 4 |
| registration_requests | Level 3 |
| tasks | Level 2 |
| assignment_relationships | Level 3 |
| task_reassignment_history | Level 2 |
| completion_submissions | Level 2 |
| task_queries | Level 3 |
| query_replies | Level 3 |
| notifications | Level 3 |
| notification_effect_tasks | Level 2 |
| notification_event_receipts | Level 1 |
| email_outbox | Level 4 |
| email_delivery_attempts | Level 1 |
| synchronization_revisions | Level 1 |
| idempotency_records | Level 4 |
| rate_limit_counters | Level 4 |
| employee_deletion_records | Level 3 |
| task_deletion_records | Level 2 |
| deletion_reconciliation_records | Level 4 |

Table-level classification shall not replace field-specific authorization.

---

## 59. Sensitive Information Handling

The following information shall not appear in unrestricted application logs, API responses, ordinary JSON payloads or business audit records:

- Plaintext passwords.
- Password confirmation values.
- Raw session tokens.
- Raw OTP values.
- Password hashes.
- OTP digests.
- Protected encryption keys.
- Private query messages outside authorized participant access.
- Sensitive provider credentials.
- Unrestricted historical response payloads.
- Unnecessary personal information.

Exact encryption, key management, database access roles, log redaction and retention controls shall be finalized during Stage 13.7.

---

# PART N — ENTITY LIFECYCLE AND DELETION

## 60. Entity Creation Matrix

| Entity | Creation Trigger |
|---|---|
| account_identities | Initial account establishment |
| accounts | Live applicant or protected account establishment |
| password_credentials | Authorized local credential establishment |
| google_identities | Secure Google association |
| sessions | Successful authorized authentication |
| otp_challenges | Authorized OTP issuance |
| email_change_requests | Authorized email change initiation |
| registration_requests | Initial registration or legitimate reapplication |
| tasks | Successful task generation |
| assignment_relationships | Approved assignment relationship establishment |
| task_reassignment_history | Approved employee reassignment |
| completion_submissions | Authorized completion submission |
| task_queries | Authorized private query creation |
| query_replies | Authorized private reply |
| notifications | Approved in-app event |
| notification_effect_tasks | Consolidated notification creation |
| notification_event_receipts | Applicable notification event processing |
| email_outbox | Approved external email event |
| email_delivery_attempts | Allocated email processing attempt |
| synchronization_revisions | Applicable live account-domain initialization or update |
| idempotency_records | Applicable committed mutation |
| rate_limit_counters | Technical rate limiting operation |
| employee_deletion_records | Successful permanent employee deletion |
| task_deletion_records | Successful permanent task deletion |
| deletion_reconciliation_records | Applicable committed permanent deletion |

---

## 61. Permanent Employee Deletion Effects

| Table | Required Effect |
|---|---|
| account_identities | Preserve and establish deleted_at |
| accounts | Delete live account |
| password_credentials | Delete |
| google_identities | Delete active association |
| sessions | Revoke and remove |
| otp_challenges | Invalidate applicable challenges |
| email_change_requests | Invalidate applicable pending requests |
| registration_requests | Preserve |
| tasks | Apply approved transfer, unassignment and visibility rules |
| assignment_relationships | Close affected active relationships |
| task_reassignment_history | Preserve and create required history |
| completion_submissions | Preserve or supersede according to workflow |
| task_queries | Preserve with applicable restrictions |
| query_replies | Preserve with applicable restrictions |
| notifications | Remove deleted account's personal notifications |
| notification_effect_tasks | Remove dependent associations |
| notification_event_receipts | Preserve required replay protection |
| email_outbox | Revalidate and cancel ineligible pending events |
| email_delivery_attempts | Preserve according to retention policy |
| synchronization_revisions | Remove deleted account scopes |
| idempotency_records | Preserve required replay protection |
| rate_limit_counters | Expire according to security policy |
| employee_deletion_records | Create |
| task_deletion_records | Preserve |
| deletion_reconciliation_records | Create applicable record |

Affected active accounts shall receive applicable notifications and synchronization revision updates.

---

## 62. Permanent Task Deletion Effects

| Table | Required Effect |
|---|---|
| tasks | Delete |
| assignment_relationships | Delete |
| task_reassignment_history | Delete |
| completion_submissions | Delete |
| task_queries | Delete |
| query_replies | Delete |
| notification_effect_tasks | Remove affected associations |
| notifications | Preserve permitted records and invalidate destinations |
| notification_event_receipts | Preserve required replay protection |
| synchronization_revisions | Update affected authorized scopes |
| idempotency_records | Preserve safe replay protection |
| task_deletion_records | Create |
| deletion_reconciliation_records | Create applicable record |
| account_identities | Preserve |

Private query content, completion remarks and rejection instructions shall not survive through prohibited deletion accountability payloads.

---

## 63. Logical Referential Deletion Requirements

| Parent Relationship | Required Behaviour |
|---|---|
| Permanent identity → Historical references | Restrict removal |
| Live account → Password credential | Cascade removal |
| Live account → Google association | Cascade removal |
| Live account → Sessions | Cascade removal |
| Live account → Personal notifications | Cascade removal |
| Live account → Synchronization revisions | Cascade removal |
| Task → Assignment relationships | Cascade removal |
| Task → Reassignment history | Cascade removal |
| Task → Completion submissions | Cascade removal |
| Task → Private queries | Cascade removal |
| Query → Replies | Cascade removal |
| Notification → Effect associations | Cascade removal |
| Task → Effect associations | Cascade removal |
| Business record → Notification destination | Invalidate or set null consistently |
| Outbox event → Delivery attempts | Cascade during authorized cleanup |
| Notification → Event receipt | Independent |
| Task → Deletion accountability | Independent |
| Live account → Permanent identity | Preserve identity |

Exact PostgreSQL foreign key actions and multi-path deletion ordering shall be finalized during physical database design.

---

# PART O — TRANSACTIONAL INTEGRITY

## 64. Required Atomic Business Persistence

Every applicable successful business mutation shall persist the following within one database transaction:

1. Authoritative business changes.
2. Required relationship changes.
3. Required historical records.
4. Required in-app notifications.
5. Required notification effect associations.
6. Required notification event receipts.
7. Applicable email outbox events.
8. Required synchronization revisions.
9. Applicable idempotency records.
10. Applicable deletion accountability records.
11. Applicable local deletion reconciliation records.

All required records shall be persisted before commit.

They shall become visible to other transactions and recipients only after successful commit.

Required persistence failure shall roll back the entire applicable business transaction.

External email delivery shall occur after commit.

---

## 65. Transactional Workflows

The logical database shall support atomic consistency for:

- Initial registration.
- Registration reapplication.
- Registration approval.
- Registration rejection.
- Task generation.
- Task editing.
- Deliberate task opening.
- Ordinary reassignment.
- Unassigned task recovery.
- Permanent task deletion.
- Completion submission.
- Completion acceptance.
- Completion rejection.
- Private query creation.
- Query reply.
- Query resolution.
- Query reopening.
- Employee role modification.
- Employee profile modification.
- Permanent employee deletion.
- Automatic Current Assigner transfer.
- Password change.
- Password recovery.
- Email change initiation.
- Email change OTP issuance.
- Email change verification and commit.

Applicable OTP failed-attempt persistence shall remain durable independently of a failed business verification transaction.

---

## 66. Concurrency Requirements

The database shall support:

- First valid committed operation wins.
- Optimistic version checking.
- Selective row locking.
- Deterministic lock ordering.
- Transactional authorization revalidation.
- Transactional lifecycle revalidation.
- Atomic task query numbering.
- Atomic query reply ordering.
- Atomic synchronization revision updates.
- Atomic rate limit updates.
- Atomic outbox attempt allocation.
- Conditional uniqueness enforcement.
- Idempotent mutation protection.
- Safe conflict handling.
- Rollback of unsuccessful operations.

Exact isolation levels, lock ordering and retry strategies shall be finalized during Stage 13.6.

---

# PART P — LOGICAL DATABASE ACCEPTANCE SPECIFICATIONS

## 67. Identity and Account Acceptance Specifications

| Test ID | Scenario | Expected Result |
|---|---|---|
| LDB-001 | Establish live account | Shared permanent identity UUID |
| LDB-002 | Create second account for same identity | Prevented |
| LDB-003 | Reuse permanently deleted identity | Prevented |
| LDB-004 | Create duplicate normalized email | Prevented |
| LDB-005 | Establish Google-only account | No local credential required |
| LDB-006 | Link same Google identity to multiple accounts | Prevented |
| LDB-007 | Store plaintext password | Prohibited |
| LDB-008 | Establish 14-character password | Rejected |
| LDB-009 | Establish valid 128-character password | Accepted subject to security checks |
| LDB-010 | Establish password exceeding 128 characters | Rejected without truncation |
| LDB-011 | Authenticate using revoked session | Denied |
| LDB-012 | Access employee functionality using restricted session | Denied |
| LDB-013 | Delete employee | Live authentication dependencies removed |
| LDB-014 | Register after previous permanent deletion | New identity established |

---

## 68. OTP and Email Change Acceptance Specifications

| Test ID | Scenario | Expected Result |
|---|---|---|
| LDB-015 | Issue pre-registration OTP | Secure identity-independent scope supported |
| LDB-016 | Verify expired OTP | Rejected |
| LDB-017 | Reuse consumed OTP | Rejected |
| LDB-018 | Use OTP for another purpose | Rejected |
| LDB-019 | Exceed five failed attempts | Challenge no longer usable |
| LDB-020 | Fail verification transaction | Failed attempt remains recorded |
| LDB-021 | Resend OTP | Previous applicable challenge invalidated |
| LDB-022 | Initiate manager email change | No premature OTP issuance |
| LDB-023 | Affected employee requests OTP | Challenge and outbox created |
| LDB-024 | Resend email change OTP | Request expiration unchanged |
| LDB-025 | Verify after request expiration | Rejected |
| LDB-026 | Commit successful email change | Existing identity preserved |
| LDB-027 | Commit duplicate live email | Prevented |
| LDB-028 | Complete email change | Applicable target sessions revoked |

---

## 69. Registration Acceptance Specifications

| Test ID | Scenario | Expected Result |
|---|---|---|
| LDB-029 | Create initial registration request | Unique readable Request ID |
| LDB-030 | Create duplicate Pending request | Prevented |
| LDB-031 | Reapply after rejection | New request under same identity |
| LDB-032 | Modify previous submitted snapshot | Prevented |
| LDB-033 | Request ADMIN role | Rejected |
| LDB-034 | Request HEAD role | Rejected |
| LDB-035 | Approve same applicant twice | Prevented |
| LDB-036 | Approve applicant | Existing account activated |
| LDB-037 | Reject applicant without reason | Supported |
| LDB-038 | Submit rejection reason exceeding 2000 characters | Rejected |
| LDB-039 | Approve applicant with rejection reason | Prevented |
| LDB-040 | Delete approved employee | Registration history preserved |

---

## 70. Task and Assignment Acceptance Specifications

| Test ID | Scenario | Expected Result |
|---|---|---|
| LDB-041 | Generate task | Unique readable Task ID |
| LDB-042 | Generate task without assignee | Rejected |
| LDB-043 | Omit task priority | NORMAL applied |
| LDB-044 | Submit invalid priority | Rejected |
| LDB-045 | Submit title exceeding 200 characters | Rejected |
| LDB-046 | Submit For exceeding 150 characters | Rejected |
| LDB-047 | Submit description exceeding 5000 characters | Rejected |
| LDB-048 | Submit whitespace-only description | Rejected |
| LDB-049 | Submit company name with repeated whitespace | Normalized |
| LDB-050 | Generate legitimate duplicate task title | Supported |
| LDB-051 | Modify Original Creator | Prevented |
| LDB-052 | Modify readable Task ID | Prevented |
| LDB-053 | Create multiple active relationships | Prevented |
| LDB-054 | Create mismatched active relationship | Prevented |
| LDB-055 | Reactivate historical relationship | Prevented |
| LDB-056 | Reassign to same employee | Rejected |
| LDB-057 | Reassign to previous employee | New relationship established |
| LDB-058 | Perform ordinary reassignment | Required history created |
| LDB-059 | Automatically transfer Current Assigner | Status and applicable submission preserved |
| LDB-060 | Unassign unfinished task | No active relationship |
| LDB-061 | Recover eligible unassigned task | New active relationship |
| LDB-062 | Submit no-change task edit | Modification timestamp unchanged |
| LDB-063 | Retrieve task without deliberate opening | Status unchanged |
| LDB-064 | Permanently delete task | Readable ID not reused |

---

## 71. Completion Acceptance Specifications

| Test ID | Scenario | Expected Result |
|---|---|---|
| LDB-065 | Submit completion without remarks | Rejected |
| LDB-066 | Submit remarks exceeding 5000 characters | Rejected |
| LDB-067 | Create multiple Pending submissions | Prevented |
| LDB-068 | Establish Under Review without Pending submission | Prevented |
| LDB-069 | Establish Completed without Accepted submission | Prevented |
| LDB-070 | Reject completion without instructions | Rejected |
| LDB-071 | Reject with instructions exceeding 5000 characters | Rejected |
| LDB-072 | Resubmit after rejection | New submission created |
| LDB-073 | Overwrite historical submission | Prevented |
| LDB-074 | Link submission to another task's relationship | Prevented |
| LDB-075 | Submit using mismatched relationship employee | Prevented |
| LDB-076 | Accept completion | Completion information derived from Accepted submission |
| LDB-077 | Delete Under Review employee without transfer | Pending submission preserved |
| LDB-078 | Delete Under Review employee with transfer | Pending submission superseded |
| LDB-079 | Accept submission from deleted employee | Completed task hidden |
| LDB-080 | Recover unassigned Under Review directly | Prevented |

---

## 72. Private Query Acceptance Specifications

| Test ID | Scenario | Expected Result |
|---|---|---|
| LDB-081 | Create first task query | Query number 1 |
| LDB-082 | Create subsequent query | Next task-specific number |
| LDB-083 | Create query after reassignment | Numbering continues |
| LDB-084 | Create duplicate task query number | Prevented |
| LDB-085 | Fail query creation | Counter increment rolled back |
| LDB-086 | Submit query exceeding 5000 characters | Rejected |
| LDB-087 | Link query to another task's relationship | Prevented |
| LDB-088 | Access private query as unrelated Admin | Denied |
| LDB-089 | Reply to historical query | Denied |
| LDB-090 | Create first reply | Reply number 1 |
| LDB-091 | Create concurrent replies | Unique deterministic ordering |
| LDB-092 | Submit reply exceeding 5000 characters | Rejected |
| LDB-093 | Modify existing reply | Prevented |
| LDB-094 | Resolve query | Latest actual message author preserved |
| LDB-095 | Reopen query | Latest actual message author preserved |
| LDB-096 | Communicate on Completed task | Denied |
| LDB-097 | Access historical query without current task visibility | Denied |
| LDB-098 | Permanently delete task | Queries and replies removed |

---

## 73. Notification and Email Acceptance Specifications

| Test ID | Scenario | Expected Result |
|---|---|---|
| LDB-099 | Create notification | Required live recipient established |
| LDB-100 | Create notification exceeding title limit | Prevented |
| LDB-101 | Create notification exceeding summary limit | Prevented |
| LDB-102 | Create duplicate event receipt | Prevented |
| LDB-103 | Delete personal notification | Receipt preserved |
| LDB-104 | Replay original event | Deleted notification not recreated |
| LDB-105 | Consolidate transferred tasks | One notification per recipient and event type |
| LDB-106 | Create duplicate notification-task association | Prevented |
| LDB-107 | Open unauthorized destination | Denied |
| LDB-108 | Delete notification destination task | Destination invalidated |
| LDB-109 | Open notification | No independent task lifecycle transition |
| LDB-110 | Create private query notification | No actual query content |
| LDB-111 | Fail required notification persistence | Business transaction rolled back |
| LDB-112 | Retrieve notification before commit | Not visible to recipient |
| LDB-113 | Fail external delivery after commit | Business mutation preserved |
| LDB-114 | Store plaintext OTP in ordinary outbox payload | Prohibited |
| LDB-115 | Allocate duplicate attempt number | Prevented |
| LDB-116 | Exceed maximum delivery attempts | Prevented |
| LDB-117 | Record ambiguous provider response | OUTCOME_UNKNOWN supported |
| LDB-118 | Stale worker attempts outcome update | Prevented |
| LDB-119 | Process expired OTP event | Cancelled or otherwise prevented |
| LDB-120 | Send registration rejection email | Rejection reason excluded |

---

## 74. Infrastructure and Accountability Acceptance Specifications

| Test ID | Scenario | Expected Result |
|---|---|---|
| LDB-121 | Create duplicate account-domain revision | Prevented |
| LDB-122 | Update synchronization revision | Atomic monotonic increase |
| LDB-123 | Fail business mutation | No committed revision change |
| LDB-124 | Replay committed mutation | No duplicate revision effects |
| LDB-125 | Modify private query | Only authorized scopes updated |
| LDB-126 | Reuse idempotency key with identical payload | No duplicate business mutation |
| LDB-127 | Reuse key with conflicting payload | Rejected |
| LDB-128 | Replay inaccessible result | Authorization revalidated |
| LDB-129 | Store plaintext credential in idempotency record | Prohibited |
| LDB-130 | Perform rate limiting across replicas | Shared atomic counter |
| LDB-131 | Create duplicate employee deletion record | Prevented |
| LDB-132 | Inspect employee deletion record | No restorable credentials |
| LDB-133 | Inspect task deletion record | No private business payloads |
| LDB-134 | Create reconciliation record with both deletion references | Prevented |
| LDB-135 | Create reconciliation record without deletion reference | Prevented |
| LDB-136 | Record external persistence without confirmation | Prevented |
| LDB-137 | Restore backup containing previously deleted information | Reconciliation required before access |
| LDB-138 | Calculate dashboard totals | Authorized records only |
| LDB-139 | Delete live account | Historical identity references preserved |
| LDB-140 | Delete task | Required accountability survives |

Total logical database acceptance specifications: 140.

These are design-level acceptance specifications.

They have not yet been executed against an implemented database.

---

# PART Q — FINALIZATION AND DEVELOPMENT HANDOVER

## 75. Excluded Database Structures

The following entities or redundant structures shall not be introduced under the approved scope:

- Dynamic roles.
- Dynamic permissions.
- Role-permission mapping tables.
- Company master.
- Task categories.
- Task tags.
- Task attachments.
- Task subtasks.
- Task dependencies.
- Task templates.
- Recurring tasks.
- Task reminders.
- Task deadlines.
- Task progress percentages.
- Time tracking.
- Employee attendance.
- Query participant mapping tables.
- Query attachments.
- General-purpose business audit logs.
- Persisted dashboard totals.
- Persisted employee workload totals.
- Report export entities.
- Multi-organization management.
- Deleted employee restoration.
- Deleted task restoration.
- Redundant task completion date.
- Redundant completed employee identity.
- Redundant assignment is_active flag.
- Redundant notification is_read flag.
- Redundant Awaiting My Reply counter.
- Application-issued JWT access and refresh token tables.

Future introduction shall require an approved requirements or architectural change.

---

## 76. Logical Database Definition of Done

Stage 13.3 shall be considered complete at the design level when:

- All 25 approved tables possess logical column definitions.
- Primary keys are established.
- Foreign keys are established.
- Composite keys are identified.
- Unique key requirements are established.
- Conditional uniqueness requirements are established.
- Mandatory and optional fields are identified.
- Default values are documented.
- Field limits are approved.
- Logical enum values are documented.
- Remaining physical enum mappings are identified.
- Immutable information is identified.
- Authorized mutable information is identified.
- Data classification is established.
- Authoritative information sources are documented.
- Derived information is documented.
- Controlled redundancy is documented.
- Entity creation triggers are documented.
- Deletion effects are documented.
- Transactional consistency requirements are documented.
- Acceptance specifications are documented.
- All ten logical design decisions are approved.
- Remaining implementation dependencies are documented.

The above requirements have been satisfied at the logical design specification level.

---

## 77. Pending Physical Database Design

Stage 13.4 shall establish:

1. Exact PostgreSQL version.
2. Physical table definitions.
3. Exact PostgreSQL column types.
4. Physical primary key definitions.
5. Physical foreign key definitions.
6. Composite foreign keys.
7. Unique constraints.
8. Partial unique indexes.
9. Check constraints.
10. Physical enum definitions.
11. Assignment closure source identifiers.
12. Notification event enum mappings.
13. Readable Task ID sequence implementation.
14. Readable Request ID sequence implementation.
15. UUIDv7 generation strategy.
16. Timestamp precision.
17. Integer and BIGINT range protection.
18. Same-row lifecycle constraints.
19. Cross-table consistency enforcement.
20. Referential deletion actions.
21. Notification destination invalidation strategy.
22. Justified trigger requirements.
23. Database-level constraint naming conventions.
24. Prisma compatibility requirements.
25. Custom SQL migration requirements.

---

## 78. Pending Security and Infrastructure Dependencies

The following matters remain unresolved at the logical design level:

- Exact email normalization policy.
- Unicode character-counting and password normalization implementation.
- Argon2id parameters.
- Compromised-password checking implementation.
- Session expiration and inactivity limits.
- Reauthentication freshness requirements.
- OTP verification proof handling.
- OTP verifier key management.
- Outbox encryption and key rotation.
- Rate limiting algorithm and thresholds.
- Technical record retention periods.
- Notification event receipt retention.
- Email delivery attempt retention.
- Security request retention.
- Outbox cleanup.
- Exact retry intervals.
- Worker lease renewal.
- Provider idempotency implementation.
- Independent durable deletion reconciliation.
- Database backup and restoration implementation.
- Database access roles.
- Field-level security controls.
- Production monitoring and alerting.

These matters shall be resolved during their applicable subsequent stages.

---

## 79. Database Development Roadmap

| Stage | Description | Status |
|---|---|---|
| 13.1 | Database Requirements Analysis and Entity Identification | Completed |
| 13.2 | Conceptual Database Design and Complete ERD | Completed |
| 13.3 | Logical Table Design and Complete Data Dictionary | Completed at Design Level |
| 13.4 | Physical Database Design and Constraints | Next |
| 13.5 | Indexing and Query Optimization | Pending |
| 13.6 | Transaction and Concurrency Design | Pending |
| 13.7 | Database Security and Data Retention | Pending |
| 13.8 | Migration and Seeding Strategy | Pending |
| 13.9 | Complete Prisma Schema and SQL Migrations | Pending |
| 13.10 | Database Acceptance Testing Specifications | Pending |
| 13.11 | Final Database Design Review | Pending |

---

## 80. Final Approval Statement

Database Design Stage 13.3 — Logical Table Design and Complete Data Dictionary is finalized at the design level.

The approved logical database architecture consists of:

- 25 logical database tables.
- Seven functional entity groups.
- Ten approved logical design decisions.
- Shared permanent identity and live account primary keys.
- Minimal permanent identity records.
- Historical business snapshots.
- Immutable assignment relationships.
- Derived assignment relationship activity.
- Derived authoritative completion information.
- Sequential internal private query reply ordering.
- Typed notification destinations.
- Consolidated notification task associations.
- Independent notification deduplication receipts.
- Separate encrypted sensitive email outbox payloads.
- Explicit ambiguous email delivery outcomes.
- Approved text field limits.
- Integer business record versions.
- BIGINT synchronization revisions.
- Complete logical primary key inventory.
- Logical foreign key definitions.
- Composite and conditional uniqueness requirements.
- Data classification requirements.
- Entity lifecycle requirements.
- Transactional consistency requirements.
- 140 logical database acceptance specifications.

No additional business functionality has been introduced.

The finalized logical database design shall serve as the approved foundation for Stage 13.4 — Physical Database Design and Constraints.

Production approval remains pending physical implementation, SQL migration validation, Prisma implementation, security verification, concurrency testing, performance testing and recovery verification.

**END OF DOCUMENT — DB-DES-003**