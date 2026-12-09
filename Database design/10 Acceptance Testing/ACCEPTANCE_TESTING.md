# DATABASE ACCEPTANCE TESTING SPECIFICATIONS

## Document Information

| Parameter | Details |
|---|---|
| Document ID | DB-DES-010 |
| Version | 1.0 |
| Development Stage | 13.10 |
| Document Status | Finalized Testing Specification |
| Database | PostgreSQL 18.x |
| ORM | Prisma |
| Backend | NestJS |
| Application Tables | 25 |
| Testing Architecture | Automated and Manual Verification |
| Previous Stage | Prisma Schema and SQL Migration Specification |
| Next Stage | Final Database Design Review |

---

# 1. Objective

The objective of database acceptance testing is to verify that the implemented database satisfies the approved functional requirements, non-functional requirements, database architecture, security requirements and business workflows.

The database shall not be accepted solely because its tables and relationships have been created successfully.

Acceptance shall require evidence that the database:

- Preserves business data correctly.
- Prevents invalid database states.
- Enforces approved constraints.
- Supports authorized business operations.
- Prevents unauthorized information exposure.
- Maintains transactional consistency.
- Handles concurrent operations safely.
- Meets approved performance requirements.
- Supports reliable migration and recovery.
- Preserves historical accountability.
- Prevents unintended restoration of deleted data.

# 2. Testing Scope

Database acceptance testing shall cover:

1. Database schema validation.
2. Prisma model validation.
3. Migration validation.
4. Data type validation.
5. Primary key validation.
6. Foreign key validation.
7. Unique constraint validation.
8. Check constraint validation.
9. Partial unique index validation.
10. Trigger validation.
11. Business lifecycle validation.
12. Authorization validation.
13. Transaction atomicity.
14. Concurrency control.
15. Idempotency.
16. Authentication persistence.
17. OTP security.
18. Email change security.
19. Registration workflows.
20. Task management workflows.
21. Completion verification.
22. Private query workflows.
23. Employee management.
24. Permanent deletion.
25. Notification persistence.
26. Email outbox processing.
27. Synchronization revisions.
28. Rate limiting.
29. Query optimization.
30. Database performance.
31. Database privileges.
32. Data retention.
33. Backup and recovery.
34. Deployment readiness.

# 3. Testing Exclusions

This stage shall not replace:

- Complete frontend testing.
- UI and UX acceptance testing.
- Browser compatibility testing.
- Complete API contract testing.
- Accessibility testing.
- Client user acceptance testing.
- Production infrastructure acceptance testing.

Database-related behavior exercised through APIs shall remain within scope.

# 4. Testing Technology Stack

| Testing Requirement | Selected Technology |
|---|---|
| Unit testing | Jest |
| Database integration testing | Jest and Testcontainers |
| Database engine | Actual PostgreSQL 18.x |
| Repository testing | Prisma and Jest |
| API integration testing | Supertest |
| Database inspection | PostgreSQL SQL and pg_catalog |
| Migration testing | Prisma Migrate |
| Performance testing | k6 |
| Query analysis | EXPLAIN ANALYZE and BUFFERS |
| Query monitoring | pg_stat_statements |
| Security integration testing | Jest and Supertest |
| Automated execution | GitHub Actions |
| Local database infrastructure | Docker |
| Backup verification | PostgreSQL and provider-supported recovery tools |

# 5. Testing Architecture

Database testing shall be organized into six layers.

## Layer 1 — Static Validation

Verify:

- Prisma schema syntax.
- Migration file structure.
- Naming conventions.
- Data type mappings.
- Enum definitions.
- Relationship definitions.
- Migration dependencies.

## Layer 2 — Physical Database Validation

Verify actual PostgreSQL objects:

- Tables.
- Columns.
- Constraints.
- Indexes.
- Sequences.
- Functions.
- Triggers.
- Privileges.

## Layer 3 — Repository Integration Testing

Verify:

- Record creation.
- Record retrieval.
- Conditional updates.
- Authorized filtering.
- Transaction context propagation.
- Database error handling.

## Layer 4 — Business Workflow Testing

Verify complete business operations through application services and applicable APIs.

## Layer 5 — Concurrency and Failure Testing

Verify:

- Simultaneous requests.
- Conflicting operations.
- Transaction rollback.
- Deadlock recovery.
- Idempotency.
- Worker lease recovery.
- Unknown transaction outcomes.

## Layer 6 — Performance and Recovery Testing

Verify:

- Query performance.
- Concurrent workload handling.
- Connection management.
- Backup restoration.
- Recovery consistency.
- Operational readiness.

# 6. Database Testing Environments

| Environment | Purpose |
|---|---|
| Local development | Developer-level verification |
| Automated test database | Repeatable isolated integration tests |
| Concurrency test database | Multi-connection transaction testing |
| Performance test database | Large synthetic dataset and load testing |
| Staging database | Production-like deployment verification |
| Recovery test database | Backup and restoration exercises |
| Production database | Controlled nondestructive operational verification |

Production data shall not be used for destructive testing.

# 7. Database Engine Requirements

Integration tests shall execute against actual PostgreSQL.

SQLite and in-memory database substitutes shall not be accepted as evidence for:

- PostgreSQL-specific constraints.
- Native enums.
- Partial indexes.
- UUIDv7 generation.
- Row-level locking.
- Deferred constraint triggers.
- Transaction isolation.
- PostgreSQL-specific query plans.
- Sequence behavior.
- GIN indexes.
- Worker claim concurrency.

Mocked repositories may be used for isolated unit tests but shall not replace database integration tests.

# 8. Test Data Isolation

Every test suite shall use isolated synthetic data.

Testing shall prevent:

- Cross-test data contamination.
- Dependence on execution order.
- Shared mutable fixtures between parallel tests.
- Accidental connection to production.
- Accidental email delivery to real employees.
- Exposure of real employee information.

Destructive tests shall use disposable databases or explicitly isolated test environments.

# 9. Test Data Reset Strategy

The testing framework shall support:

- Fresh migration for schema and migration tests.
- Controlled fixture reset for integration tests.
- Separate committed transactions for concurrency tests.
- Independent database instances where isolation requires them.
- Complete environment cleanup after test execution.

Transaction rollback alone shall not be used to isolate tests requiring multiple independent committed connections.

# 10. Standard Testing Dataset

The standard functional testing dataset shall include:

- One protected Admin.
- One protected Head.
- Eight active HODs.
- Forty active Members.
- Five pending applicants.
- Five rejected applicants.
- Representative deleted permanent identities.
- 250 tasks.
- All five task statuses.
- Both task priorities.
- Assigned and unassigned tasks.
- Active and historical assignment relationships.
- Accepted, rejected, pending and superseded submissions.
- Open and resolved private queries.
- Historical private queries.
- Read and unread notifications.
- Pending and terminal email outbox records.
- Representative deletion reconciliation records.

The exact distribution shall be deterministic and documented in the fixture configuration.

# 11. Performance Testing Dataset

Performance testing shall use the approved scale:

| Entity or Workload | Target |
|---|---:|
| Initial operational users | 40–50 |
| Future registered accounts | 500 |
| Tasks | 100,000 |
| Private queries | 100,000 |
| Normal concurrent users | 50 |
| Peak concurrent users | 100 |
| Stress concurrent users | 200 |

Supporting records shall include realistic distributions of:

- Assignment history.
- Completion submissions.
- Query replies.
- Notifications.
- Email outbox events.
- Delivery attempts.
- Sessions.
- Synchronization revisions.
- Registration history.
- Technical security records.

The exact supporting record counts shall follow the approved performance fixture manifest.

# 12. Test Case Identification

Every database acceptance test shall have a unique identifier.

Identifier format:

DBAT-001

DBAT-002

DBAT-003

Each test record shall contain:

- Test identifier.
- Test category.
- Requirement reference.
- Test objective.
- Preconditions.
- Test data.
- Execution procedure.
- Expected result.
- Actual result.
- Execution status.
- Severity.
- Evidence.
- Defect reference, where applicable.

# 13. Test Execution Status

Permitted execution statuses:

- NOT_EXECUTED.
- PASSED.
- FAILED.
- BLOCKED.
- NOT_APPLICABLE.

NOT_APPLICABLE shall require documented justification.

A blocked critical test shall prevent database acceptance.

# 14. Test Severity Classification

| Severity | Meaning |
|---|---|
| Critical | Security breach, data loss, unauthorized access or invalid critical business state |
| High | Major business operation failure or significant integrity failure |
| Medium | Noncritical functional or performance issue |
| Low | Minor technical or documentation discrepancy |

Severity shall be assigned according to the impact of the failure.

# 15. Testing Entry Criteria

Database acceptance testing shall begin after:

- Executable Prisma schema is available.
- Required SQL migration files are available.
- PostgreSQL test infrastructure is available.
- Prisma Client generation succeeds.
- Required database extensions are available.
- System and test seed implementations are available.
- Required business repositories are implemented.
- Relevant application services are implemented.
- Database privileges are configured.
- Required test fixtures are available.

Individual schema tests may begin earlier.

Complete acceptance cannot begin until all applicable dependencies are available.

---

# 16. Category A — Schema and Physical Database Testing

## DBAT-001 to DBAT-015

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-001 | Validate Prisma schema | Schema validation succeeds |
| DBAT-002 | Generate Prisma Client | Client generation succeeds |
| DBAT-003 | Verify application table registry | Exactly 25 approved application tables exist |
| DBAT-004 | Verify physical table names | All names match approved mappings |
| DBAT-005 | Verify physical column names | All columns match the data dictionary |
| DBAT-006 | Verify column data types | Approved PostgreSQL types are used |
| DBAT-007 | Verify required fields | Required columns reject null |
| DBAT-008 | Verify optional fields | Approved nullable columns accept null |
| DBAT-009 | Verify default values | Approved defaults are applied |
| DBAT-010 | Verify native enum definitions | Exact approved values exist |
| DBAT-011 | Verify timestamp precision | TIMESTAMPTZ(3) is used |
| DBAT-012 | Verify Task Date storage | Calendar date uses DATE |
| DBAT-013 | Verify BIGINT storage | Approved large counters retain precision |
| DBAT-014 | Verify composite primary keys | Approved composite keys are enforced |
| DBAT-015 | Verify unexpected database objects | No unauthorized application tables or fields exist |

Migration metadata and extension-owned objects shall be classified separately.

# 17. Category B — Identifiers and Referential Integrity

## DBAT-016 to DBAT-030

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-016 | Generate native UUIDv7 | Valid UUIDv7 is generated |
| DBAT-017 | Insert duplicate primary key | Database rejects insertion |
| DBAT-018 | Create task readable identifier | Correct TASK identifier is generated |
| DBAT-019 | Create registration readable identifier | Correct REQ identifier is generated |
| DBAT-020 | Generate identifier beyond six digits | Identifier is not truncated |
| DBAT-021 | Roll back identifier allocation | Allocated sequence value is not reused during normal operation |
| DBAT-022 | Generate identifiers concurrently | No duplicate identifiers |
| DBAT-023 | Modify immutable Task ID | Modification is rejected |
| DBAT-024 | Modify immutable Request ID | Modification is rejected |
| DBAT-025 | Reference nonexistent permanent identity | Foreign key violation |
| DBAT-026 | Reference nonexistent live account | Foreign key violation |
| DBAT-027 | Reference nonexistent task | Foreign key violation |
| DBAT-028 | Reference nonexistent assignment relationship | Foreign key violation |
| DBAT-029 | Reference relationship belonging to another task | Operation is rejected |
| DBAT-030 | Attempt removal of referenced permanent identity | Removal is rejected |

Identifier non-reuse following disaster recovery shall be tested separately.

# 18. Category C — Account and Authentication Persistence

## DBAT-031 to DBAT-045

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-031 | Create valid active account | Account persists successfully |
| DBAT-032 | Create duplicate normalized email | Duplicate is rejected |
| DBAT-033 | Create active account without role | Operation is rejected |
| DBAT-034 | Create restricted applicant with employee role | Operation is rejected |
| DBAT-035 | Create unauthorized Admin account | Operation is rejected |
| DBAT-036 | Create duplicate protected Head | Operation is rejected |
| DBAT-037 | Create duplicate password credential | Duplicate is rejected |
| DBAT-038 | Establish valid local password | Only approved password hash persists |
| DBAT-039 | Create Google-only account | Local credential is not required |
| DBAT-040 | Link duplicate Google provider identity | Duplicate is rejected |
| DBAT-041 | Link multiple Google identities to one account | Operation is rejected |
| DBAT-042 | Store duplicate session token hash | Duplicate is rejected |
| DBAT-043 | Authenticate using expired session | Access is denied |
| DBAT-044 | Authenticate using revoked session | Access is denied |
| DBAT-045 | Authenticate using deleted account identity | Access is denied |

Authentication and authorization scenarios shall be tested through the appropriate service or API boundary.

# 19. Category D — OTP and Security Operations

## DBAT-046 to DBAT-060

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-046 | Create registration OTP without permanent identity | Valid secure operation is supported |
| DBAT-047 | Create second active OTP for identical scope and purpose | Duplicate active challenge is prevented |
| DBAT-048 | Resend OTP after permitted interval | Previous challenge becomes invalid |
| DBAT-049 | Resend before 60 seconds | Request is rejected |
| DBAT-050 | Verify expired OTP | Verification fails |
| DBAT-051 | Verify incorrect OTP | Failed attempt count increments |
| DBAT-052 | Reach five failed attempts | Challenge becomes unusable |
| DBAT-053 | Verify consumed OTP | Verification fails |
| DBAT-054 | Verify superseded OTP | Verification fails |
| DBAT-055 | Verify OTP for different purpose | Verification fails |
| DBAT-056 | Verify OTP for different operation scope | Verification fails |
| DBAT-057 | Submit correct OTP concurrently | Maximum one successful consumption |
| DBAT-058 | Roll back business operation after successful verification | Consumption and business state remain consistent |
| DBAT-059 | Roll back unrelated operation after incorrect OTP | Failed attempt count remains committed |
| DBAT-060 | Inspect OTP storage | No plaintext OTP is present |

The protected email payload may contain encrypted OTP material only while required for authorized delivery.

# 20. Category E — Email Change Operations

## DBAT-061 to DBAT-075

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-061 | Create authorized email change request | Pending request persists |
| DBAT-062 | Create duplicate pending request | Previous request is superseded or duplicate is prevented |
| DBAT-063 | Initiate manager email change | Affected employee receives required in-app notification |
| DBAT-064 | Inspect manager initiation outbox | No automatic verification OTP is issued |
| DBAT-065 | Affected employee requests verification OTP | Correct challenge and outbox event are created |
| DBAT-066 | Verify email change after request expiration | Operation is rejected |
| DBAT-067 | Resend OTP near request expiration | Request expiration is not extended |
| DBAT-068 | Change email to an existing normalized email | Operation is rejected |
| DBAT-069 | Concurrently claim the same new email | Maximum one successful commit |
| DBAT-070 | Lose initiating manager authority before verification | Email change cannot complete |
| DBAT-071 | Delete affected employee before verification | Email change cannot complete |
| DBAT-072 | Complete valid email change | New email becomes effective atomically |
| DBAT-073 | Complete email change | All affected account sessions are revoked |
| DBAT-074 | Complete manager-initiated email change | Initiating manager session remains unaffected solely by this change |
| DBAT-075 | Inspect completed email change side effects | Required notifications and security email events persist consistently |

# 21. Category F — Registration Workflows

## DBAT-076 to DBAT-090

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-076 | Submit valid initial registration | Pending request is created |
| DBAT-077 | Submit unsupported requested role | Operation is rejected |
| DBAT-078 | Submit duplicate pending registration | Duplicate is prevented |
| DBAT-079 | Approve pending registration | Account becomes active |
| DBAT-080 | Reject pending registration | Account remains restricted |
| DBAT-081 | Reject without optional reason | Valid rejection succeeds |
| DBAT-082 | Modify historical registration snapshot | Modification is rejected |
| DBAT-083 | Reapply after rejection | New request uses existing permanent identity |
| DBAT-084 | Inspect previous rejected requests | Previous requests remain unchanged |
| DBAT-085 | Reapply while request is pending | Operation is rejected |
| DBAT-086 | Reapply after approval | Operation is rejected |
| DBAT-087 | Concurrent Admin and Head approval | Exactly one valid decision commits |
| DBAT-088 | Concurrent approval and rejection | First valid committed decision remains authoritative |
| DBAT-089 | Inspect sessions following approval | Restricted sessions are revoked |
| DBAT-090 | Register using email of permanently deleted employee | New verified identity is required |

# 22. Category G — Task Generation and Modification

## DBAT-091 to DBAT-105

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-091 | Generate valid task | Task and initial relationship persist |
| DBAT-092 | Generate task without explicit priority | NORMAL is applied |
| DBAT-093 | Generate task with invalid priority | Operation is rejected |
| DBAT-094 | Generate task with empty title | Operation is rejected |
| DBAT-095 | Generate task exceeding title limit | Operation is rejected |
| DBAT-096 | Generate task exceeding company limit | Operation is rejected |
| DBAT-097 | Generate task exceeding description limit | Operation is rejected |
| DBAT-098 | Generate task with unnormalized company name | Approved normalized value is stored |
| DBAT-099 | Generate task using past calendar date | Valid task is created |
| DBAT-100 | Generate task using future calendar date | Assignment becomes effective immediately |
| DBAT-101 | Generate task assigned to creator | Operation is rejected |
| DBAT-102 | Generate task assigned to ineligible employee | Operation is rejected |
| DBAT-103 | Generate intentionally identical tasks with different idempotency keys | Separate valid tasks are created |
| DBAT-104 | Modify eligible task as current assigner | Approved fields update without status change |
| DBAT-105 | Save task without effective changes | No unnecessary version, timestamp or notification changes |

# 23. Category H — Assignment Relationship Integrity

## DBAT-106 to DBAT-120

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-106 | Create assigned task without active relationship | Commit is rejected |
| DBAT-107 | Create multiple active relationships | Duplicate active relationship is rejected |
| DBAT-108 | Create active relationship with incorrect assigner | Commit is rejected |
| DBAT-109 | Create active relationship with incorrect employee | Commit is rejected |
| DBAT-110 | Create unassigned task state with active relationship | Commit is rejected |
| DBAT-111 | Reopen historical relationship | Modification is rejected |
| DBAT-112 | Modify historical relationship participants | Modification is rejected |
| DBAT-113 | Perform valid ordinary reassignment | Old relationship closes and new relationship opens |
| DBAT-114 | Reassign to same employee | Operation is rejected |
| DBAT-115 | Reassign Under Review task through ordinary workflow | Operation is rejected |
| DBAT-116 | Reassign Completed task | Operation is rejected |
| DBAT-117 | Recover eligible unassigned task | New relationship is created and status becomes Assigned |
| DBAT-118 | Recover unassigned Under Review task directly | Operation is rejected |
| DBAT-119 | Inspect ordinary recovery history | No ordinary reassignment history row is created |
| DBAT-120 | Transfer current assigner to Head | New relationship is created where required without ordinary reassignment history |

# 24. Category I — Task Lifecycle and Completion Verification

## DBAT-121 to DBAT-135

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-121 | Retrieve task through monitoring view | Task status remains unchanged |
| DBAT-122 | Deliberately open Assigned task as assignee | Status becomes In Progress |
| DBAT-123 | Deliberately open Reopened task as assignee | Status becomes In Progress |
| DBAT-124 | Submit completion with valid remarks | Pending submission and Under Review status persist |
| DBAT-125 | Submit completion without required remarks | Operation is rejected |
| DBAT-126 | Create multiple pending submissions | Duplicate pending submission is rejected |
| DBAT-127 | Set Under Review without pending submission | Commit is rejected |
| DBAT-128 | Accept valid pending completion | Status becomes Completed |
| DBAT-129 | Set Completed without accepted submission | Commit is rejected |
| DBAT-130 | Create multiple accepted submissions | Duplicate accepted submission is rejected |
| DBAT-131 | Reject completion without instructions | Operation is rejected |
| DBAT-132 | Reject completion with valid instructions | Status becomes Reopened |
| DBAT-133 | Resubmit completion after rejection and reopening workflow | New submission is created and previous submission is retained |
| DBAT-134 | Inspect completion date and completed employee | Values derive from accepted submission |
| DBAT-135 | Accept unassigned Under Review task after assignee deletion | Task becomes internally Completed and hidden from all employee roles |

# 25. Category J — Private Query Integrity

## DBAT-136 to DBAT-150

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-136 | Create query as current eligible assignee | Query persists |
| DBAT-137 | Create query as current assigner | Operation is rejected |
| DBAT-138 | Create query for Assigned task | Operation is rejected |
| DBAT-139 | Create query for Completed task | Operation is rejected |
| DBAT-140 | Create query for unassigned task | Operation is rejected |
| DBAT-141 | Create multiple queries concurrently | Unique sequential query numbers are allocated |
| DBAT-142 | Roll back query creation | Query counter increment rolls back |
| DBAT-143 | Create replies concurrently | Unique sequential reply numbers are allocated |
| DBAT-144 | Modify existing reply | Modification is rejected |
| DBAT-145 | Resolve open query | Query becomes Resolved without task status change |
| DBAT-146 | Reopen resolved query | Query becomes Open |
| DBAT-147 | Resolve query and inspect latest message author | Latest actual message author remains unchanged |
| DBAT-148 | Calculate awaiting-my-reply state | Result follows latest message author and active communication eligibility |
| DBAT-149 | Reply to historical query | Operation is rejected |
| DBAT-150 | Reassign task to previous employee | Historical communication does not become active again |

# 26. Category K — Role-Based Authorization and Visibility

## DBAT-151 to DBAT-165

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-151 | Retrieve eligible task as Admin | Authorized task is returned |
| DBAT-152 | Retrieve hidden Completed task as Admin | Task is not returned |
| DBAT-153 | Retrieve Member task as Head | Authorized task is returned |
| DBAT-154 | Retrieve another HOD's personally assigned task as Head | Access is denied |
| DBAT-155 | Retrieve Member task as HOD | Authorized task is returned |
| DBAT-156 | Retrieve peer HOD task as HOD | Access is denied |
| DBAT-157 | Retrieve another employee's task as Member | Access is denied |
| DBAT-158 | Retrieve personally assigned task as Member | Authorized task is returned |
| DBAT-159 | Retrieve unassigned task as current assigner | Authorized task is returned |
| DBAT-160 | Retrieve unrelated unassigned task as non-Admin | Access is denied |
| DBAT-161 | Modify task as monitoring-only Admin | Operation is rejected |
| DBAT-162 | Modify task as original creator who is no longer current assigner | Operation is rejected |
| DBAT-163 | Retrieve private query as unrelated Admin | Access is denied |
| DBAT-164 | Retrieve private query as eligible original participant | Authorized query is returned |
| DBAT-165 | Retrieve historical private query after losing task visibility | Access is denied |

These tests shall validate backend authorization and repository filtering.

They shall not assume PostgreSQL foreign keys alone enforce application-level permissions.

# 27. Category L — Employee Management and Role Modification

## DBAT-166 to DBAT-180

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-166 | Modify eligible Member role to HOD | Role updates successfully |
| DBAT-167 | Modify eligible HOD role to Member | Role updates successfully |
| DBAT-168 | Modify protected Admin role | Operation is rejected |
| DBAT-169 | Modify protected Head role | Operation is rejected |
| DBAT-170 | Modify own role | Operation is rejected |
| DBAT-171 | Modify role while personally assigned unfinished tasks exist | Operation is rejected |
| DBAT-172 | Demote HOD with managed unfinished tasks | Current assigner responsibilities transfer to Head |
| DBAT-173 | Inspect inherited task status | Existing status remains unchanged |
| DBAT-174 | Inspect inherited pending completion | Submission remains unchanged |
| DBAT-175 | Inspect inherited private queries | Previous private communication is not inherited |
| DBAT-176 | Promote previously demoted employee | Previously transferred tasks are not automatically returned |
| DBAT-177 | Modify eligible employee name | Name changes while identity remains unchanged |
| DBAT-178 | Modify name and inspect historical registration snapshot | Historical snapshot remains unchanged |
| DBAT-179 | Attempt unauthorized own name modification as Member | Operation is rejected |
| DBAT-180 | Retrieve restricted HOD unfinished-task aggregate as Head | Only approved aggregate is returned in permitted workflow |

# 28. Category M — Employee Deletion

## DBAT-181 to DBAT-195

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-181 | Delete protected Admin | Operation is rejected |
| DBAT-182 | Delete protected Head | Operation is rejected |
| DBAT-183 | Delete own account through employee management | Operation is rejected |
| DBAT-184 | Delete eligible Member without transfer | Unfinished assigned tasks become unassigned |
| DBAT-185 | Delete eligible Member with transfer | Selected tasks transfer to eligible replacements |
| DBAT-186 | Delete HOD with managed unfinished tasks | Current assigner responsibilities transfer to Head |
| DBAT-187 | Head attempts HOD deletion with transfer | Operation is rejected |
| DBAT-188 | Head deletes eligible HOD without transfer | Approved deletion succeeds |
| DBAT-189 | Transfer task to ineligible replacement | Entire deletion operation is rejected |
| DBAT-190 | Transfer Under Review task during employee deletion | Pending submission becomes superseded and task becomes Assigned |
| DBAT-191 | Delete employee without transferring Under Review task | Status and pending submission remain intact |
| DBAT-192 | Delete employee with completed assigned tasks | Completed tasks become hidden from all employee roles |
| DBAT-193 | Inspect deleted employee credentials and sessions | Live authentication records are removed |
| DBAT-194 | Inspect permanent identity and historical references | Required historical identity remains preserved |
| DBAT-195 | Inspect deletion accountability and reconciliation | Required records persist atomically with local deletion |

# 29. Category N — Permanent Task Deletion

## DBAT-196 to DBAT-205

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-196 | Delete eligible Assigned task as current assigner | Task is permanently removed |
| DBAT-197 | Delete eligible In Progress task | Task is permanently removed |
| DBAT-198 | Delete eligible Reopened task | Task is permanently removed |
| DBAT-199 | Delete Under Review task | Operation is rejected |
| DBAT-200 | Delete Completed task | Operation is rejected |
| DBAT-201 | Delete task as monitoring-only Admin | Operation is rejected |
| DBAT-202 | Inspect dependent task records after deletion | Approved dependent business records are removed |
| DBAT-203 | Inspect deletion accountability record | Only approved minimal fields remain |
| DBAT-204 | Retrieve deleted task through existing notification | No deleted task access is provided |
| DBAT-205 | Attempt restoration through deletion accountability record | No restoration operation is available |

# 30. Category O — Notification Persistence

## DBAT-206 to DBAT-220

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-206 | Generate task requiring notification | Notification persists with business transaction |
| DBAT-207 | Roll back task generation | Notification does not persist |
| DBAT-208 | Fail required notification insertion | Business operation rolls back |
| DBAT-209 | Replay identical business event | Duplicate notification is prevented |
| DBAT-210 | Delete notification and replay event | Independent event receipt prevents recreation |
| DBAT-211 | Retrieve another employee's notification | Access is denied |
| DBAT-212 | Retrieve another employee's notification as Admin | Access is denied |
| DBAT-213 | Mark owned notification as read | Read timestamp updates correctly |
| DBAT-214 | Mark all notifications as read during concurrent insertion | Approved cutoff preserves newer notifications |
| DBAT-215 | Clear notifications during concurrent insertion | Approved cutoff preserves newer notifications |
| DBAT-216 | Retrieve private query notification | No private message content is exposed |
| DBAT-217 | Retrieve notification after destination access is lost | Protected destination information is suppressed |
| DBAT-218 | Perform bulk employee deletion task transfer | Notifications consolidate by recipient and event type |
| DBAT-219 | Retrieve bulk notification after partial access loss | Only authorized affected tasks and counts are exposed |
| DBAT-220 | Delete live recipient account | Owned notifications are removed and required event receipts remain |

# 31. Category P — Email Outbox and Worker Processing

## DBAT-221 to DBAT-240

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-221 | Persist required email outbox event | Event commits with originating business operation |
| DBAT-222 | Fail required outbox insertion | Business transaction rolls back |
| DBAT-223 | Insert duplicate event and destination combination | Duplicate is rejected |
| DBAT-224 | Claim ready outbox event | Valid processing lease is established |
| DBAT-225 | Run concurrent worker claims | Same event is not simultaneously claimed through normal claim path |
| DBAT-226 | Claim future scheduled event | Event remains unclaimed |
| DBAT-227 | Claim terminal event | Event remains unclaimed |
| DBAT-228 | Renew valid processing lease | Lease expiration extends correctly |
| DBAT-229 | Recover expired lease | Controlled recovery is performed |
| DBAT-230 | Submit result using stale fencing token | Result update is rejected |
| DBAT-231 | Submit result after lease expiration | Stale completion cannot overwrite current state |
| DBAT-232 | Simulate provider acceptance | Event becomes ACCEPTED |
| DBAT-233 | Simulate retryable provider failure | Retry is scheduled |
| DBAT-234 | Verify retry schedule | Approved delays and jitter are applied |
| DBAT-235 | Reach five delivery attempts | No sixth attempt is initiated |
| DBAT-236 | Simulate uncertain provider outcome | Attempt records OUTCOME_UNKNOWN |
| DBAT-237 | Process expired OTP email | Delivery is cancelled when invalidity is detected before sending |
| DBAT-238 | Process superseded OTP email | Delivery is cancelled when invalidity is detected before sending |
| DBAT-239 | Inspect terminal sensitive payload | Protected payload is removed according to retention policy |
| DBAT-240 | Simulate external delivery failure after business commit | Committed business operation remains unchanged |

Provider acceptance shall not be interpreted as inbox delivery.

Tests shall account for the unavoidable race between final OTP validity checking and an external provider request. An OTP invalidated during an in-flight delivery shall remain unusable even if the email arrives.

# 32. Category Q — Transaction Atomicity

## DBAT-241 to DBAT-255

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-241 | Fail initial assignment relationship creation | Task generation rolls back |
| DBAT-242 | Fail task reassignment history insertion | Reassignment rolls back |
| DBAT-243 | Fail completion submission insertion | Task status update rolls back |
| DBAT-244 | Fail query insertion | Query counter update rolls back |
| DBAT-245 | Fail reply insertion | Latest message metadata remains unchanged |
| DBAT-246 | Fail registration account activation | Approval decision rolls back |
| DBAT-247 | Fail employee deletion during task transfer | Entire local deletion transaction rolls back |
| DBAT-248 | Fail employee deletion during session removal | Entire local deletion transaction rolls back |
| DBAT-249 | Fail task deletion accountability insertion | Task deletion rolls back |
| DBAT-250 | Fail deletion reconciliation record insertion | Local deletion operation rolls back |
| DBAT-251 | Fail synchronization revision update | Originating business operation rolls back |
| DBAT-252 | Fail idempotency result persistence | Originating business operation rolls back |
| DBAT-253 | Read notification before originating commit | Notification is not visible |
| DBAT-254 | Read notification after originating commit | Notification is visible |
| DBAT-255 | Fail postcommit refresh or delivery | Committed business operation is not reversed |

# 33. Category R — Concurrency and Locking

## DBAT-256 to DBAT-275

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-256 | Concurrent task modification with same version | Maximum one conflicting update succeeds |
| DBAT-257 | Concurrent task reassignment | Final relationship remains consistent |
| DBAT-258 | Concurrent task deletion and modification | No invalid or orphaned state |
| DBAT-259 | Concurrent task deletion and query creation | No orphaned query remains |
| DBAT-260 | Concurrent reassignment and completion submission | Final state follows valid serialized operation order |
| DBAT-261 | Concurrent completion acceptance and rejection | Exactly one decision succeeds |
| DBAT-262 | Concurrent completion submission | Maximum one pending submission |
| DBAT-263 | Concurrent employee deletion and new task assignment | No unfinished task remains assigned to deleted account |
| DBAT-264 | Concurrent employee deletion and task recovery | Final assignment references an eligible live employee |
| DBAT-265 | Concurrent role modification and assignment | Final state satisfies role and assignment policies |
| DBAT-266 | Concurrent query creation and reassignment | No new query is created against invalid relationship |
| DBAT-267 | Concurrent reply and relationship closure | Valid operation ordering is preserved |
| DBAT-268 | Concurrent query resolution and reply | Query lifecycle remains consistent |
| DBAT-269 | Concurrent query reopening | No duplicate lifecycle side effects |
| DBAT-270 | Concurrent notification read operations | Read state remains consistent |
| DBAT-271 | Concurrent synchronization increments | No revision increment is lost |
| DBAT-272 | Induce database deadlock | Controlled transaction retry occurs |
| DBAT-273 | Exhaust permitted retry attempts | Safe failure is returned |
| DBAT-274 | Exceed transaction timeout | Transaction is cancelled and rolled back |
| DBAT-275 | Execute consistent multi-query read during concurrent writes | REPEATABLE READ provides consistent snapshot |

# 34. Category S — Idempotency

## DBAT-276 to DBAT-285

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-276 | Replay identical successful request | Existing result is returned without duplicate operation |
| DBAT-277 | Replay same key with different payload | Conflict is returned |
| DBAT-278 | Submit same key concurrently | Maximum one business mutation commits |
| DBAT-279 | Use same key under different authorized account scopes | Independent scoped operations are supported |
| DBAT-280 | Replay after authorization loss | Protected result is not exposed |
| DBAT-281 | Simulate unknown transaction commit outcome | Original key is reconciled before retry |
| DBAT-282 | Inspect idempotency fingerprint storage | Sensitive plaintext is absent |
| DBAT-283 | Compare omitted default priority with explicit NORMAL | Canonical fingerprints are equivalent |
| DBAT-284 | Clean up expired idempotency records | Approved 24-hour retention is enforced |
| DBAT-285 | Retry uncertain operation beyond retention window | Blind automatic replay is prevented |

# 35. Category T — Synchronization and Rate Limiting

## DBAT-286 to DBAT-300

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-286 | Create active employee | Required domain revision records exist |
| DBAT-287 | Update task | Relevant authorized revisions increment |
| DBAT-288 | Reassign task | Previous and new affected scopes receive required revisions |
| DBAT-289 | Remove employee authorization | Required authorization revision updates |
| DBAT-290 | Create private query | Only appropriate private communication scopes update |
| DBAT-291 | Replay successful operation | Revisions do not increment again |
| DBAT-292 | Roll back business operation | Related revision changes roll back |
| DBAT-293 | Serialize large BIGINT revision | Exact decimal string is returned |
| DBAT-294 | Delete live account | Owned synchronization records are removed |
| DBAT-295 | Increment rate-limit counter concurrently | No increment is lost |
| DBAT-296 | Execute requests through multiple API replicas | Shared rate limits remain effective |
| DBAT-297 | Exceed approved rate limit | Request is rejected |
| DBAT-298 | Reach rate-limit window expiration | New window follows approved policy |
| DBAT-299 | Clean expired rate-limit records | Active restrictions are preserved |
| DBAT-300 | Inspect rate-limit scope storage | Approved protected fingerprints are used |

# 36. Category U — Database Security and Data Retention

## DBAT-301 to DBAT-315

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-301 | Attempt table creation using API role | Permission denied |
| DBAT-302 | Attempt table deletion using API role | Permission denied |
| DBAT-303 | Attempt disabling integrity triggers using runtime role | Permission denied |
| DBAT-304 | Attempt sequence reset using runtime role | Permission denied |
| DBAT-305 | Attempt migration metadata modification using runtime role | Permission denied |
| DBAT-306 | Attempt unauthorized worker access to business records | Permission denied according to privilege matrix |
| DBAT-307 | Attempt administrative operation using monitor role | Permission denied |
| DBAT-308 | Submit SQL injection input through search | Input is treated as data |
| DBAT-309 | Submit unauthorized dynamic sort expression | Input is rejected |
| DBAT-310 | Inspect application and database logs | No prohibited credentials or private content |
| DBAT-311 | Inspect password credential storage | No plaintext password |
| DBAT-312 | Inspect session persistence | No plaintext reusable session token |
| DBAT-313 | Inspect protected email payload | Approved encryption is applied |
| DBAT-314 | Execute approved retention cleanup | Only eligible expired records are removed |
| DBAT-315 | Execute retention cleanup against required historical records | Required accountability and business history remain preserved |

# 37. Category V — Indexing and Query Performance

## DBAT-316 to DBAT-330

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-316 | Inspect mandatory index registry | Approved mandatory indexes exist |
| DBAT-317 | Inspect partial unique indexes | Approved predicates are correct |
| DBAT-318 | Inspect foreign key supporting indexes | Required lookup patterns are supported |
| DBAT-319 | Inspect duplicate indexes | No unjustified duplicate indexes |
| DBAT-320 | Execute authorized Task Log query | Acceptable execution plan |
| DBAT-321 | Execute personal task retrieval | Acceptable execution plan |
| DBAT-322 | Execute Managed by Me retrieval | Acceptable execution plan |
| DBAT-323 | Execute unassigned task retrieval | Acceptable execution plan |
| DBAT-324 | Execute pending completion retrieval | Acceptable execution plan |
| DBAT-325 | Execute employee workload aggregation | Correct and performant authorized result |
| DBAT-326 | Execute dashboard aggregation | Correct and performant authorized result |
| DBAT-327 | Execute approved substring search | Correct authorized search results |
| DBAT-328 | Execute paginated retrieval with equal sort values | Deterministic ordering is preserved |
| DBAT-329 | Execute notification polling query | Correct and performant owned result |
| DBAT-330 | Execute worker claim query under contention | Correct processing with acceptable lock behavior |

A sequential scan shall not automatically be classified as a failure.

Execution plans shall be evaluated according to selectivity, dataset size, actual execution time, buffer usage and workload requirements.

# 38. Category W — Migration and Seeding

## DBAT-331 to DBAT-345

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-331 | Apply complete migrations to empty database | All migrations succeed |
| DBAT-332 | Apply migrations to supported existing database version | Upgrade succeeds without unintended data loss |
| DBAT-333 | Reexecute production migration deployment | Applied migrations are not repeated |
| DBAT-334 | Inspect migration checksums | Migration history remains consistent |
| DBAT-335 | Detect unauthorized schema change | Schema drift is reported |
| DBAT-336 | Inspect custom SQL after Prisma generation | Required custom objects remain intact |
| DBAT-337 | Execute initial system provisioning | Protected Admin and Head are created |
| DBAT-338 | Reexecute system provisioning | Existing credentials and identities are preserved |
| DBAT-339 | Fail system provisioning midway | No partial system account state remains |
| DBAT-340 | Execute development seed | Approved synthetic records are created |
| DBAT-341 | Execute test seed | Deterministic fixtures are created |
| DBAT-342 | Execute performance seed | Approved dataset scale is created |
| DBAT-343 | Attempt development seed against production | Execution is blocked |
| DBAT-344 | Attempt destructive reset against production | Execution is blocked |
| DBAT-345 | Execute migration failure recovery procedure | Database reaches documented consistent state |

# 39. Category X — Backup, Restoration and Recovery

## DBAT-346 to DBAT-360

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| DBAT-346 | Create approved database backup | Backup completes successfully |
| DBAT-347 | Inspect backup protection | Approved encryption and access controls exist |
| DBAT-348 | Restore backup to isolated environment | Restoration succeeds |
| DBAT-349 | Perform point-in-time recovery | Supported recovery point is restored |
| DBAT-350 | Measure recovery point objective | Data recovery loss remains within approved RPO |
| DBAT-351 | Measure recovery time objective | Recovery completes within approved RTO |
| DBAT-352 | Restore backup containing previously deleted employee | Reconciliation prevents restored employee access |
| DBAT-353 | Restore backup containing previously deleted task | Reconciliation prevents restored task availability |
| DBAT-354 | Restore backup containing previous sessions | Restored sessions are invalidated before reopening |
| DBAT-355 | Restore backup containing old pending OTPs | Invalid security challenges cannot be reused |
| DBAT-356 | Restore backup containing old email outbox events | Controlled reconciliation prevents unsafe replay |
| DBAT-357 | Restore earlier readable identifier sequence state | Independent high-water protection prevents identifier reuse |
| DBAT-358 | Verify constraints after restoration | Required integrity remains valid |
| DBAT-359 | Verify runtime privileges after restoration | Approved privilege configuration is restored |
| DBAT-360 | Attempt reopening before reconciliation completes | Application availability remains restricted |

Recovery tests requiring independent external durability shall remain BLOCKED until the corresponding infrastructure is implemented.

---

# 40. Acceptance Test Registry Summary

| Category | Test Range | Count |
|---|---|---:|
| A — Schema and physical database | 001–015 | 15 |
| B — Identifiers and referential integrity | 016–030 | 15 |
| C — Account and authentication | 031–045 | 15 |
| D — OTP and security operations | 046–060 | 15 |
| E — Email change | 061–075 | 15 |
| F — Registration | 076–090 | 15 |
| G — Task generation and modification | 091–105 | 15 |
| H — Assignment relationships | 106–120 | 15 |
| I — Task lifecycle and completion | 121–135 | 15 |
| J — Private queries | 136–150 | 15 |
| K — Authorization and visibility | 151–165 | 15 |
| L — Employee management | 166–180 | 15 |
| M — Employee deletion | 181–195 | 15 |
| N — Task deletion | 196–205 | 10 |
| O — Notifications | 206–220 | 15 |
| P — Email outbox | 221–240 | 20 |
| Q — Transaction atomicity | 241–255 | 15 |
| R — Concurrency and locking | 256–275 | 20 |
| S — Idempotency | 276–285 | 10 |
| T — Synchronization and rate limiting | 286–300 | 15 |
| U — Security and retention | 301–315 | 15 |
| V — Indexing and performance | 316–330 | 15 |
| W — Migration and seeding | 331–345 | 15 |
| X — Backup and recovery | 346–360 | 15 |
| **Total** | **001–360** | **360** |

This registry consolidates acceptance coverage.

Previously defined stage-specific tests shall remain traceable. They shall not be considered automatically replaced or satisfied unless equivalent coverage is established.

# 41. Detailed Test Procedure Requirements

Every acceptance scenario shall be converted into an executable test or documented manual procedure.

A test title and expected result alone shall not constitute execution evidence.

The detailed procedure shall specify:

1. Required database state.
2. Required employee accounts.
3. Required permissions.
4. Input values.
5. Database or API operation.
6. Expected response.
7. Expected database state.
8. Expected related record state.
9. Expected notification behavior.
10. Expected synchronization behavior.
11. Expected transaction outcome.
12. Cleanup procedure.

Not every field shall apply to every test.

# 42. Detailed Example — Atomic Task Generation

Test ID: DBAT-241.

Objective:

Verify that task generation rolls back when initial assignment relationship creation fails.

Preconditions:

- Active authorized current assigner.
- Active eligible employee.
- Valid task input.
- Valid idempotency key.
- No existing result for that key.

Procedure:

1. Begin task generation.
2. Allow task record insertion.
3. Inject a controlled database failure during relationship insertion.
4. Allow transaction error handling to execute.
5. Retrieve task records using an independent committed connection.
6. Inspect related notification records.
7. Inspect event receipts.
8. Inspect synchronization revisions.
9. Inspect idempotency records.

Expected result:

- Task does not persist.
- Assignment relationship does not persist.
- Required notifications do not persist.
- Related event receipts do not persist.
- Synchronization revisions remain unchanged.
- No successful idempotency result persists.
- No successful task generation response is returned.

A consumed readable sequence number may remain unused.

# 43. Detailed Example — Concurrent Completion Decision

Test ID: DBAT-261.

Objective:

Verify that simultaneous acceptance and rejection cannot both succeed.

Preconditions:

- Task status is UNDER_REVIEW.
- Exactly one pending completion submission exists.
- Current assigner is authorized.
- Both requests target the same submission version.

Procedure:

1. Establish two independent database connections.
2. Start acceptance operation through connection A.
3. Start rejection operation through connection B.
4. Synchronize execution at the relevant locking boundary.
5. Allow both operations to proceed.
6. Retrieve committed task and submission state.

Expected result:

- Exactly one valid decision succeeds.
- Other operation receives a controlled conflict or invalid-state response.
- Final task status matches committed submission decision.
- No contradictory decision records exist.
- Only the winning operation produces required notification side effects.
- Required revisions reflect only committed operations.

# 44. Detailed Example — Employee Deletion and Concurrent Assignment

Test ID: DBAT-263.

Objective:

Verify that an employee cannot receive a new unfinished task while being permanently deleted.

Procedure:

1. Create an active eligible employee.
2. Start employee deletion in transaction A.
3. Start task generation targeting the same employee in transaction B.
4. Coordinate both operations at the shared account-locking boundary.
5. Allow operations to complete.
6. Inspect final account, task and assignment states.

Expected result:

Either:

- Task generation commits first and deletion subsequently handles that task under the approved deletion policy.

Or:

- Deletion commits first and task generation rejects the deleted employee.

An unfinished task shall not remain assigned to a permanently deleted account.

# 45. Detailed Example — Hidden Completed Task

Test ID: DBAT-152.

Preconditions:

- A task has an accepted completion submission.
- Accepted submission identifies the completing employee.
- Completing employee is permanently deleted.
- Current assignee has been cleared according to the approved deletion workflow.

Procedure:

1. Retrieve task directly as Admin.
2. Search for task by readable identifier.
3. Search for task by title.
4. Retrieve Task Log.
5. Retrieve Dashboard.
6. Retrieve employee workload.
7. Retrieve completion statistics.
8. Retrieve related notification destination.
9. Repeat applicable retrieval operations using other employee roles.

Expected result:

- Task remains preserved internally.
- No employee role receives the hidden task.
- Authorized aggregate results exclude the hidden task.
- Notification retrieval does not expose protected task information.
- Null current assignee does not bypass hidden Completed restrictions.

# 46. Detailed Example — Worker Lease Fencing

Test ID: DBAT-230.

Procedure:

1. Create a ready email outbox event.
2. Worker A claims the event with fencing token A.
3. Simulate lease expiration.
4. Perform approved lease recovery.
5. Worker B claims the event with fencing token B.
6. Worker A attempts to persist a late delivery result.
7. Worker B persists its valid result.

Expected result:

- Worker A cannot overwrite current outbox state.
- Worker B remains authoritative for its valid lease.
- Delivery attempt history reflects actual known and unknown outcomes.
- Maximum attempt count is preserved.
- External duplicate delivery risk is handled according to provider idempotency capabilities.

# 47. Database Invariant Verification

A dedicated verification suite shall inspect the database for invalid committed states.

Required invariant groups:

- Permanent identity consistency.
- Live account uniqueness.
- Protected account integrity.
- Registration lifecycle consistency.
- Task assignment consistency.
- Completion submission consistency.
- Historical relationship immutability.
- Private query participant consistency.
- Query and reply numbering consistency.
- Notification ownership.
- Notification destination consistency.
- Email delivery attempt consistency.
- Synchronization revision consistency.
- Idempotency uniqueness.
- Rate-limit consistency.
- Deletion accountability.
- Deletion reconciliation consistency.

The verifier shall return zero unexplained invariant violations.

# 48. Assignment Invariant Verification SQL

```sql
SELECT
    t.id,
    t.current_assignee_id,
    COUNT(ar.id) AS active_relationship_count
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

Expected result:

Zero rows.

# 49. Assignment Participant Verification SQL

```sql
SELECT
    t.id,
    ar.id AS relationship_id
FROM app.tasks t
JOIN app.assignment_relationships ar
    ON ar.task_id = t.id
   AND ar.closed_at IS NULL
WHERE
    ar.assigner_id
        IS DISTINCT FROM t.current_assigner_id
    OR
    ar.employee_id
        IS DISTINCT FROM t.current_assignee_id;
```

Expected result:

Zero rows.

# 50. Completion Invariant Verification SQL

```sql
SELECT
    t.id,
    t.status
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

Expected result:

Zero rows.

# 51. Deleted Identity Verification SQL

```sql
SELECT ai.id
FROM app.account_identities ai
JOIN app.accounts a
    ON a.id = ai.id
WHERE ai.deleted_at IS NOT NULL;
```

Expected result:

Zero rows.

# 52. Private Query Relationship Verification SQL

```sql
SELECT q.id
FROM app.task_queries q
JOIN app.assignment_relationships ar
    ON ar.id = q.assignment_relationship_id
WHERE
    q.task_id IS DISTINCT FROM ar.task_id
    OR
    q.created_by_id
        IS DISTINCT FROM ar.employee_id;
```

Expected result:

Zero rows.

# 53. Private Reply Participant Verification SQL

```sql
SELECT r.id
FROM app.query_replies r
JOIN app.task_queries q
    ON q.id = r.query_id
JOIN app.assignment_relationships ar
    ON ar.id = q.assignment_relationship_id
WHERE r.author_id NOT IN (
    ar.assigner_id,
    ar.employee_id
);
```

Expected result:

Zero rows.

# 54. Query Counter Verification SQL

```sql
SELECT t.id
FROM app.tasks t
LEFT JOIN app.task_queries q
    ON q.task_id = t.id
GROUP BY t.id, t.query_counter
HAVING
    t.query_counter <> COUNT(q.id)
    OR
    t.query_counter <>
        COALESCE(MAX(q.query_number), 0);
```

Expected result:

Zero rows.

This invariant relies on the approved prohibition against individual query deletion and the transactional query numbering policy.

# 55. Reply Number Verification SQL

```sql
SELECT query_id
FROM app.query_replies
GROUP BY query_id
HAVING
    MIN(reply_number) <> 1
    OR
    MAX(reply_number) <> COUNT(*);
```

Expected result:

Zero rows.

Composite uniqueness shall additionally be verified through the database constraint registry.

# 56. Email Attempt Verification SQL

```sql
SELECT
    eo.id,
    eo.attempt_count,
    COUNT(eda.id) AS recorded_attempts
FROM app.email_outbox eo
LEFT JOIN app.email_delivery_attempts eda
    ON eda.outbox_id = eo.id
GROUP BY eo.id, eo.attempt_count
HAVING
    eo.attempt_count <> COUNT(eda.id)
    OR
    eo.attempt_count > 5;
```

Expected result:

Zero rows for outbox records whose complete attempt history remains within the approved retention lifecycle.

Any permitted independent attempt cleanup shall be reflected in the verifier rather than treated as corruption.

# 57. Deletion Reconciliation Verification SQL

```sql
SELECT id
FROM app.deletion_reconciliation_records
WHERE
    (
        deletion_type = 'EMPLOYEE'
        AND (
            employee_deletion_id IS NULL
            OR task_deletion_id IS NOT NULL
        )
    )
    OR
    (
        deletion_type = 'TASK'
        AND (
            task_deletion_id IS NULL
            OR employee_deletion_id IS NOT NULL
        )
    );
```

Expected result:

Zero rows.

External reconciliation durability shall be verified separately.

# 58. Performance Acceptance Requirements

| Metric | Approved Target |
|---|---|
| Standard API response time | p95 ≤ 500 ms |
| Dashboard API response time | p95 ≤ 1 second |
| Initial page loading | ≤ 3 seconds |
| Application navigation | ≤ 1 second |
| Task generation | ≤ 2 seconds |
| Search response | ≤ 1 second |
| Workload retrieval | ≤ 1 second |
| In-app notification availability | ≤ 5 seconds under normal conditions |
| Unexpected server error rate | Below 0.1% |
| Normal concurrent users | 50 |
| Peak concurrent users | 100 |
| Stress test users | 200 |

Page loading and navigation targets shall be verified during complete application testing.

Database acceptance shall establish the database contribution to those targets.

# 59. Database Query Performance Budget

The following are initial engineering budgets, subject to representative testing.

| Query Category | Proposed p95 Budget |
|---|---:|
| Indexed identity lookup | 25 ms |
| Session validation query | 25 ms |
| Standard record retrieval | 50 ms |
| Paginated task retrieval | 150 ms |
| Authorized search | 250 ms |
| Employee workload aggregation | 250 ms |
| Dashboard aggregation | 400 ms |
| Notification retrieval | 100 ms |
| Synchronization revision retrieval | 50 ms |
| Worker claim query | 100 ms |

These budgets shall guide optimization.

They are not independently approved client-facing service guarantees.

The approved application-level performance targets remain authoritative.

# 60. Load Testing Profiles

## Profile 1 — Baseline

- 1 concurrent user.
- 5-minute execution.
- Standard business operations.
- Establish baseline response times.

## Profile 2 — Normal Load

- 50 concurrent users.
- 30-minute execution.
- Representative mixed business workload.
- Notification and synchronization polling enabled.

## Profile 3 — Peak Load

- 100 concurrent users.
- 30-minute execution.
- Representative mixed business workload.
- Background email processing enabled.

## Profile 4 — Stress Load

- Gradual increase to 200 concurrent users.
- Identify saturation points.
- Verify controlled failure behavior.
- Verify database integrity after load.

## Profile 5 — Endurance Load

- 50 concurrent users.
- 4-hour execution.
- Inspect resource growth.
- Inspect connection stability.
- Inspect worker and cleanup behavior.

These durations are selected initial testing defaults.

# 61. Representative Workload Distribution

The initial foreground business request distribution shall be:

| Operation | Distribution |
|---|---:|
| Task list and detail retrieval | 30% |
| Dashboard retrieval | 15% |
| Search and filtering | 15% |
| Employee workload retrieval | 10% |
| Task generation and modification | 10% |
| Completion operations | 8% |
| Private query operations | 7% |
| Other authorized operations | 5% |
| Total | 100% |

Notification polling, synchronization polling and worker activity shall run independently of this foreground request distribution.

The distribution shall be refined after actual usage patterns become available.

# 62. Polling Load Verification

Approved polling intervals:

- Notifications: 3 seconds.
- Synchronization revisions: 5 seconds.

Assuming one active foreground tab per concurrent user:

| Concurrent Users | Notification Requests/sec | Synchronization Requests/sec | Combined Requests/sec |
|---:|---:|---:|---:|
| 40 | 13.33 | 8 | 21.33 |
| 50 | 16.67 | 10 | 26.67 |
| 100 | 33.33 | 20 | 53.33 |
| 200 | 66.67 | 40 | 106.67 |

These are theoretical steady-state polling request rates.

They exclude ordinary business requests, retries, multiple tabs, reconnect activity and worker database queries.

They are not measured performance results.

# 63. Connection Pool Acceptance

The initial database connection planning budget shall remain 45 application connections, subject to testing.

Verification shall include:

- API replica connection consumption.
- Worker replica connection consumption.
- Maximum active connections.
- Idle connections.
- Connection acquisition time.
- Connection pool saturation.
- Connection recovery.
- Connection leaks.
- Transaction timeout behavior.

The selected PostgreSQL provider shall retain sufficient additional capacity for migration, monitoring, backup and administrative operations.

# 64. Query Execution Plan Analysis

Representative read queries shall be evaluated using:

```sql
EXPLAIN (
    ANALYZE,
    BUFFERS,
    SETTINGS
)
SELECT ...
```

The query shall be replaced with an actual approved parameterized query.

The analysis shall inspect:

- Estimated rows.
- Actual rows.
- Execution time.
- Planning time.
- Index usage.
- Sequential scans.
- Sort operations.
- Temporary disk usage.
- Buffer reads.
- Buffer hits.
- Join behavior.
- Filter selectivity.

EXPLAIN ANALYZE executes the statement.

Mutating statements shall be analyzed only in an appropriately isolated test environment with controlled side effects.

# 65. Database Monitoring Requirements

During performance tests, collect:

- CPU utilization.
- Memory utilization.
- Active database connections.
- Waiting connections.
- Transaction throughput.
- Query latency.
- Lock wait duration.
- Deadlock count.
- Temporary file usage.
- Disk read and write activity.
- WAL generation.
- Table growth.
- Index growth.
- Autovacuum activity.
- Email outbox backlog.
- Transaction rollback rate.

Metrics shall be correlated with application load.

# 66. Query Monitoring Acceptance

pg_stat_statements shall be used to identify:

- Frequently executed queries.
- Queries with high total execution time.
- Queries with high average execution time.
- Expensive aggregate queries.
- Inefficient repeated queries.
- Unexpected query amplification.

Monitoring access shall remain restricted.

Sensitive parameter values and private business content shall not be unnecessarily recorded.

# 67. Concurrency Testing Methodology

Concurrency tests shall use:

- Independent database connections.
- Independent transaction contexts.
- Explicit synchronization barriers.
- Controlled operation ordering.
- Repeated execution.
- Final committed-state verification.

Artificial delays alone shall not be considered sufficient evidence of concurrency correctness.

The tests shall deliberately exercise the relevant race conditions.

# 68. Transaction Isolation Testing

The testing suite shall verify:

## READ COMMITTED

- Approved default transaction behavior.
- Explicit locking where required.
- Correct conditional version updates.

## REPEATABLE READ

- Consistent snapshots across related reads.
- Correct dashboard and multi-query retrieval behavior.

## SERIALIZABLE

- Correct handling of selected serializable workflows.
- Controlled retry following serialization failure.
- No duplicate side effects after retry.

# 69. Transaction Retry Acceptance

Approved configuration:

- Maximum three total transaction attempts.
- Backoff and jitter.
- Retry only approved transient failures.
- No retry of ordinary validation failures.
- No retry of authorization failures.
- No uncontrolled retry after uncertain commit.

Tests shall verify that retries preserve:

- Business event identity.
- Idempotency behavior.
- Notification deduplication.
- Outbox deduplication.
- Historical record integrity.

# 70. Fault Injection Requirements

Controlled failure injection shall cover:

- Database connection loss.
- Transaction timeout.
- Unique constraint violation.
- Foreign key violation.
- Deferred constraint violation.
- Required notification insertion failure.
- Required outbox insertion failure.
- Revision update failure.
- Idempotency persistence failure.
- Worker process termination.
- Lease expiration.
- External provider timeout.
- Unknown provider outcome.
- Backup restoration failure.

Fault injection shall never execute against production without a separately authorized operational exercise.

# 71. Email Delivery Test Isolation

Email integration tests shall use:

- Mock email provider.
- Controlled test provider environment where available.
- Synthetic destinations.
- Simulated provider acceptance.
- Simulated provider rejection.
- Simulated timeout.
- Simulated uncertain delivery outcome.

No test shall unintentionally send email to actual employees.

# 72. Database Security Test Matrix

Security verification shall distinguish:

| Security Layer | Verification |
|---|---|
| PostgreSQL privileges | Direct database role tests |
| Database constraints | Direct invalid-state insertion tests |
| Repository authorization | Authorized query integration tests |
| Business authorization | Application service tests |
| API authorization | Supertest integration tests |
| Credential protection | Storage and log inspection |
| Backup protection | Infrastructure and recovery verification |

Passing database privilege tests shall not automatically imply that business authorization is correct.

# 73. Data Retention Testing

Retention testing shall verify the exact approved retention schedule for:

- Expired sessions.
- Revoked sessions.
- OTP challenges.
- Email change requests.
- Idempotency records.
- Rate-limit counters.
- Email outbox records.
- Delivery attempts.
- Protected email payloads.
- Technical monitoring records.
- Backup archives.

Cleanup shall not remove:

- Required permanent identities.
- Required registration history.
- Required assignment history.
- Required completion history.
- Required deletion accountability.
- Required reconciliation evidence.
- Required independent notification deduplication records.

Retention durations not explicitly established in the available design shall not be invented.

# 74. Backup Acceptance Requirements

The backup and recovery architecture shall support:

- Daily backups.
- Continuous recovery logs or provider-supported PITR.
- Thirty-day approved backup retention.
- Encrypted backup storage.
- Restricted backup access.
- Isolated recovery testing.
- Monthly restoration exercises.

Backup success shall be verified through actual restoration rather than backup creation status alone.

# 75. Recovery Objectives

| Requirement | Approved Target |
|---|---|
| Recovery Point Objective | Maximum 1 hour |
| Recovery Time Objective | Maximum 4 hours |
| Monthly availability | 99.95% |
| Backup retention | 30 days |
| Restoration exercise | Monthly |

Availability shall be measured independently of recovery objectives.

A successful four-hour recovery exercise does not independently demonstrate compliance with 99.95% monthly availability.

# 76. Recovery Reconciliation Acceptance

Before reopening a restored database:

1. Verify database integrity.
2. Verify migration state.
3. Reconcile permanently deleted employees.
4. Reconcile permanently deleted tasks.
5. Reconcile readable identifier allocation boundaries.
6. Invalidate restored sessions.
7. Invalidate unsafe restored authentication challenges.
8. Reconcile pending email changes.
9. Reconcile restored email outbox events.
10. Reconcile authorization state.
11. Verify protected account integrity.
12. Verify runtime privileges.
13. Execute critical acceptance smoke tests.
14. Authorize reopening.

Independent durable deletion and identifier evidence shall be available outside the database recovery point.

# 77. Database Test Automation Structure

```text
packages/database/
├── tests/
│   ├── setup/
│   ├── fixtures/
│   ├── schema/
│   ├── constraints/
│   ├── repositories/
│   ├── transactions/
│   ├── concurrency/
│   ├── authorization/
│   ├── security/
│   ├── migrations/
│   ├── retention/
│   ├── invariants/
│   └── recovery/
├── scripts/
│   ├── verify/
│   └── recovery/
└── prisma/
    ├── schema.prisma
    ├── migrations/
    └── seeds/
```

Application-level database acceptance tests may reside in the relevant API and worker packages.

# 78. Continuous Integration Testing

Every database-related pull request shall execute applicable checks:

1. Dependency installation.
2. TypeScript validation.
3. Prisma schema validation.
4. Prisma Client generation.
5. PostgreSQL test container initialization.
6. Migration execution.
7. Database fixture initialization.
8. Schema verification.
9. Constraint testing.
10. Repository integration testing.
11. Applicable workflow testing.
12. Critical concurrency regression testing.
13. Database invariant verification.
14. Test report generation.

Failed mandatory checks shall block merge.

# 79. Extended Testing Schedule

| Testing Activity | Recommended Frequency |
|---|---|
| Static schema validation | Every relevant pull request |
| Constraint tests | Every relevant pull request |
| Repository integration tests | Every relevant pull request |
| Critical authorization tests | Every relevant pull request |
| Critical transaction tests | Every relevant pull request |
| Extended concurrency suite | Nightly and before release |
| Full database acceptance suite | Before release |
| Performance regression testing | Before significant release |
| Full peak-load testing | Before production acceptance |
| Backup restoration exercise | Monthly |
| Recovery reconciliation testing | Before production acceptance and after relevant changes |

# 80. Regression Testing Requirements

Any modification affecting the database shall trigger applicable regression testing.

Examples:

- New migration.
- Modified enum.
- Modified constraint.
- Modified index.
- Modified trigger.
- Modified repository query.
- Modified role policy.
- Modified transaction workflow.
- Modified retention policy.
- Modified email worker behavior.
- Modified synchronization logic.

The affected test categories shall be identified through requirement traceability.

# 81. Requirement Traceability Matrix

The testing documentation shall map each acceptance scenario to:

- Functional requirements.
- Non-functional requirements.
- Role and permission requirements.
- Approved business workflow.
- Low-level design requirement.
- Database design requirement.
- Applicable security requirement.
- Applicable recovery requirement.

Every critical requirement shall have at least one positive test and applicable negative or failure tests.

Concurrency-sensitive requirements shall have dedicated concurrency coverage.

# 82. Acceptance Evidence Requirements

Evidence shall include, where applicable:

- Automated test reports.
- Database query results.
- Constraint verification output.
- Migration execution output.
- PostgreSQL execution plans.
- Performance reports.
- Monitoring metrics.
- Concurrency execution logs.
- Recovery exercise reports.
- Backup verification reports.
- Security privilege verification.
- Defect resolution evidence.

Evidence shall exclude prohibited sensitive information.

# 83. Defect Management

Every failed acceptance test shall create a traceable defect record.

Required defect information:

- Defect identifier.
- Related test identifier.
- Affected requirement.
- Severity.
- Reproduction procedure.
- Expected behavior.
- Actual behavior.
- Root cause.
- Assigned developer.
- Resolution.
- Retest evidence.
- Final status.

Critical and high-severity database defects shall prevent database acceptance.

# 84. Test Coverage Requirements

Minimum acceptance requirements:

- 100% of applicable critical tests pass.
- 100% of applicable authorization tests pass.
- 100% of applicable integrity invariant checks pass.
- 100% of applicable migration acceptance checks pass.
- Zero unresolved critical database defects.
- Zero unresolved high-severity database defects.
- Zero unresolved critical security vulnerabilities.
- Minimum 80% coverage of core application business logic.
- Required recovery exercises pass.
- Approved performance targets are demonstrated.

Code coverage shall not replace business requirement coverage.

# 85. Acceptance Exit Criteria

Database acceptance shall require:

1. Complete executable Prisma schema.
2. Complete version-controlled SQL migrations.
3. Successful fresh database deployment.
4. Successful supported migration upgrade.
5. Successful system provisioning.
6. Verified database constraints.
7. Verified database indexes.
8. Verified database triggers.
9. Verified runtime privileges.
10. Verified business lifecycle consistency.
11. Verified authorization filtering.
12. Verified transaction atomicity.
13. Verified concurrency correctness.
14. Verified notification persistence.
15. Verified email outbox processing.
16. Verified idempotency.
17. Verified synchronization revisions.
18. Verified data retention.
19. Verified performance.
20. Verified backup restoration.
21. Verified deletion reconciliation.
22. Verified identifier non-reuse following recovery.
23. Completed requirement traceability.
24. Resolved critical and high-severity defects.
25. Formal acceptance evidence.

# 86. Acceptance Decision Classification

## ACCEPTED

All mandatory acceptance criteria are satisfied.

## CONDITIONALLY ACCEPTED

Only explicitly documented noncritical issues remain.

Conditional acceptance shall require:

- Documented risk.
- Approved remediation plan.
- Responsible owner.
- Target resolution date.

Critical security, authorization, integrity, migration and recovery requirements shall not be waived through conditional acceptance.

## REJECTED

One or more mandatory acceptance criteria have failed.

## NOT_READY

Required implementation, infrastructure or execution evidence is unavailable.

# 87. Current Acceptance Status

| Item | Status |
|---|---|
| Acceptance testing architecture | Defined |
| Acceptance scenario registry | Defined |
| Acceptance test categories | 24 |
| Proposed acceptance scenarios | 360 |
| Detailed representative procedures | Defined |
| Database invariant verification SQL | Specified |
| Performance testing methodology | Defined |
| Concurrency testing methodology | Defined |
| Recovery testing methodology | Defined |
| Executable automated test suite | Pending |
| Complete executable database schema | Pending |
| Complete executable SQL migrations | Pending |
| Database tests executed | 0 |
| Performance benchmarks executed | 0 |
| Recovery exercises executed | 0 |
| Database implementation acceptance | NOT_READY |

# 88. Outstanding Dependencies

Complete execution of this specification requires:

- Final executable Prisma schema.
- Final SQL migration package.
- Exact approved physical constraint manifest.
- Exact approved index manifest.
- Exact approved notification event and destination matrix.
- Exact approved security privilege matrix.
- Exact approved retention schedule.
- Implemented repositories and application services.
- Implemented email worker.
- Implemented authentication workflows.
- Selected PostgreSQL infrastructure.
- Selected independent deletion reconciliation mechanism.
- Selected independent readable identifier reservation mechanism.
- Production-like staging environment.
- Automated test implementation.

# 89. Final Deliverables

Stage 13.10 shall produce:

1. Database acceptance testing specification.
2. Database acceptance scenario registry.
3. Detailed executable test procedures.
4. Requirement traceability matrix.
5. Database invariant verification scripts.
6. Automated database integration test suite.
7. Concurrency test suite.
8. Performance test suite.
9. Migration test suite.
10. Database security verification suite.
11. Backup and recovery test procedures.
12. Acceptance execution report.
13. Defect and regression report.
14. Final database acceptance decision.

This document defines these deliverables. It does not claim that the executable suites or execution reports have already been produced.

# 90. Document Finalization

Document ID: DB-DES-010.

Version: 1.0.

Document Status: Finalized Testing Specification.

Total acceptance test categories: 24.

Total proposed acceptance scenarios: 360.

Additional business entities: None.

Additional application functionality: None.

Actual tests executed: Zero.

Current implementation acceptance status: NOT_READY.

The database acceptance testing requirements are established. Execution and formal acceptance shall occur after the corresponding database and application implementation becomes available.

Next Stage: 13.11 — Final Database Design Review and Approval.

END OF DOCUMENT