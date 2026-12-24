# CONCEPTUAL DATABASE DESIGN AND COMPLETE ERD

## 1. Document Information

| Property | Details |
|---|---|
| Document ID | DB-DES-002 |
| Document Name | Conceptual Database Design and Complete ERD |
| Development Stage | 13.2 |
| Version | 1.0 |
| Status | Finalized at Design Level |
| Database Management System | PostgreSQL |
| ORM | Prisma |
| Architecture | Modular Monolith |
| Total Database Entities | 25 |
| Previous Stage | Database Requirements Analysis and Entity Identification |
| Next Stage | Logical Table Design and Complete Data Dictionary |
| Implementation Status | Pending |
| Production Approval | Pending Implementation and Testing |

---

## 2. Purpose

This document defines the complete conceptual database architecture of the software.

It establishes:

- Database entity relationships.
- Relationship cardinalities.
- Mandatory and optional relationships.
- Permanent and temporary entity dependencies.
- Historical record preservation.
- Account identity architecture.
- Task ownership architecture.
- Assignment relationship lifecycle.
- Completion submission relationships.
- Private query ownership.
- Notification relationships.
- Email delivery relationships.
- Synchronization relationships.
- Idempotency relationships.
- Permanent deletion dependencies.
- Cross-entity integrity requirements.
- Conceptual database enforcement strategies.

This document shall serve as the foundation for logical database design, physical database design, Prisma schema development, SQL migrations and database acceptance testing.

---

## 3. Reference Documents

The conceptual database design shall comply with the approved versions of:

1. Functional Requirements Document.
2. Non-Functional Requirements Document.
3. Role and Permission Matrix.
4. Business Workflow Specifications.
5. Exceptional Scenario Specifications.
6. Technology Stack Specification.
7. High-Level Design.
8. Low-Level Design.
9. Approved LLD Corrections 1–10.
10. Database Requirements Analysis and Entity Identification.
11. Approved conceptual database design decisions.

Any future modification affecting these requirements shall be documented and approved before implementation.

---

## 4. Finalized Architectural Decisions

| Decision | Approved Approach |
|---|---|
| Assignment relationship after completion | Retain the final active relationship while the assignee remains current |
| Completed task communication | Independently prohibited by Completed status |
| Authoritative completed employee | Employee identity referenced by the Accepted completion submission |
| Notification destinations | Explicit typed optional foreign keys |
| Synchronization revisions | One revision per live account and domain |
| Pre-registration OTP | Identity-independent challenges bound to secure registration scopes |
| Current assignment information | Stored on tasks alongside immutable assignment relationships |
| Assignment consistency | Transactionally maintained |
| Integrity enforcement | Declarative database constraints and transactional policies |
| Database triggers | Introduced only when justified |
| Permanent identity preservation | Minimal permanent identity records |
| Historical identity deletion | Restricted while required historical references exist |
| Additional requirements | None |

All eight conceptual design decisions have been approved.

---

## 5. Database Design Principles

The database shall follow these principles:

1. PostgreSQL shall be the authoritative persistent data source.
2. Every major business entity shall have a unique internal identity.
3. Historical identity references shall remain independent of live account access.
4. Business relationships shall be explicitly represented.
5. Database relationships shall not independently grant authorization.
6. Historical assignment relationships shall remain immutable.
7. Current assignment information shall remain consistent with active relationships.
8. Private communication shall remain restricted to original participants.
9. Business operations shall maintain transactional consistency.
10. Required notifications shall be persisted before transaction commit.
11. Notifications shall become available to recipients only after successful commit.
12. External email delivery shall occur outside business transactions.
13. Permanent task deletion shall remove dependent business information.
14. Permanent employee deletion shall preserve required historical business relationships.
15. Dashboard statistics shall be calculated from authorized database queries.
16. Redundant persistent information shall be minimized.
17. Database constraints shall enforce integrity wherever practical.
18. Complex business invariants shall be enforced through centralized transactional policies.
19. Historical records shall not provide unauthorized access to current or deleted accounts.
20. No additional business functionality shall be introduced through database design.

---

## 6. Complete Database Entity Inventory

### Group A — Identity and Account Security

| No. | Entity |
|---|---|
| 1 | account_identities |
| 2 | accounts |
| 3 | password_credentials |
| 4 | google_identities |
| 5 | sessions |
| 6 | otp_challenges |
| 7 | email_change_requests |

### Group B — Registration Management

| No. | Entity |
|---|---|
| 8 | registration_requests |

### Group C — Task and Assignment Management

| No. | Entity |
|---|---|
| 9 | tasks |
| 10 | assignment_relationships |
| 11 | task_reassignment_history |

### Group D — Completion Verification

| No. | Entity |
|---|---|
| 12 | completion_submissions |

### Group E — Private Query Management

| No. | Entity |
|---|---|
| 13 | task_queries |
| 14 | query_replies |

### Group F — Notification and Email Management

| No. | Entity |
|---|---|
| 15 | notifications |
| 16 | notification_effect_tasks |
| 17 | notification_event_receipts |
| 18 | email_outbox |
| 19 | email_delivery_attempts |

### Group G — Infrastructure and Accountability

| No. | Entity |
|---|---|
| 20 | synchronization_revisions |
| 21 | idempotency_records |
| 22 | rate_limit_counters |
| 23 | employee_deletion_records |
| 24 | task_deletion_records |
| 25 | deletion_reconciliation_records |

**Total database entities: 25**

---

## 7. Database Entity Group Distribution

| Entity Group | Number of Entities |
|---|---:|
| Identity and Account Security | 7 |
| Registration Management | 1 |
| Task and Assignment Management | 3 |
| Completion Verification | 1 |
| Private Query Management | 2 |
| Notification and Email Management | 5 |
| Infrastructure and Accountability | 6 |
| Total | 25 |

---

## 8. Relationship Terminology

| Relationship | Meaning |
|---|---|
| 1:1 | Exactly one associated record |
| 1:0..1 | Zero or one associated record |
| 1:1..N | One or more associated records |
| 1:0..N | Zero or more associated records |
| M:N | Many-to-many relationship |
| Mandatory | A dependent record must possess the applicable reference |
| Optional | A dependent record may exist without the applicable reference |
| Conditional | Reference requirements depend on the record purpose or state |
| Immutable | Established reference cannot subsequently change |
| Historical | Reference remains preserved after operational access ends |

---

# PART A — IDENTITY AND ACCOUNT SECURITY

## 9. Permanent Identity Architecture

The software shall maintain two separate identity-related entities:

- account_identities
- accounts

The account_identities entity shall represent permanent historical identity.

The accounts entity shall represent the existing live applicant or employee account.

This separation shall allow the software to permanently remove operational account access without destroying required historical business references.

---

## 10. Account Identities Entity

Entity: account_identities

Purpose:

- Maintain a permanent internal identity.
- Provide historical references for business records.
- Distinguish original and subsequently registered accounts.
- Support historical accountability.
- Preserve identity references after permanent employee deletion.

Conceptual requirements:

- Every identity shall possess a unique immutable identifier.
- UUIDv7 shall be used for internal account identity.
- An identity may have zero or one live account.
- A permanently deleted identity shall not possess a live account.
- A permanently deleted identity shall not be reactivated.
- Historical identity references shall not provide authentication access.
- Only necessary historical identity information shall be retained.
- Identity removal shall be restricted while required historical references exist.

The permanent identity entity shall not serve as a credential store.

---

## 11. Accounts Entity

Entity: accounts

Purpose:

- Represent an existing applicant or employee.
- Maintain current account information.
- Maintain current account eligibility.
- Maintain current employee role.
- Support authentication and authorization.

Relationships:

- Every account belongs to exactly one permanent identity.
- One permanent identity may possess a maximum of one live account.
- One account may possess zero or one local password credential.
- One account may possess zero or one Google identity association.
- One account may possess multiple sessions.
- One account may receive multiple personal notifications.
- One account may possess multiple synchronization domain revisions.

Live accounts may represent restricted applicants or approved active employees.

The existence of an account record shall not independently establish employee access.

---

## 12. Permanent Identity and Live Account Relationship

Relationship:

account_identities → accounts

Cardinality:

1:0..1

Rules:

1. Every live account must reference a permanent identity.
2. One permanent identity cannot possess multiple live accounts.
3. Permanent identity identifiers shall never be reassigned.
4. Account deletion shall not delete the permanent identity.
5. Historical business records shall reference permanent identities where preservation is required.
6. Deleted identities shall not be reused during registration.
7. Live account information shall remain separate from historical identity information.

---

## 13. Permanent Employee Identity Lifecycle

### Initial registration

- Establish a new permanent identity.
- Establish the associated live applicant account.
- Create the initial registration request.
- Maintain restricted account eligibility.

### Registration approval

- Preserve the existing permanent identity.
- Activate the existing account as an approved employee.
- Establish the approved employee role.
- Revoke restricted applicant sessions.

### Permanent employee deletion

- Preserve the original permanent identity.
- Remove the live account.
- Remove authentication associations.
- Revoke sessions.
- Preserve required historical business references.
- Record permanent deletion accountability.

### Registration after previous permanent deletion

- Establish a completely new permanent identity.
- Establish a new live applicant account.
- Require applicable email verification.
- Create a new registration request.
- Require new approval.
- Prevent access to historical records belonging to the previous identity.

Reusing the same email address shall not establish a relationship with the previous deleted identity.

---

## 14. Password Credentials Entity

Entity: password_credentials

Purpose:

Maintain established local authentication credentials.

Relationship:

accounts → password_credentials

Cardinality:

1:0..1

Rules:

- Every password credential belongs to exactly one live account.
- One account may possess a maximum of one current local password credential.
- Google-only accounts shall not require a local password credential.
- Password credentials shall not reference deleted accounts.
- Account deletion shall remove associated password credentials.
- Password replacement shall follow approved account security requirements.
- Plaintext passwords shall never be persisted.

Exact hashing parameters and credential fields shall be finalized during security and physical database design.

---

## 15. Google Identities Entity

Entity: google_identities

Purpose:

Maintain the secure association between a live account and its Google authentication identity.

Relationship:

accounts → google_identities

Cardinality:

1:0..1

Rules:

- Every Google association belongs to exactly one live account.
- A live account may possess a maximum of one Google association.
- Google identity shall be established using the verified provider identity.
- Google provider identity shall remain independent of the application email address.
- A matching email address shall not automatically merge identities.
- Account deletion shall remove the active Google association.
- A new registration shall not inherit the deleted account's association.
- Google-only accounts shall not be required to establish local passwords.

---

## 16. Sessions Entity

Entity: sessions

Purpose:

Maintain backend-managed server-side authentication sessions.

Relationship:

accounts → sessions

Cardinality:

1:0..N

Rules:

- Every session belongs to exactly one live account.
- One account may possess multiple sessions.
- Session validity shall depend on current account eligibility.
- Restricted applicant sessions shall not grant employee permissions.
- Registration approval shall revoke existing restricted sessions.
- Password change and password recovery shall revoke applicable sessions.
- Committed email changes shall revoke target account sessions.
- Permanent employee deletion shall revoke and remove associated sessions.
- Role changes shall enforce applicable session and authorization invalidation requirements.

The database shall not require application-issued JWT access or refresh tokens.

---

## 17. OTP Challenges Entity

Entity: otp_challenges

Purpose:

Maintain temporary verification challenges for approved account security workflows.

Applicable purposes include:

- Registration email verification.
- Password recovery.
- Email change verification.

Relationship:

account_identities → otp_challenges

Cardinality:

1:0..N, with an optional identity reference for eligible pre-authentication challenges.

Rules:

1. OTP challenges may exist before permanent identity establishment.
2. Pre-registration OTP challenges shall be bound to a secure registration operation scope.
3. Identity-bound OTP challenges shall reference the applicable permanent identity.
4. Email change OTP challenges shall reference the applicable email change request.
5. OTP challenges shall be purpose-specific.
6. OTP challenges shall not be reusable across different operations.
7. Expired, consumed, invalidated or superseded challenges shall not authorize mutations.
8. OTP challenge information shall be securely stored.
9. OTP issuance, expiration, resend and attempt limits shall comply with the approved account security specification.
10. Email delivery shall not extend OTP validity.

Approved OTP requirements:

- Six-digit OTP.
- Five-minute validity.
- Sixty-second resend interval.
- Maximum five verification attempts per challenge.
- Additional technical rate limiting.

---

## 18. Email Change Requests Entity

Entity: email_change_requests

Purpose:

Maintain pending and applicable historical email modification workflows.

Relationships:

- Permanent identity → initiated email change requests.
- Permanent identity → targeted email change requests.
- Email change request → OTP challenges.

Cardinalities:

- Initiator identity: 1:0..N.
- Target identity: 1:0..N.
- Email change request to OTP challenges: 1:0..N.

Rules:

- Every email change request shall identify its initiating identity.
- Every email change request shall identify its target identity.
- Self-initiated changes may have the same initiator and target.
- Manager-initiated changes shall preserve distinct initiating and target identities.
- Only one active email change request shall exist per target account.
- A pending email change shall not replace the existing live email address.
- The affected employee shall complete verification of the proposed email address.
- OTP issuance shall follow the approved Correction 7 workflow.
- Manager initiation shall not automatically send the verification OTP.
- The affected employee shall request the OTP through the authorized verification workflow.
- Pending email change requests shall expire after 24 hours.
- A newly authorized request may supersede the previous pending request.
- Deleted or ineligible accounts shall not complete pending email changes.
- Successful email modification shall preserve the original permanent identity.

---

## 19. Complete Identity Relationship Matrix

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Account Identity | Account | 1:0..1 | Mandatory |
| Account | Password Credential | 1:0..1 | Mandatory |
| Account | Google Identity | 1:0..1 | Mandatory |
| Account | Session | 1:0..N | Mandatory |
| Account Identity | OTP Challenge | 1:0..N | Conditional |
| Account Identity | Email Change Request — Initiator | 1:0..N | Mandatory |
| Account Identity | Email Change Request — Target | 1:0..N | Mandatory |
| Email Change Request | OTP Challenge | 1:0..N | Conditional |

---

## 20. Authentication Relationship Integrity

The following combinations shall be supported:

| Account Type | Local Credential | Google Association |
|---|---|---|
| Local authentication account | Required | Optional |
| Google-only account | Not required | Required |
| Securely linked account | Present | Present |

An account must possess at least one established supported authentication method before it can authenticate.

Authentication relationships shall not override account eligibility, role permissions or session restrictions.

---

# PART B — REGISTRATION MANAGEMENT

## 21. Registration Requests Entity

Entity: registration_requests

Purpose:

Maintain initial registration requests and subsequent legitimate reapplication attempts.

Relationships:

- Applicant permanent identity.
- Reviewer permanent identity.

Every registration request shall belong to exactly one applicant identity.

The reviewer reference shall remain optional until a registration decision occurs.

---

## 22. Registration Relationship Cardinalities

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Account Identity | Applicant Registration Requests | 1:0..N | Mandatory |
| Account Identity | Reviewed Registration Requests | 1:0..N | Conditional |

---

## 23. Registration Identifier Architecture

Every registration request shall possess:

- An immutable internal UUIDv7.
- A unique readable Request ID.

Approved readable identifier format:

REQ-000001

Examples:

- REQ-000001
- REQ-000002
- REQ-000003

Readable identifiers shall:

- Be generated by the backend.
- Remain immutable.
- Remain unique.
- Never be reused.
- Permit sequence gaps.
- Remain independent of account identity.

The exact sequence implementation shall be finalized during physical database design.

---

## 24. Registration Reapplication Relationships

A rejected applicant may create multiple legitimate registration requests under the same permanent identity.

Illustrative example:

Applicant Identity A:

- REQ-000001 — Requested HOD — Rejected.
- REQ-000015 — Requested Member — Rejected.
- REQ-000028 — Requested Member — Approved.

All three requests shall reference the same permanent identity.

The successful approval shall activate the existing live account.

Previous rejected requests shall remain preserved.

---

## 25. Registration Integrity Requirements

1. Every registration request shall reference exactly one applicant identity.
2. Every legitimate reapplication shall create a separate request.
3. One applicant may possess multiple historical rejected requests.
4. One applicant identity may possess a maximum of one Pending request.
5. One applicant identity may possess a maximum of one Approved registration request.
6. Pending requests shall not contain committed decision information.
7. Approved and Rejected requests shall contain applicable reviewer and decision information.
8. Submitted registration snapshots shall remain immutable.
9. Historical registration information shall not change when employee profile information changes.
10. Reviewer references shall use permanent identities.
11. Permanently deleted employees shall not regain access through previous registration requests.
12. Registration history shall remain preserved after employee deletion.
13. Default Admin and Head accounts shall not require fabricated registration requests.
14. Registration reapplication shall not create a new identity unless the previous account was permanently deleted.
15. Approved employees shall not submit registration reapplications.

---

# PART C — TASK AND ASSIGNMENT MANAGEMENT

## 26. Tasks Entity

Entity: tasks

Purpose:

Maintain the authoritative business information and current lifecycle state of every existing task.

Every task shall maintain three distinct identity relationships:

- Original Creator.
- Current Assigner.
- Current Assignee.

These relationships shall not be combined into a single ownership field.

---

## 27. Task Identity Relationships

| Relationship | Mandatory | Mutable |
|---|---|---|
| Original Creator | Yes | No |
| Current Assigner | Yes | Through approved responsibility transfer only |
| Current Assignee | Required at generation | Through approved assignment workflows |

The Current Assignee relationship may become null after an approved unassignment operation.

The Original Creator and Current Assigner relationships shall always reference permanent identities.

---

## 28. Task Identifier Architecture

Every task shall possess:

- An immutable internal UUIDv7.
- A unique readable Task ID.

Approved readable identifier format:

TASK-000001

Examples:

- TASK-000001
- TASK-000002
- TASK-000003

The readable Task ID shall remain unchanged during:

- Task editing.
- Task opening.
- Reassignment.
- Employee deletion with transfer.
- Employee deletion without transfer.
- Unassigned task recovery.
- Automatic Current Assigner transfer.
- Completion submission.
- Completion rejection.
- Completion acceptance.

Permanently deleted Task IDs shall never be reused.

Sequence gaps shall be permitted.

---

## 29. Task Business Information Architecture

The tasks entity shall maintain the approved task business information:

- Title.
- For.
- Task Date.
- Description.
- Current Assignee.
- Priority.

It shall also maintain the required system-managed information supporting:

- Original Creator.
- Current Assigner.
- Current task status.
- Generation timestamp.
- Assignment information.
- Modification information.
- Completion lifecycle.
- Concurrency version.
- Task-specific query numbering.

The complete column inventory shall be defined in Stage 13.3.

The normalized For field shall remain within the tasks entity.

No separate company master entity shall be introduced.

---

## 30. Task Status Architecture

The task lifecycle shall use the approved statuses:

1. Assigned.
2. In Progress.
3. Under Review.
4. Reopened.
5. Completed.

Unassigned shall remain an assignment condition rather than a separate task status.

Hidden Completed shall remain a visibility condition rather than a separate task status.

Historical assignment relationships shall not introduce additional task statuses.

---

## 31. Assignment Relationships Entity

Entity: assignment_relationships

Purpose:

Maintain current and historical assignment relationships between a task's assigner and assigned employee.

Every assignment relationship shall reference:

- One task.
- One assigner identity.
- One assigned employee identity.

Assignment relationship participants shall remain immutable.

The assignment relationship shall provide the authoritative participant boundary for private queries.

---

## 32. Assignment Relationship Cardinalities

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Task | Assignment Relationship | 1:1..N | Mandatory |
| Account Identity | Assignment Relationship — Assigner | 1:0..N | Mandatory |
| Account Identity | Assignment Relationship — Employee | 1:0..N | Mandatory |

Every successfully generated task shall possess at least one assignment relationship.

Historical relationships shall remain preserved until permanent task deletion.

---

## 33. Active Assignment Relationship Rules

1. An assigned task shall possess exactly one active assignment relationship.
2. An unassigned task shall possess zero active assignment relationships.
3. An assignment relationship shall belong to exactly one task.
4. Active relationship participants shall match the task's Current Assigner and Current Assignee.
5. Historical relationship participants shall remain immutable.
6. A historical relationship shall never become active again.
7. Returning a task to a previous employee shall create a new relationship.
8. Returning a task to a previous assigner shall not reactivate historical relationships.
9. Task status alone shall not determine relationship identity.
10. Relationship activity shall not independently authorize private communication.

---

## 34. Assignment Relationship After Completion

Approved decision:

The final assignment relationship shall remain active while the completed task retains its current assignee.

Completion acceptance shall not automatically close the final assignment relationship.

Completed task status shall independently prohibit:

- New private query creation.
- Query replies.
- Query resolution.
- Query reopening.
- Other private communication mutations.

An active assignment relationship on a Completed task represents the final current assignment association.

It does not represent permission to continue communication.

If the completed employee is subsequently permanently deleted, the applicable relationship shall be closed and the current assignment reference cleared as part of the approved deletion workflow.

The accepted completion submission shall preserve the original completed employee identity.

---

## 35. Assignment Relationship Lifecycle Matrix

| Operation | Previous Relationship | New Relationship |
|---|---|---|
| Task generation | None | Created |
| Ordinary reassignment | Closed | Created |
| Employee deletion with transfer | Closed | Created |
| Employee deletion without transfer | Closed | None |
| Unassigned task recovery | Remains historical | Created |
| Automatic Current Assigner transfer while assigned | Closed | Created |
| Automatic Current Assigner transfer while unassigned | None active | None |
| Task editing | Unchanged | None |
| Deliberate task opening | Unchanged | None |
| Completion submission | Unchanged | None |
| Completion rejection | Unchanged | None |
| Completion acceptance with current assignee | Retained | None |
| Completion acceptance while unassigned | None active | None |
| Query resolution | Unchanged | None |
| Query reopening | Unchanged | None |
| Permanent deletion of completed assignee | Closed | None |
| Permanent task deletion | Deleted | None |

---

## 36. Assignment Relationship History Example

Task: TASK-000001

Relationship R1:

- Assigner: Admin.
- Assigned employee: Member A.
- State: Historical.

Relationship R2:

- Assigner: Admin.
- Assigned employee: Member B.
- State: Historical.

Relationship R3:

- Assigner: Admin.
- Assigned employee: Member A.
- State: Active.

Although Member A is assigned the task again, Relationship R3 shall remain independent of Relationship R1.

Queries associated with Relationship R1 shall not become active communication threads again.

---

## 37. Current Assignment Consistency Architecture

Approved decision:

Current Assigner and Current Assignee shall be stored directly on the tasks entity alongside immutable assignment relationship records.

The tasks entity shall provide authoritative current assignment information for operational queries.

The active assignment relationship shall represent the current immutable participant association.

Both representations shall remain transactionally consistent.

| Task Information | Relationship Information |
|---|---|
| Task identity | Relationship task identity |
| Current Assigner | Relationship assigner |
| Current Assignee | Relationship employee |

An active relationship shall never reference:

- A different task.
- A different current assigner.
- A different current assignee.

Assignment mutations shall update both representations within the same database transaction.

---

## 38. Task Reassignment History Entity

Entity: task_reassignment_history

Purpose:

Maintain internal accountability for actual employee-to-employee task reassignment operations.

Every reassignment history record shall reference:

- The affected task.
- The previous assigned employee.
- The replacement employee.
- The identity performing the operation.

It shall preserve the approved reassignment information, including previous task status, operation timestamp and reassignment source.

This entity shall not serve as a general-purpose task audit log.

---

## 39. Reassignment History Relationship Matrix

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Task | Reassignment History | 1:0..N | Mandatory |
| Account Identity | Previous Employee Reference | 1:0..N | Mandatory |
| Account Identity | Replacement Employee Reference | 1:0..N | Mandatory |
| Account Identity | Performing Employee Reference | 1:0..N | Mandatory |

---

## 40. Reassignment History Creation Rules

| Operation | History Requirement |
|---|---|
| Ordinary reassignment | Required |
| Employee deletion with task transfer | Required |
| Automatic Current Assigner transfer | Not classified as employee reassignment |
| Employee deletion without transfer | Relationship closure and deletion accountability |
| Unassigned task recovery | New assignment relationship |
| Task editing | Not required |
| Completion rejection | Not required |
| Completion acceptance | Not required |

Same-employee reassignment shall remain prohibited.

A rejected or unsuccessful reassignment shall not create history records.

---

## 41. Automatic Current Assigner Transfer Relationships

Automatic Current Assigner transfer shall:

- Preserve the original task identity.
- Preserve the Original Creator.
- Replace the Current Assigner with the approved Head identity.
- Preserve the Current Assignee where applicable.
- Preserve the task status.
- Preserve the active completion submission where applicable.
- Close the previous active assignment relationship.
- Create a new assignment relationship if the task remains assigned.
- Preserve historical private queries.
- Prevent inheritance of previous private conversations.

If the task is unassigned, no new assignment relationship shall be created.

Completed tasks shall not undergo automatic Current Assigner transfer.

---

## 42. Complete Task Relationship Matrix

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Account Identity | Task — Original Creator | 1:0..N | Mandatory |
| Account Identity | Task — Current Assigner | 1:0..N | Mandatory |
| Account Identity | Task — Current Assignee | 1:0..N | Optional |
| Task | Assignment Relationship | 1:1..N | Mandatory |
| Account Identity | Assignment Relationship — Assigner | 1:0..N | Mandatory |
| Account Identity | Assignment Relationship — Employee | 1:0..N | Mandatory |
| Task | Reassignment History | 1:0..N | Mandatory |
| Account Identity | Reassignment — Previous Employee | 1:0..N | Mandatory |
| Account Identity | Reassignment — Replacement Employee | 1:0..N | Mandatory |
| Account Identity | Reassignment — Performing Employee | 1:0..N | Mandatory |

---

# PART D — COMPLETION VERIFICATION

## 43. Completion Submissions Entity

Entity: completion_submissions

Purpose:

Maintain current and historical task completion submissions.

Every completion submission shall reference:

- The affected task.
- The original assignment relationship.
- The submitting employee identity.
- The reviewing employee identity when a review decision exists.

Completion submissions shall remain independent historical records.

A rejected or superseded submission shall not be overwritten by a later submission.

---

## 44. Completion Relationship Matrix

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Task | Completion Submission | 1:0..N | Mandatory |
| Assignment Relationship | Completion Submission | 1:0..N | Mandatory |
| Account Identity | Completion Submitter | 1:0..N | Mandatory |
| Account Identity | Completion Reviewer | 1:0..N | Conditional |

---

## 45. Completion Submission Lifecycle Architecture

The conceptual completion submission lifecycle shall distinguish:

- Pending.
- Accepted.
- Rejected.
- Superseded.

These represent submission lifecycle conditions rather than task statuses.

Superseded shall identify a previous pending submission that becomes historical through an approved exceptional transfer operation.

The exact physical enum representation shall be finalized during logical database design.

---

## 46. Completion Relationship Invariants

| Task Status | Pending Submissions | Accepted Submissions |
|---|---:|---:|
| Assigned | 0 | 0 |
| In Progress | 0 | 0 |
| Under Review | Exactly 1 | 0 |
| Reopened | 0 | 0 |
| Completed | 0 | Exactly 1 |

Historical Rejected and Superseded submissions may remain associated with the task.

Every completion submission shall reference an assignment relationship belonging to the same task.

The submitting employee shall match the employee associated with the original assignment relationship.

---

## 47. Completion Submission History

Illustrative example:

Task: TASK-000001

- Submission S1 — Rejected.
- Submission S2 — Rejected.
- Submission S3 — Accepted.

All three submissions shall remain independent records.

The task shall possess only one Accepted completion submission.

Historical submission remarks and applicable rejection instructions shall remain associated with their original submission.

---

## 48. Completion Relationship During Assignment Changes

| Operation | Completion Effect |
|---|---|
| Ordinary reassignment | Preserve historical submissions |
| Employee deletion with transfer during Under Review | Supersede pending submission |
| Employee deletion without transfer during Under Review | Preserve pending submission |
| Automatic Current Assigner transfer | Preserve pending submission |
| Completion rejection | Pending submission becomes Rejected |
| Completion acceptance | Pending submission becomes Accepted |
| Unassigned task recovery | Preserve previous historical submissions |
| Permanent task deletion | Delete all associated submissions |

An existing submission's original assignment relationship shall never be replaced with a newly created assignment relationship.

The reviewing identity may differ from the original relationship assigner when an approved Current Assigner transfer has occurred.

---

## 49. Authoritative Completed Employee Identity

Approved decision:

The employee identity referenced by the Accepted completion submission shall represent the authoritative completed employee.

The software shall not determine the completed employee solely from the task's Current Assignee.

A separate redundant completed employee identity reference shall not be introduced into the tasks entity under the approved conceptual design.

---

## 50. Hidden Completed Task Architecture

The following scenario shall be supported:

1. Member A submits task completion.
2. The task becomes Under Review.
3. Member A is permanently deleted.
4. No replacement employee is selected.
5. The Current Assignee becomes null.
6. The original pending submission remains preserved.
7. The Current Assigner accepts the pending submission.
8. The task becomes Completed.
9. The Accepted submission continues referencing Member A.
10. The permanent identity indicates that Member A has been deleted.
11. The task becomes hidden from every operational role.

The hidden task shall remain excluded from:

- Task Log.
- Task Details access.
- Dashboard statistics.
- Workload statistics.
- Completion analytics.
- Search results.
- Private query access.
- Notification destinations that would expose the task.

Required internal historical records shall remain preserved.

A null Current Assignee shall never bypass hidden Completed task restrictions.

---

# PART E — PRIVATE QUERY MANAGEMENT

## 51. Task Queries Entity

Entity: task_queries

Purpose:

Maintain private task-related communication threads.

Every query shall reference:

- One task.
- One immutable assignment relationship.
- Its creating employee identity.
- Its latest actual message author.
- Its latest resolution actor, where applicable.
- Its latest reopening actor, where applicable.

Every query shall inherit exactly two original participants from its assignment relationship.

---

## 52. Query Replies Entity

Entity: query_replies

Purpose:

Maintain individual chronological replies within private task queries.

Every reply shall reference:

- One query.
- One author identity.

Reply authors shall belong to the original assignment relationship participants.

Individual query replies shall not be independently edited or deleted.

---

## 53. Private Query Relationship Matrix

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Task | Query | 1:0..N | Mandatory |
| Assignment Relationship | Query | 1:0..N | Mandatory |
| Account Identity | Query Creator | 1:0..N | Mandatory |
| Account Identity | Latest Message Author | 1:0..N | Mandatory |
| Account Identity | Latest Resolution Actor | 1:0..N | Optional |
| Account Identity | Latest Reopening Actor | 1:0..N | Optional |
| Query | Reply | 1:0..N | Mandatory |
| Account Identity | Reply Author | 1:0..N | Mandatory |

---

## 54. Private Query Participant Architecture

A separate query_participants entity shall not be introduced.

The two immutable participants shall be derived from the original assignment relationship.

| Participant | Authoritative Source |
|---|---|
| Original query employee | Assignment relationship employee |
| Original query assigner | Assignment relationship assigner |

The following identities shall belong to these original participants:

- Query creator.
- Reply author.
- Latest message author.
- Resolution actor.
- Reopening actor.

Administrative authority shall not override participant restrictions.

---

## 55. Private Query Ownership Rules

1. Every query shall belong to exactly one task.
2. Every query shall belong to exactly one assignment relationship.
3. The assignment relationship shall belong to the same task.
4. Query creation shall be performed by the eligible assigned employee.
5. The query's assignment relationship shall remain immutable.
6. Reassignment shall not transfer ownership of previous queries.
7. Automatic Current Assigner transfer shall not transfer ownership of previous queries.
8. Employee deletion shall not transfer private query ownership.
9. Returning to a previous assignment pair shall not reactivate historical queries.
10. Permanent task deletion shall remove associated private queries and replies.

---

## 56. Private Query Access Matrix

| Condition | Read Access | Communication |
|---|---|---|
| Active relationship, authorized participant, eligible task | Yes | Yes, subject to query status |
| Historical relationship, participant with current task visibility | Yes | No |
| Historical relationship, participant without current task visibility | No | No |
| Replacement employee who was not an original participant | No | No |
| Unrelated Admin | No | No |
| Permanently deleted participant | No | No |
| Hidden Completed task | No | No |
| Visible Completed task, authorized participant | Yes | No |

Current task visibility, live account eligibility and original participant identity shall all be required for private query read access.

---

## 57. Query Lifecycle Architecture

The approved query statuses shall remain:

- Open.
- Resolved.

Historical and read-only conditions shall not be introduced as separate query statuses.

Communication eligibility shall depend on:

- Current account eligibility.
- Original participant identity.
- Current task visibility.
- Active assignment relationship.
- Current task status.
- Current query status.
- Applicable lifecycle action.

Completion acceptance shall not automatically resolve existing queries.

---

## 58. Query Numbering Architecture

Query numbering shall belong to the task rather than the assignment relationship.

Illustrative example:

| Task | Relationship | Query Number |
|---|---|---:|
| TASK-000001 | R1 | 1 |
| TASK-000001 | R1 | 2 |
| TASK-000001 | R2 | 3 |
| TASK-000001 | R3 | 4 |
| TASK-000002 | R4 | 1 |

Rules:

- Every task shall maintain its own authoritative query counter.
- Query numbers shall be unique within each task.
- Reassignment shall not reset query numbering.
- Automatic Current Assigner transfer shall not reset query numbering.
- Replies shall not generate new query numbers.
- Resolution and reopening shall not generate new query numbers.
- Query creation and counter increment shall occur within the same transaction.
- Failed query creation shall not commit the counter increment.

---

## 59. Awaiting My Reply Relationship

The Awaiting My Reply condition shall be derived from:

- The original participants.
- The latest actual message author.
- Query status.
- Assignment relationship activity.
- Task communication eligibility.
- Current participant authorization.

A separate persisted dashboard counter shall not be introduced.

Resolution and reopening actors shall not replace the latest actual message author unless an actual message is created.

---

# PART F — NOTIFICATION AND EMAIL MANAGEMENT

## 60. Notifications Entity

Entity: notifications

Purpose:

Maintain personal in-app notifications for eligible recipients.

Relationship:

accounts → notifications

Cardinality:

1:0..N

Rules:

- Every notification belongs to exactly one live recipient account.
- Notifications shall remain personal to their recipients.
- Restricted applicants shall not gain employee notification access.
- Personal notifications shall remain until manually deleted, except where account deletion requires removal.
- Read-state changes shall not affect underlying business records.
- Notification deletion shall not delete the originating business record.
- Notification deletion shall not remove event deduplication protection.
- Notifications shall not independently grant access to linked records.

---

## 61. Notification Effect Tasks Entity

Entity: notification_effect_tasks

Purpose:

Represent affected task associations for consolidated notifications.

Relationships:

- Notification → affected task associations.
- Task → affected notification associations.

Cardinalities:

- Notification: 1:0..N.
- Task: 1:0..N.

Together, these relationships establish a many-to-many association between notifications and affected tasks.

Every association shall reference exactly one notification and one task.

Duplicate associations for the same notification and task shall be prohibited.

---

## 62. Consolidated Notification Architecture

Approved bulk notification strategy:

Consolidated by recipient and event type.

Illustrative example:

Recipient: Member A.

Notification event: Tasks transferred.

Affected tasks:

- TASK-000001.
- TASK-000002.
- TASK-000003.
- TASK-000004.

The database shall create one consolidated notification for the applicable recipient and event type, with four affected task associations.

Consolidation shall not combine different recipients or unrelated business events.

Each affected task shall remain independently subject to destination authorization.

---

## 63. Notification Event Receipts Entity

Entity: notification_event_receipts

Purpose:

Maintain minimal durable event deduplication information independently of personal notification records.

The entity shall prevent duplicate notification creation when:

- A successful operation is replayed.
- A request is retried after an unknown outcome.
- A previously delivered notification has been manually deleted.
- A consolidated notification is processed more than once.

Every in-app notification receipt shall identify the applicable permanent recipient identity.

The receipt shall preserve only the information required for deduplication.

Private query messages, completion remarks and unnecessary business payloads shall not be stored in deduplication receipts.

---

## 64. Notification Deduplication Relationships

| Operation | Event Receipt | Personal Notification |
|---|---|---|
| Successful business event | Created | Created |
| Idempotent replay | Existing | No duplicate |
| Personal notification deletion | Preserved | Deleted |
| Replay after notification deletion | Existing | Not recreated |
| New legitimate business event | New | New |

Notification event receipts shall not depend on the continued existence of the personal notification.

The exact retention duration shall be finalized during database security and retention design.

---

## 65. Notification Destination Architecture

Approved decision:

Notification destinations shall use explicitly typed optional foreign key relationships.

The database shall not rely exclusively on unrestricted generic destination identifiers.

Potential destination references include:

- Task.
- Completion submission.
- Private query.
- Registration request.
- Applicable account or profile identity.
- Email change request.

Not every notification shall require a destination.

Consolidated task notifications may use affected task associations instead of a single task destination.

Account security notifications may navigate to an authorized existing security interface without requiring a separate business record destination.

---

## 66. Notification Destination Relationship Matrix

| Destination Entity | Dependent | Cardinality |
|---|---|---|
| Task | Notifications | 1:0..N |
| Completion Submission | Notifications | 1:0..N |
| Private Query | Notifications | 1:0..N |
| Registration Request | Notifications | 1:0..N |
| Account Identity | Applicable Notifications | 1:0..N |
| Email Change Request | Notifications | 1:0..N |

All destination references shall be optional from the notification perspective.

Destination combinations shall be validated against the applicable notification event type.

Exact column combinations and database constraints shall be finalized during logical and physical database design.

---

## 67. Notification Destination Behaviour

| Notification Event | Applicable Destination |
|---|---|
| Task assignment | Authorized Task Details |
| Task editing | Authorized Task Details |
| Ordinary reassignment | Task Details if still authorized |
| Permanent task deletion | No task destination |
| Completion submission | Authorized completion verification |
| Completion acceptance | Authorized Task Details |
| Completion rejection | Authorized Task Details |
| Private query activity | Authorized private query |
| Registration submission | Authorized Request Details |
| Employee role modification | Applicable profile |
| Employee profile modification | Applicable profile |
| Manager-initiated email change | Existing verification interface |
| Consolidated task transfer | Authorized filtered Task Log |
| Newly unassigned tasks | Authorized unassigned task view |
| Password security alert | Applicable account security interface |

Destination availability shall always be revalidated at the time of access.

Opening a notification shall not independently perform a task lifecycle transition.

---

## 68. Notification Privacy Requirements

1. Notifications shall not bypass task visibility rules.
2. Notifications shall not bypass private query participant restrictions.
3. Private query notifications shall contain safe summaries without actual query or reply content.
4. Notifications shall not expose unavailable private query metadata.
5. Deleted task destinations shall become unavailable.
6. Reassigned employees shall not gain access through previous notifications.
7. Historical notification previews shall be safely redacted where authorization has been lost.
8. Consolidated notifications shall expose only currently authorized affected task information.
9. Hidden Completed tasks shall remain inaccessible through notification destinations.
10. Notification read-state changes shall not modify task or query lifecycle states.

---

## 69. Email Outbox Entity

Entity: email_outbox

Purpose:

Maintain committed external email delivery events awaiting processing.

Applicable email workflows include:

- Registration decisions.
- Registration verification OTP.
- Password recovery OTP.
- Email change verification OTP.
- Password change and recovery security alerts.
- Committed email change security alerts.

The outbox shall not independently introduce additional notification events.

Only events approved in the finalized notification specification shall be generated.

---

## 70. Email Outbox Relationships

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Account Identity | Email Outbox | 1:0..N | Conditional |
| OTP Challenge | Email Outbox | 1:0..N | Conditional |
| Email Outbox | Delivery Attempts | 1:0..N | Mandatory from attempt |

The recipient identity reference shall remain optional where an eligible verification workflow occurs before permanent identity establishment.

The outbox shall support a protected destination address when required for:

- Pre-registration verification.
- Restricted applicant communication.
- Previous email address security alerts.
- Newly verified email address security alerts.

Email destination information shall be protected and retained only as necessary.

---

## 71. Email Delivery Attempts Entity

Entity: email_delivery_attempts

Purpose:

Maintain separate technical delivery attempt history for email outbox events.

Relationship:

email_outbox → email_delivery_attempts

Cardinality:

1:0..N

Rules:

- Every delivery attempt belongs to exactly one outbox event.
- An outbox event may possess zero delivery attempts before processing.
- Attempt numbers shall be unique within each outbox event.
- A maximum of five delivery attempts shall be permitted, including the initial attempt.
- Technical delivery information shall not contain unnecessary sensitive payloads.
- Provider acceptance shall remain distinct from confirmed inbox delivery.
- Delivery attempt history shall not serve as a business audit module.

---

## 72. Notification and Email Transaction Architecture

The following persistence operations shall occur within the same applicable business transaction:

- Authoritative business mutation.
- Required in-app notification records.
- Required notification effect associations.
- Required notification event receipts.
- Applicable email outbox records.
- Required synchronization revisions.
- Applicable idempotency records.

Required records shall be persisted before transaction commit.

They shall become available to other transactions and recipients only after successful commit.

If required persistence fails before commit, the entire business transaction shall roll back.

External email provider calls shall occur after commit through the outbox worker.

External delivery failure shall not reverse a committed business operation.

---

## 73. OTP and Email Delivery Consistency

1. OTP-related email events shall reference their applicable challenge.
2. Expired challenges shall not authorize email delivery.
3. Superseded challenges shall not authorize email delivery.
4. Consumed challenges shall not authorize email delivery.
5. Email delivery shall not extend OTP expiration.
6. Resending an OTP shall follow the approved challenge lifecycle.
7. Manager-initiated email change shall notify the affected employee through the approved in-app event.
8. Verification OTP shall be issued when the affected employee requests verification.
9. Committed email change shall generate the approved security alerts.
10. Registration rejection emails shall communicate the decision without including the rejection reason.
11. Rejection reasons shall remain available only through the authorized authenticated interface.
12. Password change and successful password recovery shall generate the approved in-app and email security alerts.

---

# PART G — INFRASTRUCTURE AND ACCOUNTABILITY

## 74. Synchronization Revisions Entity

Entity: synchronization_revisions

Purpose:

Maintain account-specific change awareness for authorized frontend synchronization.

Approved architecture:

One revision record per live account and synchronization domain.

Relationship:

accounts → synchronization_revisions

Cardinality:

1:0..N

Each revision record shall belong to exactly one live account and one synchronization domain.

---

## 75. Synchronization Domain Architecture

Applicable synchronization domains shall cover the approved data groups, including:

- Tasks.
- Workload.
- Completion verification.
- Employees.
- Registrations.
- Private queries.
- Authorization.
- Profile.
- Notifications.

The exact domain enum shall be finalized during logical database design.

Every account-domain combination shall be unique.

---

## 76. Synchronization Revision Example

| Account | Domain | Illustrative Revision |
|---|---|---:|
| Admin | Tasks | 105 |
| Admin | Registrations | 27 |
| Admin | Employees | 42 |
| Member A | Tasks | 18 |
| Member A | Private Queries | 7 |
| Member A | Notifications | 31 |

Revisions shall represent authorized data changes rather than expose individual private events.

---

## 77. Synchronization Relationship Rules

1. Every revision belongs to a live account.
2. Every account-domain combination shall be unique.
3. Revision values shall progress monotonically within their applicable scope.
4. Private query changes shall update only authorized participant scopes.
5. Access loss shall invalidate previously authorized data.
6. Required revision changes shall occur within the applicable business transaction.
7. Failed transactions shall not commit revision changes.
8. Idempotent replay shall not create duplicate revision effects.
9. Account deletion shall remove the deleted account's synchronization scopes.
10. Affected active accounts shall receive applicable revision updates.
11. Revision retrieval shall not disclose unauthorized private activity.

---

## 78. Idempotency Records Entity

Entity: idempotency_records

Purpose:

Maintain temporary protection against duplicate business mutations.

Relationship:

account_identities → idempotency_records

Cardinality:

1:0..N, with an optional identity reference for applicable pre-authentication operations.

The idempotency entity shall support:

- Authenticated employee operations.
- Authenticated applicant operations.
- Securely scoped pre-authentication operations.

---

## 79. Idempotency Scope Architecture

| Operation | Applicable Scope |
|---|---|
| Task generation | Authenticated employee identity |
| Task reassignment | Authenticated employee identity |
| Task deletion | Authenticated employee identity |
| Completion submission | Authenticated employee identity |
| Completion verification | Authenticated employee identity |
| Registration reapplication | Authenticated applicant identity |
| Initial registration | Secure registration operation scope |
| Password recovery | Secure recovery operation scope |
| Email modification | Authenticated account identity |

A publicly submitted email address shall not independently establish an authorized idempotency scope.

---

## 80. Idempotency Relationship Requirements

- Every idempotency record shall belong to a valid operation scope.
- Authenticated scopes shall reference the applicable permanent identity.
- Pre-authentication scopes shall use securely established operation identifiers.
- Operation scope, operation type and idempotency key shall establish uniqueness.
- The request fingerprint shall prevent conflicting payload reuse.
- Successful business mutations and their idempotency records shall commit atomically.
- Idempotent replay shall revalidate current authorization.
- Stored responses shall not expose inaccessible or deleted business information.
- The approved idempotency protection window shall remain 24 hours.
- Blind replay after expiration shall remain prohibited.
- Sensitive credentials and OTP values shall not be persisted in idempotency payloads.

---

## 81. Rate Limit Counters Entity

Entity: rate_limit_counters

Purpose:

Maintain shared technical rate limiting through PostgreSQL.

The entity may represent:

- Unauthenticated request scopes.
- Secure account scopes.
- Protected email-related scopes.
- IP-related scopes.
- Operation-specific scopes.

A mandatory account foreign key shall not be required.

This allows rate limiting to operate before authentication and before permanent identity creation.

Rate limiting shall remain technical protection rather than a new business restriction.

Exact thresholds, window definitions and cleanup requirements shall be finalized during security design.

---

## 82. Employee Deletion Records Entity

Entity: employee_deletion_records

Purpose:

Maintain minimal internal accountability for permanent employee deletion.

Relationships:

- Deleted employee permanent identity.
- Performing employee permanent identity.

Cardinalities:

- Deleted employee identity: 1:0..1.
- Performing employee identity: 1:0..N.

Rules:

- Every successful permanent employee deletion shall create an accountability record.
- Every deleted identity shall possess a maximum of one permanent deletion record.
- The deletion record shall survive removal of the live account.
- Applicable historical identity and deletion information shall remain preserved.
- Required task transfer, unassignment and responsibility transfer counts shall remain available internally.
- The record shall not provide restoration functionality.
- No employee deletion audit interface shall be introduced.

---

## 83. Task Deletion Records Entity

Entity: task_deletion_records

Purpose:

Maintain minimal internal accountability for permanent task deletion.

Applicable information shall include:

- Deleted task identity.
- Readable Task ID.
- Task title.
- Current Assigner identity at deletion.
- Current Assignee identity at deletion, where applicable.
- Task status at deletion.
- Performing employee identity.
- Deletion timestamp.

The record shall not depend on the continued existence of the original task.

The following information shall not be retained in task deletion accountability:

- Task description.
- Private query messages.
- Query replies.
- Completion remarks.
- Rejection instructions.
- Restorable task payloads.

---

## 84. Task Deletion Accountability Relationships

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Account Identity | Task Deletion — Current Assigner | 1:0..N | Mandatory |
| Account Identity | Task Deletion — Current Assignee | 1:0..N | Optional |
| Account Identity | Task Deletion — Performing Employee | 1:0..N | Mandatory |

The deleted task identifier shall be retained as an independent historical identifier rather than a mandatory foreign key to the removed task.

---

## 85. Deletion Reconciliation Records Entity

Entity: deletion_reconciliation_records

Purpose:

Maintain local deletion reconciliation information supporting backup restoration and recovery workflows.

Potential relationships:

- Employee deletion accountability record.
- Task deletion accountability record.

Every reconciliation record shall represent exactly one applicable deletion event.

A reconciliation record shall not reference both an employee deletion and a task deletion simultaneously.

---

## 86. Deletion Reconciliation Relationship Matrix

| Parent | Dependent | Cardinality |
|---|---|---|
| Employee Deletion Record | Reconciliation Record | 1:0..1 |
| Task Deletion Record | Reconciliation Record | 1:0..1 |

Every successful deletion requiring reconciliation shall create its applicable local reconciliation record transactionally.

The reconciliation record shall preserve only the information required for deletion recovery protection.

---

## 87. Independent Durable Deletion Reconciliation

The local deletion_reconciliation_records entity shall not be considered sufficient by itself to protect against restoring a database backup created before a permanent deletion.

The complete recovery architecture shall require an independently durable deletion reconciliation mechanism that survives restoration to an earlier database recovery point.

The mechanism shall support:

- Identification of previously committed permanent deletions.
- Prevention of restored deleted account access.
- Prevention of restored permanently deleted task access.
- Reapplication of required deletion effects.
- Reconciliation before restored production access is enabled.
- Applicable session invalidation.
- Applicable outbox reconciliation.

The external durability mechanism, synchronization protocol, failure handling and recovery verification shall be finalized during infrastructure and database recovery design.

This remains an explicitly unresolved implementation dependency.

---

## 88. Complete Infrastructure Relationship Matrix

| Parent | Dependent | Cardinality | Reference |
|---|---|---|---|
| Account | Synchronization Revision | 1:0..N | Mandatory |
| Account Identity | Idempotency Record | 1:0..N | Conditional |
| Account Identity | Employee Deletion — Target | 1:0..1 | Mandatory |
| Account Identity | Employee Deletion — Actor | 1:0..N | Mandatory |
| Account Identity | Task Deletion — Assigner | 1:0..N | Mandatory |
| Account Identity | Task Deletion — Assignee | 1:0..N | Optional |
| Account Identity | Task Deletion — Actor | 1:0..N | Mandatory |
| Employee Deletion Record | Reconciliation Record | 1:0..1 | Conditional |
| Task Deletion Record | Reconciliation Record | 1:0..1 | Conditional |
| Rate Limit Counter | Technical Scope | Independent | No mandatory account reference |

---

# PART H — COMPLETE CONCEPTUAL ERD

## 89. Master Entity Relationship Diagram

The following textual ERD defines all 25 approved database entities and their conceptual relationships.

Notation:

- || represents exactly one.
- o| represents zero or one.
- |{ represents one or more.
- o{ represents zero or more.

### Identity and Account Security

- ACCOUNT_IDENTITIES ||--o| ACCOUNTS : maintains
- ACCOUNTS ||--o| PASSWORD_CREDENTIALS : authenticates
- ACCOUNTS ||--o| GOOGLE_IDENTITIES : links
- ACCOUNTS ||--o{ SESSIONS : owns
- ACCOUNT_IDENTITIES o|--o{ OTP_CHALLENGES : verifies
- ACCOUNT_IDENTITIES ||--o{ EMAIL_CHANGE_REQUESTS : initiates
- ACCOUNT_IDENTITIES ||--o{ EMAIL_CHANGE_REQUESTS : targets
- EMAIL_CHANGE_REQUESTS o|--o{ OTP_CHALLENGES : authorizes

### Registration Management

- ACCOUNT_IDENTITIES ||--o{ REGISTRATION_REQUESTS : applicant
- ACCOUNT_IDENTITIES o|--o{ REGISTRATION_REQUESTS : reviewer

### Task and Assignment Management

- ACCOUNT_IDENTITIES ||--o{ TASKS : original_creator
- ACCOUNT_IDENTITIES ||--o{ TASKS : current_assigner
- ACCOUNT_IDENTITIES o|--o{ TASKS : current_assignee
- TASKS ||--|{ ASSIGNMENT_RELATIONSHIPS : maintains
- ACCOUNT_IDENTITIES ||--o{ ASSIGNMENT_RELATIONSHIPS : assigner
- ACCOUNT_IDENTITIES ||--o{ ASSIGNMENT_RELATIONSHIPS : employee
- TASKS ||--o{ TASK_REASSIGNMENT_HISTORY : records
- ACCOUNT_IDENTITIES ||--o{ TASK_REASSIGNMENT_HISTORY : previous_employee
- ACCOUNT_IDENTITIES ||--o{ TASK_REASSIGNMENT_HISTORY : replacement_employee
- ACCOUNT_IDENTITIES ||--o{ TASK_REASSIGNMENT_HISTORY : performed_by

### Completion Verification

- TASKS ||--o{ COMPLETION_SUBMISSIONS : receives
- ASSIGNMENT_RELATIONSHIPS ||--o{ COMPLETION_SUBMISSIONS : originates
- ACCOUNT_IDENTITIES ||--o{ COMPLETION_SUBMISSIONS : submitted_by
- ACCOUNT_IDENTITIES o|--o{ COMPLETION_SUBMISSIONS : reviewed_by

### Private Query Management

- TASKS ||--o{ TASK_QUERIES : contains
- ASSIGNMENT_RELATIONSHIPS ||--o{ TASK_QUERIES : owns
- ACCOUNT_IDENTITIES ||--o{ TASK_QUERIES : created_by
- ACCOUNT_IDENTITIES ||--o{ TASK_QUERIES : last_message_author
- ACCOUNT_IDENTITIES o|--o{ TASK_QUERIES : last_resolved_by
- ACCOUNT_IDENTITIES o|--o{ TASK_QUERIES : last_reopened_by
- TASK_QUERIES ||--o{ QUERY_REPLIES : receives
- ACCOUNT_IDENTITIES ||--o{ QUERY_REPLIES : authored_by

### Notification and Email Management

- ACCOUNTS ||--o{ NOTIFICATIONS : receives
- NOTIFICATIONS ||--o{ NOTIFICATION_EFFECT_TASKS : contains
- TASKS ||--o{ NOTIFICATION_EFFECT_TASKS : affected
- ACCOUNT_IDENTITIES ||--o{ NOTIFICATION_EVENT_RECEIPTS : recipient
- TASKS o|--o{ NOTIFICATIONS : task_destination
- COMPLETION_SUBMISSIONS o|--o{ NOTIFICATIONS : completion_destination
- TASK_QUERIES o|--o{ NOTIFICATIONS : query_destination
- REGISTRATION_REQUESTS o|--o{ NOTIFICATIONS : registration_destination
- ACCOUNT_IDENTITIES o|--o{ NOTIFICATIONS : profile_destination
- EMAIL_CHANGE_REQUESTS o|--o{ NOTIFICATIONS : verification_destination
- ACCOUNT_IDENTITIES o|--o{ EMAIL_OUTBOX : intended_recipient
- OTP_CHALLENGES o|--o{ EMAIL_OUTBOX : challenge
- EMAIL_OUTBOX ||--o{ EMAIL_DELIVERY_ATTEMPTS : processing_history

### Infrastructure and Accountability

- ACCOUNTS ||--o{ SYNCHRONIZATION_REVISIONS : owns
- ACCOUNT_IDENTITIES o|--o{ IDEMPOTENCY_RECORDS : actor
- ACCOUNT_IDENTITIES ||--o| EMPLOYEE_DELETION_RECORDS : deleted_employee
- ACCOUNT_IDENTITIES ||--o{ EMPLOYEE_DELETION_RECORDS : deleted_by
- ACCOUNT_IDENTITIES ||--o{ TASK_DELETION_RECORDS : current_assigner
- ACCOUNT_IDENTITIES o|--o{ TASK_DELETION_RECORDS : assigned_employee
- ACCOUNT_IDENTITIES ||--o{ TASK_DELETION_RECORDS : deleted_by
- EMPLOYEE_DELETION_RECORDS o|--o| DELETION_RECONCILIATION_RECORDS : reconciles_employee
- TASK_DELETION_RECORDS o|--o| DELETION_RECONCILIATION_RECORDS : reconciles_task
- RATE_LIMIT_COUNTERS : independent technical entity

Conditional relationships shall additionally comply with their respective business lifecycle rules.

---

## 90. Many-to-Many Relationship Resolution

The approved conceptual model contains the following explicit many-to-many association:

Notifications ↔ Tasks.

The notification_effect_tasks entity shall resolve this association.

A notification may affect multiple tasks.

A task may appear in multiple notifications.

Every association shall remain unique for its notification and task combination.

No additional general-purpose many-to-many mapping entity shall be introduced.

---

## 91. Independent Entity Relationships

The rate_limit_counters entity shall remain independently scoped.

The following entities shall also remain independent of the continued existence of their originating operational records:

- notification_event_receipts, independent of personal notification deletion.
- task_deletion_records, independent of task deletion.
- employee_deletion_records, independent of live account deletion.
- account_identities, independent of live account deletion.
- idempotency_records, independent of the continued availability of the original mutation result.

Independence shall not eliminate applicable identity references or retention requirements.

---

# PART I — ENTITY LIFECYCLE AND DELETION DESIGN

## 92. Entity Lifecycle Classification

| Entity | Lifecycle Classification |
|---|---|
| account_identities | Permanent historical identity |
| accounts | Live account |
| password_credentials | Live authentication dependency |
| google_identities | Live authentication dependency |
| sessions | Temporary authentication |
| otp_challenges | Temporary security |
| email_change_requests | Security workflow |
| registration_requests | Historical business |
| tasks | Core business |
| assignment_relationships | Current and historical business |
| task_reassignment_history | Internal business history |
| completion_submissions | Current and historical business |
| task_queries | Private business |
| query_replies | Private business |
| notifications | Personal business |
| notification_effect_tasks | Dependent association |
| notification_event_receipts | Technical deduplication |
| email_outbox | Operational infrastructure |
| email_delivery_attempts | Operational history |
| synchronization_revisions | Live synchronization |
| idempotency_records | Temporary transaction protection |
| rate_limit_counters | Temporary security infrastructure |
| employee_deletion_records | Internal accountability |
| task_deletion_records | Internal accountability |
| deletion_reconciliation_records | Recovery infrastructure |

---

## 93. Permanent Employee Deletion Dependency Matrix

| Entity | Required Effect |
|---|---|
| account_identities | Preserve and mark permanently deleted |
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
| task_queries | Preserve with access restrictions |
| query_replies | Preserve with access restrictions |
| notifications | Remove deleted employee's personal notifications |
| notification_effect_tasks | Remove associations belonging to deleted notifications |
| notification_event_receipts | Preserve required deduplication protection |
| email_outbox | Revalidate eligibility and cancel ineligible pending events |
| email_delivery_attempts | Preserve approved technical history |
| synchronization_revisions | Remove deleted account scope and update affected active scopes |
| idempotency_records | Preserve required replay protection |
| rate_limit_counters | Expire according to security policy |
| employee_deletion_records | Create |
| task_deletion_records | Preserve |
| deletion_reconciliation_records | Create applicable record |

---

## 94. Employee Deletion With Task Transfer

The database shall support the approved transfer workflow by:

1. Identifying affected unfinished tasks.
2. Validating authorized replacement employees.
3. Preserving the Original Creator.
4. Preserving the Current Assigner unless an independent approved responsibility transfer applies.
5. Replacing the Current Assignee.
6. Resetting transferred tasks to Assigned.
7. Closing previous assignment relationships.
8. Creating new assignment relationships.
9. Preserving historical completion submissions.
10. Superseding pending submissions where required.
11. Preserving historical private queries.
12. Creating required reassignment history.
13. Creating consolidated notifications.
14. Updating synchronization revisions.
15. Removing the deleted employee's live account.
16. Creating deletion accountability and reconciliation records.

All required database changes shall occur atomically.

---

## 95. Employee Deletion Without Task Transfer

The database shall support the approved unassignment workflow by:

1. Identifying affected unfinished tasks.
2. Clearing the Current Assignee.
3. Preserving the Current Assigner unless approved responsibility transfer applies.
4. Preserving the existing task status.
5. Closing the previous assignment relationship.
6. Preserving applicable pending completion submissions.
7. Preserving historical private queries.
8. Creating consolidated notifications for eligible current assigners of newly unassigned tasks.
9. Updating synchronization revisions.
10. Applying hidden Completed task restrictions.
11. Removing the deleted employee's live account.
12. Creating deletion accountability and reconciliation records.

An unassigned Under Review task shall remain subject to completion verification before ordinary recovery.

---

## 96. Permanent Task Deletion Dependency Matrix

| Entity | Required Effect |
|---|---|
| tasks | Delete |
| assignment_relationships | Delete |
| task_reassignment_history | Delete |
| completion_submissions | Delete |
| task_queries | Delete |
| query_replies | Delete |
| notification_effect_tasks | Delete affected associations |
| notifications | Preserve permitted records and invalidate destinations |
| notification_event_receipts | Preserve required deduplication protection |
| synchronization_revisions | Update affected authorized scopes |
| idempotency_records | Preserve safe replay protection |
| task_deletion_records | Create minimal accountability record |
| deletion_reconciliation_records | Create applicable record |
| account_identities | Unchanged |

Private query content and completion remarks shall not survive permanent task deletion through accountability or notification records.

---

## 97. Conceptual Referential Deletion Behaviour

| Relationship | Approved Conceptual Behaviour |
|---|---|
| Permanent Identity → Historical Records | Restrict identity removal |
| Live Account → Password Credential | Cascade removal |
| Live Account → Google Identity | Cascade removal |
| Live Account → Sessions | Cascade removal |
| Live Account → Personal Notifications | Cascade removal |
| Live Account → Synchronization Revisions | Cascade removal |
| Task → Assignment Relationships | Cascade removal |
| Task → Reassignment History | Cascade removal |
| Task → Completion Submissions | Cascade removal |
| Task → Private Queries | Cascade removal |
| Query → Replies | Cascade removal |
| Notification → Effect Associations | Cascade removal |
| Task → Effect Associations | Cascade removal |
| Business Record → Optional Notification Destination | Set null or explicitly invalidate |
| Email Outbox → Delivery Attempts | Cascade during authorized cleanup |
| Personal Notification → Event Receipt | Independent |
| Deleted Task → Task Deletion Record | Independent |
| Deleted Account → Permanent Identity | Preserve identity |

These are conceptual deletion requirements.

Exact PostgreSQL foreign key actions, deletion ordering and multi-path dependencies shall be finalized and tested during physical database design.

---

# PART J — CROSS-ENTITY INTEGRITY

## 98. Mandatory Integrity Invariants

| ID | Integrity Requirement |
|---|---|
| INV-001 | Every live account belongs to one permanent identity |
| INV-002 | A permanently deleted identity cannot possess a live account |
| INV-003 | Every normalized email belongs to at most one live account |
| INV-004 | Every applicant has at most one Pending registration request |
| INV-005 | Every applicant identity has at most one Approved registration request |
| INV-006 | Every task has one immutable Original Creator |
| INV-007 | Every task has one Current Assigner |
| INV-008 | Every assigned task has exactly one active assignment relationship |
| INV-009 | Every unassigned task has zero active assignment relationships |
| INV-010 | Active relationship participants match current task participants |
| INV-011 | Historical relationships cannot become active again |
| INV-012 | Every Under Review task has exactly one Pending completion submission |
| INV-013 | Every Completed task has exactly one Accepted completion submission |
| INV-014 | Completion submissions reference relationships belonging to the same task |
| INV-015 | Completion submitter matches the original relationship employee |
| INV-016 | Every query references a relationship belonging to the same task |
| INV-017 | Query creator matches the original relationship employee |
| INV-018 | Query replies originate from original participants |
| INV-019 | Query numbers are unique within each task |
| INV-020 | Every notification belongs to one live recipient |
| INV-021 | Notification deletion does not remove deduplication protection |
| INV-022 | Every email delivery attempt belongs to one outbox event |
| INV-023 | Delivery attempt numbers are unique within each outbox event |
| INV-024 | Synchronization revisions are unique by account and domain |
| INV-025 | Idempotency keys are unique within operation and actor scope |
| INV-026 | Deletion accountability survives deletion of the original business record |
| INV-027 | Every deletion reconciliation record references exactly one deletion event |
| INV-028 | Hidden Completed tasks cannot become visible through nullable assignment references |
| INV-029 | Required notifications become available only after successful commit |
| INV-030 | Historical identity references do not grant active account access |

---

## 99. Approved Integrity Enforcement Strategy

The database shall use declarative PostgreSQL constraints together with centralized transactional business policies.

Database triggers shall be introduced only where justified by a documented integrity requirement.

The preferred enforcement order shall be:

1. Primary keys.
2. Foreign keys.
3. Unique constraints.
4. Composite foreign keys.
5. Partial unique indexes.
6. Check constraints.
7. Centralized transactional policies.
8. Selective row locking.
9. Optimistic concurrency controls.
10. Justified database triggers.

Not every cross-entity business invariant can be enforced using a standard foreign key or same-row check constraint.

Complex lifecycle consistency shall therefore be enforced through coordinated database transactions.

---

## 100. Conceptual Integrity Enforcement Matrix

| Requirement | Intended Enforcement |
|---|---|
| Unique internal identity | Primary key |
| Valid entity reference | Foreign key |
| Unique readable Task ID | Unique constraint |
| Unique readable Request ID | Unique constraint |
| Unique live normalized email | Unique constraint |
| One live account per permanent identity | Unique foreign key |
| One active assignment relationship per task | Partial unique index |
| One Pending registration per applicant | Partial unique index |
| One Approved registration per applicant | Partial unique index |
| One Pending completion per task | Partial unique index |
| One Accepted completion per task | Partial unique index |
| Matching task and relationship references | Composite foreign key |
| Unique task query number | Composite unique constraint |
| Unique notification-task association | Composite unique constraint |
| Unique account-domain revision | Composite unique constraint |
| Unique outbox attempt number | Composite unique constraint |
| Valid reconciliation reference combination | Check constraint |
| Valid same-row lifecycle fields | Check constraints |
| Current assignment consistency | Transactional policies and applicable constraints |
| Task and completion lifecycle consistency | Transactional policies |
| Immutable historical relationships | Controlled mutation policies and applicable constraints |
| Private query participant authorization | Backend policies and transactional validation |
| Concurrent conflicting mutations | Selective locking and optimistic concurrency |
| Notification deduplication | Unique event receipt constraints |
| Idempotency uniqueness | Scope-specific unique constraints |

Exact SQL implementations shall be finalized in the physical database design stage.

---

## 101. Transactional Consistency Requirements

The following workflows shall maintain atomic cross-entity consistency:

- Initial registration.
- Registration reapplication.
- Registration approval.
- Registration rejection.
- Task generation.
- Task editing.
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
- Email change verification and commit.

Each workflow shall persist its applicable required business records, notifications, outbox events, synchronization revisions and idempotency information within the same transaction.

External network operations shall not occur inside these business transactions.

---

## 102. Concurrency Requirements

The database shall support:

- First valid committed operation wins.
- Optimistic version checking.
- Selective row locking.
- Deterministic lock ordering.
- Transactional authorization revalidation.
- Transactional lifecycle revalidation.
- Atomic query counter updates.
- Unique registration request enforcement.
- Unique active assignment relationship enforcement.
- Unique pending completion enforcement.
- Idempotent mutation protection.
- Safe handling of conflicting operations.
- Rollback of unsuccessful mutations.

Exact transaction isolation levels, lock ordering and retry policies shall be finalized in Stage 13.6.

---

# PART K — AUTHORIZATION AND DATA OWNERSHIP

## 103. Role Architecture

The database shall use the approved fixed role enum representing:

- Admin.
- Head.
- HOD.
- Member.

Separate dynamic roles, permissions and role-permission mapping tables shall not be introduced.

Backend authorization policies shall remain authoritative.

Role values alone shall not determine access to every record.

---

## 104. Task Ownership and Visibility

Task visibility shall depend on the approved combination of:

- Live account eligibility.
- Current employee role.
- Current Assigner identity.
- Current Assignee identity.
- Applicable monitoring permissions.
- Unassigned task restrictions.
- Hidden Completed task restrictions.

Original Creator identity shall remain internal and immutable.

Original Creator identity shall not independently establish operational authority.

Historical assignment relationships shall not independently establish current task access.

---

## 105. Private Data Ownership

Private query ownership shall remain associated with the original immutable assignment relationship.

Notification ownership shall remain associated with the recipient account.

Registration request access shall remain restricted to authorized reviewers and the applicable applicant interface.

Credential, session, OTP and security information shall remain restricted to authorized security workflows.

Internal deletion accountability records shall not be exposed through an unapproved audit interface.

---

## 106. Dashboard and Workload Architecture

Dashboard statistics and workload information shall be calculated using authorized database queries.

Separate persisted entities shall not be introduced for:

- Dashboard totals.
- Workload totals.
- Task status counters.
- Priority counters.
- Company analytics.
- Completion percentages.
- Task age groups.
- Recent task statistics.
- Awaiting My Reply counters.
- Registration overview counters.

Calculated results shall respect all applicable visibility and privacy restrictions.

The task-specific query numbering counter remains an approved authoritative operational counter and is not a dashboard statistic.

---

## 107. Company Information Architecture

The normalized For field shall remain part of the tasks entity.

Approved normalization shall include:

- Trimming.
- Uppercase conversion.
- Collapsing repeated internal whitespace.

Company information shall not require a separate company master entity.

Company analytics shall be derived from authorized task records.

Fuzzy company matching, company management and automatic company merging shall remain outside the approved scope.

---

# PART L — VALIDATION AND ACCEPTANCE

## 108. Conceptual Database Acceptance Specifications

| Test ID | Validation Scenario | Expected Result |
|---|---|---|
| CDB-001 | Create two live accounts for one identity | Prevented |
| CDB-002 | Register again after permanent deletion | New identity established |
| CDB-003 | Access previous deleted identity records using new account | Denied |
| CDB-004 | Create duplicate live normalized email | Prevented |
| CDB-005 | Establish Google-only account | Local password not required |
| CDB-006 | Issue authorized pre-registration OTP | Supported without permanent identity |
| CDB-007 | Reuse OTP for another purpose | Prevented |
| CDB-008 | Create multiple Pending registration requests | Prevented |
| CDB-009 | Reapply after rejection | New request under same identity |
| CDB-010 | Approve same applicant identity twice | Prevented |
| CDB-011 | Modify historical registration snapshot | Prevented |
| CDB-012 | Generate task without Original Creator | Prevented |
| CDB-013 | Generate task without initial assignee | Prevented |
| CDB-014 | Create two active relationships for one task | Prevented |
| CDB-015 | Create active relationship with mismatched employee | Prevented |
| CDB-016 | Reactivate historical relationship | Prevented |
| CDB-017 | Reassign task to previous employee | New relationship created |
| CDB-018 | Perform ordinary reassignment | Required history created |
| CDB-019 | Automatically transfer Current Assigner | Status and submission preserved |
| CDB-020 | Unassign an unfinished task | No active relationship remains |
| CDB-021 | Recover eligible unassigned task | New relationship created |
| CDB-022 | Recover unassigned Under Review task directly | Prevented |
| CDB-023 | Create two Pending completion submissions | Prevented |
| CDB-024 | Create Under Review task without Pending submission | Prevented |
| CDB-025 | Create Completed task without Accepted submission | Prevented |
| CDB-026 | Accept completion with current assignee | Final relationship retained |
| CDB-027 | Communicate through Completed task relationship | Prevented |
| CDB-028 | Delete assignee during Under Review without transfer | Pending submission preserved |
| CDB-029 | Accept unassigned submission from deleted employee | Completed task hidden |
| CDB-030 | Delete completed employee | Completed task hidden and relationship closed |
| CDB-031 | Link submission to another task's relationship | Prevented |
| CDB-032 | Link query to another task's relationship | Prevented |
| CDB-033 | Reply as unrelated Admin | Prevented |
| CDB-034 | Reply to historical query | Prevented |
| CDB-035 | Read historical query without task visibility | Prevented |
| CDB-036 | Create query after reassignment | Task numbering continues |
| CDB-037 | Create duplicate task query number | Prevented |
| CDB-038 | Fail query creation transaction | Counter increment rolled back |
| CDB-039 | Consolidate multiple transferred tasks | One notification per recipient and event type |
| CDB-040 | Create duplicate notification-task association | Prevented |
| CDB-041 | Delete personal notification | Event receipt preserved |
| CDB-042 | Replay operation after notification deletion | Notification not recreated |
| CDB-043 | Open unauthorized notification destination | Access denied |
| CDB-044 | Delete task linked to notification | Destination invalidated |
| CDB-045 | Generate private query notification | No actual message content included |
| CDB-046 | Fail required notification persistence | Business transaction rolled back |
| CDB-047 | Retrieve uncommitted notification | Not available |
| CDB-048 | Fail external email delivery after commit | Business mutation preserved |
| CDB-049 | Create duplicate email attempt number | Prevented |
| CDB-050 | Attempt expired OTP delivery | Prevented |
| CDB-051 | Initiate manager email change | No premature OTP issuance |
| CDB-052 | Request OTP as affected employee | Authorized challenge and outbox created |
| CDB-053 | Create duplicate account-domain revision | Prevented |
| CDB-054 | Modify private query | Only authorized scopes updated |
| CDB-055 | Replay committed mutation | No duplicate business effects |
| CDB-056 | Reuse idempotency key with conflicting payload | Prevented |
| CDB-057 | Permanently delete employee | Live authentication dependencies removed |
| CDB-058 | Permanently delete employee with historical tasks | Required historical references preserved |
| CDB-059 | Permanently delete task | Dependent business records removed |
| CDB-060 | Inspect task deletion accountability | No prohibited private payloads retained |
| CDB-061 | Create reconciliation record referencing both deletion types | Prevented |
| CDB-062 | Create reconciliation record without a deletion reference | Prevented |
| CDB-063 | Calculate dashboard statistics | Only authorized records included |
| CDB-064 | Restore backup containing previously deleted records | Reconciliation required before operational access |

These are design-level acceptance specifications.

They have not yet been executed against an implemented PostgreSQL database.

---

## 109. Conceptual Database Definition of Done

The conceptual database design shall be considered complete when:

- All approved entities are identified.
- All entity groups are defined.
- Principal entity relationships are established.
- Relationship cardinalities are documented.
- Mandatory and optional references are identified.
- Permanent identity architecture is established.
- Registration reapplication relationships are established.
- Task ownership relationships are established.
- Assignment relationship lifecycle is established.
- Completion submission relationships are established.
- Hidden Completed task architecture is established.
- Private query ownership is established.
- Notification destination architecture is established.
- Notification consolidation architecture is established.
- Notification deduplication architecture is established.
- Email outbox relationships are established.
- Synchronization revision architecture is established.
- Idempotency scope relationships are established.
- Permanent deletion dependencies are established.
- Cross-entity integrity invariants are documented.
- All conceptual design decisions are approved.
- Remaining implementation dependencies are documented.

These conceptual design requirements have been satisfied at the design specification level.

---

## 110. Excluded Database Entities

The following additional entities shall not be introduced under the approved scope:

- Dynamic roles.
- Dynamic permissions.
- Role-permission mappings.
- Company master.
- Task categories.
- Task tags.
- Task attachments.
- Task subtasks.
- Task dependencies.
- Task templates.
- Recurring tasks.
- Task reminders.
- Time tracking.
- Employee attendance.
- Query participants.
- Query attachments.
- General-purpose business audit logs.
- Dashboard statistics.
- Persisted workload totals.
- Report exports.
- Multi-organization management.
- Deleted task restoration.
- Deleted employee restoration.

Any future introduction of these entities shall require an approved requirements change.

---

## 111. Pending Logical Database Design

The next stage shall define the complete data dictionary for all 25 entities.

It shall include:

- Complete column inventory.
- Column purpose.
- Logical data types.
- Primary keys.
- Foreign keys.
- Mandatory fields.
- Optional fields.
- Default values.
- Immutable fields.
- Mutable fields.
- Unique keys.
- Composite keys.
- Enum definitions.
- Sensitive information classification.
- Authoritative data sources.
- Derived information.
- Cross-table consistency requirements.
- Representative example records.

No physical schema shall be considered finalized before completion of the applicable database design stages.

---

## 112. Pending Physical and Infrastructure Decisions

The following matters remain pending:

1. Exact PostgreSQL version.
2. Physical PostgreSQL data types.
3. Column lengths and precision.
4. Physical primary key implementation.
5. Exact foreign key definitions.
6. Physical enum implementation.
7. SQL check constraints.
8. Partial unique indexes.
9. Composite foreign keys.
10. Referential deletion implementation.
11. Query optimization indexes.
12. Transaction isolation levels.
13. Deterministic lock ordering.
14. Concurrency retry policies.
15. Database security configuration.
16. Sensitive field protection.
17. Technical retention periods.
18. Cleanup scheduling.
19. Password hashing parameters.
20. Session expiration parameters.
21. Rate limiting thresholds.
22. Outbox retry and lease implementation.
23. Independent durable deletion reconciliation mechanism.
24. Prisma schema implementation.
25. Custom SQL migrations.
26. Database migration and rollback strategy.
27. Default Admin and Head account seeding.
28. Database acceptance test execution.
29. Performance and load testing.
30. Production database approval.

These matters shall be resolved in their respective subsequent stages.

---

## 113. Database Design Roadmap

| Stage | Description | Status |
|---|---|---|
| 13.1 | Database Requirements Analysis and Entity Identification | Completed |
| 13.2 | Conceptual Database Design and Complete ERD | Completed at Design Level |
| 13.3 | Logical Table Design and Complete Data Dictionary | Next |
| 13.4 | Physical Database Design and Constraints | Pending |
| 13.5 | Indexing and Query Optimization | Pending |
| 13.6 | Transaction and Concurrency Design | Pending |
| 13.7 | Database Security and Data Retention | Pending |
| 13.8 | Migration and Seeding Strategy | Pending |
| 13.9 | Complete Prisma Schema and SQL Migrations | Pending |
| 13.10 | Database Acceptance Testing Specifications | Pending |
| 13.11 | Final Database Design Review | Pending |

---

## 114. Final Approval Statement

Database Design Stage 13.2 — Conceptual Database Design and Complete ERD is finalized at the design level.

The approved conceptual architecture consists of:

- 25 database entities.
- Seven functional entity groups.
- Eight approved architectural decisions.
- Separate permanent identity and live account architecture.
- Immutable assignment relationship history.
- Transactionally consistent current assignment information.
- Authoritative completed employee identity derived from Accepted submissions.
- Private query ownership through immutable assignment relationships.
- Typed optional notification destination references.
- Consolidated notification task associations.
- Independent notification deduplication records.
- Account-specific synchronization domain revisions.
- Secure pre-authentication verification scopes.
- Permanent deletion accountability.
- Local deletion reconciliation records.
- Thirty mandatory cross-entity integrity invariants.
- Sixty-four conceptual database acceptance specifications.

No additional business requirements have been introduced.

The conceptual design shall serve as the approved foundation for Stage 13.3 — Logical Table Design and Complete Data Dictionary.

Production approval remains pending physical implementation, migration validation, security verification, recovery verification and successful testing.

**END OF DOCUMENT — DB-DES-002**