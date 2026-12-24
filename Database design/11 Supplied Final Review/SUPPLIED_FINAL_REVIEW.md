# FINAL DATABASE DESIGN REVIEW AND APPROVAL

## Document Information

| Parameter | Details |
|---|---|
| Document ID | DB-DES-011 |
| Version | 1.0 |
| Development Stage | 13.11 |
| Document Status | Finalized Design Review Specification |
| Database Engine | PostgreSQL 18.x |
| ORM | Prisma |
| Backend Framework | NestJS |
| Database Architecture | Relational Database |
| Application Architecture | Modular Monolith |
| Total Application Tables | 25 |
| Database Design Stages | 11 |
| Previous Stage | Database Acceptance Testing Specifications |
| Next Stage | API Design and Documentation |
| Implementation Status | Pending |
| Production Acceptance | Not Ready |

---

# 1. Purpose

The purpose of this document is to establish the final database design baseline for the software.

This document consolidates the database architecture, entities, relationships, constraints, indexing strategies, transaction management, concurrency control, security requirements, migration strategy and acceptance testing requirements established during the database design phase.

The final review shall ensure that:

- Every approved business module has appropriate database support.
- Database entities have clearly defined responsibilities.
- Relationships preserve business integrity.
- Database design supports approved authorization requirements.
- Historical records remain consistent.
- Concurrent operations cannot create invalid business states.
- Security-sensitive information is appropriately protected.
- Database design supports future application development.
- Unnecessary architectural complexity is avoided.
- Outstanding implementation dependencies are documented.
- Database implementation and production acceptance requirements are established.

# 2. Database Design Documentation Registry

| Stage | Document ID | Document Name |
|---|---|---|
| 13.1 | DB-DES-001 | Database Requirements Analysis and Entity Identification |
| 13.2 | DB-DES-002 | Conceptual Database Design and Complete ERD |
| 13.3 | DB-DES-003 | Logical Table Design and Complete Data Dictionary |
| 13.4 | DB-DES-004 | Physical Database Design and Constraints |
| 13.5 | DB-DES-005 | Indexing and Query Optimization |
| 13.6 | DB-DES-006 | Transaction and Concurrency Design |
| 13.7 | DB-DES-007 | Database Security and Data Retention |
| 13.8 | DB-DES-008 | Migration and Seeding Strategy |
| 13.9 | DB-DES-009 | Prisma Schema and SQL Migration Specification |
| 13.10 | DB-DES-010 | Database Acceptance Testing Specifications |
| 13.11 | DB-DES-011 | Final Database Design Review and Approval |

These documents shall collectively establish the database design baseline.

Exact reconciliation of the original standalone documents shall be completed before freezing the executable implementation.

# 3. Document Authority and Precedence

Database implementation shall follow the following authority order:

1. Latest explicitly approved business requirements and corrections.
2. Approved functional requirements.
3. Approved role and permission requirements.
4. Approved non-functional requirements.
5. Approved high-level architecture.
6. Approved low-level architecture and subsequent corrections.
7. Approved database design decisions.
8. Detailed implementation specifications.
9. Executable database schema and migration files.
10. Acceptance testing specifications.

An implementation example shall not override an approved business requirement.

If two documents conflict:

- Identify the conflicting requirements.
- Determine the latest explicitly approved decision.
- Update affected documents.
- Update affected schema specifications.
- Update affected acceptance tests.
- Record the correction.

Unresolved conflicts shall not be silently resolved during implementation.

# 4. Final Database Architecture

The software shall use:

- PostgreSQL 18.x.
- A supported PostgreSQL minor release.
- One primary relational application database.
- One dedicated application schema.
- Prisma ORM.
- Version-controlled PostgreSQL SQL migrations.
- PostgreSQL-native constraints.
- Selective database triggers.
- Explicit database transactions.
- PostgreSQL-backed session persistence.
- PostgreSQL-backed idempotency.
- PostgreSQL-backed rate limiting.
- PostgreSQL-backed transactional email outbox.
- PostgreSQL-backed synchronization revisions.
- Centralized repository-based database access.

Database availability and failover shall follow the approved infrastructure architecture.

The database shall not be unnecessarily divided into separate databases for individual business modules.

# 5. Architectural Decisions Summary

| Design Area | Final Decision |
|---|---|
| Database model | Relational |
| Database engine | PostgreSQL 18.x |
| ORM | Prisma |
| Application schema | Single dedicated schema |
| Internal identifiers | Native UUIDv7 where specified |
| Readable identifiers | Independent BIGINT sequences |
| Date storage | DATE |
| Timestamp storage | TIMESTAMPTZ(3) |
| Fixed lifecycle values | PostgreSQL native enums |
| Transaction isolation | READ COMMITTED by default |
| Consistent multi-query reads | REPEATABLE READ |
| Exceptional isolation | Selective SERIALIZABLE |
| Concurrency control | Hybrid optimistic and pessimistic |
| Transaction ownership | Centralized workflow coordinator |
| Authentication persistence | Server-side database sessions |
| Background email processing | Transactional outbox |
| Notification persistence | Atomic business transaction |
| Synchronization | Account-scoped domain revisions |
| Idempotency retention | 24 hours |
| Dashboard data | Authorized live aggregation |
| Workload data | Authorized live aggregation |
| Search | PostgreSQL indexing and pg_trgm |
| Pagination | Hybrid offset and cursor |
| Migration management | Prisma Migrate and custom SQL |
| Backup retention | 30 days |
| Recovery Point Objective | Maximum 1 hour |
| Recovery Time Objective | Maximum 4 hours |

# 6. Final Application Entity Registry

The database shall contain the following 25 approved application tables.

## 6.1 Identity and Authentication

| No. | Table | Responsibility |
|---:|---|---|
| 1 | account_identities | Permanent identity preservation |
| 2 | accounts | Current live account information |
| 3 | password_credentials | Local authentication credentials |
| 4 | google_identities | Google authentication identity mapping |
| 5 | sessions | Server-side authenticated sessions |
| 6 | otp_challenges | Secure verification challenges |
| 7 | email_change_requests | Pending and historical email change operations |

## 6.2 Registration Management

| No. | Table | Responsibility |
|---:|---|---|
| 8 | registration_requests | Registration attempts and review history |

## 6.3 Task Management

| No. | Table | Responsibility |
|---:|---|---|
| 9 | tasks | Current task state and approved task information |
| 10 | assignment_relationships | Current and historical assignment relationships |
| 11 | task_reassignment_history | Approved reassignment accountability |

## 6.4 Completion Verification

| No. | Table | Responsibility |
|---:|---|---|
| 12 | completion_submissions | Completion submissions and verification history |

## 6.5 Private Queries

| No. | Table | Responsibility |
|---:|---|---|
| 13 | task_queries | Private query records and lifecycle |
| 14 | query_replies | Immutable private query replies |

## 6.6 Notification Management

| No. | Table | Responsibility |
|---:|---|---|
| 15 | notifications | Employee-owned in-app notifications |
| 16 | notification_effect_tasks | Task references for consolidated notifications |
| 17 | notification_event_receipts | Independent notification event deduplication |

## 6.7 Email Processing

| No. | Table | Responsibility |
|---:|---|---|
| 18 | email_outbox | Durable asynchronous email events |
| 19 | email_delivery_attempts | Individual email delivery attempt records |

## 6.8 Synchronization and Technical Controls

| No. | Table | Responsibility |
|---:|---|---|
| 20 | synchronization_revisions | Account-scoped data revision tracking |
| 21 | idempotency_records | Duplicate business operation prevention |
| 22 | rate_limit_counters | Shared technical rate limiting |

## 6.9 Permanent Deletion and Recovery

| No. | Table | Responsibility |
|---:|---|---|
| 23 | employee_deletion_records | Minimal employee deletion accountability |
| 24 | task_deletion_records | Minimal task deletion accountability |
| 25 | deletion_reconciliation_records | Local tracking of independent deletion reconciliation |

Total approved application tables: 25.

Prisma migration metadata and PostgreSQL extension-owned objects shall not be counted as application business tables.

# 7. Entity Distribution

| Database Module | Tables |
|---|---:|
| Identity and authentication | 7 |
| Registration management | 1 |
| Task management | 3 |
| Completion verification | 1 |
| Private queries | 2 |
| Notification management | 3 |
| Email processing | 2 |
| Synchronization and technical controls | 3 |
| Permanent deletion and recovery | 3 |
| Total | 25 |

# 8. Database Normalization Review

The database shall follow relational normalization principles.

Third Normal Form shall be the general design objective.

The design shall avoid:

- Repeated employee profile information in operational task records.
- Repeated company information beyond the approved task-level company field.
- Duplicate completion information.
- Duplicate assignment history.
- Repeated notification delivery state.
- Comma-separated foreign key values.
- Unstructured business relationships stored in JSON.
- Unnecessary derived counters.
- Unnecessary duplicate status fields.

Approved historical snapshots and deliberate denormalization shall be documented separately.

The database shall not be declared fully normalized until the executable schema has been reviewed against its actual functional dependencies.

# 9. Approved Controlled Denormalization

The following deliberate storage decisions are retained.

## 9.1 Current Assignment References

The tasks table shall store:

- Original creator identity.
- Current assigner identity.
- Current assignee identity.

Assignment relationships shall independently preserve current and historical relationship information.

Consistency shall be enforced transactionally and through approved database constraints.

## 9.2 Query Counter

The tasks table shall maintain a query counter.

The counter shall support atomic sequential query numbering.

## 9.3 Latest Query Message Information

The task_queries table shall retain:

- Latest actual message author.
- Latest actual message timestamp.

These fields shall support efficient private query retrieval and awaiting-my-reply calculation.

## 9.4 Historical Snapshots

Registration and deletion records shall retain approved historical information independently of subsequent employee profile changes.

## 9.5 Technical Counters

The following technical counters are permitted:

- OTP failed attempts.
- Email delivery attempts.
- Synchronization revisions.
- Rate-limit request counts.
- Approved deletion summary counts.

These counters shall not be confused with unnecessary dashboard aggregation tables.

# 10. Derived Information Review

The following information shall be derived rather than stored as independent redundant business fields:

| Information | Authoritative Source |
|---|---|
| Completed employee | Accepted completion submission |
| Completion date | Accepted submission review timestamp |
| Active assignment relationship | Relationship with closed_at IS NULL |
| Unassigned condition | Null current assignee |
| Task age | Original task creation timestamp |
| Employee workload | Authorized task aggregation |
| Dashboard task counts | Authorized task aggregation |
| Awaiting my reply | Query state, relationship eligibility and latest actual message author |
| Unread notification count | Owned notifications without read timestamp |
| Historical query condition | Relationship and task eligibility |
| OTP expiration | Challenge expiration timestamp |
| Session expiration | Session expiration timestamp |

Derived information shall remain subject to authorization and visibility rules.

# 11. Identity Architecture Review

Permanent identities and live accounts shall remain separate.

The permanent identity shall preserve the minimum information necessary to maintain historical references.

The live account shall contain current employee or applicant information.

Employee deletion shall:

- Remove the live account.
- Prevent future authentication.
- Remove live authentication dependencies.
- Preserve required permanent identity references.
- Record permanent deletion.
- Preserve approved historical accountability.

A deleted permanent identity shall never become an active account again through ordinary registration.

A person registering after previous permanent deletion shall receive a new identity and complete the approved registration process.

# 12. Role Architecture Review

The approved employee roles are:

- ADMIN.
- HEAD.
- HOD.
- MEMBER.

HEAD represents the protected HOD (Head) role.

Roles shall be implemented through a fixed native enum and centralized backend authorization policies.

No dynamic role creation functionality shall be introduced.

No separate role-permission administration tables shall be introduced.

Protected Admin and Head accounts shall remain subject to approved system-account restrictions.

Database roles used by infrastructure shall remain separate from application employee roles.

# 13. Account Lifecycle Review

The approved account lifecycle values are:

- PENDING.
- REJECTED.
- ACTIVE.

Permanent deletion shall not be represented as an ordinary live account status.

Deleted accounts shall be removed from the live accounts table while required permanent identity records remain.

Pending and rejected applicants shall not possess active employee permissions.

Approval shall activate the existing eligible applicant identity.

# 14. Authentication Architecture Review

Authentication shall support:

- Local email and password authentication.
- Google authentication.
- Server-side authenticated sessions.
- Restricted applicant sessions.
- Employee sessions.
- Session expiration.
- Session revocation.
- Recent reauthentication where required.
- Secure password recovery.
- Secure email verification.

The software shall not introduce application-issued JWT access and refresh token persistence as an alternative authentication architecture.

Google identity tokens shall be verified through the approved Google authentication workflow.

Google provider identity shall remain independent of the application's current email address.

# 15. Password Persistence Review

Password persistence shall follow the approved security policy:

- Minimum password length: 15 characters.
- Maximum password length: 128 characters.
- No mandatory character composition rules.
- No plaintext password storage.
- Argon2id password hashing.
- Unique salts.
- Approved common and compromised password checking.
- No silent password truncation.
- No unintended password transformation.
- No forced periodic password changes without an applicable security reason.

Password hashing parameters and operational resource limits shall be finalized through security implementation and benchmarking.

Password changes and recovery shall revoke affected account sessions.

# 16. Session Persistence Review

The sessions table shall support:

- Unique protected token representation.
- Account association.
- Authentication method.
- Session scope.
- Session creation time.
- Last activity time.
- Expiration time.
- Revocation time.
- Recent reauthentication time.

Raw reusable session tokens shall not be stored in the database.

Employee deletion shall remove live sessions.

Registration approval shall revoke restricted applicant sessions and require fresh authentication.

Password changes, password recovery and completed email changes shall revoke affected account sessions.

# 17. OTP Architecture Review

The OTP system shall support:

| Requirement | Approved Value |
|---|---|
| OTP length | 6 digits |
| Challenge validity | 5 minutes |
| Minimum resend interval | 60 seconds |
| Maximum failed attempts | 5 per challenge |
| Active challenge uniqueness | One per secure operation scope and purpose |
| OTP persistence | Protected digest |
| Successful consumption | Atomic |
| Failed attempt persistence | Separately committed where required |

OTP challenges shall be bound to their intended operation.

Pre-registration OTP verification shall support identity-independent secure operation scopes.

Expired, consumed, invalidated, superseded or exhausted OTP challenges shall not authorize operations.

OTP verification proof handling and security-specific cryptographic parameters shall be finalized before implementation.

# 18. Email Change Architecture Review

Email changes shall use a staged verification process.

Approved requirements:

- Pending email change request validity: 24 hours.
- One effective pending request per affected account.
- Existing email remains authoritative until successful completion.
- Initiating employee must satisfy recent reauthentication requirements.
- Affected employee verifies the proposed new email.
- Manager initiation does not automatically issue an OTP.
- Affected employee subsequently requests the OTP.
- Self-initiated email changes may issue the OTP within the authorized initiation transaction.
- OTP resend shall not extend the email change request lifetime.
- Final email uniqueness shall be checked at commit.
- Affected account sessions shall be revoked after successful completion.
- Previous and new email security alerts shall follow approved notification requirements.

The database shall preserve the employee identity throughout the email change process.

# 19. Registration Architecture Review

The registration_requests table shall preserve each registration attempt.

Approved lifecycle:

- PENDING.
- APPROVED.
- REJECTED.

A rejected applicant may submit another eligible registration attempt using the existing live applicant identity.

Each new attempt shall receive:

- New internal request identifier.
- New readable Request ID.
- New creation timestamp.
- Independent request snapshot.
- Independent review outcome.

Previous rejected requests shall remain unchanged.

Admin and Head may independently review pending registration requests.

The first valid committed review decision shall remain authoritative.

Approval and account activation shall occur atomically.

# 20. Task Architecture Review

The tasks table shall remain the authoritative source of current task state.

The approved task input fields are:

| User-Facing Field | Database Representation |
|---|---|
| Title | title |
| For | company_name |
| Date | task_date |
| Description | description |
| Assign To | current_assignee_id |
| Priority | priority |

Approved field limits:

| Field | Limit |
|---|---:|
| Title | 200 characters |
| For | 150 characters |
| Description | 5,000 characters |

The For field shall follow the approved company-name normalization policy.

The Task Date shall remain a calendar date and shall not be interpreted as a deadline.

Task generation shall take effect immediately after successful commit.

# 21. Task Identifier Review

Every task shall have:

- Internal UUIDv7 identifier.
- Independent readable Task ID.

Readable identifier example:

TASK-000001

Registration identifier example:

REQ-000001

Requirements:

- Identifiers shall remain immutable.
- Task and registration sequences shall remain independent.
- Numeric values shall support BIGINT capacity.
- Minimum six-digit formatting shall be applied.
- Identifiers exceeding six digits shall not be truncated.
- Sequence gaps shall be permitted.
- Sequence values shall not be deliberately reused.

Disaster recovery shall require independent high-water protection to prevent reuse of identifiers issued after the restored recovery point.

# 22. Task Status Review

The approved task statuses are:

- ASSIGNED.
- IN_PROGRESS.
- UNDER_REVIEW.
- REOPENED.
- COMPLETED.

The following shall not become task statuses:

- Unassigned.
- Overdue.
- Cancelled.
- On Hold.
- Draft.
- Deleted.

Unassigned shall remain a condition represented by the absence of a current assignee.

Permanent deletion shall remove the task and approved dependent business records.

# 23. Task Priority Review

Approved task priorities:

- NORMAL.
- URGENT.

NORMAL shall be the default when priority is omitted during task generation.

Explicit invalid or null priority values shall not silently become NORMAL.

No additional priority levels shall be introduced.

# 24. Task Assignment Review

The approved ordinary assignment hierarchy is:

| Assigning Role | Eligible Assignee Roles |
|---|---|
| Admin | Head, HOD, Member |
| Head | Member |
| HOD | Member |
| Member | None |

Additional requirements:

- Assignee must be an eligible active employee.
- Self-assignment is prohibited.
- Exactly one employee may be assigned.
- No arbitrary workload limit shall be introduced.
- Eligibility shall be revalidated within the transaction.
- Employee deletion transfer shall follow its separately approved exception rules.

# 25. Assignment Relationship Review

The assignment_relationships table shall preserve relationship boundaries.

An assigned task shall have exactly one active assignment relationship.

An unassigned task shall have no active assignment relationship.

The active relationship shall match the current task assigner and assignee.

A historical relationship shall never become active again.

Relationship closure and creation shall occur when required by:

- Ordinary reassignment.
- Employee deletion transfer.
- Employee deletion unassignment.
- Unassigned task recovery.
- Current assigner transfer.
- Completed assignee deletion.

A Completed task may retain its final active assignment relationship while its assignee remains current.

Completed status shall independently prevent new private communication.

# 26. Task Reassignment History Review

The task_reassignment_history table shall preserve approved employee replacement events.

Permitted history sources:

- ORDINARY_REASSIGNMENT.
- EMPLOYEE_DELETION_TRANSFER.

The history shall preserve:

- Task identity.
- Previous employee identity.
- Replacement employee identity.
- Performing employee identity.
- Previous task status.
- Reassignment source.
- Creation timestamp.

The following shall not create ordinary reassignment history records:

- Unassigned task recovery.
- Current assigner transfer.
- Ordinary task modification.
- Employee deletion without replacement.

These operations shall remain represented through their approved relationship and accountability records.

# 27. Completion Verification Review

The completion_submissions table shall preserve completion submission history.

Approved submission statuses:

- PENDING.
- ACCEPTED.
- REJECTED.
- SUPERSEDED.

Requirements:

- Under Review task: exactly one pending submission.
- Completed task: exactly one accepted submission.
- Other task statuses: no pending or accepted submission.
- Completion remarks are mandatory.
- Rejection instructions are mandatory.
- Previous rejected and superseded submissions remain historical.
- Accepted submission identifies the completing employee.
- Accepted submission review timestamp identifies completion time.

Current assigner transfer shall preserve valid pending completion submissions.

Employee deletion transfer may supersede a pending submission under the approved exceptional workflow.

Employee deletion without transfer shall preserve the pending submission and Under Review state.

# 28. Private Query Architecture Review

Private queries shall remain associated with an immutable assignment relationship.

The task_queries table shall preserve:

- Task reference.
- Assignment relationship reference.
- Sequential query number.
- Original query creator.
- Original query message.
- Query status.
- Latest actual message information.
- Latest resolution information.
- Latest reopening information.
- Version and timestamps.

Approved query statuses:

- OPEN.
- RESOLVED.

Historical and read-only conditions shall be derived from business eligibility rather than represented as additional query statuses.

# 29. Query Reply Architecture Review

The query_replies table shall preserve:

- Query reference.
- Original participant author.
- Sequential reply number.
- Reply message.
- Creation timestamp.

Individual replies shall remain immutable.

Reply numbering shall be allocated under the parent query lock.

The composite uniqueness constraint shall cover query_id and reply_number.

No independent reply counter shall be introduced without a separately justified design change.

# 30. Private Communication Authorization Review

Private communication shall be restricted to the original relationship participants.

Both participants must satisfy applicable account and task visibility requirements.

The software shall prevent:

- Admin monitoring access to unrelated private queries.
- Head inheritance of historical private conversations.
- New assignee access to previous employee conversations.
- Historical relationship reactivation.
- Private query existence leakage.
- Unauthorized reply creation.
- Unauthorized query resolution.
- Unauthorized query reopening.

Task reassignment and current assigner transfer shall preserve historical conversations without transferring private communication authority.

# 31. Notification Architecture Review

The notification system shall use:

- notifications.
- notification_effect_tasks.
- notification_event_receipts.

Notifications shall be employee-owned.

Approved notification categories:

1. Task Management.
2. Completion Verification.
3. Private Queries.
4. Registration.
5. Employee Management.
6. Account Security.

Required notification records shall be inserted before the originating transaction commits.

Notifications shall become visible only after successful commit.

Polling shall retrieve notifications and shall not generate business events.

# 32. Notification Deduplication Review

The notification_event_receipts table shall enforce the exact business deduplication key:

- business_event_id.
- recipient_identity_id.
- event_type.

This uniqueness shall remain independent of the notification record lifecycle.

Deleting a notification shall not remove its required deduplication receipt.

No additional channel or destination field shall be included in this deduplication key.

Different legitimate business events shall remain capable of producing independent notifications.

# 33. Notification Destination Review

Notification destinations shall use approved typed references.

The implementation shall validate:

- Destination type.
- Required destination reference.
- Permitted optional references.
- Event-specific destination combination.
- Recipient ownership.
- Current destination authorization.
- Safe behavior after destination deletion.
- Safe behavior after authorization loss.

Private query notifications shall not contain actual private query or reply content.

Bulk notification counts shall not expose inaccessible task information.

The complete event-to-destination mapping shall be reconciled against the approved notification specification before implementation.

# 34. Email Outbox Architecture Review

Email delivery shall remain asynchronous.

The email_outbox table shall preserve:

- Business event identity.
- Recipient information.
- Event type.
- Destination email.
- Destination fingerprint.
- Approved payload.
- Protected sensitive payload where required.
- Processing status.
- Attempt count.
- Scheduling information.
- Lease information.
- Fencing token.
- Provider acceptance information.
- Terminal outcome information.

Required outbox events shall commit atomically with the originating business operation.

External email delivery shall occur after commit.

# 35. Email Outbox Deduplication Review

The exact outbox uniqueness key shall be:

- business_event_id.
- event_type.
- destination_fingerprint.

The destination fingerprint shall follow the approved protected canonicalization policy.

No separate channel field shall be introduced into this uniqueness key.

Provider-level idempotency shall be used where supported.

Exactly-once external email delivery shall not be guaranteed.

# 36. Email Delivery Attempt Review

The email_delivery_attempts table shall use:

- outbox_id as the foreign key to email_outbox.
- attempt_number as the sequential attempt identifier.

The unique constraint shall cover:

- outbox_id.
- attempt_number.

The approved attempt statuses are:

- STARTED.
- ACCEPTED.
- FAILED.
- CANCELLED.
- OUTCOME_UNKNOWN.

The OUTCOME_UNKNOWN state shall preserve uncertainty when provider acceptance cannot be established.

Provider acceptance shall not be interpreted as confirmed inbox delivery.

# 37. Email Worker Configuration Review

| Configuration | Approved Value |
|---|---|
| Worker polling interval | 1 second |
| Claim batch size | 20 |
| Concurrent processing | 5 per worker replica |
| Maximum delivery attempts | 5 including initial attempt |
| Lease duration | 60 seconds |
| Lease renewal interval | 20 seconds |
| External email request timeout | 10 seconds |
| Claim mechanism | FOR UPDATE SKIP LOCKED |
| Stale worker protection | Fencing token |

Approved base retry delays:

| Retry | Delay |
|---|---:|
| First retry | 5 seconds |
| Second retry | 15 seconds |
| Third retry | 45 seconds |
| Fourth retry | 120 seconds |

Controlled jitter shall be applied according to the transaction and worker design.

No sixth delivery attempt shall be initiated.

# 38. OTP Email Delivery Protection

Before initiating an OTP email delivery, the worker shall revalidate applicable challenge and request eligibility.

The worker shall prevent delivery when it detects that the challenge is:

- Expired.
- Consumed.
- Superseded.
- Invalidated.
- Attempts exhausted.
- Associated with an invalid email change request.

The worker cannot guarantee cancellation of an external request already in flight.

An OTP invalidated during an in-flight delivery shall remain unusable even if the email subsequently arrives.

# 39. Synchronization Architecture Review

The synchronization_revisions table shall maintain one revision per live account and approved domain.

Approved domains:

- TASKS.
- WORKLOAD.
- COMPLETIONS.
- EMPLOYEES.
- REGISTRATIONS.
- PRIVATE_QUERIES.
- AUTHORIZATION.
- PROFILE.
- NOTIFICATIONS.

The composite primary key shall cover:

- account_id.
- domain.

Revisions shall use BIGINT.

Required revision increments shall occur atomically within the originating business transaction.

Private communication changes shall not expose unauthorized global activity signals.

# 40. Polling Architecture Review

Approved foreground polling intervals:

| Function | Interval |
|---|---:|
| Notification retrieval | 3 seconds |
| Synchronization revision retrieval | 5 seconds |

At 100 active foreground tabs, the theoretical combined polling rate is approximately 53.33 requests per second.

This estimate excludes:

- Business operations.
- Retries.
- Multiple tabs per employee.
- Reconnection activity.
- Worker activity.

Actual database and application capacity shall be established through representative performance testing.

# 41. Idempotency Architecture Review

The idempotency_records table shall enforce operation-level duplicate prevention.

The exact uniqueness scope shall include:

- scope_type.
- scope_fingerprint.
- operation.
- idempotency_key.

Requirements:

- Retention: 24 hours.
- Canonical request fingerprinting.
- Safe result persistence.
- Concurrent identical request handling.
- Different payload conflict detection.
- Current authorization verification during replay.
- Atomic persistence with successful business operations.
- No plaintext sensitive credentials.
- No duplicate notification generation.
- No duplicate revision increments.

An uncertain transaction outcome shall be reconciled using the original idempotency key.

Blind automatic replay beyond the retention window shall be prohibited.

# 42. Rate Limiting Architecture Review

The rate_limit_counters table shall support shared rate limiting across application replicas.

Approved scope types:

- IP.
- ACCOUNT.
- EMAIL.
- SECURE_OPERATION.
- GLOBAL.

Rate-limit increments shall be atomic.

Technical rate-limit enforcement shall remain independent of frontend controls.

Exact operation thresholds, fingerprinting details, retention and blocking behavior shall follow the reconciled security specification.

# 43. Employee Deletion Architecture Review

Employee deletion shall remain a permanent business operation.

The workflow shall support:

- Authorized deletion.
- Task transfer where permitted.
- Task unassignment where required.
- Automatic current assigner transfer.
- Session and credential removal.
- Historical identity preservation.
- Completed task visibility restrictions.
- Required notification generation.
- Required synchronization updates.
- Minimal deletion accountability.
- Local reconciliation tracking.

All required local business changes shall occur in one database transaction.

External reconciliation durability shall be handled through a separately designed recovery-safe mechanism.

# 44. Completed Task Visibility Review

A Completed task whose completing employee has been permanently deleted shall remain preserved internally but hidden from every employee role.

The authoritative completing employee shall be determined from the accepted completion submission.

The restriction shall apply to:

- Direct task retrieval.
- Task Log.
- Search.
- Dashboard.
- Employee workload.
- Completion statistics.
- Notification destinations.
- Other authorized operational retrieval.

A null current assignee shall not bypass this restriction.

No ordinary employee-facing historical recovery interface shall be introduced.

# 45. Current Assigner Transfer Review

When required by approved employee deletion or role modification workflows, unfinished task management responsibilities shall transfer to Head.

The operation shall:

- Preserve task identity.
- Preserve original creator.
- Preserve task status.
- Preserve current assignee where applicable.
- Preserve valid pending completion submissions.
- Close previous assignment relationship where applicable.
- Create the required new relationship where applicable.
- Prevent inheritance of previous private communication.
- Avoid creating ordinary employee reassignment history.

Completed tasks shall retain their historical current assigner information.

Previously transferred tasks shall not automatically return after employee promotion.

# 46. Task Deletion Architecture Review

Permanent task deletion shall be permitted only through approved business authorization.

The current assigner may delete eligible tasks in:

- ASSIGNED.
- IN_PROGRESS.
- REOPENED.

Ordinary deletion of Under Review and Completed tasks shall be prohibited.

Task deletion shall remove approved dependent business records, including:

- Assignment relationships.
- Reassignment history.
- Completion submissions.
- Private queries.
- Query replies.
- Applicable notification effect references.

Existing notifications shall follow safe destination invalidation requirements.

The task_deletion_records table shall retain only approved minimal accountability information.

# 47. Deletion Accountability Review

Employee deletion accountability shall preserve:

- Deleted permanent identity.
- Employee name snapshot.
- Employee role snapshot.
- Performing employee identity.
- Approved task transfer counts.
- Approved unassignment counts.
- Approved assigner transfer counts.
- Deletion timestamp.

Task deletion accountability shall preserve:

- Deleted internal task identifier.
- Deleted readable Task ID.
- Task title snapshot.
- Current assigner identity.
- Current assignee identity where applicable.
- Task status.
- Performing employee identity.
- Deletion timestamp.

Deletion accountability shall not become a mechanism for restoring deleted business records.

# 48. Deletion Reconciliation Review

The deletion_reconciliation_records table shall track local reconciliation requirements.

Mandatory constraints:

- Unique business_event_id.
- Unique employee_deletion_id where applicable.
- Unique task_deletion_id where applicable.
- Exactly one deletion reference matching deletion_type.

Approved reconciliation statuses:

- PENDING.
- PERSISTED.
- FAILED.

A local reconciliation record alone shall not establish independent durability.

External reference uniqueness shall not be assumed without a separately justified provider contract.

# 49. Independent Recovery Durability Requirement

The selected infrastructure shall provide independently durable evidence sufficient to reconcile deletions after database restoration.

The mechanism shall address:

- Recovery points preceding employee deletion.
- Recovery points preceding task deletion.
- Failure after local commit but before external persistence.
- Failure after external persistence but before local commit.
- Duplicate reconciliation operations.
- Unknown external persistence outcomes.
- Backup restoration during unresolved reconciliation.
- Verification of external evidence before reopening.

The implementation shall explicitly define the durability and acknowledgement boundary.

If successful deletion must be guaranteed against restoration, the selected mechanism must protect acknowledged deletions even when the primary database and its most recent local reconciliation records are lost.

The final mechanism remains an infrastructure and recovery implementation dependency.

No atomic transaction across PostgreSQL and an independent external system shall be assumed.

# 50. Database Constraint Review

The database shall use:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Composite unique constraints.
- NOT NULL constraints.
- CHECK constraints.
- Partial unique indexes.
- Native enum constraints.
- Approved immutable record triggers.
- Approved deferred constraint triggers.

Constraints shall protect database integrity.

Business authorization shall remain enforced through centralized backend policies and authorized repository queries.

# 51. Mandatory Uniqueness Review

| Table | Required Uniqueness |
|---|---|
| accounts | normalized_email |
| password_credentials | account_id |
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
| synchronization_revisions | account_id + domain |
| idempotency_records | scope_type + scope_fingerprint + operation + idempotency_key |
| rate_limit_counters | scope_type + scope_fingerprint + operation + window_started_at |
| employee_deletion_records | deleted_identity_id |
| task_deletion_records | deleted_task_uuid |
| task_deletion_records | deleted_task_id |
| deletion_reconciliation_records | business_event_id |
| deletion_reconciliation_records | employee_deletion_id |
| deletion_reconciliation_records | task_deletion_id |

Primary key uniqueness and approved partial uniqueness requirements shall additionally apply.

This summary shall be reconciled with the complete physical constraint manifest.

# 52. Partial Unique Index Review

Partial unique indexes shall enforce applicable conditional uniqueness requirements, including:

- One active assignment relationship per task.
- One pending completion submission per task.
- One accepted completion submission per task.
- One pending registration request per applicant identity.
- One approved registration request per applicant identity.
- One active OTP challenge per operation scope and purpose.
- One pending email change request per affected identity.

Expired records shall be transitioned or otherwise handled according to the approved lifecycle before inserting conflicting active records.

Time-dependent predicates using the current time shall not be used as a substitute for explicit lifecycle management.

Partial uniqueness shall enforce maximum permitted records.

Required record existence shall be enforced separately.

# 53. Trigger Architecture Review

Database triggers shall remain limited to justified integrity requirements.

Approved trigger responsibility groups:

1. Immutable record protection.
2. Permanent identity protection.
3. Deferred task assignment consistency.
4. Deferred task completion consistency.

Triggers shall not:

- Send external emails.
- Perform network requests.
- Replace application authorization.
- Implement complete business workflows.
- Generate undocumented business events.
- Introduce hidden external side effects.

Trigger definitions shall be version-controlled through SQL migrations.

# 54. Referential Integrity Review

Foreign keys shall preserve relationships between:

- Permanent identities and live accounts.
- Accounts and authentication records.
- Registration requests and permanent identities.
- Tasks and permanent identities.
- Tasks and assignment relationships.
- Completion submissions and relationships.
- Queries and relationships.
- Replies and queries.
- Notifications and live recipients.
- Notifications and applicable destinations.
- Outbox events and delivery attempts.
- Deletion records and reconciliation records.

Cross-table invariants shall not be incorrectly implemented as ordinary CHECK constraints.

Composite foreign keys, transactional validation and approved deferred triggers shall be used where appropriate.

# 55. Cascade Deletion Review

Approved cascade behavior shall remove dependent live records when their authoritative parent is permanently deleted.

Live account deletion shall remove applicable:

- Password credentials.
- Google identity mappings.
- Sessions.
- Owned notifications.
- Synchronization revisions.

Task deletion shall remove applicable:

- Assignment relationships.
- Reassignment history.
- Completion submissions.
- Queries.
- Query replies.
- Notification effect references.

Permanent identity references shall remain protected.

Notification destination invalidation shall preserve safe informational behavior.

The executable migration review shall verify that cascade paths do not remove records required for historical accountability.

# 56. Indexing Architecture Review

Approved indexing mechanisms:

- B-tree indexes.
- Composite indexes.
- Unique indexes.
- Partial indexes.
- Selective GIN indexes.
- pg_trgm-supported search indexes.

Index design shall support:

- Authentication lookups.
- Session validation.
- Registration retrieval.
- Task Log retrieval.
- Personal task retrieval.
- Managed by Me retrieval.
- Employee workload aggregation.
- Completion verification.
- Private query retrieval.
- Notification retrieval.
- Email outbox processing.
- Idempotency lookup.
- Rate-limit lookup.
- Retention cleanup.

Additional indexes shall require measured justification.

# 57. Search Architecture Review

Search shall use PostgreSQL-supported query mechanisms.

Approved initial behavior:

- Search input length: 1–200 characters.
- Frontend debounce: 300 milliseconds.
- Parameterized queries.
- Approved searchable fields only.
- Authorized result filtering.
- Deterministic result ordering.
- Selective pg_trgm indexing.

Search shall not expose:

- Unauthorized tasks.
- Hidden Completed tasks.
- Private query content to unrelated employees.
- Protected notification destination information.
- Deleted employee authentication information.

Search authorization shall be applied before returning results or aggregate counts.

# 58. Pagination Review

| Module | Default Page Size | Maximum Page Size |
|---|---:|---:|
| Task Log | 25 | 100 |
| My Tasks | 25 | 100 |
| Employee Management | 25 | 100 |
| Request Log | 25 | 100 |
| Notifications | 25 | 100 |
| Private queries | 20 | 50 |
| Completion history | 20 | 50 |
| Query replies | 50 | 100 |
| Assignment candidates | 25 | 50 |
| Recent tasks | 5 | 5 |
| Notification bell | 5 | 5 |

Offset pagination shall support applicable administrative and task listing interfaces.

Cursor pagination shall support applicable chronological and frequently changing collections.

All pagination shall use deterministic ordering and unique tie-breakers.

Cursor values shall not bypass authorization or filter validation.

# 59. Dashboard and Workload Review

Dashboard and workload information shall be calculated through authorized live database aggregation.

No separate dashboard summary table shall be introduced.

No persistent employee workload counter shall be introduced.

Aggregations shall:

- Apply role-based visibility.
- Exclude hidden Completed tasks.
- Respect current assignment state.
- Distinguish task counts from completion submission counts.
- Respect approved filters.
- Prevent unauthorized information leakage.

Consistent multi-query results may use REPEATABLE READ where appropriate.

# 60. Transaction Isolation Review

| Isolation Level | Intended Use |
|---|---|
| READ COMMITTED | Default transactional operations |
| REPEATABLE READ | Consistent multi-query snapshots |
| SERIALIZABLE | Selectively justified concurrency-sensitive operations |

Isolation level selection shall remain explicit where stronger guarantees are required.

Stronger isolation shall not replace correct locking, constraints or transaction boundaries.

# 61. Concurrency Control Review

The database shall use hybrid concurrency control.

## Optimistic Concurrency

Version-based conditional updates shall protect applicable mutable records against stale modifications.

## Pessimistic Concurrency

Explicit row locks shall protect critical workflows involving:

- Account eligibility.
- Employee deletion.
- Role modification.
- Task assignment.
- Task reassignment.
- Completion verification.
- Query numbering.
- Reply numbering.
- OTP consumption.
- Email change completion.
- Registration decisions.
- Idempotency ownership.

Conflicting operations shall produce controlled business or concurrency errors.

# 62. Lock Ordering Review

All critical workflows shall follow a deterministic global locking protocol.

The protocol shall include:

- Consistent ordering across record categories.
- Ascending primary key ordering within a record category.
- Shared account-locking rules for eligibility-sensitive operations.
- Consistent task and dependent record locking.
- Revalidation after lock acquisition.
- Controlled restart when discovered lock requirements change.

A workflow shall not acquire locks in an order that contradicts the global protocol.

The exact lock acquisition matrix shall be included in the implementation manifest.

# 63. Transaction Ownership Review

The centralized workflow coordinator shall own the transaction boundary.

Repositories shall receive explicit Prisma transaction context.

Repositories shall not silently fall back to the global Prisma client when an active transaction is required.

Controllers shall not independently coordinate multi-repository database transactions.

External network operations shall not execute inside business transactions.

# 64. Transaction Configuration Review

| Configuration | Approved Value |
|---|---|
| Standard transaction timeout | 5 seconds |
| Complex transaction timeout | 30 seconds |
| Maximum total attempts | 3 |
| Retry strategy | Controlled backoff and jitter |
| Default isolation | READ COMMITTED |

Complex transactions shall be limited to justified workflows.

Transaction retries shall apply only to approved transient failures where rollback is established.

Unknown commit outcomes shall follow idempotency reconciliation rather than ordinary automatic retry.

# 65. Atomic Business Persistence Review

A successful business transaction shall include all required applicable records:

- Business entity changes.
- Relationship changes.
- Historical accountability records.
- In-app notifications.
- Notification event receipts.
- Email outbox events.
- Synchronization revision increments.
- Idempotency result persistence.
- Local deletion reconciliation records.

Failure to persist a required record shall roll back the originating local business operation.

Postcommit retrieval or external delivery failure shall not reverse a successfully committed business transaction.

Failed OTP verification attempts and applicable rate-limit effects shall follow their separately committed security persistence rules.

# 66. Database Error Handling Review

Database errors shall be mapped centrally into controlled application errors.

Error categories shall distinguish:

- Unique constraint conflicts.
- Foreign key violations.
- Invalid database states.
- Stale version conflicts.
- Lock timeouts.
- Transaction timeouts.
- Deadlocks.
- Serialization failures.
- Database connectivity failures.
- Unknown transaction outcomes.

Raw SQL errors, database credentials, internal schema details and sensitive query parameters shall not be exposed to ordinary API consumers.

Final HTTP status and application error-code mappings shall be defined during API design.

# 67. Database Security Review

Database security shall follow defense-in-depth principles.

Required controls:

- Least-privilege database access.
- Separate runtime and migration credentials.
- Restricted worker permissions.
- Restricted monitoring permissions.
- Secure connection configuration.
- Parameterized database queries.
- Protected credential persistence.
- Protected OTP persistence.
- Protected session persistence.
- Encryption of sensitive outbox payloads.
- Secure backup storage.
- Restricted production database access.
- Controlled administrative operations.
- Sensitive information exclusion from logs.

Database runtime credentials shall not possess unrestricted schema modification privileges.

# 68. Database Privilege Review

The implementation shall establish separate access responsibilities for:

- API runtime.
- Email worker.
- Migration execution.
- Monitoring.
- Backup and recovery.
- Authorized database administration.

The exact privilege matrix shall define:

- Schema usage.
- Table-level permissions.
- Sequence permissions.
- Function execution permissions.
- Monitoring permissions.
- Migration permissions.
- Prohibited operations.

Runtime access shall not permit unauthorized schema changes, trigger disabling or sequence resets.

Application employee permissions shall remain separate from PostgreSQL infrastructure roles.

# 69. Sensitive Information Review

Sensitive information requiring protection includes:

- Password credentials.
- Session token material.
- OTP material.
- Email verification information.
- Private query content.
- Completion remarks.
- Rejection instructions.
- Personal employee information.
- Protected outbox payloads.
- Idempotency request fingerprints.
- Rate-limit scope fingerprints.

The database shall retain only information necessary for approved business and security purposes.

Sensitive values shall not be copied into general-purpose logs or unnecessary technical records.

# 70. Data Retention Review

The database shall distinguish:

## Business History

- Registration attempts.
- Assignment relationships.
- Reassignment history.
- Completion history.
- Private communication history.
- Required permanent identities.
- Minimal deletion accountability.

## Temporary Technical Data

- Sessions.
- OTP challenges.
- Email change requests.
- Idempotency records.
- Rate-limit counters.
- Email outbox processing records.
- Delivery attempts.
- Protected email payloads.

## Recovery Data

- Backups.
- Recovery logs.
- Independent deletion evidence.
- Independent identifier high-water evidence.

Cleanup operations shall follow the exact approved retention schedule.

Where retention durations are not established in the available design baseline, they shall be reconciled before implementing cleanup jobs.

# 71. Migration Strategy Review

Database changes shall be implemented through version-controlled migrations.

Requirements:

- Prisma schema maintained in source control.
- SQL migration files maintained in source control.
- Custom PostgreSQL objects maintained explicitly.
- Migration history preserved.
- Applied migration files not silently modified.
- Schema drift detected.
- Fresh installation supported.
- Supported upgrade paths tested.
- Production migration execution controlled.
- Destructive changes separately reviewed.
- Recovery procedures documented.

Production schema changes shall not be performed through uncontrolled development reset commands.

# 72. Seeding Strategy Review

The database shall support separate seed categories.

## System Provisioning

- Protected Admin account.
- Protected Head account.
- Required supporting permanent identities.
- Required synchronization initialization.
- Secure credential establishment.

## Development Seed

- Synthetic employees.
- Synthetic tasks.
- Representative workflows.

## Test Seed

- Deterministic isolated test fixtures.
- Invalid-state testing fixtures where appropriate.

## Performance Seed

- Large synthetic dataset.
- Representative business history.
- Representative technical records.

Development and performance data shall not be inserted into production through ordinary seed execution.

System provisioning shall be safely repeatable without replacing existing protected identities or credentials.

# 73. Prisma Implementation Review

Prisma shall provide typed database access for application repositories.

The implementation shall preserve:

- Explicit physical table mappings.
- Explicit physical column mappings.
- Approved native PostgreSQL data types.
- Approved relation mappings.
- Approved enum mappings.
- Approved nullability.
- Approved defaults.
- Approved composite keys.
- Approved unique constraints.

PostgreSQL-specific objects not fully represented in Prisma shall be implemented through version-controlled custom SQL.

Prisma schema generation shall not remove required custom database objects.

# 74. BIGINT Serialization Review

JavaScript number conversion shall not be used where it can lose BIGINT precision.

Approved BIGINT API values shall be serialized as decimal strings.

Applicable values include:

- Synchronization revisions.
- Large version counters where specified.
- Other approved BIGINT values exposed through APIs.

Readable Task IDs and Request IDs shall remain formatted strings.

Exact API field definitions shall be established during Stage 14.

# 75. Date and Time Review

The database shall distinguish:

## Calendar Date

- Stored using PostgreSQL DATE.
- Used for Task Date.
- Not subject to timezone conversion.

## Event Timestamp

- Stored using TIMESTAMPTZ(3).
- Represents an absolute instant.
- Processed consistently across environments.
- Displayed using the approved application timezone.

Approved application timezone:

Asia/Kolkata.

Approved user-facing date format:

DD/MM/YYYY.

API date and timestamp serialization shall be finalized during API design.

# 76. Database Capacity Review

| Capacity Requirement | Target |
|---|---:|
| Initial operational users | 40–50 |
| Future registered accounts | 500 |
| Normal concurrent users | 50 |
| Peak concurrent users | 100 |
| Stress testing users | 200 |
| Performance fixture tasks | 100,000 |
| Performance fixture private queries | 100,000 |

The stress testing target shall not be interpreted as a guaranteed production capacity.

Database sizing shall be determined through measured workload, infrastructure selection and performance testing.

# 77. Connection Management Review

The initial database connection planning budget shall remain 45 connections.

| Allocation | Connections |
|---|---:|
| Two API replicas × 10 | 20 |
| Two worker replicas × 5 | 10 |
| Administration and migrations | 5 |
| Reserve | 10 |
| Total planning budget | 45 |

This is an initial planning allocation rather than a measured provider capacity requirement.

Additional provider-managed connections, replication requirements and infrastructure overhead shall be considered separately.

Connection settings shall be validated through representative load testing.

# 78. Performance Requirements Review

| Requirement | Target |
|---|---|
| Standard API response time | p95 ≤ 500 ms |
| Dashboard API response time | p95 ≤ 1 second |
| Initial page loading | ≤ 3 seconds |
| Navigation | ≤ 1 second |
| Task generation | ≤ 2 seconds |
| Search response | ≤ 1 second |
| Workload retrieval | ≤ 1 second |
| In-app notification availability | ≤ 5 seconds under normal conditions |
| Unexpected server error rate | Below 0.1% |

These are approved application-level targets.

Database query budgets shall support these targets but shall not be treated as independently guaranteed service levels.

# 79. Monitoring Review

Database monitoring shall cover:

- Database availability.
- Active connections.
- Connection pool saturation.
- Query execution latency.
- Lock wait duration.
- Deadlocks.
- Transaction rollback rate.
- CPU utilization.
- Memory utilization.
- Storage utilization.
- WAL generation.
- Autovacuum behavior.
- Table and index growth.
- Email outbox backlog.
- Failed delivery events.
- Backup status.
- Recovery reconciliation status.

pg_stat_statements and representative execution plan analysis shall support database optimization.

Monitoring shall avoid unnecessary sensitive information collection.

# 80. Backup Architecture Review

Approved backup requirements:

- Daily database backups.
- Continuous recovery logs or supported point-in-time recovery.
- Thirty-day backup retention.
- Encrypted backup storage.
- Restricted backup access.
- Isolated restoration environment.
- Monthly restoration exercises.
- Recovery reconciliation before application reopening.

The selected infrastructure provider shall demonstrate support for these requirements.

Backup creation alone shall not establish successful recovery capability.

# 81. Recovery Objectives Review

| Requirement | Target |
|---|---|
| Monthly availability | 99.95% |
| Recovery Point Objective | Maximum 1 hour |
| Recovery Time Objective | Maximum 4 hours |
| Backup retention | 30 days |
| Restoration testing | Monthly |

Availability, RPO and RTO shall be measured independently.

A successful recovery exercise within four hours shall not independently demonstrate compliance with 99.95% monthly availability.

# 82. Recovery Safety Review

Following database restoration, the software shall remain restricted until:

1. Migration state is verified.
2. Database integrity is verified.
3. Permanently deleted employee identities are reconciled.
4. Permanently deleted tasks are reconciled.
5. Readable identifier high-water values are reconciled.
6. Restored sessions are invalidated.
7. Unsafe restored OTP challenges are invalidated.
8. Pending email change requests are reconciled.
9. Restored email outbox events are reconciled.
10. Authorization state is verified.
11. Protected accounts are verified.
12. Runtime database privileges are verified.
13. Critical acceptance smoke tests pass.
14. Authorized reopening is completed.

Recovery reconciliation shall not restore previously deleted business information to ordinary employee access.

# 83. Readable Identifier Recovery Review

Independent PostgreSQL sequences prevent ordinary transactional identifier reuse.

However, restoring an earlier database recovery point can restore earlier sequence state.

The infrastructure shall therefore preserve independently durable identifier allocation evidence or an equivalent reservation mechanism.

The mechanism shall ensure that previously issued readable identifiers are not reissued after recovery.

The exact implementation remains an infrastructure design dependency.

A local database sequence alone shall not be considered sufficient evidence of disaster-recovery identifier non-reuse.

# 84. Final Database Invariant Registry

The implementation shall enforce and verify the following critical invariants.

| ID | Required Invariant |
|---|---|
| INV-001 | Every live account has a valid permanent identity |
| INV-002 | A deleted permanent identity has no live account |
| INV-003 | Live normalized email addresses are unique |
| INV-004 | Protected account requirements remain satisfied |
| INV-005 | Active accounts have valid employee roles |
| INV-006 | Restricted applicants do not have employee permissions |
| INV-007 | Google provider identities are unique |
| INV-008 | An account has at most one Google identity mapping |
| INV-009 | An applicant has at most one pending registration |
| INV-010 | An applicant has at most one approved registration |
| INV-011 | Original task creator remains immutable |
| INV-012 | Every task has a valid current assigner identity |
| INV-013 | Assigned tasks have exactly one active relationship |
| INV-014 | Unassigned tasks have no active relationship |
| INV-015 | Active relationship participants match current task references |
| INV-016 | Historical relationships cannot reactivate |
| INV-017 | Under Review tasks have exactly one pending submission |
| INV-018 | Completed tasks have exactly one accepted submission |
| INV-019 | Other task statuses have no pending or accepted submission |
| INV-020 | Completion submission references match its task and relationship |
| INV-021 | Query creator matches the original relationship employee |
| INV-022 | Query and reply participants remain authorized original participants |
| INV-023 | Query numbers remain unique within each task |
| INV-024 | Reply numbers remain unique within each query |
| INV-025 | Notifications belong to valid live recipients |
| INV-026 | Notification deduplication survives notification deletion |
| INV-027 | Email outbox event deduplication remains valid |
| INV-028 | Email delivery attempt count does not exceed five |
| INV-029 | Synchronization revisions remain unique per account and domain |
| INV-030 | Idempotency uniqueness remains enforced |
| INV-031 | Required deletion accountability survives business deletion |
| INV-032 | Reconciliation records reference exactly one valid deletion |
| INV-033 | Hidden Completed tasks remain inaccessible to every employee role |
| INV-034 | Required business side effects commit atomically |
| INV-035 | Restored deleted records cannot become operationally accessible |

These invariants include database-enforced, application-enforced and infrastructure-enforced requirements.

The exact enforcement mechanism shall be recorded for each invariant.

# 85. Final Business Module Coverage Review

| Business Module | Database Support | Design Coverage |
|---|---|---|
| Local authentication | Accounts, credentials, sessions | Defined |
| Google authentication | Google identities, accounts, sessions | Defined |
| Registration | Registration requests | Defined |
| Registration reapplication | Identity and request history | Defined |
| Password recovery | OTP, credentials, sessions, outbox | Defined |
| Email change | Email requests, OTP, accounts, sessions | Defined |
| Task generation | Tasks, assignment relationships | Defined |
| Task modification | Tasks and versions | Defined |
| Task reassignment | Relationships and reassignment history | Defined |
| Unassigned task recovery | Tasks and relationships | Defined |
| Completion submission | Completion submissions | Defined |
| Completion verification | Tasks and completion submissions | Defined |
| Private queries | Queries and replies | Defined |
| Employee management | Accounts and business relationships | Defined |
| Role modification | Accounts and assigner transfer | Defined |
| Employee deletion | Deletion records and transactional workflows | Defined |
| Task deletion | Cascades and deletion accountability | Defined |
| Notifications | Notification entities and receipts | Defined |
| Email processing | Outbox and delivery attempts | Defined |
| Dashboard | Authorized live aggregation | Defined |
| Employee workload | Authorized live aggregation | Defined |
| Search and filtering | Authorized indexed queries | Defined |
| Synchronization | Account-domain revisions | Defined |
| Idempotency | Idempotency records | Defined |
| Rate limiting | Rate-limit counters | Defined |
| Recovery reconciliation | Local reconciliation tracking | Infrastructure dependency remains |

Design coverage shall not be interpreted as implemented functionality.

# 86. Authorization Architecture Review

The database access architecture shall enforce authorization through:

- Authenticated account identification.
- Active account validation.
- Centralized role policies.
- Current relationship validation.
- Current task visibility validation.
- Operation-specific authority.
- Authorized repository filtering.
- Transaction-time revalidation.
- Safe response serialization.

Frontend action hiding shall improve usability but shall not be considered a security control.

Direct identifier knowledge shall not grant access.

Database foreign keys shall not be treated as a substitute for business authorization.

# 87. Role-Based Task Visibility Review

| Role | General Task Visibility |
|---|---|
| Admin | All operationally visible tasks, subject to hidden Completed restrictions |
| Head | Personally assigned tasks and authorized Member tasks |
| HOD | Personally assigned tasks and authorized Member tasks |
| Member | Personally assigned tasks |

Additional approved current-assigner access and unassigned-task rules shall apply.

Head's restricted HOD unfinished-task aggregate shall remain available only in approved employee management workflows.

Private communication shall remain subject to independent participant-based authorization.

Monitoring visibility shall not automatically grant modification, reassignment, deletion or completion verification authority.

# 88. Final Data Lifecycle Review

| Entity | Creation | Modification | Removal or Retention |
|---|---|---|---|
| Permanent identity | Account establishment | Approved deletion marker | Required historical preservation |
| Live account | Registration or system provisioning | Authorized profile and lifecycle changes | Permanent employee deletion |
| Registration request | Registration attempt | Single authorized decision | Historical preservation |
| Task | Authorized generation | Approved current assigner and lifecycle operations | Approved permanent deletion |
| Assignment relationship | Assignment boundary | Approved closure | Historical preservation until task deletion |
| Completion submission | Authorized submission | Approved review or supersession | Historical preservation until task deletion |
| Private query | Eligible employee creation | Approved resolution and reopening | Removed through task deletion |
| Query reply | Authorized participant reply | Immutable | Removed through task deletion |
| Notification | Business event | Read state and approved destination handling | Owner deletion or account deletion |
| Email outbox | Required email event | Worker processing lifecycle | Approved retention cleanup |
| Deletion accountability | Permanent deletion | Immutable | Approved historical preservation |

# 89. Mandatory Documentation Corrections

The following corrections shall be applied consistently across the database documents, implementation examples and acceptance tests.

## Correction 1 — Notification Deduplication

Use exactly:

business_event_id + recipient_identity_id + event_type.

Do not add channel or destination fields to this key.

## Correction 2 — Email Outbox Deduplication

Use exactly:

business_event_id + event_type + destination_fingerprint.

Do not introduce an undocumented channel column.

## Correction 3 — Email Delivery Attempt Foreign Key

Use:

outbox_id.

Do not use email_outbox_id as an alternative physical column name.

## Correction 4 — Notification Recipient Column

Use:

recipient_account_id.

Do not use recipient_id as an alternative physical column name.

## Correction 5 — Readable Task ID Mapping

A Prisma property such as readableTaskId shall map to the approved physical column:

task_id.

It shall not create an additional physical readable identifier column.

## Correction 6 — Google Identity Uniqueness

Preserve both:

- Unique account_id.
- Unique provider_issuer + provider_subject.

## Correction 7 — Deletion Reconciliation Uniqueness

Preserve mandatory uniqueness of:

business_event_id.

Do not assume external_reference must be unique without an approved external contract.

## Correction 8 — Unassigned Task Recovery History

Ordinary unassigned task recovery shall not create a task_reassignment_history row.

Current assigner transfer shall not create an ordinary reassignment history row.

## Correction 9 — Manager Email Change OTP Timing

Manager initiation shall create the pending request and required in-app notification.

The affected employee shall subsequently request the OTP.

## Correction 10 — Transactional Notification Timing

Required in-app notifications and email outbox events shall be persisted before business transaction commit.

They become visible or eligible for external processing after successful commit.

## Correction 11 — Connection Planning Terminology

The 45-connection budget includes runtime, administration, migration and reserve allocations.

It shall not be described as 45 runtime connections plus the same administration and reserve allocations again.

## Correction 12 — Reply Numbering

Reply numbers shall be allocated under the parent query lock.

No additional persisted reply counter shall be assumed.

These corrections preserve established decisions and do not introduce new business functionality.

# 90. Database Acceptance Testing Review

The consolidated database acceptance specification defines:

- 24 acceptance testing categories.
- 360 proposed acceptance scenarios.
- Representative detailed procedures.
- Database invariant verification queries.
- Concurrency testing methodology.
- Performance testing methodology.
- Migration testing methodology.
- Security testing methodology.
- Recovery testing methodology.

The consolidated registry shall be mapped against all previously specified stage-specific tests.

Overlapping tests may be consolidated only after equivalent requirement coverage is established.

# 91. Acceptance Testing Coverage Requirements

| Requirement | Acceptance Condition |
|---|---|
| Critical tests | 100% applicable tests passed |
| Authorization tests | 100% applicable tests passed |
| Database invariants | Zero unexplained violations |
| Migration acceptance | All applicable mandatory checks passed |
| Critical database defects | Zero unresolved |
| High-severity database defects | Zero unresolved |
| Critical security vulnerabilities | Zero unresolved |
| Core business logic coverage | Minimum 80% |
| Performance | Approved targets demonstrated |
| Recovery | Required exercises passed |

These conditions apply to actual implementation acceptance.

They cannot be satisfied solely through documentation review.

# 92. Implementation Readiness Classification

The database design shall use separate readiness classifications.

## DESIGN_BASELINE_PREPARED

The intended database architecture and requirements are documented.

## IMPLEMENTATION_READY

The exact schema, constraints, mappings, migration specifications and required implementation decisions have been reconciled.

## IMPLEMENTED

The executable database package has been created.

## VERIFIED

Required implementation tests have been executed successfully.

## PRODUCTION_ACCEPTED

All mandatory production acceptance conditions have been satisfied.

The software shall not combine these classifications into a single misleading completion status.

# 93. Final Database Design Risk Register

| Risk ID | Risk | Priority | Required Resolution |
|---|---|---|---|
| DBR-001 | Inconsistency between standalone database documents | High | Complete exact source reconciliation |
| DBR-002 | Missing custom SQL constraints in Prisma implementation | High | Validate physical migration manifest |
| DBR-003 | Employee deletion and assignment concurrency conflict | High | Implement shared locking protocol and concurrency tests |
| DBR-004 | Unauthorized private communication exposure | Critical | Verify participant authorization and repository filtering |
| DBR-005 | Restoration of permanently deleted business records | Critical | Implement independent recovery reconciliation |
| DBR-006 | Readable identifier reuse after recovery | High | Implement independent high-water protection |
| DBR-007 | Duplicate email delivery after uncertain provider outcome | Medium | Apply fencing, provider idempotency and controlled retries |
| DBR-008 | OTP email delivery after challenge invalidation | Medium | Revalidate before delivery and enforce verification invalidation |
| DBR-009 | Incorrect notification information exposure | High | Validate destination authorization and safe redaction |
| DBR-010 | Connection pool saturation | Medium | Execute representative load testing |
| DBR-011 | Slow dashboard aggregation | Medium | Measure and optimize authorized queries |
| DBR-012 | Incorrect retention cleanup | High | Reconcile retention schedule and test cleanup |
| DBR-013 | Unknown transaction commit outcome | High | Implement idempotency reconciliation |
| DBR-014 | Incomplete acceptance requirement coverage | High | Establish full requirement traceability |
| DBR-015 | Infrastructure availability below approved target | High | Validate provider architecture and operational evidence |

Risk priority shall be reassessed during implementation and testing.

# 94. Outstanding Database Dependencies

The following dependencies remain open until corresponding implementation evidence is available.

## Documentation Dependencies

- Exact reconciliation of all original database design documents.
- Complete physical constraint manifest.
- Complete mandatory index manifest.
- Complete trigger manifest.
- Complete foreign key and cascade matrix.
- Complete lock acquisition matrix.
- Complete notification event and destination matrix.
- Complete retention schedule.
- Complete database privilege matrix.
- Complete requirement traceability matrix.

## Security Dependencies

- Final password hashing parameters.
- Final OTP verification proof mechanism.
- Final email normalization policy.
- Final security fingerprinting policy.
- Final rate-limit operation thresholds.
- Final encryption key management architecture.
- Final session expiration and recent reauthentication configuration reconciliation.

## Infrastructure Dependencies

- PostgreSQL hosting provider.
- Database sizing.
- High-availability deployment.
- Backup storage architecture.
- Independent deletion reconciliation durability.
- Independent readable identifier high-water protection.
- Production connection configuration.
- Monitoring infrastructure.
- Recovery environment.

## Implementation Dependencies

- Executable Prisma schema.
- Executable SQL migration package.
- System provisioning implementation.
- Development and test seed implementation.
- Repository implementation.
- Workflow transaction implementation.
- Database security configuration.
- Email worker implementation.
- Retention cleanup implementation.
- Automated acceptance test implementation.

These dependencies shall remain tracked and shall not be treated as completed merely because their requirements are documented.

# 95. Design Freeze Requirements

Before the database implementation baseline is frozen:

1. Reconcile all original database documents.
2. Apply mandatory documentation corrections.
3. Confirm the exact 25-table registry.
4. Confirm every approved column.
5. Confirm every data type.
6. Confirm nullability.
7. Confirm default values.
8. Confirm primary keys.
9. Confirm foreign keys.
10. Confirm unique constraints.
11. Confirm partial unique indexes.
12. Confirm check constraints.
13. Confirm immutable field protections.
14. Confirm deferred integrity triggers.
15. Confirm sequence definitions.
16. Confirm physical naming conventions.
17. Confirm Prisma mappings.
18. Confirm migration ordering.
19. Confirm cascade behavior.
20. Confirm retention behavior.
21. Confirm transaction lock ordering.
22. Confirm privilege assignments.
23. Confirm API-dependent serialization requirements.
24. Confirm security-dependent implementation requirements.
25. Confirm acceptance test traceability.

The frozen baseline shall be version-controlled.

# 96. Database Implementation Deliverable Structure

The recommended database package structure is:

```text
packages/
└── database/
    ├── prisma/
    │   ├── schema.prisma
    │   ├── migrations/
    │   └── seeds/
    │       ├── system/
    │       ├── development/
    │       ├── test/
    │       └── performance/
    ├── src/
    │   ├── client/
    │   ├── transactions/
    │   ├── errors/
    │   ├── utilities/
    │   └── types/
    ├── scripts/
    │   ├── verify/
    │   ├── maintenance/
    │   └── recovery/
    ├── tests/
    │   ├── schema/
    │   ├── constraints/
    │   ├── migrations/
    │   ├── transactions/
    │   ├── concurrency/
    │   ├── security/
    │   ├── retention/
    │   └── invariants/
    ├── package.json
    └── README.md
```

Business repositories shall remain within the approved application module architecture where appropriate.

The final repository structure shall be reconciled during the project structure and development planning stages.

# 97. Database Documentation Structure

The recommended documentation structure is:

```text
docs/
└── database/
    ├── DB-DES-001-requirements.md
    ├── DB-DES-002-conceptual-design.md
    ├── DB-DES-003-logical-design.md
    ├── DB-DES-004-physical-design.md
    ├── DB-DES-005-indexing.md
    ├── DB-DES-006-transactions.md
    ├── DB-DES-007-security-retention.md
    ├── DB-DES-008-migrations-seeding.md
    ├── DB-DES-009-prisma-sql.md
    ├── DB-DES-010-acceptance-testing.md
    ├── DB-DES-011-final-review.md
    ├── manifests/
    │   ├── tables.md
    │   ├── constraints.md
    │   ├── indexes.md
    │   ├── triggers.md
    │   ├── foreign-keys.md
    │   ├── lock-order.md
    │   ├── privileges.md
    │   ├── retention.md
    │   └── traceability.md
    └── decisions/
```

The documentation shall remain synchronized with executable migrations and application behavior.

# 98. Database Change Management

Any proposed database change after baseline preparation shall be reviewed for its impact on:

- Functional requirements.
- Role and permission requirements.
- Existing business workflows.
- Data integrity.
- Historical accountability.
- API contracts.
- Security.
- Transaction consistency.
- Concurrency.
- Query performance.
- Migration compatibility.
- Backup and recovery.
- Acceptance tests.

Changes introducing new business functionality shall require applicable requirement approval.

Implementation corrections that preserve approved behavior shall remain documented and traceable.

# 99. Database Review Checklist

## Architecture

- [x] PostgreSQL selected.
- [x] Prisma selected.
- [x] Relational architecture established.
- [x] Application entity registry established.
- [x] Permanent identity architecture established.
- [x] Transactional outbox architecture established.

## Business Design

- [x] Registration lifecycle defined.
- [x] Task lifecycle defined.
- [x] Assignment relationship lifecycle defined.
- [x] Completion verification lifecycle defined.
- [x] Private communication lifecycle defined.
- [x] Employee deletion behavior defined.
- [x] Task deletion behavior defined.
- [x] Notification persistence behavior defined.

## Physical Design

- [x] Identifier strategy defined.
- [x] Data type strategy defined.
- [x] Constraint strategy defined.
- [x] Indexing strategy defined.
- [x] Trigger responsibility groups defined.
- [ ] Exact executable schema independently verified.
- [ ] Exact constraint manifest reconciled.
- [ ] Exact index manifest reconciled.
- [ ] Exact cascade behavior verified.

## Transactions

- [x] Transaction isolation strategy defined.
- [x] Concurrency strategy defined.
- [x] Transaction ownership defined.
- [x] Retry strategy defined.
- [x] Idempotency strategy defined.
- [ ] Exact lock matrix independently reconciled.
- [ ] Concurrency implementation tested.

## Security

- [x] Password persistence architecture defined.
- [x] Session persistence architecture defined.
- [x] OTP persistence architecture defined.
- [x] Least-privilege strategy defined.
- [ ] Exact security configuration reconciled.
- [ ] Runtime privileges implemented and verified.
- [ ] Security acceptance tests executed.

## Recovery

- [x] Backup requirements defined.
- [x] RPO and RTO defined.
- [x] Recovery reconciliation requirements defined.
- [ ] Independent deletion durability implemented.
- [ ] Independent identifier high-water protection implemented.
- [ ] Backup restoration exercise executed.

## Acceptance

- [x] Acceptance testing methodology defined.
- [x] Consolidated acceptance scenario registry defined.
- [ ] Complete requirement traceability established.
- [ ] Executable acceptance tests implemented.
- [ ] Mandatory acceptance tests passed.
- [ ] Performance targets demonstrated.
- [ ] Production acceptance completed.

# 100. Database Design Review Decision

The current review establishes the following classification.

| Review Area | Current Status |
|---|---|
| Business entity identification | Defined |
| Conceptual database architecture | Defined |
| Logical database architecture | Defined |
| Physical database design requirements | Defined |
| Indexing requirements | Defined |
| Transaction architecture | Defined |
| Security architecture | Defined |
| Migration strategy | Defined |
| Prisma and SQL implementation requirements | Specified |
| Acceptance testing requirements | Defined |
| Exact cross-document reconciliation | Pending |
| Executable implementation | Pending |
| Automated test execution | Pending |
| Infrastructure validation | Pending |
| Production approval | Not granted |

Overall design status:

DESIGN_BASELINE_PREPARED.

Implementation acceptance status:

NOT_READY.

Production acceptance status:

NOT_READY.

# 101. Approval Boundaries

This document establishes the intended database design baseline.

It does not represent:

- Independent verification of every original standalone database document.
- Approval of an uninspected executable Prisma schema.
- Successful migration execution.
- Successful automated testing.
- Verified database performance.
- Verified production security.
- Verified backup restoration.
- Verified infrastructure availability.
- Client production acceptance.

Formal implementation approval shall require corresponding evidence.

# 102. Permission to Proceed to API Design

API design may proceed using the established database design baseline.

The following conditions shall apply:

- API contracts shall preserve approved business requirements.
- API design shall not introduce undocumented database entities.
- API design shall not introduce unauthorized lifecycle states.
- API authorization shall follow approved role and operation policies.
- API serialization shall preserve UUID and BIGINT precision.
- API operations shall follow established transaction boundaries.
- API error contracts shall reflect database and business error categories.
- API idempotency shall follow the approved persistence architecture.
- API pagination shall follow approved limits.
- API synchronization shall follow account-domain revision requirements.

Outstanding database implementation dependencies shall remain tracked during API design.

Any discovered database design conflict shall be resolved before affected implementation begins.

# 103. API Design Handover Requirements

Stage 14 shall receive the following database design inputs:

1. Approved application entity registry.
2. Internal identifier strategy.
3. Readable identifier strategy.
4. Role and permission architecture.
5. Account lifecycle.
6. Registration lifecycle.
7. Task lifecycle.
8. Assignment relationship lifecycle.
9. Completion verification lifecycle.
10. Private query lifecycle.
11. Notification architecture.
12. Email outbox architecture.
13. Synchronization architecture.
14. Idempotency architecture.
15. Rate-limit architecture.
16. Employee deletion workflow.
17. Task deletion workflow.
18. Transaction boundaries.
19. Concurrency requirements.
20. Pagination limits.
21. Search requirements.
22. Field validation limits.
23. Error handling categories.
24. Security requirements.
25. Data serialization requirements.
26. Outstanding implementation dependencies.

# 104. API Design Scope

The next development stage shall establish:

- API architectural standards.
- REST resource conventions.
- API versioning.
- Endpoint registry.
- Authentication contracts.
- Authorization contracts.
- Request schemas.
- Response schemas.
- Error response standards.
- Validation standards.
- Pagination standards.
- Filtering standards.
- Search standards.
- Idempotency contracts.
- Concurrency conflict contracts.
- Module-specific API endpoints.
- OpenAPI documentation.
- API acceptance testing specifications.

The exact API endpoints shall be finalized during Stage 14 rather than introduced prematurely in the database design.

# 105. Final Database Design Deliverables

The database design phase shall establish the following deliverables:

1. Database requirements analysis.
2. Application entity registry.
3. Conceptual database design.
4. Entity relationship design.
5. Logical table design.
6. Complete data dictionary.
7. Physical database design.
8. Database constraint specifications.
9. Database index specifications.
10. Query optimization strategy.
11. Transaction architecture.
12. Concurrency control architecture.
13. Database security requirements.
14. Data retention requirements.
15. Migration strategy.
16. Seeding strategy.
17. Prisma implementation specification.
18. Custom SQL implementation specification.
19. Database acceptance testing specification.
20. Database invariant registry.
21. Database risk register.
22. Documentation correction register.
23. Outstanding dependency register.
24. Database implementation readiness checklist.
25. API design handover specification.

Executable schema, migrations, manifests and testing evidence shall remain separate implementation deliverables until produced and verified.

# 106. Final Design Summary

| Parameter | Final Baseline |
|---|---|
| Database engine | PostgreSQL 18.x |
| ORM | Prisma |
| Application database tables | 25 |
| Database design documents | 11 |
| Application employee roles | 4 |
| Task statuses | 5 |
| Task priorities | 2 |
| Completion submission statuses | 4 |
| Private query statuses | 2 |
| Notification categories | 6 |
| Synchronization domains | 9 |
| Proposed consolidated acceptance scenarios | 360 |
| Acceptance testing categories | 24 |
| Critical invariant registry entries | 35 |
| Documentation corrections identified | 12 |
| Initial connection planning budget | 45 |
| Initial operational users | 40–50 |
| Future registered accounts | 500 |
| Peak concurrent user target | 100 |
| Stress testing target | 200 |
| Database implementation tests executed in this review | 0 |
| Design status | DESIGN_BASELINE_PREPARED |
| Production acceptance | NOT_READY |

# 107. Final Review Conclusion

The database design phase establishes a relational architecture intended to support the approved task assignment and employee management workflows.

The architecture preserves:

- Current operational business state.
- Required historical relationships.
- Role-based visibility.
- Private communication boundaries.
- Transactional consistency.
- Secure authentication persistence.
- Asynchronous email processing.
- Notification consistency.
- Concurrent operation protection.
- Permanent deletion accountability.
- Recovery safety requirements.

No additional application business entities or business features are introduced by this final review.

The existing 25-table design remains the intended implementation baseline.

The design is suitable as an input to API design, subject to the documented reconciliation and implementation dependencies.

# 108. Document Finalization

Document ID: DB-DES-011.

Version: 1.0.

Document Status: Finalized Design Review Specification.

Database Design Stage: 13.11.

Database Design Documentation Status: Baseline Prepared.

Application Tables: 25.

Additional Application Tables: None.

Additional Business Functionality: None.

Database Implementation Acceptance: Pending.

Production Approval: Not Granted.

Next Development Stage:

STAGE 14 — API DESIGN AND DOCUMENTATION.

END OF DOCUMENT