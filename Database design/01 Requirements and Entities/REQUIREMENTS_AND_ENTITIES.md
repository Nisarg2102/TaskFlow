# DATABASE DESIGN — DATABASE REQUIREMENTS ANALYSIS AND ENTITY IDENTIFICATION

**Document ID:** DB-DES-001  
**Version:** 1.0  
**Development Stage:** 13.1  
**Status:** Approved and Finalized at Design Level  
**Database:** PostgreSQL  
**ORM:** Prisma  
**Architecture:** Modular Monolith

---

## 1. Purpose

This document establishes the authoritative database requirements and initial entity inventory for the software.

The database design shall support all approved functional requirements, non-functional requirements, business workflows, exceptional workflows, role permissions, High-Level Design, Low-Level Design and the ten approved LLD corrections.

The database shall provide a secure, consistent, maintainable and scalable foundation for the complete software.

This document shall serve as the foundation for:

- Conceptual Database Design.
- Entity Relationship Diagram.
- Logical Database Design.
- Physical Database Design.
- Data Dictionary.
- Database Constraints.
- Indexing Strategy.
- Transaction Management.
- Concurrency Management.
- Database Security.
- Data Retention.
- Database Migration.
- Prisma Schema Development.
- Database Acceptance Testing.

---

## 2. Approved Database Architecture Decisions

| Decision | Approved implementation |
|---|---|
| Primary database | PostgreSQL |
| Database model | Relational |
| ORM | Prisma |
| Application architecture | Modular Monolith |
| Account identity architecture | Separate permanent identity and live account tables |
| Role storage | Fixed PostgreSQL enum |
| Permission enforcement | Backend authorization policies |
| Company information | Normalized For field within tasks |
| Internal entity identifiers | UUIDv7 |
| Readable Task ID | TASK-000001 |
| Readable Request ID | REQ-000001 |
| Dashboard statistics | Authorized database queries |
| Employee workload statistics | Authorized database queries |
| Authentication | Server-side sessions |
| Session storage | PostgreSQL |
| Password hashing | Argon2id |
| Notification persistence | Transactional |
| Email delivery | PostgreSQL transactional outbox |
| Email delivery attempt history | Separate technical delivery attempts table |
| Shared rate limiting | PostgreSQL-backed counters |
| Notification deduplication | Separate minimal event receipt records |
| Concurrency | Optimistic concurrency and selective locking |
| Transaction management | Atomic PostgreSQL transactions |
| Idempotency retention | 24 hours |
| Timestamp storage | UTC |
| Application display timezone | Asia/Kolkata |
| Task Date | Calendar date without time |
| Additional requirements | None |

---

## 3. Database Capacity Requirements

The database shall initially support the approved employee capacity while accommodating future growth.

| Capacity parameter | Requirement |
|---|---:|
| Initial registered employees | 40–50 |
| Future registered users | 500 |
| Normal concurrent users | 50 |
| Peak concurrent users | 100 |
| Stress-testing concurrency | 200 |
| Synthetic task testing dataset | 100,000 tasks |
| Synthetic private query testing dataset | 100,000 queries |

The stress-testing scenario shall not be interpreted as guaranteed production capacity.

Actual database performance and infrastructure capacity shall be validated during implementation and performance testing.

---

## 4. Database Availability and Recovery Requirements

| Parameter | Approved requirement |
|---|---|
| Overall software availability target | 99.95% monthly |
| Backup frequency | Daily backups with continuous recovery support |
| Backup retention | 30 days |
| Recovery Point Objective | Maximum one hour |
| Recovery Time Objective | Maximum four hours |
| Point-in-time recovery | Required |
| Backup encryption | Required |
| Backup isolation | Required |
| Restore testing | Monthly |
| Permanent deletion reconciliation | Required |
| Database failover | Required under approved infrastructure architecture |

The overall software availability target shall not be interpreted as an independently verified PostgreSQL service guarantee.

Infrastructure configuration shall be finalized during Infrastructure and Deployment Design.

---

## 5. Fundamental Database Design Principles

The database shall follow the following principles:

1. Maintain one authoritative primary relational database.
2. Preserve referential integrity.
3. Avoid unnecessary duplication of business information.
4. Target Third Normal Form where practical.
5. Permit justified denormalization where required for consistency or performance.
6. Use immutable internal entity identifiers.
7. Separate historical identity from active authentication access.
8. Preserve approved historical business relationships.
9. Prevent unauthorized historical access.
10. Support permanent deletion without unintended loss of required history.
11. Enforce applicable uniqueness constraints.
12. Enforce applicable check constraints.
13. Use atomic transactions for critical business operations.
14. Prevent duplicate business mutations.
15. Protect against conflicting concurrent operations.
16. Persist required notification effects transactionally.
17. Separate external email delivery from business transactions.
18. Store sensitive security information separately.
19. Calculate authorized statistics from authoritative records.
20. Avoid unnecessary infrastructure dependencies.
21. Support database migrations and controlled schema evolution.
22. Support backup, recovery and permanent deletion reconciliation.
23. Prevent historical identity reuse.
24. Preserve approved business lifecycle rules.
25. Avoid introducing unapproved business functionality.

---

## 6. Database Entity Classification

The approved initial database entity inventory contains 25 tables.

| Group | Entity classification | Tables |
|---|---|---:|
| A | Identity and Account Security | 7 |
| B | Registration Management | 1 |
| C | Task and Assignment Management | 3 |
| D | Completion Verification | 1 |
| E | Private Query Management | 2 |
| F | Notification and Email Management | 5 |
| G | System Infrastructure and Accountability | 6 |
| | Total | 25 |

The approved entity inventory shall remain the initial database design baseline.

Any subsequent change to the inventory shall require a documented technical justification and shall not introduce additional business functionality without approval.

---

## 7. Complete Database Entity Inventory

| No. | Table name | Classification |
|---:|---|---|
| 1 | account_identities | Identity |
| 2 | accounts | Account Management |
| 3 | password_credentials | Authentication |
| 4 | google_identities | Authentication |
| 5 | sessions | Authentication |
| 6 | otp_challenges | Account Security |
| 7 | email_change_requests | Account Security |
| 8 | registration_requests | Registration |
| 9 | tasks | Task Management |
| 10 | assignment_relationships | Assignment Management |
| 11 | task_reassignment_history | Assignment History |
| 12 | completion_submissions | Completion Verification |
| 13 | task_queries | Private Query Management |
| 14 | query_replies | Private Query Management |
| 15 | notifications | Notification Management |
| 16 | notification_effect_tasks | Notification Management |
| 17 | notification_event_receipts | Notification Deduplication |
| 18 | email_outbox | Email Infrastructure |
| 19 | email_delivery_attempts | Email Infrastructure |
| 20 | synchronization_revisions | Synchronization |
| 21 | idempotency_records | Transaction Infrastructure |
| 22 | rate_limit_counters | Security Infrastructure |
| 23 | employee_deletion_records | Internal Accountability |
| 24 | task_deletion_records | Internal Accountability |
| 25 | deletion_reconciliation_records | Recovery Infrastructure |

---

# GROUP A — IDENTITY AND ACCOUNT SECURITY

## 8. Entity 1 — account_identities

### Purpose

Maintain the permanent internal identity associated with every applicant and employee.

This entity shall remain independent of active account access and authentication credentials.

### Logical information requirements

- Immutable internal identity.
- Identity creation timestamp.
- Permanent deletion timestamp, when applicable.
- Historical identity condition.
- Minimum historical identification information required by approved business records.

### Responsibilities

- Preserve task ownership references.
- Preserve Original Creator references.
- Preserve Current Assigner references.
- Preserve historical assigned employee references.
- Preserve registration request history.
- Preserve assignment relationship history.
- Preserve completion submission references.
- Preserve completion reviewer references.
- Preserve private query participant references.
- Preserve reassignment accountability.
- Preserve approved deletion accountability.
- Distinguish existing identities from permanently deleted identities.

### Business rules

1. Every applicant or employee shall possess one immutable internal identity.
2. An internal identity shall never be reused.
3. Registration reapplication shall reuse the existing applicant identity.
4. Successful registration approval shall preserve the applicant identity.
5. Email modification shall preserve the existing identity.
6. Role modification shall preserve the existing identity.
7. Full Name modification shall preserve the existing identity.
8. Permanent employee deletion shall remove active account access.
9. Required historical identity references shall remain preserved.
10. A permanently deleted identity shall not be restored as an active account.
11. Re-registration following permanent deletion shall create a new identity.
12. A new identity shall not inherit previous tasks, queries, notifications or permissions.
13. Historical identity information shall not contain reusable authentication credentials.

### Principal relationships

- One identity to zero or one live account.
- One identity to multiple registration requests.
- One identity to multiple task ownership references.
- One identity to multiple assignment relationships.
- One identity to multiple completion submissions.
- One identity to multiple private query participation references.
- One identity to applicable deletion accountability records.

---

## 9. Entity 2 — accounts

### Purpose

Maintain current applicant and active employee account information.

### Logical information requirements

- Account identity reference.
- Full Name.
- Current email address.
- Normalized email identity.
- Email verification state.
- Email verification timestamp.
- Effective role, when approved.
- Account status.
- Account creation timestamp.
- Approval timestamp, when applicable.
- Last modification timestamp.
- Concurrency version.

### Supported live account conditions

| Condition | Description |
|---|---|
| Pending | Applicant awaiting registration decision |
| Rejected | Applicant permitted to reapply |
| Active | Approved employee |

Permanent deletion shall be represented by removal of the live account and preservation of the required historical identity.

It shall not introduce an employee-facing Deleted, Suspended or Deactivated account management status.

Any temporary pre-registration verification state required during authentication shall be finalized during logical and security design without introducing a new employee lifecycle status.

### Business rules

1. Every live account shall reference one permanent identity.
2. One permanent identity shall have a maximum of one live account.
3. Current email addresses shall be unique across existing account identities.
4. Pending and Rejected applicants shall not receive active employee permissions.
5. Only approved accounts shall receive an effective employee role.
6. Requested registration roles shall remain distinct from effective roles.
7. Admin and Head accounts shall remain protected default accounts.
8. HOD and Member accounts shall require approved registration.
9. Email modification shall preserve account identity.
10. Email uniqueness shall be revalidated before successful modification.
11. Permanently deleted accounts shall not authenticate.
12. Historical email snapshots shall not prevent an otherwise valid new registration.
13. Re-registration shall require new verification and approval.
14. Concurrent email ownership conflicts shall permit only the first valid committed operation.

### Principal relationships

- One live account to one permanent identity.
- One live account to zero or one local password credential.
- One live account to zero or one approved Google identity association.
- One live account to multiple sessions.
- One live account to multiple notifications.
- One live account to applicable synchronization revisions.

---

## 10. Entity 3 — password_credentials

### Purpose

Maintain local password authentication credentials separately from ordinary account information.

### Logical information requirements

- Account reference.
- Argon2id password hash.
- Credential creation timestamp.
- Password modification timestamp.
- Applicable credential version or security metadata.

### Business rules

1. Plaintext passwords shall never be persisted.
2. Password hashes shall use Argon2id.
3. The approved minimum password length shall remain 15 characters.
4. Mandatory character composition requirements shall not be introduced.
5. Supported maximum password length shall be at least 64 characters.
6. Passwords shall not be silently trimmed or truncated.
7. Password establishment and modification shall enforce the approved compromised-password policy.
8. Google-only accounts shall not require a local password credential.
9. Password modification and reset shall revoke applicable sessions.
10. Permanent employee deletion shall remove reusable local credentials.
11. Password hashes shall not appear in ordinary employee API responses.
12. Password hashes shall not be copied into notifications, outbox events or technical logs.

Exact Argon2id parameters, maximum password length and normalization rules shall be finalized during Security Architecture.

---

## 11. Entity 4 — google_identities

### Purpose

Maintain secure Google authentication associations.

### Logical information requirements

- Internal Google identity association ID.
- Account reference.
- Provider issuer.
- Provider subject identifier.
- Association creation timestamp.
- Applicable last authentication timestamp.

### Business rules

1. Google identity association shall use the provider issuer and subject identifier.
2. The issuer and subject combination shall be unique among existing associations.
3. Matching email addresses alone shall not establish identity ownership.
4. Automatic account merging shall remain prohibited.
5. Google identity linking shall require the approved secure association workflow.
6. Google authentication shall not bypass registration approval.
7. Google-only accounts shall not require local passwords.
8. Application email modification shall not silently change Google identity ownership.
9. Google authentication credentials shall not appear in ordinary account responses.
10. Permanent account deletion shall remove the active Google authentication association.
11. A subsequent registration shall not inherit the previous internal identity.

The exact Google authentication protocol and secure linking implementation shall be finalized during Security Architecture.

---

## 12. Entity 5 — sessions

### Purpose

Maintain PostgreSQL-backed server-side authenticated sessions.

### Logical information requirements

- Session identity.
- Account reference.
- Secure session token digest.
- Session creation timestamp.
- Last applicable activity timestamp.
- Session expiration timestamp.
- Revocation state or timestamp.
- Authentication method.
- Authentication context.
- Recent reauthentication information.

### Business rules

1. Session identifiers shall be generated using cryptographically secure randomness.
2. UUIDv7 business identifiers shall not be used as authentication secrets.
3. Reusable plaintext session tokens shall not be stored.
4. Every protected request shall validate session eligibility.
5. Pending and Rejected applicant sessions shall remain restricted.
6. Registration approval shall revoke existing restricted sessions.
7. Successful password modification shall revoke applicable account sessions.
8. Successful password reset shall revoke applicable account sessions.
9. Successful email modification shall revoke applicable target account sessions.
10. Permanent employee deletion shall revoke or remove all applicable sessions.
11. Expired and revoked sessions shall not authorize protected operations.
12. Multiple application replicas shall share the authoritative session database.
13. Application-issued JWT access and refresh token storage shall not be introduced.

Exact session expiration, inactivity timeout and cleanup policies shall be finalized during Security Architecture.

---

## 13. Entity 6 — otp_challenges

### Purpose

Maintain secure email verification and password recovery challenges.

### Supported purposes

| Purpose | Supported |
|---|---|
| Registration email verification | Yes |
| Password recovery | Yes |
| Own email modification | Yes |
| Manager-initiated email modification | Yes |

### Logical information requirements

- Challenge identity.
- Applicable account or registration verification scope.
- Verification purpose.
- Intended email address or protected email reference.
- Secure OTP verification representation.
- Challenge issuance timestamp.
- Challenge expiration timestamp.
- Failed verification attempt count.
- Consumption timestamp.
- Supersession information.
- Applicable email change request reference.
- Applicable authorization context.

### Approved OTP requirements

| Parameter | Requirement |
|---|---|
| OTP length | Six digits |
| Challenge validity | Five minutes |
| Minimum resend interval | 60 seconds |
| Maximum failed attempts | Five per challenge |
| Single use | Required |
| Supersession | Required |
| Plaintext OTP storage in ordinary challenge records | Prohibited |

### Business rules

1. OTP challenges shall be bound to their intended purpose.
2. OTP challenges shall be bound to their intended account or verification scope.
3. OTP challenges shall be bound to the intended email address.
4. An OTP shall not be reusable across different verification purposes.
5. Resending an OTP shall invalidate the previous applicable challenge.
6. OTP delivery delay shall not extend challenge validity.
7. Expired challenges shall not be accepted.
8. Superseded challenges shall not be accepted.
9. Consumed challenges shall not be accepted.
10. Failed attempt counts shall not be reset through transaction rollback.
11. Technical rate limits shall apply independently of individual challenge attempt limits.
12. OTP secrets shall not appear in ordinary notification records.
13. OTP secrets shall not appear in technical logs or idempotency responses.
14. Email change OTPs shall additionally respect pending request expiration.
15. Concurrent verification attempts shall not consume the same challenge successfully more than once.

---

## 14. Entity 7 — email_change_requests

### Purpose

Maintain pending and historical email change workflow information.

### Logical information requirements

- Email change request identity.
- Initiating employee identity.
- Affected employee identity.
- Proposed new email address.
- Applicable previous email reference.
- Request initiation timestamp.
- Request expiration timestamp.
- Request state.
- Applicable reauthentication context.
- Verification completion timestamp.
- Supersession information.

### Approved timing requirements

| Parameter | Requirement |
|---|---|
| Pending request validity | 24 hours |
| Individual OTP validity | Maximum five minutes |
| Resend interval | Minimum 60 seconds |
| OTP failed attempts | Maximum five per challenge |
| Pending request extension on resend | Prohibited |

### Business rules

1. Only authorized employees shall initiate email modification.
2. Recent reauthentication of the initiating employee shall remain mandatory.
3. A manager-initiated email modification shall require verification by the affected employee.
4. The existing verified email shall remain authoritative until successful commit.
5. One applicable active email change request shall exist per affected account.
6. A new authorized request may supersede an existing pending request.
7. OTP resend shall not extend the pending request.
8. Effective OTP expiration shall be the earlier of challenge expiration and request expiration.
9. Email uniqueness shall be revalidated before successful commit.
10. Initiator authority shall be revalidated before successful commit.
11. Target account eligibility shall be revalidated before successful commit.
12. Successful email modification shall consume the applicable challenge.
13. Successful email modification shall revoke target account sessions.
14. Required notification and security email effects shall be persisted before commit.
15. Expired requests shall require new authorized initiation.
16. Failed verification shall not modify the current account email.

The exact challenge issuance and resend operations shall follow the consolidated email change workflow in the master LLD.

---

# GROUP B — REGISTRATION MANAGEMENT

## 15. Entity 8 — registration_requests

### Purpose

Maintain initial registration requests and complete registration reapplication history.

### Logical information requirements

- Internal registration request identity.
- Immutable readable Request ID.
- Applicant identity reference.
- Submitted Full Name snapshot.
- Submitted Email snapshot.
- Requested Role.
- Registration timestamp.
- Request status.
- Reviewing employee identity.
- Decision timestamp.
- Optional rejection reason.
- Applicable concurrency version.

### Supported registration statuses

| Status | Description |
|---|---|
| Pending | Awaiting review |
| Approved | Registration accepted |
| Rejected | Registration rejected |

### Supported requested roles

- HOD.
- Member.

Admin and Head shall not be available as public registration roles.

### Business rules

1. Every initial registration shall create an independent registration request.
2. Every legitimate reapplication shall create a new registration request.
3. Every request shall receive a unique readable Request ID.
4. Reapplication shall preserve the existing applicant identity.
5. Previous rejected requests shall remain historically preserved.
6. Submitted request snapshots shall remain immutable.
7. Reapplication shall permit modification of Full Name and Requested Role.
8. Existing verified email shall remain read-only during reapplication.
9. Existing valid email verification shall be reused.
10. A Pending applicant shall not submit another Pending request.
11. A Pending applicant shall not edit or withdraw the existing request.
12. An Active account shall not submit another registration request.
13. Reapplication attempts shall remain unlimited, subject to technical rate limits.
14. No mandatory reapplication waiting period shall be introduced.
15. Admin and Head shall independently review eligible requests.
16. Reviewers shall not modify submitted applicant information.
17. Rejection reason shall remain optional.
18. Concurrent decisions shall permit only the first valid committed decision.
19. Successful approval shall activate the existing applicant identity.
20. Successful approval shall revoke existing restricted sessions.
21. Fresh authentication shall be required after approval.
22. Applicants shall access only their latest registration request through the approved interface.
23. Authorized reviewers shall access previous attempts through existing Request Details.
24. Rejection reasons shall not be included in rejection emails.
25. Permanently deleted employees registering again shall receive a new identity.

### Example registration history

| Request ID | Applicant identity | Requested role | Status |
|---|---|---|---|
| REQ-000001 | Identity A | HOD | Rejected |
| REQ-000015 | Identity A | Member | Rejected |
| REQ-000028 | Identity A | Member | Approved |

The three requests shall remain independent historical records belonging to the same applicant identity.

---

# GROUP C — TASK AND ASSIGNMENT MANAGEMENT

## 16. Entity 9 — tasks

### Purpose

Maintain authoritative task requirements, ownership, assignment and lifecycle information.

### Approved task generation fields

| Field | Requirement |
|---|---|
| Title | Mandatory; maximum 200 characters |
| For | Mandatory; maximum 150 characters |
| Date | Mandatory calendar date |
| Description | Mandatory; maximum 5,000 characters |
| Assign To | Exactly one eligible employee during generation |
| Priority | Normal or Urgent; default Normal |

### Logical information requirements

- Internal task identity.
- Immutable readable Task ID.
- Task Title.
- Normalized For value.
- Task Date.
- Task Description.
- Task Priority.
- Original Creator identity.
- Current Assigner identity.
- Current assigned employee identity.
- Current task status.
- Task generation timestamp.
- Current assignment timestamp.
- Last modification timestamp.
- Completion timestamp, when applicable.
- Concurrency version.
- Atomic query number counter.
- Applicable lifecycle and historical visibility information.

### Approved task statuses

| Status | Description |
|---|---|
| Assigned | Assigned to an employee and awaiting deliberate opening |
| In Progress | Employee has deliberately opened the task |
| Under Review | Completion submitted and awaiting verification |
| Reopened | Completion rejected and further work required |
| Completed | Completion accepted |

### Approved task priorities

- Normal.
- Urgent.

### Business rules

1. Every task shall possess one immutable internal identity.
2. Every task shall possess one unique readable Task ID.
3. Original Creator shall remain immutable.
4. Current Assigner may change only through approved responsibility transfer workflows.
5. Exactly one eligible employee shall be selected during task generation.
6. Self-assignment shall remain prohibited.
7. Duplicate task titles shall remain permitted.
8. Intentional creation of identical tasks shall remain permitted.
9. Accidental duplicate submissions shall be prevented through idempotency.
10. Task Date may represent a past, present or future calendar date.
11. Task Date shall not represent a deadline.
12. Task assignment shall become effective immediately after successful commit.
13. Initial task status shall be Assigned.
14. Initial query counter shall be zero.
15. Ordinary task editing shall remain restricted to the Current Assigner.
16. Ordinary reassignment shall remain restricted to eligible task statuses.
17. Ordinary permanent deletion shall remain restricted to eligible task statuses.
18. Under Review tasks shall require verification before ordinary recovery or reassignment.
19. Completed tasks shall not be ordinarily reopened, edited, reassigned or deleted.
20. Unassigned shall remain an assignment condition rather than a task status.
21. Employee deletion may produce an unassigned task through approved workflows.
22. Employee deletion transfer may reset an eligible task to Assigned.
23. Automatic Current Assigner transfer shall preserve applicable task status.
24. Automatic Current Assigner transfer shall preserve applicable completion submissions.
25. Hidden Completed tasks shall remain internally preserved.
26. Hidden Completed tasks shall be excluded from every employee-facing query, including Admin access.
27. Query numbering shall remain atomic and task-specific.
28. Task Age shall be calculated from original generation time.
29. No task workload capacity limit shall be introduced.
30. Task requirements shall not contain unapproved business fields.

---

## 17. Entity 10 — assignment_relationships

### Purpose

Maintain immutable historical relationship identities between a task, its assigner and its assigned employee.

### Logical information requirements

- Assignment relationship identity.
- Task identity.
- Relationship assigner identity.
- Relationship employee identity.
- Relationship creation timestamp.
- Relationship ending timestamp.
- Relationship creation cause.
- Relationship ending cause.

### Relationship conditions

- Active.
- Historical.

These conditions may be represented through relationship timestamps rather than a separate persisted status enum.

### Business rules

1. Every newly assigned task shall establish an applicable assignment relationship.
2. Relationship participant identities shall remain immutable.
3. A currently assigned task shall have exactly one active assignment relationship.
4. An unassigned task shall not have an active assigner–employee relationship.
5. Historical relationships shall remain permanently historical.
6. Ordinary reassignment shall close the previous relationship.
7. Ordinary reassignment shall create a new relationship.
8. Employee deletion transfer shall create a new relationship when applicable.
9. Employee deletion without transfer shall close the previous relationship.
10. Automatic Current Assigner transfer shall close the previous relationship.
11. Automatic Current Assigner transfer shall create a new relationship when the task remains assigned.
12. Previous relationships shall not be reactivated.
13. Reassigning a task to a previous employee shall create a new relationship identity.
14. Private queries shall remain associated with their original relationship.
15. Previous conversations shall not be inherited by replacement employees.
16. Previous conversations shall not be inherited by replacement assigners.
17. Historical query access shall remain subject to current task visibility and original participant identity.
18. Permanent task deletion shall remove applicable assignment relationship records.

### Example

| Relationship | Task | Assigner | Employee | Condition |
|---|---|---|---|---|
| R1 | T1 | Admin | Member A | Historical |
| R2 | T1 | Admin | Member B | Historical |
| R3 | T1 | Admin | Member A | Active |

Relationship R3 shall remain independent of relationship R1 despite having the same participants.

---

## 18. Entity 11 — task_reassignment_history

### Purpose

Maintain approved internal task-specific reassignment accountability.

### Logical information requirements

- Reassignment history identity.
- Task identity.
- Previous assigned employee identity.
- Replacement employee identity.
- Performing employee identity.
- Previous task status.
- Reassignment timestamp.
- Reassignment source.

### Supported reassignment sources

- Ordinary reassignment.
- Employee deletion transfer.

### Business rules

1. Every successful ordinary reassignment shall create an applicable history record.
2. Every successful employee deletion task transfer shall create an applicable history record.
3. Failed reassignment shall not create a history record.
4. Same-employee reassignment shall remain prohibited.
5. Reassignment history shall be persisted within the corresponding transaction.
6. Reassignment history shall not contain unnecessary copies of task requirements.
7. A mandatory reassignment reason shall not be introduced.
8. Reassignment history shall not restore previous employee access.
9. Automatic Current Assigner transfer shall not be incorrectly classified as ordinary employee reassignment.
10. Permanent task deletion shall remove task-specific reassignment history.
11. No separate employee-facing audit module shall be introduced.

---

# GROUP D — COMPLETION VERIFICATION

## 19. Entity 12 — completion_submissions

### Purpose

Maintain completion submission, verification, rejection and resubmission history.

### Logical information requirements

- Completion submission identity.
- Task identity.
- Submitting employee identity.
- Original assignment relationship identity.
- Completion remarks.
- Submission timestamp.
- Submission condition.
- Reviewing employee identity.
- Decision timestamp.
- Rejection instructions.
- Applicable supersession information.
- Applicable concurrency information.

### Logical submission conditions

| Condition | Description |
|---|---|
| Pending | Awaiting verification |
| Accepted | Successfully verified |
| Rejected | Completion rejected |
| Superseded | Previous pending submission invalidated through an approved exceptional workflow |

These are logical completion record conditions, not additional task statuses.

Their exact physical representation shall be finalized during logical database design.

### Business rules

1. Completion remarks shall remain mandatory.
2. Submission timestamps shall be generated by the backend.
3. Every legitimate submission shall create an independent completion record.
4. A task shall have a maximum of one active Pending completion submission.
5. Completion submission shall move the task to Under Review.
6. Only the Current Assigner shall perform ordinary completion verification.
7. Successful acceptance shall move the task to Completed.
8. Successful rejection shall move the task to Reopened.
9. Rejection instructions shall remain mandatory.
10. Submitted completion remarks shall not be edited or withdrawn.
11. Previous rejected submissions shall remain historically preserved.
12. Resubmission shall create a new completion record.
13. Ordinary task reassignment shall not directly bypass Under Review restrictions.
14. Employee deletion transfer may supersede the previous Pending submission.
15. Employee deletion without transfer shall preserve an applicable Pending submission.
16. Automatic Current Assigner transfer shall preserve an applicable Pending submission.
17. An unassigned Under Review task shall remain eligible for authorized verification.
18. Direct ordinary recovery of an unassigned Under Review task shall remain prohibited.
19. Acceptance of a deleted employee's completion shall produce an internally retained hidden Completed task.
20. Hidden Completed task enforcement shall use the relevant completion employee identity.
21. A nullable current assignee shall not cause hidden Completed tasks to become visible.
22. Private unresolved queries shall not block completion verification.
23. Permanent task deletion shall remove applicable completion submission records.

### Example completion history

| Submission | Task | Attempt | Condition |
|---|---|---:|---|
| S1 | T1 | 1 | Rejected |
| S2 | T1 | 2 | Rejected |
| S3 | T1 | 3 | Accepted |

---

# GROUP E — PRIVATE QUERY MANAGEMENT

## 20. Entity 13 — task_queries

### Purpose

Maintain private task queries associated with immutable assignment relationships.

### Logical information requirements

- Internal query identity.
- Task identity.
- Assignment relationship identity.
- Task-specific query number.
- Creating employee identity.
- Original query message.
- Query status.
- Creation timestamp.
- Last modification timestamp.
- Latest actual message author.
- Latest actual message timestamp.
- Latest resolution actor.
- Latest resolution timestamp.
- Latest reopening actor.
- Latest reopening timestamp.
- Concurrency version.

### Approved query statuses

- Open.
- Resolved.

Historical and read-only conditions shall not become additional query statuses.

### Business rules

1. Only the current assigned employee shall create an eligible new query.
2. Every query shall belong to exactly one task.
3. Every query shall belong to exactly one immutable assignment relationship.
4. Query numbers shall be unique within the applicable task.
5. Query numbering shall start from one.
6. Query numbering shall increment atomically.
7. Reassignment shall not reset query numbering.
8. Query reopening shall not create a new query number.
9. Query replies shall not create new query numbers.
10. Query creation shall remain restricted to approved communication-eligible task conditions.
11. Communication shall be permitted for eligible In Progress, Under Review and Reopened tasks.
12. Assigned, Completed and unassigned tasks shall not permit new query communication.
13. Both original participants may reply to an eligible Open query.
14. Both original participants may resolve an eligible Open query.
15. Both original participants may reopen an eligible Resolved query.
16. Historical queries shall remain permanently read-only.
17. Completed task queries shall remain read-only.
18. Completion acceptance shall not automatically resolve queries.
19. Query resolution shall not modify task status.
20. Query reopening shall not modify task status.
21. Administrative authority alone shall not grant private query access.
22. Current task visibility shall remain mandatory.
23. Original participant identity shall remain mandatory.
24. Previous conversations shall not become active through reassignment.
25. Query messages shall not be individually edited or deleted.
26. Permanent task deletion shall remove applicable queries.

### Awaiting My Reply calculation

A query shall contribute to Awaiting My Reply only when:

- The query is Open.
- The relationship is active.
- The task permits query communication.
- The employee is an authorized participant.
- The latest actual message was authored by the other participant.

Resolution and reopening operations shall not be treated as actual messages.

---

## 21. Entity 14 — query_replies

### Purpose

Maintain individual chronological replies associated with private queries.

### Logical information requirements

- Reply identity.
- Query identity.
- Reply author identity.
- Reply message.
- Reply creation timestamp.
- Applicable deterministic ordering information.

### Business rules

1. Every reply shall belong to one private query.
2. Every reply shall belong to an authorized original participant.
3. Replies shall be permitted only for eligible Open queries.
4. Historical query replies shall remain read-only.
5. Reply content shall not be individually edited.
6. Reply content shall not be individually deleted.
7. Reply timestamps shall be generated by the backend.
8. Concurrent replies shall have deterministic ordering.
9. Latest message metadata shall be updated transactionally.
10. Reply creation shall not modify task status.
11. Required counterpart notifications shall be persisted within the same transaction.
12. Actual reply content shall not appear in notification previews.
13. Permanent task deletion shall remove applicable query replies.

---

# GROUP F — NOTIFICATION AND EMAIL MANAGEMENT

## 22. Entity 15 — notifications

### Purpose

Maintain personal in-app notification records.

### Logical information requirements

- Notification identity.
- Recipient identity.
- Business event identity.
- Notification event type.
- Notification category.
- Safe notification title.
- Safe notification summary.
- Related entity classification.
- Applicable related entity reference.
- Applicable relationship reference.
- Creation timestamp.
- Read timestamp.
- Applicable consolidated effect count.

### Approved notification categories

| Category | Logical identifier |
|---|---|
| Task Management | TASK_MANAGEMENT |
| Completion Verification | COMPLETION_VERIFICATION |
| Private Queries | PRIVATE_QUERIES |
| Registration | REGISTRATION |
| Employee Management | EMPLOYEE_MANAGEMENT |
| Account Security | ACCOUNT_SECURITY |

### Business rules

1. Every notification shall belong to exactly one recipient.
2. Notification recipients shall be determined by backend policies.
3. Notification ownership shall remain personal.
4. Administrative authority shall not grant access to another employee's notifications.
5. Required notifications shall be persisted before the corresponding business transaction commits.
6. Notifications shall become available to authorized readers after successful commit.
7. Required notification persistence failure shall roll back the corresponding business transaction.
8. Failed business operations shall not generate successful business notifications.
9. Idempotent replay shall not generate duplicate notifications.
10. Private query notifications shall exclude actual message content.
11. Notification destinations shall require current authorization.
12. Inaccessible protected preview information shall be redacted.
13. Notification records shall not grant independent business permissions.
14. Notification read-state changes shall remain personal.
15. Individual notification deletion shall not require confirmation.
16. Clear All shall require standard confirmation.
17. Notification deletion shall not delete linked business records.
18. Notifications shall remain available until manually deleted, subject to approved account deletion and data protection policies.
19. Notification ordering shall remain newest first.
20. The notification bell shall display the latest five notifications.
21. Unread counts shall represent all applicable retained unread notifications.
22. Pending and Rejected applicants shall not receive employee notification access.
23. Permanently deleted employees shall not receive ordinary notifications.
24. Notification polling shall not create notification records.
25. Notification selection shall not independently modify task status.

The complete notification event registry and recipient matrix established by LLD Correction 10 shall remain authoritative.

---

## 23. Entity 16 — notification_effect_tasks

### Purpose

Associate consolidated notification records with their applicable affected tasks.

### Logical information requirements

- Notification reference.
- Affected task reference.
- Applicable association creation information.

### Applicable consolidated events

- Employee deletion task transfer.
- Employee deletion resulting in newly unassigned tasks.
- Automatic Current Assigner responsibility transfer.

### Business rules

1. One consolidated notification may reference multiple affected tasks.
2. One task may be referenced by multiple legitimate notification effects.
3. Duplicate task associations within one notification shall be prohibited.
4. Consolidation shall occur by business operation, recipient and event type.
5. Associated task references shall not independently grant access.
6. Current task authorization shall be enforced during destination retrieval.
7. Restricted HOD task information shall not be disclosed through associations.
8. Hidden Completed tasks shall remain inaccessible.
9. Permanent task deletion shall remove applicable task associations.
10. Notification deletion shall remove its applicable associations.
11. Deleting associations shall not delete the corresponding task.
12. Bulk destinations shall use the existing authorized filtered Task Log.
13. Historical effect counts shall be subject to current privacy and redaction policies.

### Example

An employee deletion operation transfers eight tasks to Member A.

The database shall support:

- One consolidated notification belonging to Member A.
- Eight applicable notification-to-task associations.

The software shall not generate eight separate ordinary assignment notifications for this bulk operation.

---

## 24. Entity 17 — notification_event_receipts

### Purpose

Maintain minimal durable notification deduplication information independently of personal notification retention.

### Logical information requirements

- Receipt identity.
- Stable business event identity.
- Recipient identity or applicable recipient scope.
- Event type.
- Applicable delivery channel classification.
- Creation timestamp.
- Retention or expiration information.

### Logical deduplication identity

Business Event Identity + Recipient Identity + Event Type.

Applicable external delivery identities shall additionally distinguish channel and destination when necessary.

### Business rules

1. Duplicate committed notification effects shall be prevented.
2. Legitimate independent business operations shall remain distinguishable.
3. Personal notification deletion shall not remove required replay protection.
4. Clear All shall not permit previously deleted notifications to be recreated through idempotent replay.
5. Receipt records shall not contain complete notification content.
6. Receipt records shall not contain private query messages.
7. Receipt records shall not contain passwords, OTP secrets or session credentials.
8. Required receipt persistence shall participate in the applicable transaction.
9. Receipt retention shall preserve the approved 24-hour idempotency guarantees.
10. Receipt cleanup shall not permit duplicate processing of still-eligible events.
11. Exact retention duration shall be finalized during physical database design.
12. Receipt records shall not introduce an employee-facing event history module.

---

## 25. Entity 18 — email_outbox

### Purpose

Maintain transactionally persisted external email delivery events.

### Logical information requirements

- Outbox event identity.
- Stable business event identity.
- Email event type.
- Intended recipient address or protected destination reference.
- Approved email template reference.
- Applicable protected delivery payload.
- Processing state.
- Creation timestamp.
- Next eligible processing timestamp.
- Delivery attempt count.
- Processing lease owner.
- Processing lease expiration.
- Applicable lease fencing information.
- Provider acceptance information.
- Terminal failure information.
- Applicable OTP challenge reference.

### Logical processing states

| State | Description |
|---|---|
| Pending | Awaiting processing |
| Processing | Claimed by an eligible worker |
| Retry Scheduled | Awaiting another delivery attempt |
| Provider Accepted | Accepted by the external provider |
| Failed | Terminal delivery failure |
| Cancelled | No longer eligible for delivery |

Exact physical enum identifiers shall be finalized during logical database design.

### Approved processing requirements

| Parameter | Requirement |
|---|---|
| Email provider | Resend |
| Worker polling | One second |
| Processing batch size | 20 |
| Worker concurrency | Five per replica |
| Maximum attempts | Five, including initial attempt |
| Processing lease | 60 seconds, renewable |
| External provider timeout | Technical baseline of 10 seconds |
| Retry strategy | Exponential backoff with jitter |
| Processing guarantee | At-least-once processing with duplicate-effect minimization |

### Business rules

1. Required email outbox records shall be persisted before business transaction commit.
2. Workers shall process only committed outbox records.
3. External email provider calls shall occur outside business transactions.
4. Workers shall claim eligible records atomically.
5. Processing leases shall prevent simultaneous valid ownership.
6. Expired lease ownership shall be recoverable.
7. Stale workers shall not overwrite newer processing outcomes.
8. Failed retryable delivery shall follow the approved retry policy.
9. Maximum delivery attempts shall remain five.
10. Terminal failures shall generate operational alerts.
11. External email delivery failure shall not reverse a committed business operation.
12. Provider acceptance shall not be represented as confirmed inbox delivery.
13. Exactly-once external email delivery shall not be guaranteed.
14. OTP delivery shall validate current challenge eligibility.
15. Expired OTPs shall not be delivered when detected before sending.
16. Superseded OTPs shall not be delivered when detected before sending.
17. Consumed OTPs shall not be delivered when detected before sending.
18. Email change OTP delivery shall respect pending request expiration.
19. Delivery delay shall not extend OTP validity.
20. Sensitive delivery payloads shall remain protected.
21. Sensitive payloads shall be removed according to approved retention policies.
22. Email retries shall not repeat the original business operation.
23. Email retries shall not generate duplicate in-app notifications.

---

## 26. Entity 19 — email_delivery_attempts

### Purpose

Maintain separate technical email delivery attempt history.

### Logical information requirements

- Delivery attempt identity.
- Outbox event reference.
- Attempt number.
- Processing start timestamp.
- Processing completion timestamp.
- Attempt outcome.
- Safe failure classification.
- Safe provider response reference.
- Applicable worker or lease correlation information.

### Business rules

1. Every recorded delivery attempt shall belong to one outbox event.
2. Attempt numbering shall remain unique within the applicable outbox event.
3. Attempt history shall distinguish retryable and terminal failures.
4. Provider acceptance shall remain distinguishable from confirmed inbox delivery.
5. Technical attempt records shall not contain plaintext OTP values.
6. Technical attempt records shall not contain passwords.
7. Technical attempt records shall not contain session credentials.
8. Complete email delivery payloads shall not be copied into attempt history.
9. Attempt history shall support operational troubleshooting.
10. Attempt history shall support retry monitoring.
11. Attempt history shall not introduce an employee-facing email audit page.
12. Retention shall be finalized during Security Architecture and Infrastructure Design.

---

# GROUP G — SYSTEM INFRASTRUCTURE AND ACCOUNTABILITY

## 27. Entity 20 — synchronization_revisions

### Purpose

Maintain authorized account-scoped data synchronization revisions.

### Logical information requirements

- Applicable account or authorized synchronization scope.
- Revision domain.
- Current revision value.
- Last revision modification timestamp.
- Applicable synchronization generation information.

### Approved logical revision domains

| Domain | Purpose |
|---|---|
| Tasks | Task requirements and lifecycle |
| Workload | Employee workload |
| Completions | Completion verification |
| Employees | Employee management |
| Registrations | Registration management |
| Private Queries | Authorized query communication |
| Profile | Account profile |
| Authorization | Role, permission and account eligibility changes |
| Notifications | Personal notification changes |

### Approved synchronization timing

| Mechanism | Interval |
|---|---|
| Business revision synchronization | Five seconds in foreground |
| Notification synchronization | Three seconds in foreground |

### Business rules

1. Required revision changes shall be persisted within the applicable business transaction.
2. Required revision persistence failure shall roll back the corresponding business transaction.
3. Revisions shall be scoped to authorized recipients.
4. Private query revisions shall not expose unauthorized query activity.
5. Global protected activity metadata shall not be disclosed.
6. Access loss shall invalidate applicable protected frontend data.
7. Previous and new authorized scopes shall be updated where required.
8. Notification creation shall update applicable notification revisions.
9. Notification read-state modification shall update applicable revisions.
10. Notification deletion shall update applicable revisions.
11. Role modification shall update applicable authorization revisions.
12. Employee deletion shall invalidate applicable account access.
13. Idempotent replay shall not generate duplicate business revisions.
14. Failed operations shall not expose successful business revision changes.
15. Synchronization shall support safe baseline initialization and recovery.
16. Exact cursor and revision representation shall be finalized during physical database design.

---

## 28. Entity 21 — idempotency_records

### Purpose

Prevent duplicate execution of protected business mutations.

### Logical information requirements

- Idempotency record identity.
- Authenticated actor or applicable authorized operation scope.
- Operation type.
- Idempotency key.
- Canonical request fingerprint.
- Applicable committed result reference.
- Safe result information.
- Creation timestamp.
- Expiration timestamp.

### Approved retention

24 hours.

### Business rules

1. Idempotency keys shall be scoped to the applicable actor and operation.
2. The same key and equivalent canonical payload shall not repeat a committed mutation.
3. The same key with a different canonical payload shall produce a conflict.
4. Legitimate independent operations shall use new applicable keys.
5. Required idempotency results shall be persisted within the business transaction.
6. Idempotency replay shall revalidate current authorization.
7. Idempotency replay shall not disclose inaccessible protected information.
8. Idempotency replay shall not recreate deleted notifications.
9. Idempotency replay shall not create duplicate tasks.
10. Idempotency replay shall not create duplicate completion submissions.
11. Idempotency replay shall not create duplicate registration requests.
12. Idempotency replay shall not create duplicate private query messages.
13. Idempotency replay shall not create duplicate email outbox events.
14. Passwords and OTP secrets shall not appear in stored result information.
15. Unknown transaction outcomes shall be reconciled using the original key.
16. Blind replay beyond the approved retention period shall remain prohibited.
17. Expired records shall be removed through controlled cleanup.

---

## 29. Entity 22 — rate_limit_counters

### Purpose

Provide shared PostgreSQL-backed technical rate limiting across application replicas.

### Applicable operations

- Local authentication attempts.
- Registration initiation.
- Registration submission.
- Registration reapplication.
- OTP issuance.
- OTP resend.
- OTP verification.
- Password recovery.
- Password modification.
- Email modification.
- Google authentication-related protected operations.
- Other approved sensitive endpoints.

### Logical information requirements

- Rate limit scope.
- Operation classification.
- Protected scope identifier or digest.
- Applicable time window.
- Request or attempt count.
- Window expiration timestamp.
- Applicable temporary restriction timestamp.

### Business rules

1. Rate limiting shall remain consistent across API replicas.
2. Counter updates shall be atomic.
3. Technical rate limits shall not depend solely on application process memory.
4. Rate limiting shall not introduce a mandatory business waiting period for registration reapplication.
5. OTP rate limiting shall operate independently of individual challenge attempt limits.
6. Failed verification attempts shall not disappear through unrelated business transaction rollback.
7. Sensitive scope information shall remain protected.
8. Rate limit records shall not contain passwords or OTP secrets.
9. Expired counters shall be removed through controlled cleanup.
10. Redis shall not be introduced initially solely for rate limiting.
11. Exact thresholds and window algorithms shall be finalized during Security Architecture.
12. PostgreSQL-backed rate limiting shall be validated under the approved concurrency targets.

---

## 30. Entity 23 — employee_deletion_records

### Purpose

Maintain minimal internal accountability for permanent employee deletion.

### Logical information requirements

- Deletion record identity.
- Deleted employee identity.
- Historical employee name.
- Historical employee role.
- Performing employee identity.
- Deletion timestamp.
- Number of transferred tasks.
- Number of newly unassigned tasks.
- Number of transferred Current Assigner responsibilities.

### Business rules

1. Every successful permanent employee deletion shall create an applicable accountability record.
2. Failed deletion shall not create a successful deletion record.
3. The accountability record shall be persisted within the applicable business transaction.
4. The record shall preserve only approved minimal information.
5. The record shall not contain password hashes.
6. The record shall not contain session credentials.
7. The record shall not contain Google authentication credentials.
8. The record shall not contain reusable OTP information.
9. The record shall not provide account restoration functionality.
10. The record shall not restore previous task access.
11. The record shall not introduce an employee-facing deletion history page.
12. Historical information shall remain protected according to approved access and retention policies.

---

## 31. Entity 24 — task_deletion_records

### Purpose

Maintain minimal internal accountability following permanent task deletion.

### Approved retained information

| Information | Retained |
|---|---|
| Readable Task ID | Yes |
| Task Title | Yes |
| Current Assigner identity | Yes |
| Assigned employee identity | Yes, when applicable |
| Previous task status | Yes |
| Deleted By identity | Yes |
| Deletion timestamp | Yes |
| Task Description | No |
| Completion remarks | No |
| Rejection instructions | No |
| Private query messages | No |
| Private query replies | No |
| Restorable task snapshot | No |

### Business rules

1. Every successful permanent task deletion shall create an applicable minimal accountability record.
2. Failed task deletion shall not create a successful deletion record.
3. The accountability record shall be persisted within the deletion transaction.
4. The record shall remain independent of the permanently deleted task row.
5. The record shall not prevent cascading deletion of task business records.
6. The record shall not contain private query information.
7. The record shall not contain complete task requirements.
8. The record shall not support task restoration.
9. Deleted readable Task IDs shall never be reused.
10. No employee-facing task deletion audit page shall be introduced.

---

## 32. Entity 25 — deletion_reconciliation_records

### Purpose

Maintain local reconciliation information required to prevent permanently deleted entities from regaining access or visibility after database recovery.

### Logical information requirements

- Reconciliation event identity.
- Deleted entity classification.
- Deleted entity identity.
- Deletion timestamp.
- Applicable reconciliation state.
- Applicable external durable reconciliation reference.
- Last reconciliation timestamp.

### Business rules

1. Permanent deletion shall produce applicable reconciliation information.
2. Reconciliation shall distinguish employee deletion from task deletion.
3. Reconciliation shall not contain restorable business snapshots.
4. Reconciliation shall support recovery validation.
5. Restoring an older database backup shall not automatically restore deleted employee access.
6. Restoring an older database backup shall not automatically restore permanently deleted tasks.
7. Restored sessions shall be invalidated according to the approved recovery policy.
8. Applicable restored business information shall be reconciled before production access resumes.
9. Reconciliation shall support repeated safe execution.
10. Local reconciliation records shall not be treated as sufficient independent recovery evidence.

### Independent durable reconciliation requirement

The primary PostgreSQL database and its local reconciliation records may both be restored to an earlier recovery point.

Consequently, a separate durable reconciliation mechanism outside the primary database's recovery failure domain shall be required.

The exact external mechanism, delivery guarantees, failure handling and recovery coordination shall be finalized during Infrastructure and Deployment Design.

The local reconciliation table shall not independently be represented as satisfying the complete permanent deletion recovery requirement.

---

# DATABASE-WIDE REQUIREMENTS

## 33. Fixed Role Architecture

The software shall support exactly four approved employee roles.

| Display role | Proposed logical enum |
|---|---|
| Admin | ADMIN |
| HOD (Head) | HEAD |
| HOD | HOD |
| Member | MEMBER |

The software shall use a fixed role enum rather than dynamic role and permission tables.

The following tables shall not be introduced initially:

- roles.
- permissions.
- role_permissions.
- user_permissions.
- permission_groups.

Backend authorization policies shall enforce:

- Account eligibility.
- Role permissions.
- Task visibility.
- Current Assigner authority.
- Assignment eligibility.
- Employee management authority.
- Registration review authority.
- Private query relationship access.
- Historical access.
- Notification ownership.
- Business lifecycle restrictions.

Role information alone shall not establish access to every record.

---

## 34. Assignment Eligibility Requirements

| Assigning role | Head | HOD | Member |
|---|---|---|---|
| Admin | Yes | Yes | Yes |
| Head | No | No | Yes |
| HOD | No | No | Yes |
| Member | No | No | No |

The database shall support the required employee and task relationships.

Backend policies shall enforce the approved hierarchy.

Self-assignment shall remain prohibited.

No separate assignment permission mapping table shall be introduced.

Exceptional employee deletion transfer workflows shall preserve their separately approved eligibility restrictions.

---

## 35. Company Information Architecture

The software shall store company information through the existing task For field.

A separate company master entity shall not be introduced.

### Normalization requirements

1. Remove leading whitespace.
2. Remove trailing whitespace.
3. Collapse repeated applicable internal whitespace.
4. Convert the company value to uppercase.
5. Reject empty normalized values.
6. Enforce the approved maximum length of 150 characters.
7. Preserve valid company names.
8. Do not automatically merge similar company names.
9. Do not introduce fuzzy company matching as an authoritative identity mechanism.

### Example

| Submitted value | Stored normalized value |
|---|---|
| reliance industries | RELIANCE INDUSTRIES |
| Reliance Industries | RELIANCE INDUSTRIES |
| RELIANCE  INDUSTRIES | RELIANCE INDUSTRIES |

Company-based dashboard statistics shall use the normalized For field.

Company normalization shall not establish a separate company registration or management workflow.

---

## 36. Internal Identifier Architecture

Major business entities shall use UUIDv7 internal identifiers.

### Requirements

1. Internal identifiers shall be immutable.
2. Internal identifiers shall remain unique.
3. Internal identifiers shall never be reused.
4. Internal identifiers shall not be treated as authorization credentials.
5. Internal identifiers shall not be treated as authentication secrets.
6. Relationship identity shall remain independent of participant names or email addresses.
7. Historical identity shall remain independent of current account information.
8. Foreign keys shall reference authoritative internal identities.
9. UUIDv7 generation shall remain consistent across application components.

Supporting association tables may use appropriate composite keys.

Technical counter and revision tables may use natural composite keys where justified.

The exact UUIDv7 generation mechanism shall be finalized during physical database design based on the selected PostgreSQL version and application implementation.

---

## 37. Readable Task Identifier Architecture

The approved readable Task ID format shall be:

TASK-000001

### Examples

- TASK-000001
- TASK-000002
- TASK-000003
- TASK-000125
- TASK-100000

### Requirements

1. Task IDs shall use the TASK prefix.
2. Task IDs shall use sequential numeric values.
3. Numeric values shall use a minimum display width of six digits.
4. Values exceeding six digits shall remain valid without truncation.
5. Task IDs shall be unique.
6. Task IDs shall remain immutable.
7. Task IDs shall not be reused following permanent deletion.
8. Task IDs shall remain unchanged following reassignment.
9. Task IDs shall remain unchanged following Current Assigner transfer.
10. Task IDs shall remain unchanged following completion rejection.
11. Task IDs shall remain unchanged following resubmission.
12. Sequence gaps shall remain acceptable.
13. PostgreSQL sequence allocation shall support concurrent task generation.
14. Readable Task IDs shall not establish record authorization.
15. Sequence recovery shall prevent reuse of previously issued identifiers.

Exact physical storage of the numeric sequence and formatted identifier shall be finalized during logical database design.

---

## 38. Readable Registration Request Identifier Architecture

The approved readable Request ID format shall be:

REQ-000001

### Examples

- REQ-000001
- REQ-000002
- REQ-000015
- REQ-000028

### Requirements

1. Request IDs shall use the REQ prefix.
2. Request IDs shall use an independent sequential numeric allocation.
3. Numeric values shall use a minimum display width of six digits.
4. Values exceeding six digits shall remain valid without truncation.
5. Every legitimate registration request shall receive a unique Request ID.
6. Every legitimate reapplication shall receive a new Request ID.
7. Previous Request IDs shall remain immutable.
8. Request IDs shall not be reused.
9. Sequence gaps shall remain acceptable.
10. Request IDs shall not independently establish registration access.
11. Sequence recovery shall prevent reuse of previously issued identifiers.

Task and registration sequences shall remain independent.

---

## 39. Dashboard and Workload Calculation Architecture

Dashboard and workload statistics shall be calculated using authorized PostgreSQL queries.

Separate precomputed statistics tables shall not be introduced initially.

### Calculated information

| Information | Calculation basis |
|---|---|
| Total tasks | Authorized task records |
| Unfinished tasks | Authorized non-Completed task records |
| Assigned tasks | Assigned status |
| In Progress tasks | In Progress status |
| Under Review tasks | Under Review status |
| Reopened tasks | Reopened status |
| Completed tasks | Authorized visible Completed records |
| Urgent tasks | Urgent priority |
| Normal tasks | Normal priority |
| Assigned to Me | Current assigned employee |
| Managed by Me | Current Assigner |
| Employee workload | Applicable unfinished task assignments |
| Company statistics | Normalized For field |
| Task Age | Original generation timestamp |
| Completion percentage | Authorized task aggregation |
| Registration statistics | Authorized registration requests |
| Awaiting My Reply | Authorized query lifecycle and latest message metadata |
| Unread notifications | Personal unread notification records |
| Recent tasks | Authorized task generation ordering |

### Business rules

1. Every calculation shall enforce current authorization.
2. Hidden Completed tasks shall remain excluded.
3. Restricted HOD task information shall remain excluded where applicable.
4. Employee workload shall use the four approved unfinished statuses.
5. No workload capacity limit shall be introduced.
6. Dashboard counts and underlying filtered records shall use consistent authorization rules.
7. Dashboard statistics shall not expose unauthorized private query information.
8. Task Age shall not be interpreted as an overdue condition.
9. Dashboard calculations shall not create additional business records.
10. Performance shall be validated before introducing any materialized or precomputed statistics architecture.

---

## 40. Information That Shall Not Require Separate Business Tables

| Information | Approved representation |
|---|---|
| Employee roles | Fixed enum |
| Account status | Enum or constrained account state |
| Registration status | Enum |
| Task status | Enum |
| Task priority | Enum |
| Query status | Enum |
| Notification category | Enum |
| Notification event type | Enum or controlled event classification |
| Company information | Normalized For field |
| Employee workload | Authorized query |
| Dashboard statistics | Authorized query |
| Task Age | Calculated value |
| Unassigned condition | Nullable current assignee |
| Managed by Me | Current Assigner relationship |
| Assigned to Me | Current assigned employee relationship |
| Awaiting My Reply | Derived query condition |
| Unread notification count | Authorized aggregation |
| Completion percentage | Authorized aggregation |
| Task number allocation | PostgreSQL sequence |
| Request number allocation | PostgreSQL sequence |
| Query number allocation | Atomic per-task counter |
| Role permissions | Backend policies |

Exact physical enum and constraint definitions shall be finalized during logical and physical database design.

---

## 41. Database Normalization Requirements

The database shall target Third Normal Form where practical.

### Required separation

- Historical identity from live account access.
- Account information from local credentials.
- Local credentials from Google identity associations.
- Accounts from sessions.
- OTP challenges from pending email change requests.
- Current account information from registration request snapshots.
- Task requirements from assignment relationship history.
- Tasks from completion submissions.
- Private queries from query replies.
- Notifications from bulk affected-task associations.
- Personal notification records from deduplication receipts.
- Email outbox events from delivery attempt history.

### Approved or justified controlled duplication

- Registration submission snapshots.
- Current task assignment references alongside historical relationships.
- Latest query message author and timestamp.
- Atomic per-task query counter.
- Applicable task lifecycle timestamps.
- Notification safe summaries.
- Minimal deletion accountability snapshots.
- Synchronization revision values.
- Email processing counters.

Any controlled duplication shall have a defined authoritative source and transactional consistency requirement.

---

## 42. Data Ownership Requirements

| Entity | Logical ownership |
|---|---|
| account_identities | System-managed identity |
| accounts | Account owner with applicable management authority |
| password_credentials | Account security subsystem |
| google_identities | Authentication subsystem |
| sessions | Authenticated account |
| otp_challenges | Account security subsystem |
| email_change_requests | Authorized initiator and affected account |
| registration_requests | Applicant with authorized reviewer access |
| tasks | Current Assigner and authorized task visibility scope |
| assignment_relationships | System-managed task relationship |
| task_reassignment_history | Internal task accountability |
| completion_submissions | Submitting employee and authorized verification scope |
| task_queries | Original relationship participants |
| query_replies | Original relationship participants |
| notifications | Individual recipient |
| notification_effect_tasks | Notification recipient's authorized effect scope |
| notification_event_receipts | Internal notification infrastructure |
| email_outbox | Background email infrastructure |
| email_delivery_attempts | Technical delivery infrastructure |
| synchronization_revisions | Authorized synchronization scope |
| idempotency_records | Authorized operation scope |
| rate_limit_counters | Security infrastructure |
| employee_deletion_records | Internal accountability |
| task_deletion_records | Internal accountability |
| deletion_reconciliation_records | Recovery infrastructure |

Logical ownership shall not replace backend record-level authorization.

---

## 43. Historical Data Preservation Requirements

The database shall preserve approved historical information for:

- Previous registration requests.
- Previous registration decisions.
- Original task creator.
- Historical task assignment relationships.
- Previous task reassignment operations.
- Previous completion submissions.
- Completion rejection instructions.
- Historical private queries.
- Historical query replies.
- Approved employee deletion accountability.
- Approved task deletion accountability.

Historical preservation shall not imply historical access.

Historical records shall remain subject to current authorization and approved data retention policies.

The database shall not introduce complete task version history, complete profile modification history or general-purpose employee audit history.

---

## 44. Permanent Employee Deletion Requirements

Permanent employee deletion shall support the following effects within the applicable atomic business workflow:

1. Revalidate employee deletion authority.
2. Revalidate target employee eligibility.
3. Prevent deletion of protected default accounts.
4. Determine applicable unfinished personally assigned tasks.
5. Apply approved task transfer or unassignment rules.
6. Preserve applicable task lifecycle conditions.
7. Supersede completion submissions only where approved.
8. Preserve applicable unassigned Under Review submissions.
9. Transfer unfinished Current Assigner responsibilities to Head where required.
10. Preserve applicable historical assignment relationships.
11. Prevent inheritance of private query conversations.
12. Preserve historical completion records.
13. Enforce hidden Completed task requirements.
14. Revoke applicable sessions.
15. Remove reusable authentication credentials.
16. Remove active Google authentication associations.
17. Remove live account access.
18. Preserve required permanent identity references.
19. Persist required consolidated notifications.
20. Persist applicable synchronization revisions.
21. Persist approved employee deletion accountability.
22. Persist applicable local reconciliation information.
23. Persist applicable idempotency results.
24. Commit the complete operation atomically.

Permanent employee deletion shall not automatically cascade into deletion of required historical tasks, completion records or private query conversations.

---

## 45. Permanent Task Deletion Requirements

Permanent task deletion shall support the following effects:

1. Revalidate Current Assigner authority.
2. Revalidate eligible task status.
3. Revalidate applicable concurrency version.
4. Determine eligible notification recipient.
5. Persist minimal task deletion accountability.
6. Remove applicable private query replies.
7. Remove applicable private queries.
8. Remove applicable completion submissions.
9. Remove applicable task reassignment history.
10. Remove applicable assignment relationships.
11. Remove applicable notification-to-task associations.
12. Remove the task record.
13. Remove or invalidate applicable notification destinations.
14. Redact protected information from retained notifications.
15. Persist required deletion notification.
16. Persist applicable synchronization revisions.
17. Persist applicable local reconciliation information.
18. Persist applicable idempotency results.
19. Commit the complete operation atomically.

The exact dependency deletion order shall be finalized during physical database design.

No restorable task snapshot shall be retained.

---

## 46. Hidden Completed Task Requirements

The database shall support the approved hidden Completed task policy.

### Applicable scenarios

- An employee completes a task and is subsequently permanently deleted.
- An unassigned Under Review task belonging to a permanently deleted employee is subsequently accepted.

### Requirements

1. Applicable Completed task records shall remain internally preserved.
2. Applicable records shall remain inaccessible to every employee role.
3. Admin shall not receive a visibility override.
4. Applicable records shall be excluded from Task Log.
5. Applicable records shall be excluded from Dashboard statistics.
6. Applicable records shall be excluded from workload and completion calculations.
7. Applicable records shall be excluded from search results.
8. Applicable records shall be excluded from notification destinations.
9. Applicable private query information shall remain inaccessible.
10. Re-registration under a new identity shall not restore visibility.
11. The completed employee identity shall remain identifiable through authoritative completion information.
12. A nullable current assignee shall not bypass the hidden Completed policy.

Completed tasks generated by a deleted assigner for an otherwise eligible active employee shall not be hidden solely because the historical assigner was deleted.

---

## 47. Referential Integrity Requirements

The database shall enforce appropriate referential integrity for:

- Live accounts and permanent identities.
- Authentication credentials and live accounts.
- Google identities and live accounts.
- Sessions and live accounts.
- Registration requests and applicant identities.
- Tasks and ownership identities.
- Assignment relationships and tasks.
- Assignment relationship participants and permanent identities.
- Reassignment history and tasks.
- Completion submissions and tasks.
- Completion submissions and original relationships.
- Private queries and original relationships.
- Private queries and tasks.
- Query replies and private queries.
- Notifications and recipients.
- Bulk notification associations and tasks.
- Email delivery attempts and outbox events.
- Synchronization revisions and authorized scopes.

Historical identity references shall not be incorrectly configured to cascade when a live account is deleted.

Deletion accountability records shall remain independent of the business records that have been permanently deleted.

Exact foreign key actions shall be finalized during physical database design.

---

## 48. Uniqueness Requirements

The database shall enforce the following logical uniqueness requirements.

| Information | Required uniqueness scope |
|---|---|
| Internal entity identity | Applicable entity |
| Live account per identity | Permanent identity |
| Current normalized email | Existing live accounts |
| Google issuer and subject | Existing Google associations |
| Local password credential | Account |
| Secure session token digest | Session records |
| Readable Task ID | Tasks and non-reuse allocation policy |
| Readable Request ID | Registration requests and non-reuse allocation policy |
| Pending registration request | Applicant identity |
| Active email change request | Affected account |
| Active assignment relationship | Task |
| Active Pending completion submission | Task |
| Query number | Task and query number |
| Notification effect | Business event, recipient and event type |
| Bulk affected-task association | Notification and task |
| Email delivery attempt number | Outbox event and attempt number |
| Synchronization revision | Authorized scope and domain |
| Idempotency key | Actor scope, operation and key |

Exact partial unique indexes, composite keys and constraint definitions shall be finalized during physical database design.

---

## 49. Information That Shall Not Be Unique

The following values shall not receive inappropriate uniqueness constraints:

- Employee Full Name.
- Historical registration email snapshots.
- Historical proposed email addresses.
- Task Title.
- Task Description.
- Task For value.
- Task Date.
- Task Priority.
- Identical intentional task requirements.
- Query message content.
- Query reply content.
- Completion remarks.
- Notification title.
- Notification summary.

Accidental duplicate mutations shall be prevented through operation-level idempotency rather than unnecessary business content uniqueness constraints.

---

## 50. Transaction Management Requirements

The database shall support atomic transactions for:

- Initial registration submission.
- Registration reapplication.
- Registration approval.
- Registration rejection.
- Task generation.
- Task modification.
- Deliberate task opening.
- Task reassignment.
- Unassigned task recovery.
- Permanent task deletion.
- Completion submission.
- Completion acceptance.
- Completion rejection.
- Completion resubmission.
- Private query creation.
- Private query reply.
- Private query resolution.
- Private query reopening.
- Employee role modification.
- Permanent employee deletion.
- Automatic Current Assigner transfer.
- Employee profile modification.
- Email change initiation.
- Email verification and modification.
- Password modification.
- Password reset.
- Notification read-state modification.
- Notification deletion.
- Mark All as Read.
- Clear All notifications.

Required business changes, notifications, outbox events, synchronization revisions and applicable idempotency results shall participate in the corresponding transaction.

External provider calls shall not occur inside these business transactions.

---

## 51. Concurrency Management Requirements

The database shall support optimistic concurrency and selective row locking.

### Required protected scenarios

- Concurrent registration reapplication.
- Concurrent registration approval and rejection.
- Concurrent email ownership changes.
- Concurrent OTP verification.
- Concurrent task modification.
- Concurrent task reassignment.
- Concurrent task deletion.
- Concurrent completion verification.
- Concurrent employee deletion.
- Concurrent employee role modification.
- Concurrent query creation.
- Concurrent query replies.
- Concurrent query resolution and reopening.
- Concurrent notification creation and deletion.
- Concurrent Mark All as Read.
- Concurrent Clear All notifications.
- Concurrent outbox worker claims.
- Concurrent synchronization revision updates.
- Concurrent idempotency requests.
- Concurrent rate limit counter updates.

The first valid committed operation shall determine the authoritative outcome where conflicting operations cannot both succeed.

Independent valid operations shall remain permitted.

Exact isolation levels, row-locking strategy, deterministic lock ordering, deadlock handling and transaction retry policies shall be finalized during Transaction and Concurrency Design.

---

## 52. Database Security Requirements

The database shall support the following protections:

- Secure database connections.
- Least-privilege database access.
- Restricted authentication credential access.
- Restricted session storage access.
- Secure password hash storage.
- Secure OTP verification representation.
- Protected sensitive outbox payloads.
- Restricted worker database permissions.
- Parameterized database queries.
- Controlled Prisma raw SQL usage.
- Protection against SQL injection.
- Protection against unauthorized mass assignment.
- Controlled schema migrations.
- Protected database backups.
- Sensitive technical log redaction.
- Separation of development, staging and production databases.
- Controlled database administrative access.
- Restricted access to internal accountability records.

Database access alone shall not replace the application's record-level authorization policies.

Exact database roles, grants, encryption mechanisms and credential rotation policies shall be finalized during Security Architecture.

---

## 53. Data Retention Requirements

| Entity or information | Retention requirement |
|---|---|
| Permanent identity references | Preserve required historical references |
| Live accounts | Until approved permanent deletion |
| Password credentials | While applicable local credentials remain established |
| Google identities | While applicable secure associations remain active |
| Sessions | Until expiration, revocation and controlled cleanup |
| OTP challenges | Short-lived security retention and controlled cleanup |
| Email change requests | Applicable workflow and approved security retention |
| Registration requests | Preserve approved registration history |
| Tasks | Until approved permanent deletion |
| Assignment relationships | Preserve applicable history until task deletion |
| Reassignment history | Preserve applicable history until task deletion |
| Completion submissions | Preserve applicable history until task deletion |
| Private queries | Preserve applicable history until task deletion |
| Query replies | Preserve applicable history until task deletion |
| Notifications | Until manually deleted, subject to account deletion and privacy requirements |
| Notification effect associations | While applicable notification and task references remain |
| Notification event receipts | Preserve required deduplication guarantees |
| Email outbox | Approved operational and security retention |
| Email delivery attempts | Approved technical retention |
| Synchronization revisions | While applicable synchronization scope remains required |
| Idempotency records | 24 hours |
| Rate limit counters | Applicable technical window and cleanup period |
| Employee deletion records | Approved minimal accountability retention |
| Task deletion records | Approved minimal accountability retention |
| Deletion reconciliation records | Required recovery reconciliation period |
| Database backups | 30 days |

Exact retention durations not previously approved shall be finalized during physical database design, Security Architecture and Infrastructure Design.

Historical preservation shall not imply indefinite retention of unnecessary personal or security information.

---

## 54. Date and Timestamp Requirements

### Calendar dates

Task Date shall be stored using an appropriate calendar-date representation without a time component.

Task Date shall not be shifted because of timezone conversion.

### Timestamps

Business event timestamps shall represent authoritative instants and shall be stored consistently in UTC.

Applicable timestamps include:

- Account creation.
- Registration submission.
- Registration decision.
- Task generation.
- Task assignment.
- Task modification.
- Completion submission.
- Completion verification.
- Query creation.
- Query reply.
- Query resolution.
- Query reopening.
- Notification creation.
- Notification read state.
- Email change initiation.
- OTP issuance and expiration.
- Session creation and expiration.
- Employee deletion.
- Task deletion.

### Display requirements

| Parameter | Requirement |
|---|---|
| Application timezone | Asia/Kolkata |
| Calendar date display | DD/MM/YYYY |
| API date representation | Finalized during API Design |
| Timestamp precision | Finalized during physical database design |

Backend-generated timestamps shall remain authoritative for business operations.

---

## 55. Database Indexing Requirements

The physical database design shall provide appropriate indexes for:

- Live account email lookup.
- Google identity lookup.
- Session token lookup.
- Session expiration cleanup.
- Registration request status.
- Applicant registration history.
- Task ID lookup.
- Task status.
- Task priority.
- Current Assigner.
- Current assigned employee.
- Task Date.
- Task generation timestamp.
- Company-based task filtering.
- Assignment relationship lookup.
- Active assignment relationship enforcement.
- Completion verification.
- Completion submission history.
- Private query lookup.
- Query reply ordering.
- Notification recipient.
- Notification unread state.
- Notification ordering.
- Notification category.
- Notification deduplication.
- Outbox processing eligibility.
- Worker lease expiration.
- Email delivery attempt history.
- Synchronization revision lookup.
- Idempotency lookup and cleanup.
- Rate limit counter lookup and cleanup.
- Deletion reconciliation.

Indexes shall be justified by actual query patterns and integrity requirements.

Unnecessary indexes that increase write overhead shall be avoided.

Exact index definitions shall be finalized during Indexing and Query Optimization.

---

## 56. Database Migration Requirements

The database shall use Prisma migrations with controlled PostgreSQL SQL migrations where necessary.

### Requirements

1. Database schema changes shall remain version-controlled.
2. Production schema changes shall use reviewed migrations.
3. Migration history shall remain consistent across environments.
4. Destructive schema changes shall require explicit review.
5. Database constraints unsupported by Prisma schema syntax shall use reviewed SQL migrations.
6. Partial unique indexes shall be implemented where required.
7. Applicable check constraints shall be implemented.
8. Foreign key behaviour shall be explicitly defined.
9. PostgreSQL sequences shall be managed through migrations.
10. Protected default Admin and Head accounts shall use secure initialization.
11. Default credentials shall not be hardcoded into source control.
12. Development test data shall remain separate from production data.
13. Migration recovery procedures shall be documented.
14. Database restoration shall include migration consistency validation.
15. Sequence allocation shall be reconciled following recovery.
16. Permanent deletion reconciliation shall occur before restored production access.

Exact migration commands and schema implementation shall be finalized during Migration and Seeding Strategy.

---

## 57. Explicitly Excluded Database Entities

The following separate business entities shall not be introduced initially:

- Dynamic roles.
- Dynamic permissions.
- Role-permission mappings.
- Company master records.
- Organization management.
- Multi-tenant workspaces.
- Departments as independent business entities.
- Task categories.
- Task tags.
- Task attachments.
- Task comments outside approved private queries.
- Subtasks.
- Task dependencies.
- Recurring tasks.
- Scheduled task assignments.
- Task deadlines.
- Overdue task records.
- Task drafts.
- Time tracking.
- Employee attendance.
- GPS tracking.
- Employee location history.
- Employee workload capacity configuration.
- Employee performance rankings.
- General-purpose audit logs.
- Restorable deleted task archives.
- Restorable deleted employee accounts.
- Notification preferences.
- Notification subscriptions.
- Notification broadcasting.
- Report generation history.
- Export history.
- Precomputed dashboard statistics.
- Precomputed employee workload tables.
- Application-issued JWT refresh token records.
- Separate Redis-backed business data.

Technical application logs and operational monitoring shall remain independent of employee-facing audit functionality.

---

## 58. Database Requirements Acceptance Tests — Identity and Security

| Test ID | Scenario | Expected result |
|---|---|---|
| DB-REQ-TC-001 | Initial applicant created | Unique permanent identity established |
| DB-REQ-TC-002 | Live account created | Correct permanent identity referenced |
| DB-REQ-TC-003 | Duplicate live account for identity attempted | Rejected |
| DB-REQ-TC-004 | Duplicate normalized live email attempted | Rejected |
| DB-REQ-TC-005 | Employee name modified | Identity unchanged |
| DB-REQ-TC-006 | Employee email modified | Identity unchanged |
| DB-REQ-TC-007 | Employee role modified | Identity unchanged |
| DB-REQ-TC-008 | Employee permanently deleted | Live access removed |
| DB-REQ-TC-009 | Historical employee references retrieved internally | Required references preserved |
| DB-REQ-TC-010 | Deleted employee registers again | New identity established |
| DB-REQ-TC-011 | New identity attempts previous account access | Rejected |
| DB-REQ-TC-012 | Google-only account established | Local password credential not mandatory |
| DB-REQ-TC-013 | Duplicate Google issuer and subject attempted | Rejected |
| DB-REQ-TC-014 | Matching email without secure linking | No automatic account merge |
| DB-REQ-TC-015 | Password successfully changed | Applicable sessions revoked |
| DB-REQ-TC-016 | OTP verification repeated after consumption | Rejected |
| DB-REQ-TC-017 | OTP expires | Verification rejected |
| DB-REQ-TC-018 | OTP superseded | Previous challenge rejected |
| DB-REQ-TC-019 | Five failed OTP attempts exhausted | Further verification rejected for challenge |
| DB-REQ-TC-020 | Email change request expires before OTP | Verification rejected |
| DB-REQ-TC-021 | OTP resent | Pending email change expiry unchanged |
| DB-REQ-TC-022 | Concurrent email ownership conflict | Only valid committed ownership retained |

---

## 59. Database Requirements Acceptance Tests — Registration

| Test ID | Scenario | Expected result |
|---|---|---|
| DB-REQ-TC-023 | Initial registration submitted | Unique Request ID created |
| DB-REQ-TC-024 | Rejected applicant reapplies | New Request ID created |
| DB-REQ-TC-025 | Reapplication submitted | Existing applicant identity preserved |
| DB-REQ-TC-026 | Reapplication changes requested role | Previous request snapshot unchanged |
| DB-REQ-TC-027 | Reapplication changes Full Name | Previous request snapshot unchanged |
| DB-REQ-TC-028 | Valid verified email reused | No unnecessary verification challenge |
| DB-REQ-TC-029 | Duplicate Pending request attempted | Rejected |
| DB-REQ-TC-030 | Active employee attempts registration | Rejected |
| DB-REQ-TC-031 | Concurrent approval and rejection | One committed decision |
| DB-REQ-TC-032 | Registration approved | Existing identity activated |
| DB-REQ-TC-033 | Registration approved | Restricted sessions revoked |
| DB-REQ-TC-034 | Registration rejected | Previous request preserved |

---

## 60. Database Requirements Acceptance Tests — Tasks and Assignment

| Test ID | Scenario | Expected result |
|---|---|---|
| DB-REQ-TC-035 | Task successfully generated | Unique readable Task ID created |
| DB-REQ-TC-036 | Concurrent task generation | Unique Task IDs |
| DB-REQ-TC-037 | Duplicate task title used | Permitted |
| DB-REQ-TC-038 | Intentional identical task generated | Permitted with new operation identity |
| DB-REQ-TC-039 | Duplicate generation request replayed | No duplicate task |
| DB-REQ-TC-040 | Company value normalized | Approved uppercase representation stored |
| DB-REQ-TC-041 | Task Date set in future | Accepted |
| DB-REQ-TC-042 | Task generated | Exactly one eligible employee assigned |
| DB-REQ-TC-043 | Task generated | Initial query counter zero |
| DB-REQ-TC-044 | Task reassigned | Original Creator unchanged |
| DB-REQ-TC-045 | Task reassigned | Readable Task ID unchanged |
| DB-REQ-TC-046 | Task reassigned | Previous relationship becomes historical |
| DB-REQ-TC-047 | Task reassigned | New relationship established |
| DB-REQ-TC-048 | Previous employee receives same task again | New relationship identity created |
| DB-REQ-TC-049 | Same-employee reassignment attempted | Rejected |
| DB-REQ-TC-050 | Under Review task ordinary reassignment attempted | Rejected |
| DB-REQ-TC-051 | Completed task ordinary deletion attempted | Rejected |
| DB-REQ-TC-052 | Employee deletion leaves task unassigned | No active assignment relationship |
| DB-REQ-TC-053 | Current Assigner automatically transferred | Applicable task status preserved |
| DB-REQ-TC-054 | Task permanently deleted | Approved minimal accountability preserved |

---

## 61. Database Requirements Acceptance Tests — Completion Verification

| Test ID | Scenario | Expected result |
|---|---|---|
| DB-REQ-TC-055 | Completion submitted | Independent completion record created |
| DB-REQ-TC-056 | Second active Pending submission attempted | Rejected |
| DB-REQ-TC-057 | Completion rejected | Rejection information preserved |
| DB-REQ-TC-058 | Completion resubmitted | New completion record created |
| DB-REQ-TC-059 | Completion accepted | Completed state established |
| DB-REQ-TC-060 | Employee deletion transfer occurs | Applicable Pending submission superseded |
| DB-REQ-TC-061 | Employee deletion without transfer occurs | Applicable Pending submission preserved |
| DB-REQ-TC-062 | Current Assigner transferred | Applicable submission preserved |
| DB-REQ-TC-063 | Unassigned Under Review recovery attempted | Rejected |
| DB-REQ-TC-064 | Deleted employee's submission accepted | Hidden Completed task preserved |
| DB-REQ-TC-065 | Hidden Completed task queried by Admin | Excluded |
| DB-REQ-TC-066 | Concurrent completion decisions | One valid committed outcome |

---

## 62. Database Requirements Acceptance Tests — Private Queries

| Test ID | Scenario | Expected result |
|---|---|---|
| DB-REQ-TC-067 | First query created | Query number one |
| DB-REQ-TC-068 | Concurrent eligible queries created | Unique task-specific query numbers |
| DB-REQ-TC-069 | Query creation transaction fails | Counter and query changes rolled back |
| DB-REQ-TC-070 | Query reply created | Existing query number preserved |
| DB-REQ-TC-071 | Query reopened | Existing query number preserved |
| DB-REQ-TC-072 | Task reassigned | Query counter not reset |
| DB-REQ-TC-073 | Historical query accessed by replacement employee | Rejected |
| DB-REQ-TC-074 | Historical query accessed by unrelated Admin | Rejected |
| DB-REQ-TC-075 | Historical relationship becomes read-only | Communication mutations rejected |
| DB-REQ-TC-076 | Query reply successfully committed | Latest message metadata updated |
| DB-REQ-TC-077 | Query resolved | No task status modification |
| DB-REQ-TC-078 | Task permanently deleted | Queries and replies removed |

---

## 63. Database Requirements Acceptance Tests — Notifications and Email

| Test ID | Scenario | Expected result |
|---|---|---|
| DB-REQ-TC-079 | Business operation requires notification | Notification persisted before commit |
| DB-REQ-TC-080 | Notification transaction remains uncommitted | Notification unavailable to independent readers |
| DB-REQ-TC-081 | Business transaction commits | Notification becomes available |
| DB-REQ-TC-082 | Required notification persistence fails | Business transaction rolled back |
| DB-REQ-TC-083 | Required email outbox persistence fails | Business transaction rolled back |
| DB-REQ-TC-084 | Notification deleted and original operation replayed | Notification not recreated |
| DB-REQ-TC-085 | Bulk operation affects multiple tasks for one recipient | Consolidated notification created |
| DB-REQ-TC-086 | Bulk notification created | Applicable task associations preserved |
| DB-REQ-TC-087 | Notification individually deleted | Linked task preserved |
| DB-REQ-TC-088 | Task permanently deleted | Applicable notification associations removed |
| DB-REQ-TC-089 | Private query notification stored | Actual message content absent |
| DB-REQ-TC-090 | Two workers claim same outbox event | One valid processing owner |
| DB-REQ-TC-091 | Worker lease expires | Eligible event recoverable |
| DB-REQ-TC-092 | Stale worker attempts update | Rejected |
| DB-REQ-TC-093 | Email delivery retried | Separate applicable attempt history |
| DB-REQ-TC-094 | Maximum attempts exhausted | Terminal failure recorded |
| DB-REQ-TC-095 | OTP expires before delivery eligibility check | Delivery not initiated |
| DB-REQ-TC-096 | Provider accepts email | Provider acceptance recorded without inbox guarantee |

---

## 64. Database Requirements Acceptance Tests — Infrastructure and Recovery

| Test ID | Scenario | Expected result |
|---|---|---|
| DB-REQ-TC-097 | Required synchronization revision persistence fails | Business transaction rolled back |
| DB-REQ-TC-098 | Private query revision requested by unrelated employee | No unauthorized activity disclosed |
| DB-REQ-TC-099 | Same idempotency key and payload replayed | Existing committed outcome preserved |
| DB-REQ-TC-100 | Same idempotency key with different payload | Conflict |
| DB-REQ-TC-101 | Idempotency replay after authorization loss | Protected information withheld |
| DB-REQ-TC-102 | Concurrent rate limit counter updates | Atomic count maintained |
| DB-REQ-TC-103 | Failed verification business transaction rolls back | Required failed attempt count preserved |
| DB-REQ-TC-104 | Employee permanently deleted | Minimal accountability persisted |
| DB-REQ-TC-105 | Task permanently deleted | No restorable task snapshot retained |
| DB-REQ-TC-106 | Historical identity remains referenced | Live account deletion does not destroy required history |
| DB-REQ-TC-107 | Older database backup restored | Independent deletion reconciliation required before access |
| DB-REQ-TC-108 | Restored session credentials encountered | Invalidated according to recovery policy |
| DB-REQ-TC-109 | Sequence state restored from older recovery point | Previously issued identifiers not reused |
| DB-REQ-TC-110 | Dashboard statistics calculated | Only authorized records included |

This document establishes 110 numbered database requirements acceptance test specifications.

These are proposed implementation validation cases, not executed test results.

---

## 65. Pending Conceptual Database Design Decisions

The subsequent Conceptual Database Design shall finalize:

- Complete entity relationships.
- Relationship cardinalities.
- Mandatory relationships.
- Optional relationships.
- Multiple actor references to permanent identities.
- Historical relationship ownership.
- Active assignment relationship representation.
- Registration history relationships.
- Completion submission relationships.
- Private query relationship boundaries.
- Notification recipient relationships.
- Bulk notification associations.
- Infrastructure entity relationships.
- Complete conceptual Entity Relationship Diagram.

---

## 66. Pending Logical Database Design Decisions

The subsequent Logical Database Design shall finalize:

- Complete table column definitions.
- Primary key definitions.
- Foreign key definitions.
- Composite key definitions.
- Logical enum definitions.
- Mandatory fields.
- Optional fields.
- Default values.
- Logical uniqueness rules.
- Data dictionary.
- Authoritative data ownership.
- Controlled denormalization requirements.
- Logical deletion behaviour.
- Cross-entity consistency requirements.

---

## 67. Pending Physical Database Design Decisions

The subsequent Physical Database Design shall finalize:

- PostgreSQL version.
- PostgreSQL data types.
- UUIDv7 generation mechanism.
- Timestamp precision.
- Numeric sequence definitions.
- Readable identifier storage.
- Partial unique indexes.
- Check constraints.
- Foreign key deletion actions.
- Composite foreign keys.
- Physical account email normalization.
- Physical historical identity representation.
- Completion submission state representation.
- Notification event receipt retention.
- Outbox processing indexes.
- Worker lease fencing.
- Synchronization revision storage.
- Idempotency fingerprint representation.
- Rate limit counter representation.
- Notification bulk operation cutoff.
- Physical cleanup mechanisms.
- Prisma-supported constraints.
- Custom PostgreSQL migration requirements.

---

## 68. Pending Security Architecture Decisions

The subsequent Security Architecture shall finalize:

- Argon2id parameters.
- Maximum password length.
- Password normalization policy.
- Compromised-password service implementation.
- Secure session token generation.
- Session expiration and inactivity timeout.
- Recent reauthentication freshness.
- OTP secure verification representation.
- OTP payload encryption.
- Sensitive outbox payload protection.
- Google identity linking implementation.
- Rate limit thresholds.
- Database access roles.
- Database credential management.
- Security-related data retention.
- Sensitive information cleanup.
- Database connection encryption.
- Operational security monitoring.

---

## 69. Pending Infrastructure Decisions

The subsequent Infrastructure and Deployment Design shall finalize:

- PostgreSQL hosting provider.
- Database version availability.
- Database instance sizing.
- Database connection pool sizing.
- Database high-availability configuration.
- Database failover.
- Backup storage.
- Point-in-time recovery configuration.
- Independent durable deletion reconciliation.
- Recovery-time identifier reconciliation.
- Worker replica count.
- Database monitoring.
- Storage growth monitoring.
- Outbox backlog monitoring.
- Operational alert thresholds.
- Production recovery procedures.

---

## 70. Database Requirements Definition of Done

Stage 13.1 shall be considered complete at the design level when:

- Database architecture decisions are approved.
- Account identity architecture is approved.
- Role storage architecture is approved.
- Company storage architecture is approved.
- Readable identifier formats are approved.
- Dashboard calculation architecture is approved.
- Email delivery attempt architecture is approved.
- Shared rate limiting architecture is approved.
- Notification deduplication architecture is approved.
- Initial entity inventory is documented.
- Every entity purpose is documented.
- Every entity's logical information requirements are documented.
- Applicable business rules are documented.
- Historical preservation requirements are documented.
- Permanent deletion requirements are documented.
- Database-wide integrity requirements are documented.
- Security requirements are documented.
- Retention requirements are documented.
- Excluded entities are documented.
- Pending technical decisions are documented.
- Database requirements acceptance tests are specified.
- Additional requirements are confirmed as none.

---

## 71. Final Approval Record

| Approval item | Status |
|---|---|
| Separate permanent identity and live account tables | Approved |
| Fixed role enum and backend permission policies | Approved |
| Normalized For field within tasks | Approved |
| TASK-000001 identifier format | Approved |
| REQ-000001 identifier format | Approved |
| Authorized dashboard and workload calculations | Approved |
| Separate email delivery attempts table | Approved |
| PostgreSQL-backed rate limiting | Approved |
| Separate notification event receipt records | Approved |
| Initial 25-table design baseline | Accepted for subsequent design |
| Additional requirements | None |
| Database requirements analysis | Finalized at design level |
| Conceptual database design | Pending |
| Logical database design | Pending |
| Physical database design | Pending |
| Prisma schema implementation | Pending |
| Database implementation | Pending |
| Database testing | Pending |
| Production approval | Pending |

---

## 72. Final Authoritative Statement

The software shall use PostgreSQL as its authoritative relational database with Prisma as the primary ORM.

The approved database architecture shall separate permanent historical identity from live account access, preserve approved business history, enforce transactional consistency, prevent duplicate mutations, support secure authentication and maintain relationship-based private query privacy.

The initial database design baseline shall contain 25 entities across seven functional groups.

Fixed employee roles, normalized company information, authorized database statistics, PostgreSQL-backed rate limiting, independent email delivery attempt history and separate notification deduplication receipts shall remain the approved implementation approaches.

The database shall support all approved task management, registration, employee management, completion verification, private query, notification and account security workflows without introducing additional business functionality.

This document establishes the requirements and entity identification baseline. It does not constitute a completed physical database schema, successful implementation or production approval.

**Document ID:** DB-DES-001

**Version:** 1.0

**Final status:** Stage 13.1 — Approved and Finalized at Design Level.

**END OF DATABASE REQUIREMENTS ANALYSIS AND ENTITY IDENTIFICATION.**