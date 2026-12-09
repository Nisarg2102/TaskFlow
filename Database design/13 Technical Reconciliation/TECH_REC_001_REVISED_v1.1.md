# MASTER TECHNICAL DESIGN RECONCILIATION AND CORRECTION DOCUMENT

## Document Information

| Parameter | Details |
|---|---|
| Document ID | TECH-REC-001 |
| Version | 1.1 |
| Development Stage | 15A |
| Document Type | Consolidated Technical Correction |
| Applicable Architecture | Modular Monolith |
| Database | PostgreSQL 18.x |
| ORM | Prisma |
| Backend | NestJS and TypeScript |
| Frontend | Next.js and TypeScript |
| Existing Business Tables | 25 |
| Primary Issues Addressed | 8 |
| Infrastructure Selection | Postponed |
| Document Status | Reconciled documentation baseline; implementation unverified |
| Implementation Verification | Pending |
| Next Stage | Project Structure and Codebase Architecture |

---

# PART A — PURPOSE AND DOCUMENT AUTHORITY

## 1. Purpose

This document establishes a consolidated solution for inconsistencies, incomplete technical contracts and verification gaps identified in the existing software design.

The purpose is to prevent contradictory instructions from entering the implementation phase.

This document addresses:

1. Manager email-change OTP timing.
2. Background worker SQL inconsistencies.
3. Database column naming inconsistencies.
4. Private query reply-counter inconsistencies.
5. Incomplete disaster recovery contracts.
6. Incomplete database cleanup permissions.
7. Incomplete database schema contracts.
8. Missing acceptance test execution evidence.

Additional related inconsistencies in the API and security specifications are also addressed.

## 2. Applicable Documents

This reconciliation applies to:

- Functional Requirements Specification.
- Role and Permission Specification.
- Business Workflow Specification.
- High-Level Design.
- Low-Level Design.
- Database Design documents DB-DES-001 through DB-DES-011.
- API Design document API-DES-001.
- Security Architecture document SEC-DES-001.

## 3. Document precedence and revision authority

Client-approved business requirements and approved workflow decisions take precedence. This revision implements the user’s request to fix the reviewed reconciliation document. It restores the approved Master LLD v1.1 email-change behavior and the consolidated DB-DES-009/011 reply allocation rule. It retains email retry jitter already required by the LLD.

This v1.1 supersedes conflicting technical instructions in TECH-REC-001 v1.0. Read it together with CONTRACT_COMPLETION.md, SCHEMA_CONTRACT_AMENDMENTS.md and ACCEPTANCE_CORRECTIONS.md in this folder. Those companions define the additional decisions and closure criteria. DB-DES-003 remains the base field dictionary except for explicit amendments here. Older supplied files are preserved as source evidence and are not an alternative current contract for these corrected subjects.

This is documentation correction, not production approval. Infrastructure capabilities and executable implementation require verification. API-DES-001 and SEC-DES-001 were referenced by the supplied document but were not available locally for independent verification; matching edits to those originals remain a tracked integration requirement.

## 4. Business Scope Preservation

The reconciliation shall not introduce unnecessary business functionality.

The following shall remain unchanged:

- Four employee roles.
- Registration approval.
- Task generation.
- Task assignment hierarchy.
- Task lifecycle.
- Task modification.
- Task reassignment.
- Completion verification.
- Employee deletion business rules.
- Unassigned task recovery.
- Private communication restrictions.
- Notification functionality.
- Dashboard and workload functionality.
- Existing page structure.
- Modular monolith architecture.

No additional employee-facing feature is required to resolve the eight primary issues.

## 5. Master Issue Register

| ID | Issue | Corrective solution |
|---|---|---|
| FIX-001 | Manager email-change OTP timing | Initial OTP at initiation; affected employee alone verifies |
| FIX-002 | Worker SQL conflicts | Canonical worker state machine and SQL contracts |
| FIX-003 | Column naming conflicts | Canonical physical column registry |
| FIX-004 | Reply numbering conflicts | Allocate replies under parent query lock without a stored reply counter |
| FIX-005 | Recovery gaps | Independent durable recovery journal and recovery barriers |
| FIX-006 | Cleanup permission gaps | Restricted maintenance functions and database grants |
| FIX-007 | Schema contract gaps | Unified schema manifest and integrity contracts |
| FIX-008 | Missing execution evidence | Traceable automated acceptance testing |

---

# PART B — FIX-001: MANAGER EMAIL-CHANGE RECONCILIATION

## 6. Authoritative Email-Change Types

The software shall support two email-change initiation types:

1. Self-initiated email change.
2. Manager-initiated employee email change.

Both shall require verification of the proposed email address before changing the live account email.

The two initiation workflows shall remain distinct.

## 7. Self-Initiated Email Change

Admin and Head may initiate changes to their own email addresses.

The workflow shall be:

1. Employee requests an email change.
2. Employee completes recent reauthentication.
3. Backend validates the proposed email.
4. Backend verifies current account eligibility.
5. Backend verifies normalized email uniqueness.
6. Previous pending request is superseded where applicable.
7. A new pending email-change request is created.
8. An OTP challenge is created.
9. The protected OTP email event is persisted.
10. Required transaction effects are committed.
11. Worker processes the eligible email event.
12. Employee submits the OTP.
13. Backend validates and consumes the OTP.
14. Backend commits the email change.
15. All affected employee sessions are revoked.
16. Required security alerts are generated.
17. Employee authenticates again.

## 8. Manager-initiated email change

1. Authenticate Admin or Head and require recent reauthentication.
2. Validate target eligibility, manager authority and proposed normalized email availability.
3. Reserve idempotency and acquire locks in the canonical order.
4. Revalidate authoritative state; supersede conflicting pending requests and challenges.
5. Create the pending request with a fixed 24-hour expiry.
6. Create the initial six-digit OTP immediately. Its expiry is five minutes from server issuance, bounded by request expiry.
7. Persist the affected-employee notification, receipt, encrypted proposed-address OTP outbox event, revisions and idempotency result in the same transaction.
8. Commit before any delivery. The worker revalidates eligibility before sending.
9. The affected employee retrieves the OTP and submits it through their own authenticated verification interface. No separate initial issuance request is required.
10. In the final transaction, revalidate ownership, request/challenge expiry, attempts, initiator authority, target eligibility and email uniqueness.
11. Atomically consume the challenge, change the email, complete the request, invalidate conflicting challenges, revoke target sessions and persist notifications, old/new-address alerts, revisions and idempotency result.
12. Commit, clear target protected state and require fresh authentication. Delivery failures cannot reverse this commit.

A later target-requested resend replaces the old challenge after the 60-second cooldown and never extends the request lifetime.

## 9. Mandatory manager restrictions

The server issues the initial OTP during authorized initiation. The manager shall not:

- Retrieve the OTP value.
- Submit the OTP on behalf of the employee.
- Directly modify the live email or bypass target verification.
- Extend the verification lifetime arbitrarily.
- Establish the employee's password or authenticate as the employee.

## 10. Email-Change Timing Matrix

| Operation | Self-Initiated | Manager-Initiated |
|---|---|---|
| Recent reauthentication | Required | Required for manager |
| Pending request creation | At initiation | At initiation |
| OTP creation | At initiation | At initiation |
| OTP email event | Same initiation transaction | Same initiation transaction |
| Employee notification | According to approved events | At manager initiation |
| Live email update | After OTP verification | After employee OTP verification |
| Session revocation | After completion | After completion |

## 11. Email-Change Configuration

| Parameter | Authoritative Value |
|---|---|
| Pending request lifetime | 24 hours |
| OTP lifetime | 5 minutes |
| Resend cooldown | 60 seconds |
| Maximum failed OTP attempts | 5 |
| Active pending requests | One per target identity |
| Active OTP challenges | One per operation scope and purpose |
| Recent reauthentication validity | 5 minutes at initiation |

The five-minute reauthentication value is a selected technical default for this revision; it does not change who may initiate or verify an email change.

The original manager reauthentication does not need to remain within five minutes throughout the entire 24-hour request lifetime.

However, the initiator's continuing business authority shall be revalidated before final completion.

## 12. API Contract Reconciliation

| Endpoint | Responsibility |
|---|---|
| POST /profile/email-change | Initiate own email change |
| POST /employees/{employeeId}/email-change | Initiate managed employee email change |
| GET /profile/email-change | Retrieve own pending request |
| POST /profile/email-change/{changeId}/otp | Controlled target-only resend for an eligible pending request |
| POST /profile/email-change/{changeId}/verify | Verify OTP and commit email change |

All endpoints shall use the approved /api/v1 prefix.

The manager initiation coordinator shall create the initial challenge and outbox event within its existing transaction. The target-only OTP endpoint handles controlled resends; it is not a required initial issuance step.

## 13. Email-change transaction boundaries

Initiation, for both permitted self-service and manager workflows, persists the pending request, supersession effects, initial challenge, encrypted OTP outbox event, applicable notification/receipt, revisions and idempotency result atomically. Manager initiation additionally notifies the affected employee.

Resend authenticates the target and validates ownership, request eligibility and cooldown. It atomically invalidates the prior challenge and creates the replacement challenge and outbox event. It never extends the request expiry.

Final verification atomically consumes the challenge, updates the live email and account version, completes the request, revokes target sessions and persists required notifications, security alerts, revisions and idempotency result. A failed business transaction rolls all these effects back.

Failed OTP attempts use a committed failure outcome without a nested transaction trying to acquire an outer transaction’s lock. Rate-limit accounting follows its separate short security transaction policy. No external request occurs while business locks are held.

## 14. Email-Change Acceptance Requirements

| Test ID | Scenario | Expected result |
|---|---|---|
| REC-EC-001 | Manager initiates request | Pending request created |
| REC-EC-002 | Manager initiates request | Initial challenge created in initiation transaction |
| REC-EC-003 | Manager initiates request | Required encrypted OTP outbox event persisted before commit |
| REC-EC-004 | Affected employee requests resend after cooldown | Prior challenge invalidated and replacement created without extending request |
| REC-EC-005 | Unrelated employee requests OTP | Rejected |
| REC-EC-006 | Manager attempts employee OTP verification | Rejected |
| REC-EC-007 | Employee verifies correct OTP | Email changed atomically |
| REC-EC-008 | Parent request expires | OTP cannot authorize change |
| REC-EC-009 | Concurrent email uniqueness conflict | Only eligible operation succeeds |
| REC-EC-010 | Final transaction fails | Live email remains unchanged |

---

# PART C — FIX-002: CANONICAL BACKGROUND WORKER CONTRACT

## 15. Worker Responsibilities

The background worker shall perform:

- Email outbox processing.
- Email delivery attempt tracking.
- Lease renewal.
- Expired lease recovery.
- Retry scheduling.
- Delivery cancellation.
- Approved security record cleanup.
- Approved sensitive payload cleanup.

The worker shall not perform ordinary employee business mutations.

## 16. Authoritative Worker Configuration

| Parameter | Value |
|---|---|
| Polling interval | 1 second |
| Maximum claim batch | 20 |
| Concurrent deliveries | 5 per replica |
| Lease duration | 60 seconds |
| Lease renewal interval | 20 seconds |
| External request timeout | 10 seconds |
| Maximum delivery attempts | 5 |
| Claim mechanism | FOR UPDATE SKIP LOCKED |
| Lease fencing | Unique lease token |
| External delivery semantics | Durable event with bounded attempts; duplicate external delivery possible, successful delivery not guaranteed |

The worker shall claim only the number of events it can process or safely maintain under valid leases.

A maximum batch of 20 does not require claiming 20 events when only five processing slots are available.

## 17. Email retry schedule with controlled jitter

| Failed attempt | Minimum delay before next attempt |
|---:|---:|
| 1 | 5 seconds |
| 2 | 15 seconds |
| 3 | 45 seconds |
| 4 | 120 seconds |
| 5 | No further automatic retry |

Retain the LLD requirement for controlled email retry jitter. For this reconciled design, choose an independent uniform jitter between zero and 20 percent of the applicable base delay. Persist the resulting next_attempt_at once per failed attempt; polling does not redraw it. This distribution is a technical refinement selected in this revision, not a claim that earlier sources specified the exact distribution.

The minimum delays remain unchanged. Actual dispatch may occur later due to polling or capacity. Database transaction retry jitter remains a separate policy. Tests inject the random source and verify bounds and stored scheduling, not exact wall-clock delivery.

## 18. Email Outbox Status Registry

| Status | Meaning |
|---|---|
| PENDING | Eligible event awaiting processing |
| PROCESSING | Event claimed under a valid lease |
| RETRY_SCHEDULED | Event awaiting its next eligible attempt |
| ACCEPTED | Provider accepted the delivery request |
| FAILED | Terminal delivery failure |
| CANCELLED | Event no longer eligible |

ACCEPTED shall not mean confirmed inbox delivery.

## 19. Delivery Attempt Status Registry

| Status | Meaning |
|---|---|
| STARTED | Attempt durably reserved before external execution |
| ACCEPTED | Provider accepted the attempt |
| FAILED | Attempt failed |
| CANCELLED | Attempt cancelled before confirmed delivery |
| OUTCOME_UNKNOWN | External outcome cannot be established |

OUTCOME_UNKNOWN shall not be treated as proof that no email was sent.

## 20. Canonical Worker SQL Conventions

All SQL examples shall:

- Use the app schema.
- Use canonical physical column names.
- Use parameterized inputs.
- Use database-generated timestamps.
- Validate affected row counts.
- Execute within explicit transaction boundaries.
- Avoid external network requests inside transactions.

The SQL in this document defines implementation contracts. It shall be converted into reviewed migrations, restricted functions and repository code before execution.

## 21. Claim Operation

The claim operation shall:

1. Select due PENDING or RETRY_SCHEDULED events.
2. Exclude events with five reserved attempts.
3. Lock eligible rows.
4. Skip rows locked by another worker.
5. Assign a new lease token.
6. Set PROCESSING.
7. Establish lease expiration.
8. Commit.

Reference SQL:

```sql
WITH candidates AS (
    SELECT id
    FROM app.email_outbox
    WHERE status IN ('PENDING', 'RETRY_SCHEDULED')
      AND next_attempt_at <= clock_timestamp()
      AND attempt_count < 5
    ORDER BY next_attempt_at, id
    LIMIT LEAST($1, 20)
    FOR UPDATE SKIP LOCKED
)
UPDATE app.email_outbox AS e
SET status = 'PROCESSING',
    lease_owner = $2,
    lease_token = uuidv7(),
    lease_expires_at =
        clock_timestamp() + INTERVAL '60 seconds',
    updated_at = clock_timestamp()
FROM candidates AS c
WHERE e.id = c.id
RETURNING
    e.id,
    e.lease_token,
    e.lease_expires_at,
    e.attempt_count;
```

Claiming an event shall not automatically consume a delivery attempt.

## 22. Delivery Attempt Reservation

Immediately before external execution, the worker shall:

1. Lock the claimed outbox event.
2. Verify current lease ownership.
3. Verify the fencing token.
4. Verify lease expiration.
5. Verify delivery eligibility.
6. Verify no unresolved STARTED attempt exists for the current lease.
7. Increment attempt_count.
8. Insert the corresponding STARTED attempt.
9. Commit.

Reference SQL for attempt reservation:

```sql
WITH reserved AS (
    UPDATE app.email_outbox
    SET attempt_count = attempt_count + 1,
        updated_at = clock_timestamp()
    WHERE id = $1
      AND status = 'PROCESSING'
      AND lease_owner = $2
      AND lease_token = $3
      AND lease_expires_at > clock_timestamp()
      AND attempt_count < 5
      AND NOT EXISTS (
          SELECT 1
          FROM app.email_delivery_attempts AS a
          WHERE a.outbox_id = $1
            AND a.lease_token = $3
            AND a.status = 'STARTED'
      )
    RETURNING id, attempt_count, lease_token
)
INSERT INTO app.email_delivery_attempts (
    id,
    outbox_id,
    attempt_number,
    worker_id,
    lease_token,
    status,
    started_at
)
SELECT
    uuidv7(),
    id,
    attempt_count,
    $2,
    lease_token,
    'STARTED',
    clock_timestamp()
FROM reserved
RETURNING id, outbox_id, attempt_number;
```

The caller shall perform the approved event-specific eligibility checks in the same transaction.

A reserved attempt may be consumed even if the worker crashes before making the external request. This conservative behavior preserves the maximum attempt guarantee.

## 23. Lease Renewal

Reference SQL:

```sql
UPDATE app.email_outbox
SET lease_expires_at =
        clock_timestamp() + INTERVAL '60 seconds',
    updated_at = clock_timestamp()
WHERE id = $1
  AND status = 'PROCESSING'
  AND lease_owner = $2
  AND lease_token = $3
  AND lease_expires_at > clock_timestamp()
RETURNING id, lease_expires_at;
```

If no row is returned, the worker shall treat the lease as lost.

The worker shall not continue ordinary finalization after losing its lease.

## 24. External Delivery

External email submission shall occur after the attempt reservation transaction commits.

The worker shall use:

- Approved provider API.
- Stable business event identity.
- Provider idempotency where supported.
- Ten-second external timeout.
- Approved email template.
- Current eligible destination.
- Minimum required payload.

An external timeout may produce an unknown outcome.

The worker shall not assume that a timed-out request was never accepted.

## 25. Provider Acceptance

Provider acceptance shall be finalized atomically.

The transaction shall:

1. Lock the outbox event.
2. Verify current lease ownership and token.
3. Verify lease validity.
4. Verify the matching STARTED attempt.
5. Mark the attempt ACCEPTED.
6. Record the provider message identifier where available.
7. Mark the outbox ACCEPTED.
8. Set accepted_at and terminal_at.
9. Clear lease fields.
10. Clear unnecessary protected payload.
11. Commit.

Reference outbox update:

```sql
UPDATE app.email_outbox
SET status = 'ACCEPTED',
    provider_message_id = $4,
    accepted_at = clock_timestamp(),
    terminal_at = clock_timestamp(),
    next_attempt_at = NULL,
    lease_owner = NULL,
    lease_token = NULL,
    lease_expires_at = NULL,
    protected_payload = NULL,
    updated_at = clock_timestamp()
WHERE id = $1
  AND status = 'PROCESSING'
  AND lease_owner = $2
  AND lease_token = $3
  AND lease_expires_at > clock_timestamp()
RETURNING id;
```

The matching attempt update shall occur in the same transaction.

Failure to update exactly one matching attempt and one outbox event shall roll back finalization.

## 26. Retryable Failure

A retryable failure shall:

- Finalize the current attempt as FAILED or OUTCOME_UNKNOWN.
- Preserve the attempt number.
- Record a safe error code.
- Calculate the approved retry delay.
- Clear lease fields.
- Set RETRY_SCHEDULED.
- Preserve only the payload still required for delivery.

Reference retry scheduling expression:

```sql
CASE attempt_count
    WHEN 1 THEN INTERVAL '5 seconds'
    WHEN 2 THEN INTERVAL '15 seconds'
    WHEN 3 THEN INTERVAL '45 seconds'
    WHEN 4 THEN INTERVAL '120 seconds'
END
```

The next attempt shall not be scheduled if attempt_count has reached five.

The next attempt shall not be scheduled if the event is already known to be ineligible.

## 27. Terminal Failure

Terminal failure shall occur when:

- Maximum attempts are exhausted.
- A permanent provider rejection occurs.
- A non-recoverable delivery configuration error is identified.

The transaction shall:

- Finalize the current attempt.
- Set outbox status FAILED.
- Set terminal_at.
- Clear next_attempt_at.
- Clear lease fields.
- Clear unnecessary protected payload.
- Record the safe failure code.

A terminal delivery failure shall not reverse a committed business operation.

## 28. Cancellation

Cancellation shall occur when the event is no longer eligible.

Examples:

- OTP expired.
- OTP superseded.
- OTP consumed.
- OTP invalidated.
- OTP attempts exhausted.
- Relevant account or operation invalidated.

Cancellation shall:

- Lock the event.
- Validate applicable ownership or authorized cancellation context.
- Mark the event CANCELLED.
- Clear lease fields.
- Clear protected payload.
- Set terminal_at.
- Prevent future claims.

An already submitted external request may still be accepted by the provider.

The system shall preserve an honest representation of uncertain external outcomes.

## 29. Expired Lease Recovery

Expired PROCESSING events shall be recovered through a dedicated transaction.

The recovery operation shall:

1. Select expired leases using FOR UPDATE SKIP LOCKED.
2. Lock the outbox event.
3. Find the associated STARTED attempt, if any.
4. Mark unresolved STARTED attempts OUTCOME_UNKNOWN.
5. Revalidate current delivery eligibility.
6. Cancel ineligible events.
7. Mark exhausted events FAILED.
8. Schedule eligible retries using the approved delay.
9. Clear the expired lease.
10. Commit.

If no attempt was reserved, the event may return to PENDING without consuming a delivery attempt.

A new worker shall obtain a new fencing token.

## 30. Worker Fencing Rules

Every worker finalization shall verify:

- Outbox ID.
- Worker identity.
- Lease token.
- PROCESSING status.
- Lease expiration.
- Matching delivery attempt.

An old worker shall not finalize a newer worker's claim.

## 31. Worker Deduplication

The outbox uniqueness contract shall remain:

```sql
UNIQUE (
    business_event_id,
    event_type,
    destination_fingerprint
)
```

The delivery attempt uniqueness contract shall remain:

```sql
UNIQUE (outbox_id, attempt_number)
```

No unapproved channel column shall be added to either deduplication contract.

## 32. Worker Acceptance Requirements

| Test ID | Scenario | Expected result |
|---|---|---|
| REC-WK-001 | Two workers claim same event | One valid lease |
| REC-WK-002 | Worker renews valid lease | Expiration extended |
| REC-WK-003 | Old worker renews replaced lease | Rejected |
| REC-WK-004 | Worker crashes before reservation | No attempt consumed |
| REC-WK-005 | Worker crashes after reservation | Attempt recovered safely |
| REC-WK-006 | Provider accepts request | ACCEPTED state persisted |
| REC-WK-007 | Provider timeout | Outcome uncertainty preserved |
| REC-WK-008 | First retry | Five-second minimum delay |
| REC-WK-009 | Fifth attempt fails | Terminal failure |
| REC-WK-010 | OTP expires before delivery | Event cancelled |
| REC-WK-011 | Old worker finalizes newer lease | Rejected |
| REC-WK-012 | Attempt insert fails | Reservation rolls back |

---

# PART D — FIX-003: CANONICAL DATABASE COLUMN REGISTRY

## 33. Naming Standards

| Database Object | Convention |
|---|---|
| Schema | app |
| Table names | Plural snake_case |
| Physical columns | snake_case |
| Prisma models | PascalCase |
| Prisma fields | camelCase |
| Enum values | UPPER_SNAKE_CASE |
| Primary key | id or approved composite key |
| Foreign key | Referenced entity plus _id |
| Timestamps | TIMESTAMPTZ(3) |
| Calendar dates | DATE |
| Resource version | INTEGER |
| Synchronization revision | BIGINT |

Prisma field names shall not be substituted directly into raw SQL.

## 34. Canonical Table Registry

The existing 25-table architecture shall remain.

The following registry preserves the 25-table dictionary and adds the verification-proof fields specified in the companion schema amendment. No persisted reply counter is added.

### 34.1 account_identities

```text
id
created_at
deleted_at
```

Purpose: Permanent identity preservation.

### 34.2 accounts

```text
id
full_name
email
normalized_email
role
status
email_verified_at
is_system_account
created_at
updated_at
activated_at
version
```

Purpose: Current live account state.

### 34.3 password_credentials

```text
account_id
password_hash
created_at
password_changed_at
```

Purpose: Local password authentication.

### 34.4 google_identities

```text
id
account_id
provider_issuer
provider_subject
linked_at
```

Purpose: Stable Google identity association.

### 34.5 sessions

```text
id
token_hash
account_id
scope
authentication_method
created_at
last_activity_at
expires_at
revoked_at
reauthenticated_at
```

Purpose: Server-side authentication sessions.

### 34.6 otp_challenges

```text
id
account_identity_id
email_change_request_id
operation_scope_hash
purpose
destination_email
otp_digest
status
failed_attempts
created_at
expires_at
consumed_at
invalidated_at
proof_expires_at
proof_consumed_at
```

Purpose: OTP lifecycle and final verification authorization.

The final two fields are explicit nullable additions defined in SCHEMA_CONTRACT_AMENDMENTS.md. They do not apply to the atomic email-change verification flow.

### 34.7 email_change_requests

```text
id
initiated_by_id
target_identity_id
previous_email
proposed_email
normalized_proposed_email
status
created_at
expires_at
reauthenticated_at
completed_at
invalidated_at
version
```

Purpose: Pending and historical email-change operations.

### 34.8 registration_requests

```text
id
request_id
applicant_identity_id
full_name
email
requested_role
status
reviewed_by_id
rejection_reason
created_at
reviewed_at
version
```

Purpose: Registration request history.

### 34.9 tasks

```text
id
task_id
title
company_name
task_date
description
original_creator_id
current_assigner_id
current_assignee_id
priority
status
created_at
assigned_at
last_modified_at
updated_at
query_counter
version
```

Purpose: Current task state.

### 34.10 assignment_relationships

```text
id
task_id
assigner_id
employee_id
created_at
closed_at
creation_source
closure_source
```

Purpose: Current and historical assignment relationships.

### 34.11 task_reassignment_history

```text
id
task_id
previous_employee_id
replacement_employee_id
performed_by_id
previous_status
source
created_at
```

Purpose: Approved reassignment history.

### 34.12 completion_submissions

```text
id
task_id
assignment_relationship_id
submitted_by_id
remarks
status
submitted_at
reviewed_by_id
reviewed_at
rejection_instructions
superseded_at
version
```

Purpose: Completion verification history.

### 34.13 task_queries

```text
id
task_id
assignment_relationship_id
query_number
created_by_id
message
status
last_message_author_id
last_message_at
last_resolved_by_id
last_resolved_at
last_reopened_by_id
last_reopened_at
created_at
updated_at
version
```

Purpose: Private task queries.

Replies use parent-query locking; no reply_counter column exists.

### 34.14 query_replies

```text
id
query_id
author_id
reply_number
message
created_at
```

Purpose: Immutable private query replies.

### 34.15 notifications

```text
id
recipient_account_id
business_event_id
event_type
category
title
summary
destination_type
destination_task_id
destination_submission_id
destination_query_id
destination_registration_id
destination_identity_id
destination_email_change_id
affected_count
created_at
read_at
```

Purpose: Personal in-app notifications.

### 34.16 notification_effect_tasks

```text
notification_id
task_id
```

Purpose: Task associations for consolidated notifications.

### 34.17 notification_event_receipts

```text
id
business_event_id
recipient_identity_id
event_type
created_at
```

Purpose: Independent notification deduplication.

### 34.18 email_outbox

```text
id
business_event_id
recipient_identity_id
otp_challenge_id
event_type
destination_email
destination_fingerprint
payload
protected_payload
status
attempt_count
next_attempt_at
lease_owner
lease_expires_at
lease_token
provider_message_id
last_error_code
created_at
updated_at
accepted_at
terminal_at
```

Purpose: Durable asynchronous email processing.

### 34.19 email_delivery_attempts

```text
id
outbox_id
attempt_number
worker_id
lease_token
status
started_at
finished_at
provider_message_id
provider_status_code
error_code
duration_ms
```

Purpose: Email delivery attempt history.

### 34.20 synchronization_revisions

```text
account_id
domain
revision
updated_at
```

Purpose: Account-scoped synchronization.

### 34.21 idempotency_records

```text
id
actor_identity_id
scope_type
scope_fingerprint
operation
idempotency_key
request_fingerprint
business_event_id
result_reference
result_type
response_status
safe_result
created_at
expires_at
```

Purpose: Duplicate business execution protection.

### 34.22 rate_limit_counters

```text
id
scope_type
scope_fingerprint
operation
window_started_at
window_expires_at
request_count
blocked_until
updated_at
```

Purpose: Shared abuse prevention.

### 34.23 employee_deletion_records

```text
id
deleted_identity_id
employee_name
employee_role
deleted_by_id
transferred_task_count
unassigned_task_count
assigner_transfer_count
deleted_at
```

Purpose: Minimal employee deletion accountability.

### 34.24 task_deletion_records

```text
id
deleted_task_uuid
deleted_task_id
task_title
current_assigner_id
current_assignee_id
task_status
deleted_by_id
deleted_at
```

Purpose: Minimal task deletion accountability.

### 34.25 deletion_reconciliation_records

```text
id
business_event_id
deletion_type
employee_deletion_id
task_deletion_id
status
external_reference
created_at
externally_persisted_at
updated_at
last_error_code
```

Purpose: Local tracking of independent deletion reconciliation.

## 35. Mandatory Naming Corrections

| Incorrect or conflicting reference | Authoritative physical reference |
|---|---|
| notifications.recipient_id | notifications.recipient_account_id |
| email_delivery_attempts.email_outbox_id | email_delivery_attempts.outbox_id |
| tasks.readableTaskId | tasks.task_id |
| registration_requests.readableRequestId | registration_requests.request_id |
| Stored reply counter | Not part of the selected schema; use parent-query locking |
| notification receipt recipient_account_id | recipient_identity_id |
| Additional outbox channel deduplication field | Not required |
| Additional notification receipt destination field | Not required |

## 36. Prisma Mapping Contract

Reference mapping:

```prisma
model Task {
  id             String @id @db.Uuid
  readableTaskId String @unique @map("task_id")
  queryCounter   Int    @default(0) @map("query_counter")
  version        Int    @default(1)

  @@map("tasks")
}
```

This is an illustrative partial model, not the complete Task model.

Every Prisma model shall explicitly map physical names where the Prisma field name differs.

## 37. Schema Drift Prevention

The implementation shall maintain:

- Prisma schema.
- Version-controlled custom SQL migrations.
- Canonical schema manifest.
- Automated database introspection checks.
- Repository integration tests.

CI shall compare the migrated database against the approved manifest.

A migration shall not be accepted if it introduces undocumented columns, constraints or enum changes.

---

# PART E — FIX-004: ATOMIC PRIVATE QUERY AND REPLY NUMBERING

## 38. Numbering design

Queries use the existing persisted tasks.query_counter. Replies use sequential query_replies.reply_number allocated after locking the parent task_queries row. No additional reply counter is introduced.

Both query and reply numbers use positive INTEGER values. The first number is one; the task query counter starts at zero. All insertion paths use the same transaction and lock protocol.

## 39. Reply schema contract

Retain the DB-DES-003/009 fields and UNIQUE(query_id, reply_number). Do not add reply_counter. Before adopting an existing database, verify positive unique contiguous reply numbers for each query, including zero-reply queries.

If an implementation has already added a reply counter, assess that implementation separately before any migration. This documentation revision performs no destructive schema change.

## 40. Query Number Allocation

Reference SQL:

```sql
UPDATE app.tasks
SET query_counter = query_counter + 1
WHERE id = $1
  AND query_counter < 2147483647
RETURNING query_counter;
```

The allocated value shall become the new query_number.

The update and query insertion shall occur in the same transaction.

## 41. Reply number allocation

Within the business transaction, first acquire the required earlier-ranked account, task and relationship locks, then explicitly lock the parent query:

```sql
SELECT id FROM app.task_queries WHERE id = $1 FOR UPDATE;
```

Revalidate participant authority, task communication eligibility, OPEN state and expected version. Then allocate:

```sql
SELECT COALESCE(MAX(reply_number), 0)::bigint + 1 AS next_reply_number
FROM app.query_replies
WHERE query_id = $1;
```

Reject values above 2147483647 before conversion to INTEGER. The parent lock must remain held through reply insertion, metadata/version updates and all required effects until commit. The maximum calculation alone is not the concurrency protocol.

## 42. Reply Creation Transaction

The backend shall:

1. Authenticate the employee.
2. Lock relevant account identities and live accounts.
3. Lock the parent task.
4. Validate task visibility.
5. Validate the original assignment relationship.
6. Lock the parent query.
7. Validate communication eligibility.
8. Validate query OPEN status.
9. Validate message content.
10. Validate expected query version.
11. Allocate the next reply number under the held parent-query lock.
12. Insert the immutable reply.
13. Update latest message metadata.
14. Increment the query version.
15. Persist notification effects.
16. Persist required synchronization revisions.
17. Persist idempotency result.
18. Commit.

All required operations shall succeed or roll back together.

## 43. Mandatory Numbering Constraints

```sql
UNIQUE (task_id, query_number)
```

```sql
UNIQUE (query_id, reply_number)
```

Additional checks:

- query_number greater than zero.
- reply_number greater than zero.
- query_counter nonnegative.
- No persisted reply counter.

## 44. Reply numbering integrity verification

```sql
SELECT q.id, COUNT(r.id) AS actual_count,
       COALESCE(MAX(r.reply_number), 0) AS max_number
FROM app.task_queries AS q
LEFT JOIN app.query_replies AS r ON r.query_id = q.id
GROUP BY q.id
HAVING COUNT(r.id) <> COALESCE(MAX(r.reply_number), 0);
```

With mandatory positive numbers and per-query uniqueness, zero returned rows establishes contiguity. The LEFT JOIN includes queries with zero replies. This is a specification query, not an executed check.

## 45. Prohibited allocation methods

Do not allocate replies using an unlocked maximum, COUNT plus one, frontend numbers, process-local counters or a separately committed allocation transaction. The selected runtime method is MAX plus one under the locked parent query and the complete transaction in §41.

## 46. Numbering rollback

If any required operation fails, reply insertion, latest-message metadata, query version, notifications, revisions and idempotency result roll back together. The next successful transaction derives its number from committed replies, so a failed operation leaves no numbering gap. Task query-counter increments similarly roll back with query creation.

## 47. Historical Communication Protection

Counter allocation shall not bypass communication authorization.

Historical queries shall remain read-only.

Returning to a previous assigner-assignee combination shall not reactivate an earlier assignment relationship.

The original participants remain the historical participants even when their current roles or eligibility change.

## 48. Numbering Acceptance Requirements

| Test ID | Scenario | Expected result |
|---|---|---|
| REC-QN-001 | First query | Query number 1 |
| REC-QN-002 | First reply | Reply number 1 |
| REC-QN-003 | Concurrent replies | Unique sequential numbers |
| REC-QN-004 | Reply insertion fails | No reply or numbering gap remains |
| REC-QN-005 | Notification persistence fails | Entire reply operation rolls back |
| REC-QN-006 | Historical query reply | Rejected |
| REC-QN-007 | Unauthorized reply | No reply or metadata change |
| REC-QN-008 | Duplicate idempotency replay | No additional reply |
| REC-QN-009 | Query has zero replies | Integrity verification includes query |
| REC-QN-010 | Next number exceeds INTEGER maximum | Controlled failure |

---

# PART F — FIX-005: RECOVERY AND INDEPENDENT DURABILITY

## 49. Recovery Objectives

| Requirement | Target |
|---|---|
| General RPO | 1 hour |
| General RTO | 4 hours |
| Backup retention | 30 days |
| Backup verification | Monthly |
| Deleted account restoration | Prohibited |
| Deleted task restoration | Prohibited |
| Readable identifier reuse | Prohibited |
| Restored session reuse | Prohibited |

Deletion durability and readable identifier protection require stronger guarantees than the general one-hour RPO.

## 50. Recovery Design Limitation

A PostgreSQL transaction cannot atomically commit an independent object-storage operation using an ordinary local database transaction.

Therefore, the following design is insufficient by itself:

1. Delete information from PostgreSQL.
2. Commit.
3. Write an independent deletion record.

If the primary database is permanently lost between steps two and three, the independent deletion record may never be created.

The recovery architecture must explicitly handle this failure window.

## 51. Independent Recovery Journal

The recommended provider-independent solution shall use a durable recovery journal outside the primary database failure boundary.

The journal shall support:

- Durable writes.
- Unique operation identifiers.
- Idempotent record creation.
- Conditional state transitions.
- Integrity verification.
- Encryption.
- Restricted access.
- Independent recovery.
- Ordered or versioned records.

The exact storage provider shall be selected during Stage 16.

## 52. Recovery Journal Record Types

The proposed journal shall support:

- EMPLOYEE_DELETION.
- TASK_DELETION.
- TASK_ID_RANGE_RESERVATION.
- REQUEST_ID_RANGE_RESERVATION.
- SECURITY_STATE_CHANGE.

These are infrastructure recovery record types, not additional employee-facing business tables.

## 53. Recovery Journal Operation States

| State | Meaning |
|---|---|
| PREPARED | Durable operation intent recorded |
| COMMITTED | Local operation commit established |
| ABORTED | Operation definitively did not commit |
| UNRESOLVED | Commit outcome cannot be established |
| RECONCILED | Required recovery action verified |

The journal shall not mark an operation ABORTED merely because an application process crashed.

## 54. Employee Deletion Recovery Record

The independent record shall contain the minimum information necessary to reconcile deletion.

Required information:

- Record format version.
- Business event ID.
- Target permanent identity.
- Acting identity.
- Target role.
- Expected account version.
- Affected task identities.
- Approved transfer destinations.
- Unassignment decisions.
- Assigner responsibility transfer decisions.
- Relevant task versions.
- Operation state.
- Integrity metadata.
- Creation timestamp.

The journal shall not store private query content, passwords or unnecessary task descriptions.

## 55. Task Deletion Recovery Record

Required information:

- Record format version.
- Business event ID.
- Deleted task UUID.
- Readable Task ID.
- Acting identity.
- Expected task version.
- Operation state.
- Integrity metadata.
- Creation timestamp.

## 56. Proposed Deletion Durability Protocol

### Phase 1 — Validate and prepare

The API shall validate the requested deletion and construct an exact proposed deletion plan.

The plan shall bind the actor, target, versions and affected task set.

### Phase 2 — Persist independent intent

The application shall durably persist a PREPARED journal record.

This shall occur before the local deletion transaction.

If independent persistence fails, the deletion shall not begin.

### Phase 3 — Execute local transaction

The API shall:

- Lock affected accounts and tasks.
- Revalidate the complete deletion plan.
- Reject stale plans.
- Execute the approved deletion.
- Persist local accountability.
- Persist the local reconciliation record.
- Persist required business effects.
- Commit.

No external network operation shall occur inside this transaction.

### Phase 4 — Finalize independent record

Following confirmed local commit, the journal shall transition to COMMITTED.

The application shall verify durable persistence.

### Phase 5 — Complete acknowledgement

Only after the required independent durability condition is satisfied shall the application return final durable deletion success.

If local commit succeeds but journal finalization remains incomplete, the application shall return or retain an operation-pending outcome rather than claiming fully durable success.

## 57. Ambiguous Deletion Outcome

A PREPARED record does not prove that the deletion committed.

During recovery, if the database and journal cannot establish the final outcome:

- Mark the operation UNRESOLVED.
- Keep the restored application isolated.
- Prevent affected identities and tasks from becoming accessible.
- Reconcile available evidence.
- Obtain authorized resolution where necessary.
- Do not blindly replay the deletion.
- Do not blindly restore the affected resources.

This fail-closed behavior is mandatory.

The protocol does not claim automatic exactly-once cross-system execution.

## 58. Failure Handling Matrix

| Failure Point | Required behavior |
|---|---|
| Before independent intent | No deletion |
| Independent intent persistence fails | No local deletion |
| Local validation fails | Mark ABORTED after rollback is established |
| Local transaction fails | No business effects; resolve journal |
| Local commit outcome unknown | Keep UNRESOLVED |
| Local commit succeeds; journal update fails | Pending durability; retry finalization |
| Journal commit succeeds; response lost | Reconcile original operation |
| Primary database lost with unresolved intent | Isolate affected resources until resolved |

## 59. Deletion API Acknowledgement

The API contract shall distinguish:

- Confirmed durable success.
- Confirmed rejection.
- Pending reconciliation.
- Unknown outcome requiring investigation.

Recommended API behavior:

- HTTP 200 or 204 for confirmed durable success, according to endpoint contract.
- HTTP 202 for a committed or submitted operation awaiting durability resolution, only when a safe status retrieval mechanism exists.
- HTTP 409 for stale plans or conflicting operations.
- HTTP 503 when required independent durability infrastructure is unavailable before execution.

The existing 88-endpoint API inventory does not explicitly contain a deletion-operation status endpoint.

A dedicated status contract or an equivalent safe idempotency-based status retrieval mechanism must be added before asynchronous acknowledgement is implemented.

## 60. Independent Readable Identifier Protection

Readable identifiers shall use independent sequences:

- Task ID sequence.
- Registration Request ID sequence.

The software shall never reuse a previously reserved readable identifier after disaster recovery.

## 61. Identifier Range Reservation

Recommended initial reservation size: 1,000 identifiers per sequence.

Example:

| Reservation | Range |
|---|---|
| Task reservation 1 | 1–1,000 |
| Task reservation 2 | 1,001–2,000 |
| Task reservation 3 | 2,001–3,000 |

The independent journal shall durably reserve each range before any identifier within that range is issued.

## 62. Identifier Allocation Contract

The allocator shall:

1. Read the current confirmed reservation.
2. Verify the allocator generation or fencing context.
3. Allocate the next sequence value.
4. Verify the value belongs to the confirmed reservation.
5. Reject allocation outside the reserved range.
6. Reserve a new range before the existing range is exhausted.

The database sequence shall be non-cycling.

Unrestricted nextval usage outside the protected allocator shall be prohibited.

## 63. Identifier Recovery

After restoration:

1. Read the independent reservation high-water mark.
2. Identify the highest durably reserved identifier.
3. Abandon all previously reserved ranges.
4. Advance the restored sequence beyond the high-water mark.
5. Reserve a new range.
6. Verify allocation.
7. Enable task and registration generation.

Unused identifiers may be skipped.

Gaps shall not be treated as corruption.

Readable IDs shall use minimum six-digit padding without truncating larger numbers.

## 64. Restored Security State Protection

The following restored values may be outdated:

- Password hashes.
- Account email addresses.
- Google identity associations.
- Account roles.
- Account activation state.
- Protected account configuration.

Restoration shall not automatically trust these values.

## 65. Security State Recovery Contract

The independent security recovery mechanism shall record sufficient evidence of security-sensitive changes.

Applicable events:

- Password changed.
- Password recovered.
- Email changed.
- Role changed.
- Account activated.
- Account deleted.
- Google identity association established or removed.

The recovery record should contain identifiers, event types, versions and integrity evidence rather than plaintext credentials.

If the latest password credential cannot be safely recovered, the account shall require secure credential recovery before authentication is enabled.

If the latest email or role cannot be established, the account shall remain inaccessible until verified by authorized personnel.

## 66. Restored Session and OTP Invalidation

Before application reopening:

- All restored sessions shall be invalidated.
- Restored active OTP challenges shall be invalidated.
- Restored verification proofs shall be invalidated.
- Restored OAuth operation contexts shall be invalidated.
- Pending email-change requests shall be reconciled or invalidated.
- Obsolete protected OTP payloads shall be cleared.

## 67. Outbox Recovery

Restored outbox events shall not be blindly replayed.

The recovery process shall:

- Invalidate restored worker leases.
- Identify unresolved delivery attempts.
- Preserve uncertain provider outcomes.
- Revalidate current delivery eligibility.
- Reconcile deduplication records.
- Cancel obsolete OTP events.
- Prevent known accepted events from being unnecessarily repeated.
- Use provider idempotency where supported.

Exactly-once external delivery shall not be claimed.

## 68. Complete Recovery Procedure

1. Declare recovery incident.
2. Isolate the recovery environment.
3. Restore the selected database backup.
4. Apply approved transaction log recovery.
5. Verify schema and migration state.
6. Verify database integrity.
7. Read independent recovery records.
8. Reconcile committed employee deletions.
9. Reconcile committed task deletions.
10. Reconcile affected task transfers.
11. Resolve or isolate ambiguous deletion operations.
12. Reconcile account roles and activation state.
13. Reconcile account email and credentials.
14. Invalidate restored sessions.
15. Invalidate restored OTPs and verification proofs.
16. Reconcile pending email changes.
17. Reconcile email outbox state.
18. Restore identifier high-water protection.
19. Verify protected system accounts.
20. Verify authorization invariants.
21. Execute recovery acceptance tests.
22. Obtain operational approval.
23. Reopen the application.

## 69. Infrastructure Dependencies

The following remain dependent on Stage 16:

- Independent journal storage provider.
- Journal durability guarantees.
- Conditional-write implementation.
- Recovery journal encryption.
- Allocator fencing mechanism.
- Recovery operator access.
- Backup provider configuration.
- Recovery orchestration.
- Independent journal retention.
- Monitoring and alerting.

The provider-independent contract is defined here.

The actual durability guarantee remains unverified.

---

# PART G — FIX-006: DATABASE PRIVILEGES AND CLEANUP

## 70. Database Role Registry

| Role | Responsibility |
|---|---|
| app_schema_owner | Own schema and database objects |
| app_migrator | Execute approved migrations |
| app_api | Execute approved application operations |
| app_worker | Execute approved worker operations |
| app_monitor | Retrieve approved monitoring information |
| app_backup | Provider-dependent backup operations |
| Emergency administrator | Controlled exceptional access |

app_schema_owner shall be NOLOGIN.

Runtime roles shall not own application tables.

## 71. Privilege Design

The worker shall not receive broad DELETE or UPDATE privileges across business tables merely because cleanup is required.

The recommended solution shall use restricted database functions for sensitive worker and cleanup operations.

The functions shall expose only approved parameters and results.

## 72. Database Access Matrix

Legend:

- R: Approved read access.
- I: Approved insert access.
- U: Approved update access.
- D: Approved delete access.
- F: Restricted function execution.
- None: No ordinary direct access.

The following matrix defines intended privilege boundaries. Column-level grants and exact function signatures shall be generated and tested during database implementation.

| Table | API | Worker |
|---|---|---|
| account_identities | R, I, U | None |
| accounts | R, I, U, D | F |
| password_credentials | R, I, U, D | None |
| google_identities | R, I, D | None |
| sessions | R, I, U, D | F |
| otp_challenges | R, I, U | F |
| email_change_requests | R, I, U | F |
| registration_requests | R, I, U | None |
| tasks | R, I, U, D | None |
| assignment_relationships | R, I, U | None |
| task_reassignment_history | R, I | None |
| completion_submissions | R, I, U | None |
| task_queries | R, I, U | None |
| query_replies | R, I | None |
| notifications | R, I, U, D | None |
| notification_effect_tasks | R, I, D | None |
| notification_event_receipts | R, I | F |
| email_outbox | Approved R, I, U | F |
| email_delivery_attempts | Restricted R | F |
| synchronization_revisions | R, I, U | None |
| idempotency_records | R, I, U | F |
| rate_limit_counters | R, I, U | F |
| employee_deletion_records | R, I | None |
| task_deletion_records | R, I | None |
| deletion_reconciliation_records | R, I, U | None |

The matrix does not replace application-level resource authorization.

Cascade effects shall be tested independently of direct table grants.

## 73. Restricted Worker Function Registry

Recommended function contracts:

```text
claim_email_events(batch_size, worker_id)
reserve_email_attempt(outbox_id, worker_id, lease_token)
renew_email_lease(outbox_id, worker_id, lease_token)
finalize_email_accepted(...)
finalize_email_failure(...)
cancel_email_event(...)
recover_expired_email_leases(batch_size)
get_eligible_email_payload(...)
cleanup_expired_sessions(batch_size)
cleanup_terminal_otp_challenges(batch_size)
expire_email_change_requests(batch_size)
cleanup_terminal_email_changes(batch_size)
cleanup_expired_idempotency(batch_size)
cleanup_expired_rate_limits(batch_size)
cleanup_terminal_email_events(batch_size)
cleanup_notification_receipts(batch_size)
clear_ineligible_protected_payloads(batch_size)
```

The function registry shall be implemented using narrowly scoped database privileges.

## 74. Privileged Function Security

Restricted SECURITY DEFINER functions shall:

- Have controlled non-runtime ownership.
- Use a fixed safe search_path.
- Use schema-qualified object references.
- Validate all parameters.
- Enforce maximum batch sizes.
- Avoid unsafe dynamic SQL.
- Return only approved information.
- Revoke default PUBLIC execution.
- Grant execution only to the required role.

Reference pattern:

```sql
CREATE FUNCTION app.cleanup_expired_sessions(
    p_batch_size INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
    v_deleted INTEGER;
BEGIN
    IF p_batch_size IS NULL
       OR p_batch_size < 1
       OR p_batch_size > 500 THEN
        RAISE EXCEPTION 'Invalid batch size';
    END IF;

    WITH candidates AS (
        SELECT id
        FROM app.sessions
        WHERE
            expires_at <=
                clock_timestamp() - INTERVAL '7 days'
            OR revoked_at <=
                clock_timestamp() - INTERVAL '7 days'
        ORDER BY id
        LIMIT p_batch_size
        FOR UPDATE SKIP LOCKED
    )
    DELETE FROM app.sessions AS s
    USING candidates AS c
    WHERE s.id = c.id;

    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    RETURN v_deleted;
END;
$$;

REVOKE ALL
ON FUNCTION app.cleanup_expired_sessions(INTEGER)
FROM PUBLIC;

GRANT EXECUTE
ON FUNCTION app.cleanup_expired_sessions(INTEGER)
TO app_worker;
```

This example illustrates the restricted function pattern.

This illustrative function is not deployment-ready. CONTRACT_COMPLETION.md replaces its seven-day selection threshold with six-day eligibility and hourly draining, and requires the effective inactivity-expiry predicate.

## 75. Cleanup Schedule

| Cleanup Operation | Frequency |
|---|---|
| OTP lifecycle processing | Every minute |
| Sensitive payload clearing | Every minute and immediately on known invalidation |
| Email-change expiration | Every 5 minutes |
| Idempotency cleanup | Hourly |
| Session cleanup | Hourly from six-day eligibility |
| Terminal OTP cleanup | Hourly from six-day eligibility, with explicit dependency holds |
| Terminal email-change cleanup | Daily |
| Rate-limit cleanup | Daily |
| Terminal outbox cleanup | Daily |
| Notification receipt cleanup | Daily |

Scheduling shall provide sufficient margin before maximum retention deadlines.

## 76. Cleanup Retention Rules

| Data | Retention |
|---|---|
| Expired or revoked sessions | Remove within 7 days |
| Expired or terminal OTPs | Remove within 7 days, subject to valid references |
| Terminal email changes | 30 days |
| Idempotency records | 24 hours |
| Rate-limit counters | 7 days after effective window or block |
| Terminal outbox events | 30 days except unresolved cases |
| Terminal delivery attempts | 30 days except unresolved cases |
| Notification receipts | Minimum 30 days and longer where recovery requires |
| Protected obsolete OTP payload | Clear immediately when no longer required |

Business history shall not be automatically deleted by the cleanup worker.

## 77. Cleanup Batch Configuration

| Parameter | Value |
|---|---|
| Maximum batch size | 500 |
| Transaction timeout | 5 seconds |
| Lock timeout | 2 seconds |
| Lock mechanism | Transaction-scoped advisory lock per cleanup operation |
| Concurrent row processing | Controlled row locking |

The advisory lock shall protect the current transaction or batch.

It shall not be described as protecting an entire multi-transaction cleanup run unless a separate run-level lock is implemented.

## 78. Cleanup Dependency Order

Cleanup shall respect dependencies.

Recommended order:

1. Clear ineligible sensitive payloads.
2. Finalize expired operation states.
3. Resolve or cancel obsolete email events.
4. Remove eligible terminal outbox events and dependent attempts.
5. Remove eligible OTP challenges.
6. Remove eligible email-change requests.
7. Remove expired sessions.
8. Remove expired idempotency records.
9. Remove expired rate-limit counters.
10. Remove eligible notification receipts.

The exact order shall be validated against the implemented foreign key graph.

## 79. Cleanup Restrictions

The worker shall not delete:

- Permanent identities.
- Active employee accounts.
- Password credentials.
- Google identity associations.
- Tasks.
- Completion history.
- Private queries.
- Private replies.
- Registration history.
- Required deletion accountability.
- Unresolved reconciliation records.

## 80. Database Privilege Acceptance Requirements

| Test ID | Scenario | Expected result |
|---|---|---|
| REC-DBP-001 | Worker reads password_credentials | Denied |
| REC-DBP-002 | Worker reads private query messages | Denied |
| REC-DBP-003 | Worker directly deletes task | Denied |
| REC-DBP-004 | Worker executes approved cleanup function | Allowed |
| REC-DBP-005 | Cleanup batch exceeds 500 | Rejected |
| REC-DBP-006 | Worker creates database table | Denied |
| REC-DBP-007 | Unauthorized role executes cleanup function | Denied |
| REC-DBP-008 | Cleanup targets unresolved outbox event | Preserved |
| REC-DBP-009 | Concurrent cleanup workers | No duplicate destructive effect |
| REC-DBP-010 | Cleanup encounters protected business history | Preserved |

---

# PART H — FIX-007: UNIFIED SCHEMA CONTRACT

## 81. Physical Data Type Standards

| Information Type | PostgreSQL Type |
|---|---|
| Internal entity identifier | UUID |
| Readable identifier | TEXT |
| Name | VARCHAR(100) |
| Email | TEXT with validated length |
| Task title | VARCHAR(200) |
| Company name | VARCHAR(150) |
| Business descriptions | TEXT |
| Calendar date | DATE |
| Timestamp | TIMESTAMPTZ(3) |
| Resource version | INTEGER |
| Numbering counter | INTEGER |
| Synchronization revision | BIGINT |
| Boolean flag | BOOLEAN |
| Structured safe payload | JSONB |
| Encrypted sensitive payload | BYTEA |
| Fixed business state | Native PostgreSQL ENUM |

UUIDv7 shall be used for approved internal identifiers.

UUIDs shall not be treated as authorization secrets.

## 82. Default Value Standards

| Field Type | Default |
|---|---|
| Resource version | 1 |
| Query counter | 0 |
| Reply counter | Not present |
| Revision | 0 |
| Failed OTP attempts | 0 |
| Delivery attempt count | 0 |
| Task priority | NORMAL |
| Initial task status | ASSIGNED |
| Initial account status | PENDING |
| System account flag | false |

Timestamp defaults shall be explicitly defined in the migration manifest.

## 83. Primary Key Registry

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

## 84. Core Enum Registry

### Employee Role

```text
ADMIN
HEAD
HOD
MEMBER
```

### Account Status

```text
PENDING
REJECTED
ACTIVE
```

### Registration Status

```text
PENDING
APPROVED
REJECTED
```

### Requested Registration Role

```text
HOD
MEMBER
```

### Task Status

```text
ASSIGNED
IN_PROGRESS
UNDER_REVIEW
REOPENED
COMPLETED
```

### Task Priority

```text
NORMAL
URGENT
```

### Completion Submission Status

```text
PENDING
ACCEPTED
REJECTED
SUPERSEDED
```

### Private Query Status

```text
OPEN
RESOLVED
```

### Session Scope

```text
RESTRICTED_APPLICANT
EMPLOYEE
```

### Authentication Method

```text
LOCAL
GOOGLE
```

### OTP Purpose

```text
REGISTRATION
PASSWORD_RECOVERY
EMAIL_CHANGE
```

### OTP Status

```text
ACTIVE
CONSUMED
INVALIDATED
SUPERSEDED
ATTEMPTS_EXHAUSTED
```

OTP expiration shall be derived from expires_at.

### Email-Change Status

```text
PENDING
COMPLETED
SUPERSEDED
INVALIDATED
EXPIRED
```

### Assignment Creation Source

```text
INITIAL_ASSIGNMENT
ORDINARY_REASSIGNMENT
EMPLOYEE_DELETION_TRANSFER
UNASSIGNED_RECOVERY
ASSIGNER_TRANSFER
```

### Assignment Closure Source

```text
ORDINARY_REASSIGNMENT
EMPLOYEE_DELETION_TRANSFER
EMPLOYEE_DELETION_UNASSIGNMENT
ASSIGNER_TRANSFER
COMPLETED_ASSIGNEE_DELETION
```

### Reassignment History Source

```text
ORDINARY_REASSIGNMENT
EMPLOYEE_DELETION_TRANSFER
```

### Email Outbox Status

```text
PENDING
PROCESSING
RETRY_SCHEDULED
ACCEPTED
FAILED
CANCELLED
```

### Email Delivery Attempt Status

```text
STARTED
ACCEPTED
FAILED
CANCELLED
OUTCOME_UNKNOWN
```

### Synchronization Domain

```text
TASKS
WORKLOAD
COMPLETIONS
EMPLOYEES
REGISTRATIONS
PRIVATE_QUERIES
AUTHORIZATION
PROFILE
NOTIFICATIONS
```

### Idempotency Scope

```text
ACCOUNT
REGISTRATION
RECOVERY
```

### Rate-Limit Scope

```text
IP
ACCOUNT
EMAIL
SECURE_OPERATION
GLOBAL
```

### Deletion Type

```text
EMPLOYEE
TASK
```

### Deletion Reconciliation Status

```text
PENDING
PERSISTED
FAILED
```

## 85. Notification Category Registry

```text
TASK_MANAGEMENT
COMPLETION_VERIFICATION
PRIVATE_QUERIES
REGISTRATION
EMPLOYEE_MANAGEMENT
ACCOUNT_SECURITY
```

## 86. Notification Destination Registry

```text
NONE
TASK
COMPLETION
QUERY
REGISTRATION
EMPLOYEE_PROFILE
EMAIL_CHANGE
ACCOUNT_SECURITY
TASK_COLLECTION
```

## 87. Business Event Registry

The existing approved logical events shall remain:

```text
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
REGISTRATION_APPROVED
REGISTRATION_REJECTED
REGISTRATION_OTP
EMPLOYEE_ROLE_MODIFIED
EMPLOYEE_NAME_MODIFIED
MANAGER_EMAIL_CHANGE_INITIATED
EMAIL_CHANGE_COMMITTED
EMPLOYEE_DELETION_TASK_TRANSFER
EMPLOYEE_DELETION_TASK_UNASSIGNMENT
PASSWORD_CHANGED
PASSWORD_RECOVERED
PASSWORD_RECOVERY_OTP
SELF_EMAIL_CHANGE_OTP
PREVIOUS_EMAIL_SECURITY_ALERT
NEW_EMAIL_SECURITY_ALERT
```

A manager-initiated email-change OTP requested by the affected employee shall use the approved email-change OTP delivery contract.

The implementation shall reconcile its exact enum naming with the existing email event registry rather than silently introducing a duplicate business event.

Own name changes, ordinary login and logout shall remain silent business events.

The physical notification and email outbox enums shall include only their approved channel-specific events.

The exact channel-specific enum manifest remains an implementation deliverable and a mandatory schema acceptance gate; this registry alone is not that manifest.

## 88. Mandatory Unique Constraints

| Table | Unique contract |
|---|---|
| accounts | normalized_email |
| google_identities | account_id |
| google_identities | provider_issuer, provider_subject |
| sessions | token_hash |
| registration_requests | request_id |
| tasks | task_id |
| task_queries | task_id, query_number |
| query_replies | query_id, reply_number |
| notification_event_receipts | business_event_id, recipient_identity_id, event_type |
| email_outbox | business_event_id, event_type, destination_fingerprint |
| email_delivery_attempts | outbox_id, attempt_number |
| idempotency_records | scope_type, scope_fingerprint, operation, idempotency_key |
| rate_limit_counters | scope_type, scope_fingerprint, operation, window_started_at |
| employee_deletion_records | deleted_identity_id |
| task_deletion_records | deleted_task_uuid |
| task_deletion_records | deleted_task_id |
| deletion_reconciliation_records | business_event_id |
| deletion_reconciliation_records | employee_deletion_id |
| deletion_reconciliation_records | task_deletion_id |

Nullable reconciliation references shall also satisfy the matching deletion-type constraint.

external_reference shall not be made unique without an approved storage contract requiring uniqueness.

## 89. Mandatory Partial Unique Indexes

The database shall enforce at most:

- One protected Admin account.
- One protected Head account.
- One pending registration per applicant identity.
- One approved registration per applicant identity.
- One pending email-change request per target identity.
- One ACTIVE OTP per operation scope and purpose.
- One active assignment relationship per task.
- One pending completion submission per task.
- One accepted completion submission per task.

Expired active OTPs shall be invalidated before inserting a replacement challenge.

Time-dependent partial index predicates using the current clock shall not be used.

Protected account existence shall be established through controlled provisioning and invariant protection, not merely through uniqueness indexes.

## 90. Foreign Key Principles

The database shall distinguish:

- Live account references.
- Permanent identity references.
- Task-dependent references.
- Historical references.
- Optional notification destinations.
- Independent deletion records.

Historical business information shall generally reference permanent identities rather than removable live accounts.

## 91. Foreign Key Relationship Registry

| Child | Parent | Required behavior |
|---|---|---|
| accounts.id | account_identities.id | Restrict identity removal |
| password_credentials.account_id | accounts.id | Cascade |
| google_identities.account_id | accounts.id | Cascade |
| sessions.account_id | accounts.id | Cascade |
| registration_requests.applicant_identity_id | account_identities.id | Restrict |
| registration_requests.reviewed_by_id | account_identities.id | Restrict |
| email_change_requests.initiated_by_id | account_identities.id | Restrict |
| email_change_requests.target_identity_id | account_identities.id | Restrict |
| otp_challenges.account_identity_id | account_identities.id | Restrict when present |
| otp_challenges.email_change_request_id | email_change_requests.id | RESTRICT; explicit restricted-function detachment under schema amendment |
| tasks.original_creator_id | account_identities.id | Restrict |
| tasks.current_assigner_id | account_identities.id | Restrict |
| tasks.current_assignee_id | account_identities.id | Restrict when present |
| assignment_relationships.task_id | tasks.id | Cascade |
| assignment_relationships.assigner_id | account_identities.id | Restrict |
| assignment_relationships.employee_id | account_identities.id | Restrict |
| task_reassignment_history.task_id | tasks.id | Cascade |
| Reassignment identity references | account_identities.id | Restrict |
| completion_submissions.task_id | tasks.id | Cascade |
| Completion participant references | account_identities.id | Restrict |
| task_queries.task_id | tasks.id | Cascade |
| Query participant references | account_identities.id | Restrict |
| query_replies.query_id | task_queries.id | Cascade |
| query_replies.author_id | account_identities.id | Restrict |
| notifications.recipient_account_id | accounts.id | Cascade |
| notification_effect_tasks.notification_id | notifications.id | Cascade |
| notification_effect_tasks.task_id | tasks.id | Cascade |
| notification_event_receipts.recipient_identity_id | account_identities.id | Restrict |
| email_outbox.recipient_identity_id | account_identities.id | Restrict when present |
| email_outbox.otp_challenge_id | otp_challenges.id | RESTRICT; explicit restricted-function detachment under schema amendment |
| email_delivery_attempts.outbox_id | email_outbox.id | Cascade |
| synchronization_revisions.account_id | accounts.id | Cascade |
| idempotency_records.actor_identity_id | account_identities.id | Restrict when present |
| employee_deletion_records identity references | account_identities.id | Restrict |
| task_deletion_records identity references | account_identities.id | Restrict |
| deletion_reconciliation_records.employee_deletion_id | employee_deletion_records.id | Restrict |
| deletion_reconciliation_records.task_deletion_id | task_deletion_records.id | Restrict |

deleted_task_uuid shall not reference the deleted live task.

Generic idempotency result_reference shall not be an unrestricted polymorphic foreign key.

## 92. Composite relationship integrity

Retain the three-column original-employee constraint:

```sql
UNIQUE (id, task_id, employee_id)
```

On assignment_relationships. Completion submissions reference `(assignment_relationship_id, task_id, submitted_by_id)` and queries reference `(assignment_relationship_id, task_id, created_by_id)` against that exact key, with ON UPDATE RESTRICT and ON DELETE CASCADE. Direct task FKs also cascade. Parent identity references restrict deletion.

This enforces both same-task and original-employee matching. It does not require a pending submission’s relationship to remain active after assigner transfer. Parent task locks coordinate mutations; the full multiple-cascade path must be verified on PostgreSQL before acceptance. Reply authorship remains protected by participant validation and the specified historical-integrity enforcement.

## 93. Notification Destination Integrity

Notification destinations shall use typed references.

Before deleting a destination resource, the application shall:

- Identify affected notifications.
- Invalidate the applicable destination.
- Clear prohibited identifiers.
- Preserve safe notification information.
- Maintain destination-type consistency.

Foreign key behavior shall provide additional integrity protection.

A generic destination UUID without type-specific validation shall not replace the approved destination design.

## 94. Required CHECK Constraints

The database shall enforce applicable row-local checks.

### Accounts

- Version greater than zero.
- Valid role and account status combination.
- Protected account flag consistent with approved protected roles.

### OTP Challenges

- Failed attempts between zero and five.
- expires_at later than created_at.
- Consumed timestamp consistent with consumption state.
- Proof timestamps consistent with approved proof lifecycle.

### Email Changes

- expires_at later than created_at.
- Completed timestamp consistent with COMPLETED.
- Valid version.

### Tasks

- Valid version.
- Nonnegative query counter.
- Current assigner and assignee must differ when assignee exists.

### Assignment Relationships

- Assigner and employee must differ.
- closed_at not earlier than created_at.
- Closure source present when closed.
- Closure source absent when active.

### Completion Submissions

- PENDING has no review or supersession metadata.
- ACCEPTED has reviewer and review timestamp.
- REJECTED has reviewer, review timestamp and required instructions.
- SUPERSEDED has supersession timestamp and no contradictory decision.

### Private Queries

- Positive query number.
- No persisted reply counter; positive reply numbers are enforced on replies.
- Positive version.
- Paired resolution and reopening metadata.

### Replies

- Positive reply number.
- Required nonempty message.

### Email Outbox

- Attempt count between zero and five.
- PROCESSING requires complete lease fields.
- Non-PROCESSING states shall not retain an active lease.
- Terminal states require terminal_at.
- ACCEPTED requires accepted_at.
- Terminal states shall not retain a next retry time.

### Email Delivery Attempts

- Attempt number between one and five.
- Nonnegative duration when present.
- Terminal attempt states require finished_at.

### Synchronization

- Nonnegative revision.

### Rate Limits

- Nonnegative request count.
- Valid window ordering.

### Deletion Reconciliation

- Exactly one deletion reference.
- Reference matches deletion_type.
- PERSISTED requires confirmed external persistence metadata.

Cross-table business conditions shall not be incorrectly implemented using ordinary CHECK constraints.

## 95. Deferred Consistency Contracts

The database shall use limited deferred consistency triggers for critical cross-table invariants.

### Assignment Consistency

For a task with a current assignee:

- Exactly one active assignment relationship shall exist.
- Active relationship shall match the task's current assigner.
- Active relationship shall match the task's current assignee.

For an unassigned task:

- No active assignment relationship shall exist.

### Completion Consistency

| Task status | Pending submissions | Accepted submissions |
|---|---:|---:|
| ASSIGNED | 0 | 0 |
| IN_PROGRESS | 0 | 0 |
| UNDER_REVIEW | 1 | 0 |
| REOPENED | 0 | 0 |
| COMPLETED | 0 | 1 |

### Historical Participant Consistency

- Completion submitter shall match the original employee of the associated relationship.
- Private query creator shall match the original employee.
- Reply author shall be an original relationship participant.
- Historical participant identity shall remain immutable.

Current role eligibility shall not be incorrectly required for valid historical records.

## 96. Immutable Record Protection

The implementation shall protect:

- Permanent identity identifier.
- Original task creator.
- Readable Task ID.
- Readable Request ID.
- Original assignment participants.
- Historical assignment creation metadata.
- Reviewed registration decision.
- Submitted completion content.
- Private query original message.
- Private reply content.
- Deletion accountability.

Allowed lifecycle updates shall be explicitly distinguished from immutable historical fields.

Immutability protection shall not prevent approved parent cascade deletion.

## 97. Index Baseline

Required index families include:

- Normalized email lookup.
- Session digest lookup.
- Account status and role filtering.
- Registration status and creation time.
- Current task assigner and status.
- Current task assignee and status.
- Task status and creation time.
- Task date and employee filtering.
- Company search.
- Active assignment relationship lookup.
- Completion task and submission history.
- Query task and query number.
- Reply query and reply number.
- Notification recipient and creation time.
- Notification unread lookup.
- Outbox status and next attempt time.
- Outbox processing lease expiration.
- Delivery attempt outbox and attempt number.
- Idempotency expiration.
- Rate-limit expiration.
- Deletion reconciliation status.

The complete physical index manifest shall define exact column order, sort direction, predicates, operator classes and index names.

pg_trgm indexes shall be introduced only for approved search fields.

## 98. Protected System Account Provisioning

Exactly one protected Admin and one protected Head shall be established through controlled provisioning.

Provisioning shall:

- Use verified client-approved account details.
- Use secure password establishment.
- Apply compromised password screening.
- Create permanent identities.
- Create live accounts.
- Create approved credentials.
- Initialize synchronization revisions.
- Execute atomically.

A repeated provisioning operation shall not overwrite existing credentials.

Partial or inconsistent protected account state shall cause provisioning to fail safely.

## 99. Schema Implementation Deliverables

The database implementation shall produce:

```text
packages/database/
  prisma/
    schema.prisma
    migrations/
    seed/
  sql/
    constraints/
    indexes/
    triggers/
    functions/
    grants/
    verification/
  src/
    client/
    transactions/
    repositories/
  tests/
    schema/
    integrity/
    permissions/
    concurrency/
    recovery/
```

The final executable database contract shall include:

- Complete Prisma models.
- Complete enum definitions.
- Every column type and nullability.
- Every default value.
- Every foreign key action.
- Exact index definitions.
- Exact trigger implementations.
- Exact function definitions.
- Exact database grants.
- Migration ordering.
- Schema verification scripts.

The design registry in this document shall not be represented as an already executable complete migration package.

---

# PART I — ADDITIONAL API AND SECURITY RECONCILIATION

## 100. Verification Proof Correction

Registration and password recovery may separate OTP verification from the final business operation.

A signed verification proof alone does not provide durable single-use protection.

The selected documentation amendment adds:

```sql
proof_expires_at TIMESTAMPTZ(3)
proof_consumed_at TIMESTAMPTZ(3)
```

To otp_challenges.

The final operation shall lock the challenge and atomically consume the proof authorization.

## 101. Verification Proof Binding

The proof shall bind:

- OTP challenge identifier.
- Secure operation scope.
- Purpose.
- Verified destination.
- Account identity where applicable.
- Issued timestamp.
- Expiration.

The proof shall use a dedicated signing key.

It shall be transported through a secure HttpOnly operation cookie.

The final transaction shall verify:

- Challenge was successfully consumed.
- Proof has not expired.
- Proof has not already been consumed.
- Challenge has not been invalidated.
- Operation scope matches.
- Purpose matches.
- Current account and destination remain eligible.

## 102. Proof Supersession and Recovery Races

Issuing a replacement challenge shall invalidate older unconsumed proof authorizations within the applicable operation scope.

A password change, password recovery or email change shall invalidate conflicting outstanding recovery authorizations.

Account deletion shall invalidate associated verification contexts.

These invalidations shall follow the same account-locking protocol as the corresponding security mutation.

A verification proof shall not remain usable solely because its signature is valid.

## 103. Verification Proof Transaction

Successful final registration or password recovery shall atomically:

- Validate the proof.
- Mark proof_consumed_at.
- Execute the approved business operation.
- Persist required notifications.
- Persist required revisions.
- Persist idempotency state.
- Commit.

If the business transaction fails, proof consumption shall roll back unless an independent security invalidation is required.

## 104. Registration Reapplication Verification

A rejected applicant shall reuse the existing verified email when verification remains valid.

If verification is invalid, the applicant shall complete a new approved OTP verification flow before reapplication.

The API contract shall explicitly support this restricted-applicant verification path.

The existing endpoint inventory shall be updated if the existing registration verification endpoints cannot safely support it.

## 105. Resource Version Contract

Physical resource versions shall remain PostgreSQL INTEGER.

The API may serialize them as decimal strings.

Validation shall enforce:

- Decimal integer representation.
- Minimum value of one.
- Maximum value of 2,147,483,647.
- No fractional values.
- No negative values.

Synchronization revisions shall remain BIGINT and use decimal-string API serialization.

The two concepts shall not be treated as identical database types.

## 106. HTTP Concurrency Contract

Recommended unified contract:

- Use an explicit expectedVersion field or approved application-specific version header.
- Return HTTP 409 for stale application versions.
- Apply the same contract across business mutation endpoints.

The previous undocumented use of If-Match shall be removed unless standard HTTP ETag semantics are intentionally implemented.

If standard If-Match is retained, failed HTTP preconditions shall return HTTP 412.

The software shall not mix these two approaches without documentation.

## 107. Task Visibility Correction

| Viewer | Authoritative visibility |
|---|---|
| Admin | All authorized organizational tasks except hidden tasks |
| Head | Tasks assigned to self, own authorized managed tasks and all Member tasks regardless of assigner |
| HOD | Tasks assigned to self, own authorized managed tasks and all Member tasks regardless of assigner |
| Member | Tasks assigned to self |

Additional rules:

- Head and HOD shall not access unrelated peer HOD or Head task details.
- Unassigned tasks shall be visible only to the current assigner and Admin.
- Completed tasks whose assigned employee was permanently deleted shall remain hidden from all ordinary employee roles.
- Monitoring access shall not grant mutation authority.
- Private query access shall remain participant-restricted.

## 108. Completion Resubmission Correction

The approved lifecycle shall remain:

```text
ASSIGNED
  -> IN_PROGRESS
  -> UNDER_REVIEW
  -> COMPLETED
```

Rejected completion:

```text
UNDER_REVIEW
  -> REOPENED
  -> IN_PROGRESS
  -> UNDER_REVIEW
```

The employee shall deliberately open a Reopened task to transition it to In Progress before submitting completion again.

Direct completion submission from REOPENED shall not be introduced.

## 109. Task Date Correction

Task Date shall remain a business calendar date.

The frontend shall default it to the current date in Asia/Kolkata.

The API shall require a valid date value.

Task Date shall not automatically become:

- A deadline.
- An overdue threshold.
- An automatic reminder date.

## 110. Password Hashing Configuration

The selected Argon2id baseline shall remain:

| Parameter | Value |
|---|---|
| Memory | 64 MiB |
| Iterations | 3 |
| Parallelism | 1 |
| Salt | 16 bytes |
| Hash output | 32 bytes |

The configuration has been selected at design level.

Production-equivalent benchmarking remains pending.

It shall not be described as an entirely undecided algorithm configuration.

## 111. Session Security Reconciliation

The security design proposes:

- Employee inactivity timeout of 30 minutes.
- Employee absolute session lifetime of 12 hours.
- Applicant inactivity timeout of 15 minutes.
- Applicant absolute session lifetime of two hours.
- Recent reauthentication validity of five minutes.
- Session rotation following recent reauthentication.
- Affected session revocation following role modification.

These technical defaults shall be reconciled with the LLD before implementation.

Background polling shall not independently extend inactivity expiration.

## 112. Preview Token Security

Employee deletion and role-change previews may use short-lived signed preview tokens.

The token shall bind:

- Acting identity.
- Target identity.
- Operation type.
- Permitted deletion or modification mode.
- Relevant versions.
- Canonical affected task-set fingerprint.
- Expiration.

Recommended lifetime: five minutes.

A preview token shall not grant authorization.

All permissions and affected business state shall be revalidated during execution.

## 113. Idempotent Deletion Semantics

Repeating a deletion request shall not recreate deletion effects.

However, state idempotency does not necessarily require identical HTTP responses.

For example, a deleted resource may return 404 on a later independent request.

A replay using the original idempotency key shall follow the approved safe-result and current-authorization contract.

## 114. Transaction Retry Correction

Database transactions shall use:

- READ COMMITTED by default.
- REPEATABLE READ for approved consistent multi-query reads.
- SERIALIZABLE for selected critical cases.
- Maximum three total attempts.
- Controlled backoff and jitter for approved transient transaction failures.
- Confirmed rollback before retry.

Email delivery retries remain separate and use the minimum delays plus bounded persisted jitter in §17.

## 115. Global locking protocol

Retain the DB-DES-006 §20 complete order: idempotency reservation; permanent identities; live accounts; password credentials then Google identities; sessions; registration requests; email-change requests; OTP challenges; tasks; assignment relationships; reassignment history; completion submissions; private queries; replies; notification receipts; notifications; notification effects; outbox; attempts; synchronization revisions; employee deletion records; task deletion records; local reconciliation records. Within a class use ascending primary keys, or all composite key components.

Preliminary discovery is nonlocking and grants no authority. Revalidate after acquiring the complete lock set. If the set changes, roll back and restart rather than acquire an earlier-ranked lock. Do not hold an outbox lock while subsequently locking an account, request or challenge.

Claim/renew transactions touch outbox only. Attempt preparation discovers eligibility dependencies first, locks those earlier-ranked records, then locks and revalidates the outbox and attempt state. Expired-lease recovery uses an equivalent discovery/revalidation protocol. Finalization locks outbox then attempts and never acquires earlier business locks. Required revisions follow notifications/outbox. Rate-limit transactions are separate. Implicit FK and trigger locks must be included in implementation verification.

# PART J — FIX-008: ACCEPTANCE TEST EXECUTION AND EVIDENCE

## 116. Acceptance Testing Status

The existing database acceptance plan contains 360 proposed scenarios.

Current verified status:

| Parameter | Count |
|---|---:|
| Planned database scenarios | 360 |
| Verified executable tests | 0 established |
| Verified executed scenarios | 0 |
| Verified passed scenarios | 0 |
| Scenarios awaiting execution evidence | 360 |

The absence of execution evidence shall not be described as successful acceptance.

## 117. Existing Acceptance Scenario Registry

| Group | Scenario Range | Category |
|---|---|---|
| A | DBAT-001–015 | Schema |
| B | DBAT-016–030 | Identifiers |
| C | DBAT-031–045 | Accounts |
| D | DBAT-046–060 | OTP |
| E | DBAT-061–075 | Email changes |
| F | DBAT-076–090 | Registration |
| G | DBAT-091–105 | Tasks |
| H | DBAT-106–120 | Assignment relationships |
| I | DBAT-121–135 | Completion |
| J | DBAT-136–150 | Private queries |
| K | DBAT-151–165 | Authorization |
| L | DBAT-166–180 | Employee management |
| M | DBAT-181–195 | Employee deletion |
| N | DBAT-196–205 | Task deletion |
| O | DBAT-206–220 | Notifications |
| P | DBAT-221–240 | Email outbox |
| Q | DBAT-241–255 | Atomicity |
| R | DBAT-256–275 | Concurrency |
| S | DBAT-276–285 | Idempotency |
| T | DBAT-286–300 | Revisions and rate limits |
| U | DBAT-301–315 | Security and retention |
| V | DBAT-316–330 | Indexes and performance |
| W | DBAT-331–345 | Migrations |
| X | DBAT-346–360 | Recovery |

The original scenario identifiers shall remain stable.

## 118. Existing acceptance scenario corrections

Preserve the source IDs, including their DBAT- prefix formatting. DBAT-035/036 must test protected-account existence through provisioning as well as uniqueness. DBAT-058 must distinguish OTP verification/proof creation from atomic final authorization consumption, while failed attempts remain durable.

DBAT-064/065 must expect initiation-time challenge/outbox creation and controlled target-only resend. DBAT-143 must verify reply uniqueness, contiguity and zero-reply queries without a stored reply counter. DBAT-234 must verify base delays plus persisted bounded jitter. DBAT-245 must verify reply/metadata/version/effect rollback and no numbering gap.

The companion ACCEPTANCE_CORRECTIONS.md supplies additional failure cases and maps review findings to these specifications. No scenario is marked passed without execution.

## 119. Test Case Specification Template

Every acceptance scenario shall contain:

| Field | Required content |
|---|---|
| Test ID | Stable unique identifier |
| Requirement reference | Applicable requirement or correction |
| Test objective | Behavior being verified |
| Preconditions | Required system state |
| Test data | Synthetic fixture |
| Execution steps | Reproducible procedure |
| Expected result | Exact expected behavior |
| Database assertions | Required persisted state |
| API assertions | Required response behavior |
| Security assertions | Required access restrictions |
| Cleanup | Test isolation procedure |
| Automation location | Executable test file |
| Execution status | Current status |
| Evidence reference | Report or CI artifact |

A scenario title alone shall not qualify as a complete executable test case.

## 120. Manager email-change acceptance procedure

REC-EC-002/003: with an authorized recently reauthenticated manager and eligible target, initiate a change using a unique operation key. Assert one pending request, one initial challenge, encrypted OTP outbox event and required notification/receipt/revisions committed together. Assert the old email remains authoritative and the manager cannot retrieve or verify the OTP.

Inject failure in required outbox persistence: no request, challenge, notification or revision may commit. Verify worker delivery starts only after commit. Replay the same operation key: no duplicate challenge or effects. After cooldown, target resend invalidates the prior challenge without extending the request. Record sanitized execution evidence when the tests are implemented; current status is SPECIFIED, NOT_RUN.

## 121. Reply rollback acceptance procedure

REC-QN-004: create an eligible open query with replies numbered one through three. Start a reply transaction using the parent-query lock and allocate four. Inject insertion or required-notification failure and roll back. Assert replies remain one through three, metadata/version/revisions are unchanged and no new receipt or notification exists.

The next successful reply must receive four. With concurrent independent transactions, verify both locking and expected-version behavior: a stale-version request may conflict and must not silently create an extra reply. Authorized retries with fresh state allocate subsequent numbers. No persisted reply counter is expected.

## 122. Example — Worker Fencing Test

Test ID: REC-WK-011.

Execution:

1. Worker A claims an event.
2. Worker A reserves an attempt.
3. Worker A loses its lease.
4. Recovery finalizes the unresolved attempt.
5. Worker B obtains a new lease.
6. Worker A attempts finalization using its previous token.

Expected result:

- Worker A finalization is rejected.
- Worker B lease remains unchanged.
- No invalid terminal state is persisted.
- Attempt history remains consistent.

## 123. Example — Recovery Ambiguity Test

Test ID: REC-RC-001.

Execution:

1. Persist independent PREPARED deletion intent.
2. Simulate loss of the primary database before the outcome can be established.
3. Restore an older backup.
4. Run recovery reconciliation.

Expected result:

- The operation is identified as unresolved.
- Affected resources remain inaccessible.
- The system does not automatically restore the affected account.
- The system does not blindly execute an unconfirmed deletion.
- Authorized reconciliation is required before reopening.

## 124. Test Automation Architecture

| Test Layer | Technology |
|---|---|
| Unit tests | Jest |
| API integration | Jest and Supertest |
| Database integration | PostgreSQL Testcontainers |
| Frontend component tests | Vitest and React Testing Library |
| End-to-end tests | Playwright |
| Performance tests | k6 |
| Dynamic security tests | OWASP ZAP |
| Migration verification | Prisma and SQL verification scripts |

Database concurrency tests shall use real PostgreSQL transactions.

Mocked repositories alone shall not be accepted as proof of database locking, constraint or transaction correctness.

## 125. Test Environment

The database acceptance environment shall use:

- PostgreSQL 18.x.
- Actual Prisma migrations.
- Actual custom SQL migrations.
- Actual database roles.
- Synthetic employee data.
- Isolated test databases.
- Controlled worker instances.
- Mock or sandbox email provider.
- Reproducible failure injection.

Tests shall not send real OTP emails to employees.

## 126. Acceptance Evidence Directory

Recommended structure:

```text
artifacts/
  acceptance/
    database/
      manifest.json
      junit.xml
      execution-summary.json
      schema-verification.json
      permission-verification.json
      concurrency-results.json
      migration-results.json
      recovery-results.json
      performance-results.json
```

Evidence artifacts shall be generated by actual test execution.

They shall not be manually populated with fabricated successful results.

## 127. Test Execution Status Registry

Each scenario shall have one of:

```text
PLANNED
SPECIFIED
IMPLEMENTED
NOT_RUN
PASSED
FAILED
BLOCKED
```

A scenario shall be marked PASSED only after successful execution and evidence collection.

## 128. Execution Evidence Requirements

Every recorded execution shall include:

- Test identifier.
- Git commit identifier.
- Database version.
- Migration version.
- Execution timestamp.
- Environment identifier.
- Expected result.
- Actual result.
- Pass or fail status.
- Execution duration.
- Relevant sanitized logs.
- Evidence artifact reference.

## 129. Coverage and Traceability

The implementation shall maintain a traceability matrix linking:

```text
Business Requirement
  -> Technical Contract
  -> Database or API Component
  -> Automated Test
  -> Execution Evidence
```

Existing scenario groups may overlap with API and security test plans.

Their totals shall not be added together and represented as unique test coverage without deduplication.

## 130. Acceptance Metrics

The following metrics shall be calculated from actual execution:

- Planned scenario count.
- Fully specified scenario count.
- Implemented scenario count.
- Executed scenario count.
- Passed scenario count.
- Failed scenario count.
- Blocked scenario count.
- Requirement coverage.
- Critical workflow coverage.
- Core code coverage.

Test execution rate and test pass rate shall be reported separately.

## 131. Mandatory Release Gates

Production acceptance shall require:

- All critical business tests passed.
- All authorization tests passed.
- All critical database integrity tests passed.
- All required concurrency tests passed.
- All required migration tests passed.
- All required recovery tests passed.
- Zero unresolved critical vulnerabilities.
- Zero unresolved exploitable high-risk vulnerabilities.
- At least 80% core code coverage.
- Verified independent deletion protection.
- Verified readable identifier non-reuse.
- Verified database privileges.

A successful short-duration load test shall not be represented as proof of 99.95% monthly availability.

## 132. Test Planning Versus Execution

The existing 360 acceptance scenarios shall remain planned until executable tests are created.

The additional REC-prefixed scenarios in this document shall be mapped to existing DBAT scenarios wherever equivalent.

Only genuinely new scenarios shall receive additional permanent acceptance identifiers.

The final unique acceptance count shall be determined after traceability reconciliation.

---

# PART K — CROSS-DOCUMENT CORRECTION REGISTER

## 133. Low-Level Design Corrections

The LLD shall be updated to reflect:

- Initial manager email-change OTP persisted at initiation.
- Affected-employee verification and controlled resend.
- Reply numbering under parent-query locking.
- Worker lease fencing.
- Minimum email retry delays plus controlled jitter.
- Verification proof consumption.
- Explicit concurrency version contract.
- Recovery acknowledgement states.
- Current authorization revalidation.

## 134. Database Design Corrections

| Document | Required correction |
|---|---|
| DB-DES-003 | Preserve reply fields without counter; apply explicit proof and retention-reference amendments |
| DB-DES-004 | Correct canonical column references and exact uniqueness contracts |
| DB-DES-005 | Correct notification and outbox naming and deduplication |
| DB-DES-006 | Preserve task query counter; replace reply counter with parent-query lock allocation |
| DB-DES-007 | Complete cleanup permissions and recovery contracts |
| DB-DES-008 | Reconcile migrations, sequence reservation and protected provisioning |
| DB-DES-009 | Retain locked MAX + 1 allocation and apply explicit schema amendments |
| DB-DES-010 | Correct acceptance expectations and require execution evidence |
| DB-DES-011 | Restore initial manager OTP; preserve no reply counter and controlled retry jitter |

DB-DES-001 and DB-DES-002 shall preserve the approved conceptual and relational architecture, subject to reconciliation of any conflicting terminology.

## 135. API Design Corrections

API-DES-001 shall be updated for:

- Manager email-change OTP timing.
- Registration verification proof consumption.
- Password recovery proof consumption.
- Invalid-verification reapplication.
- Resource version representation.
- HTTP concurrency behavior.
- Completion resubmission lifecycle.
- Task visibility.
- Employee deletion durability acknowledgement.
- Safe pending-operation status retrieval.
- Preview token binding.
- Minimum email retry delays plus controlled jitter.

The final API operation count shall be recalculated if additional status or verification endpoints are introduced.

The previous count of 88 operations shall not automatically be treated as the final reconciled count.

## 136. Security Architecture Corrections

SEC-DES-001 shall be updated for:

- Bounded persisted email retry jitter.
- Complete verification proof invalidation.
- Explicit OTP supersession behavior.
- Complete task visibility rules.
- Recovery journal security.
- Restricted cleanup permissions.
- Consistent version handling.
- Protected account existence verification.
- Security acceptance evidence.

## 137. Infrastructure Architecture Dependencies

Stage 16 shall eventually finalize:

- Recovery journal provider.
- Journal conditional writes.
- Journal encryption and retention.
- Identifier allocator fencing.
- Backup and restoration services.
- Production database permissions.
- Network isolation.
- Monitoring and alerting.
- Recovery orchestration.
- Availability validation.
- RPO and RTO verification.

Postponing Stage 16 shall not remove these requirements.

---

# PART L — IMPLEMENTATION ORDER AND FINAL ACCEPTANCE

## 138. Corrective Implementation Order

| Order | Work Item |
|---:|---|
| 1 | Establish canonical schema manifest |
| 2 | Reconcile Prisma models |
| 3 | Define exact enum mappings |
| 4 | Implement primary and foreign keys |
| 5 | Implement uniqueness and CHECK constraints |
| 6 | Implement required indexes |
| 7 | Implement immutable record protection |
| 8 | Implement deferred consistency triggers |
| 9 | Implement database roles and grants |
| 10 | Implement restricted worker functions |
| 11 | Implement restricted cleanup functions |
| 12 | Implement atomic numbering |
| 13 | Implement corrected email-change workflows |
| 14 | Implement verification proof consumption |
| 15 | Implement worker delivery state machine |
| 16 | Implement API concurrency and authorization contracts |
| 17 | Implement provider-independent recovery interfaces |
| 18 | Implement recovery journal integration after provider selection |
| 19 | Implement independent identifier reservation |
| 20 | Reconcile acceptance scenario traceability |
| 21 | Implement executable acceptance tests |
| 22 | Execute and collect evidence |
| 23 | Resolve defects |
| 24 | Verify production readiness |

## 139. Design-Level Correction Status

| Issue | Design status | Implementation status |
|---|---|---|
| Manager OTP timing | Authoritative workflow established | Pending |
| Worker SQL conflicts | Canonical execution contract established | Pending |
| Column naming conflicts | Canonical registry established | Pending |
| Reply numbering | Parent-query lock allocation retained, no stored counter | Pending |
| Recovery | Protocol and fail-closed boundaries defined in companion | Provider verification and implementation pending |
| Cleanup permissions | Restricted privilege architecture established | Exact grants and functions pending |
| Schema contracts | Dictionary and explicit amendments selected; exact implementation catalogs still required | Complete executable schema pending |
| Acceptance evidence | Evidence framework established | Tests not executed |

## 140. Design Acceptance Checklist

- [x] Eight primary issues have documented decisions and closure criteria.
- [x] Approved business scope preserved.
- [x] Manager OTP timing corrected.
- [x] Worker retry schedule reconciled.
- [x] Worker lease behavior defined.
- [x] Canonical 25-table column registry established.
- [x] Conflicting persisted reply counter removed from selected design.
- [x] Recovery failure windows identified.
- [x] Provider-independent recovery protocol proposed.
- [x] Independent identifier reservation proposed.
- [x] Restricted cleanup architecture defined.
- [x] Schema amendment contracts defined; complete executable manifest remains an implementation deliverable.
- [x] API inconsistencies identified.
- [x] Security inconsistencies identified.
- [x] Acceptance evidence requirements defined.

## 141. Implementation Acceptance Checklist

- [ ] Original source documents fully reconciled.
- [ ] Complete executable Prisma schema created.
- [ ] Complete custom SQL migrations created.
- [ ] Exact column types and nullability verified.
- [ ] Complete physical index manifest created.
- [ ] Exact database grants implemented.
- [ ] Restricted worker functions implemented.
- [ ] Restricted cleanup functions implemented.
- [ ] Corrected email-change workflow implemented.
- [ ] Reply allocation under parent-query lock implemented.
- [ ] Verification proof consumption implemented.
- [ ] Recovery journal provider selected.
- [ ] Recovery journal integration implemented.
- [ ] Independent identifier protection implemented.
- [ ] Complete acceptance cases specified.
- [ ] Automated acceptance tests implemented.
- [ ] Acceptance tests executed.
- [ ] Execution evidence collected.
- [ ] Security verification completed.
- [ ] Recovery verification completed.
- [ ] Production acceptance approved.

## 142. Final Design Decisions

| Parameter | Authoritative baseline |
|---|---|
| Manager OTP at initiation | Required |
| Manager OTP issuance | Server creates initial challenge at initiation; target verifies or requests resend |
| OTP lifetime | 5 minutes |
| Email-change lifetime | 24 hours |
| Email retry jitter | Uniform zero to 20 percent of base delay, persisted once |
| Transaction retry jitter | Allowed for approved transient failures |
| Email maximum attempts | 5 |
| Query numbering | Atomic task counter |
| Reply numbering | Parent query lock and MAX plus one, same transaction |
| Physical resource versions | INTEGER |
| Synchronization revisions | BIGINT |
| Existing business tables | 25 |
| Additional business tables | None proposed |
| Worker permissions | Restricted function-based access |
| Recovery journal | Independent durable storage |
| Identifier reservation | Independent high-water protection |
| Acceptance scenarios | 360 existing planned scenarios |
| Verified acceptance executions | 0 |
| Production readiness | Not established |

## 143. Finalization Statement

This document establishes the consolidated corrective technical design for the eight identified issues and associated cross-document inconsistencies.

The existing business architecture shall remain intact.

The corrected technical contracts shall be used when preparing the project structure, development plan and implementation.

Design reconciliation shall not be confused with completed implementation or successful acceptance testing.

The software shall not enter production until the remaining executable schema, security, recovery and verification requirements are satisfied.

## 144. Next Development Stage

STAGE 17 — PROJECT STRUCTURE AND CODEBASE ARCHITECTURE.

Stage 16 — Infrastructure and Deployment Architecture shall remain postponed.

Provider-independent development may proceed while preserving the unresolved infrastructure and recovery dependencies.

## 145. Required companion contracts

CONTRACT_COMPLETION.md defines recovery, restricted cleanup and worker boundaries. SCHEMA_CONTRACT_AMENDMENTS.md specifies proof fields, optional FK actions and protected lifecycle exceptions. ACCEPTANCE_CORRECTIONS.md records the corrected expectations and unexecuted status. CHANGELOG.md records decisions and source-preservation checks.

These companions are part of this revision. No approval checkbox establishes successful implementation, runtime acceptance or production readiness.

END OF DOCUMENT