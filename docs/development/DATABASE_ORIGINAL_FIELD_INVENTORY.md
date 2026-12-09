# Database original dictionary field inventory

Automatically extracted from DB-DES-003; this is a source inventory, not a reconciled schema or physical constraint review. Apply TECH-REC-001 and TECH-REC-002 before implementation.

Source: Database design/03 Logical Design and Dictionary/DATA_DICTIONARY.md.

## account_identities
Source lines 242–289.

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Permanent identity |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Identity creation timestamp |
| deleted_at | TIMESTAMPTZ | NULL, SYS | NULL | Permanent deletion timestamp |

## accounts
Source lines 290–366.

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

## password_credentials
Source lines 367–419.

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| account_id | UUID | PK, FK, IMM | NONE | Associated live account |
| password_hash | TEXT | NN, SYS | NONE | Encoded Argon2id password hash |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Credential establishment |
| password_changed_at | TIMESTAMPTZ | NN, SYS | Current time | Latest password replacement |

## google_identities
Source lines 420–465.

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Association identity |
| account_id | UUID | FK, UQ, NN, IMM | NONE | Associated live account |
| provider_issuer | TEXT | NN, IMM | NONE | Verified provider issuer |
| provider_subject | TEXT | NN, IMM | NONE | Stable provider subject |
| linked_at | TIMESTAMPTZ | NN, IMM | Current time | Association creation |

## sessions
Source lines 466–530.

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

## otp_challenges
Source lines 531–613.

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

## email_change_requests
Source lines 614–683.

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

## registration_requests
Source lines 684–776.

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

## tasks
Source lines 777–924.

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

## assignment_relationships
Source lines 925–1000.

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

## task_reassignment_history
Source lines 1001–1055.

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

## completion_submissions
Source lines 1056–1155.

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

## task_queries
Source lines 1156–1259.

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

## query_replies
Source lines 1260–1323.

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Reply identity |
| query_id | UUID | FK, NN, IMM | NONE | Associated query |
| author_id | UUID | FK, NN, IMM | NONE | Reply author |
| reply_number | INTEGER | NN, IMM | Allocated | Internal reply ordering |
| message | TEXT | NN, IMM | NONE | Reply content |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Reply timestamp |

## notifications
Source lines 1324–1452.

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

## notification_effect_tasks
Source lines 1453–1490.

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| notification_id | UUID | PK, FK, IMM | NONE | Associated notification |
| task_id | UUID | PK, FK, IMM | NONE | Affected task |

## notification_event_receipts
Source lines 1491–1537.

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| id | UUID | PK, IMM | UUIDv7 | Receipt identity |
| business_event_id | UUID | NN, IMM | NONE | Originating business event |
| recipient_identity_id | UUID | FK, NN, IMM | NONE | Permanent recipient identity |
| event_type | ENUM | NN, IMM | NONE | Notification event type |
| created_at | TIMESTAMPTZ | NN, IMM | Current time | Receipt creation |

## email_outbox
Source lines 1538–1644.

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

## email_delivery_attempts
Source lines 1645–1720.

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

## synchronization_revisions
Source lines 1721–1788.

| Column | Type | Key / Nullability | Default | Purpose |
|---|---|---|---|---|
| account_id | UUID | PK, FK, IMM | NONE | Associated live account |
| domain | ENUM | PK, IMM | NONE | Synchronization domain |
| revision | BIGINT | NN, SYS | 0 | Monotonic revision |
| updated_at | TIMESTAMPTZ | NN, SYS | Current time | Latest revision update |

## idempotency_records
Source lines 1789–1858.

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

## rate_limit_counters
Source lines 1859–1924.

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

## employee_deletion_records
Source lines 1925–1977.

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

## task_deletion_records
Source lines 1978–2032.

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

## deletion_reconciliation_records
Source lines 2033–2108.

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
