# Master API design reconciled revision

API-DES-001 v1.1 · 08 December 2026. Derived from the complete supplied RTF. CR-001 v2.0 and TECH-REC-002 v1.1 supersede conflicting historical behavior; unrelated TECH-REC-001 v1.1 corrections apply. Implementation and tests remain pending. Plain-text source table order is preserved in this working transcription.

MASTER API DESIGN AND DOCUMENTATION
Document Information
Parameter
Details
Document ID
API-DES-001
Version
1.1
Development Stage
14
Document Status
Finalized API Design Specification
API Architecture
REST
Backend Framework
NestJS
Programming Language
TypeScript
Database
PostgreSQL 18.x
ORM
Prisma
Authentication
Server-side sessions
API Documentation
OpenAPI 3.1 and Swagger
Validation
Zod
Data Format
JSON
Application Architecture
Modular Monolith
Previous Stage
Database Design
Next Stage
Security Architecture and Design
Implementation Status
Pending

# PART A — API ARCHITECTURE AND STANDARDS
## 1. Purpose
The purpose of this document is to establish the complete API design required for the software.
The API shall provide secure and controlled communication between the frontend application, backend application, database and approved external services.
The API shall support:
Authentication and account security.
Employee registration and approval.
Employee management.
Task generation and assignment.
Task modification and reassignment.
Task execution.
Completion submission and verification.
Private queries and replies.
Dashboard and employee workload.
Notifications.
Account profile management.
Synchronization.
Background email processing.
Technical health monitoring.
All API operations shall preserve approved business rules and database invariants.
## 2. API Design Objectives
The API shall be:
Secure.
Consistent.
Predictable.
Maintainable.
Versioned.
Documented.
Testable.
Transactionally reliable.
Authorization-aware.
Scalable.
Idempotent where required.
Suitable for frontend integration.
Resistant to duplicate requests.
Resistant to concurrent business conflicts.
Compatible with the approved database architecture.
## 3. API Architectural Decisions
Area
Final Design
Communication architecture
REST
Transport protocol
HTTPS
Request format
JSON
Response format
JSON
API versioning
URL-based
Base path
/api/v1
Authentication
Secure server-side sessions
Session transport
HTTP-only cookies
Authorization
Centralized backend policies
Request validation
Zod
Database access
Prisma repositories
Transaction coordination
Centralized workflow coordinator
Pagination
Hybrid offset and cursor
Error handling
Centralized exception filter
API documentation
OpenAPI 3.1
Background email
PostgreSQL transactional outbox
Frontend synchronization
Revision-based polling
Notification retrieval
Polling
Protected response caching
No-store
Idempotency persistence
PostgreSQL
Rate limiting
PostgreSQL-backed shared counters
## 4. API Application Architecture
The API shall follow the approved modular monolith architecture.
The request processing layers shall include:
HTTP request.
Reverse proxy.
NestJS middleware.
Request identification.
Security controls.
Authentication guard.
Rate-limit enforcement.
CSRF protection where applicable.
Request validation.
Controller.
Application service or workflow coordinator.
Domain authorization policy.
Repository.
Database transaction.
Response serialization.
HTTP response.
The controller shall not contain complex business logic.
The repository shall not independently determine business authorization.
The application service shall coordinate business operations.
The workflow coordinator shall manage multi-entity transactional operations.
## 5. API Module Registry
Module
Responsibility
Auth
Authentication and session management
Registration
Registration and application review
Account Security
Password recovery and email verification
Profile
Personal profile management
Employees
Employee administration
Tasks
Task generation and lifecycle management
Completions
Completion submission and verification
Queries
Private communication
Dashboard
Authorized business statistics
Workload
Employee workload information
Notifications
Employee notification management
Synchronization
Account-scoped revision retrieval
Operations
Internal health and readiness monitoring
These modules shall not require separate independently deployed microservices.
## 6. API Base URL
Production API:
https://{application-domain}/api/v1
Staging API:
https://{staging-domain}/api/v1
Development API:
http://localhost:{port}/api/v1
Actual domains and ports shall be established during infrastructure design.
The production frontend and API shall use the approved same-origin reverse proxy architecture.
## 7. API Versioning
The initial API version shall be v1.
Example:
GET /api/v1/tasks
Breaking changes shall require a controlled versioning strategy.
Non-breaking changes may include:
Additional optional response fields.
Additional authorized endpoints.
Compatible documentation corrections.
Breaking changes may include:
Removing existing fields.
Changing field types.
Changing established endpoint behavior.
Changing required request fields.
Changing established lifecycle semantics.
API version changes shall remain documented.
## 8. URL Naming Conventions
API URLs shall use:
Lowercase characters.
Plural resource names.
Kebab-case for multiword resource names.
Resource identifiers as path parameters.
Query parameters for filtering.
Explicit action endpoints for complex business transitions.
Examples:
/tasks
/tasks/{taskId}
/tasks/{taskId}/completions
/tasks/{taskId}/queries
/employees/{employeeId}
/registration-requests
/notifications
Simple resource updates shall use PATCH.
Business transitions shall use explicit POST action endpoints where appropriate.
## 9. HTTP Method Standards
Method
Purpose
GET
Retrieve information
POST
Create resources or execute business actions
PATCH
Modify approved resource fields
DELETE
Permanently delete approved resources
PUT shall not be required initially because the approved workflows primarily use partial updates and explicit business actions.
GET requests shall not change business state.
Opening a task and transitioning its status shall therefore use an explicit POST endpoint rather than an ordinary GET request.
## 10. HTTP Status Code Standards
Status
Meaning
200
Successful retrieval or business operation
201
Resource successfully created
202
Accepted for asynchronous processing
204
Successful operation without response body
302
Authentication-related browser redirect
400
Malformed request
401
Authentication required or invalid session
403
Authenticated but operation prohibited
404
Resource unavailable or not visible
409
Business state or concurrency conflict
413
Request body exceeds permitted size
415
Unsupported content type
422
Request validation failure
429
Rate limit exceeded
500
Unexpected internal error
503
Temporary service unavailability
A 202 response shall not imply successful completion of an asynchronous external operation.
## 11. Request Header Standards
Header
Requirement
Content-Type
application/json for JSON request bodies
Accept
application/json
Cookie
Authenticated session cookie where required
X-CSRF-Token
Required for applicable state-changing requests
Idempotency-Key
Required for designated business operations
X-Request-ID
Optional client correlation identifier
The server shall generate a trusted request identifier when an acceptable identifier is not supplied.
Client-supplied request identifiers shall be validated and shall not be trusted as authorization information.
## 12. Response Header Standards
Protected API responses shall include applicable headers:
Content-Type: application/json
Cache-Control: no-store
X-Request-ID: {requestId}
X-Content-Type-Options: nosniff
Rate-limited responses shall include Retry-After where appropriate.
Authentication responses shall include applicable secure cookie instructions.
A 204 response shall not contain a JSON response body.
## 13. JSON Naming Standards
API JSON fields shall use camelCase.
Physical PostgreSQL column names shall remain snake_case.
Example mapping:
Database Field
API Field
full_name
fullName
task_date
taskDate
entity_name
entityName
current_assigner_id
currentAssignerId
current_assignee_id
currentAssigneeId
created_at
createdAt
updated_at
updatedAt
last_modified_at
lastModifiedAt
Prisma mappings shall preserve the approved physical database names.
## 14. Identifier Standards
Internal resource identifiers shall use UUID strings.
Readable business identifiers shall use approved formatted strings.
Example:
{
  "id": "019c1234-5678-7000-8000-123456789abc",
  "taskId": "TASK-000125"
}
The internal id shall be used in API resource paths.
The readable taskId shall be used for display and approved search operations.
Registration requests shall similarly expose:
id: Internal UUID.
requestId: Readable registration identifier.
Readable identifiers shall not be treated as security credentials.
## 15. BIGINT Serialization
BIGINT values exposed through JSON shall be serialized as decimal strings.
Example:
{
  "version": "12",
  "revision": "10582"
}
The frontend shall not convert these values into JavaScript numbers where precision could be lost.
## 16. Date and Timestamp Standards
Calendar dates shall use:
YYYY-MM-DD
Example:
{
  "taskDate": "2026-12-08"
}
Event timestamps shall use UTC ISO 8601 representation.
Example:
{
  "createdAt": "2026-12-08T05:30:00.000Z"
}
The frontend shall display timestamps using Asia/Kolkata.
The Task Date shall not be converted into a timestamp or interpreted as a deadline.
## 17. Enumeration Standards
Employee Roles
ADMIN
HEAD
HOD
MEMBER
Account Statuses
PENDING
REJECTED
ACTIVE
Registration Statuses
PENDING
APPROVED
REJECTED
Task Statuses
ASSIGNED
IN_PROGRESS
UNDER_REVIEW
REOPENED
COMPLETED
Task Priorities
NORMAL
URGENT
Completion Submission Statuses
PENDING
ACCEPTED
REJECTED
SUPERSEDED
Private Query Statuses
OPEN
RESOLVED
The API shall not introduce undocumented enumeration values.
## 18. Standard Success Response
Successful JSON responses shall use a consistent envelope.
{
  "success": true,
  "data": {
    "id": "resource-uuid"
  },
  "meta": {
    "requestId": "correlation-uuid"
  }
}
The data field may contain:
Single resource.
Resource collection.
Business operation result.
Authorized aggregate information.
The meta field may contain pagination or operation-specific metadata.
## 19. Standard Error Response
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Please correct the highlighted fields.",
    "details": [
      {
        "field": "title",
        "code": "REQUIRED",
        "message": "Title is required."
      }
    ]
  },
  "meta": {
    "requestId": "correlation-uuid"
  }
}
Error details shall be included only where safe and useful.
Raw database errors, stack traces and sensitive information shall never be returned to ordinary API consumers.

# PART B — AUTHENTICATION AND AUTHORIZATION
## 20. Authentication Architecture
The software shall use backend-managed server-side sessions.
Supported authentication methods:
Local email and password.
Google OAuth 2.0 and OpenID Connect.
The software shall not issue application JWT access and refresh tokens.
Google identity tokens may be processed internally during Google authentication.
The backend shall create the authenticated application session after successful identity verification.
## 21. Session Cookie Standards
The production session cookie shall use:
Attribute
Recommended Configuration
HttpOnly
true
Secure
true
SameSite
Lax
Path
/
Domain
Host-only
Cookie prefix
__Host-
The cookie shall contain an opaque session token.
The database shall store its protected representation rather than the raw reusable token.
Session lifetime and inactivity limits shall follow the final security architecture.
## 22. Session Scopes
Scope
Purpose
RESTRICTED_APPLICANT
Pending and rejected applicants
EMPLOYEE
Approved active employees
Restricted applicants shall not access employee modules.
The API shall verify both account status and session scope.
Registration approval shall revoke restricted sessions and require fresh authentication.
## 23. Authentication Guards
The backend shall implement reusable authentication and authorization controls.
Recommended guard responsibilities:
Session authentication.
Active employee verification.
Restricted applicant verification.
Role eligibility.
Recent reauthentication.
CSRF protection.
Operation-specific authorization.
Resource-level authorization shall additionally be enforced through domain policies.
## 24. Authorization Principles
Authorization shall be based on:
Authenticated identity.
Current account status.
Current role.
Session scope.
Current task visibility.
Current assigner identity.
Current assignee identity.
Assignment relationship.
Resource lifecycle state.
Operation-specific business rules.
Role membership alone shall not authorize every operation.
Admin monitoring access shall not automatically grant task modification authority.
## 25. Resource Visibility and Error Protection
The API shall distinguish between:
Unauthenticated request.
Visible resource with prohibited action.
Resource that is not visible.
Resource that does not exist.
A non-visible protected resource shall normally return 404.
The API shall not disclose whether a hidden private query, task or historical record exists.

# PART C — COMPLETE API ENDPOINT REGISTRY
## 26. Endpoint Registry Conventions
The following endpoint paths are relative to:
/api/v1
Access abbreviations:
Abbreviation
Meaning
Public
No employee session required
Applicant
Restricted applicant session
All
All active employee roles
A
Admin
H
Head
D
HOD
M
Member
Owner
Authenticated resource owner
CA
Current assigner
CE
Current assigned employee
Participant
Authorized original relationship participant
The role column establishes initial eligibility only.
Every resource operation shall additionally satisfy its business authorization policy.
## 27. Authentication Endpoints
ID
Method
Endpoint
Access
AUTH-01
GET
/auth/csrf
Public
AUTH-02
POST
/auth/login
Public
AUTH-03
GET
/auth/google
Public
AUTH-04
GET
/auth/google/callback
OAuth flow
AUTH-05
GET
/auth/session
Authenticated
AUTH-06
POST
/auth/logout
Authenticated
AUTH-07
POST
/auth/reauthenticate
Authenticated
AUTH-08
GET
/auth/google/reauthenticate
Authenticated
The Google callback shall distinguish approved login, registration and reauthentication flows through securely bound OAuth state.
## 28. Registration Endpoints
ID
Method
Endpoint
Access
REG-01
POST
/registration/email/otp
Public
REG-02
POST
/registration/email/verify
Public
REG-03
POST
/registration
Public
REG-04
POST
/registration/google/complete
Verified Google flow
REG-05
GET
/registration/me
Applicant
REG-06
POST
/registration/reapply
Rejected applicant
REG-07
GET
/registration-requests
A, H
REG-08
GET
/registration-requests/{requestId}
A, H
REG-09
GET
/registration-requests/{requestId}/history
A, H
REG-10
POST
/registration-requests/{requestId}/approve
A, H
REG-11
POST
/registration-requests/{requestId}/reject
A, H
## 29. Password Recovery Endpoints
ID
Method
Endpoint
Access
REC-01
POST
/auth/password-recovery/otp
Public
REC-02
POST
/auth/password-recovery/verify
Public
REC-03
POST
/auth/password-recovery/reset
Verified recovery flow
## 30. Profile and Account Security Endpoints
ID
Method
Endpoint
Access
PRO-01
GET
/profile
All
PRO-02
PATCH
/profile/name
A, H
PRO-03
POST
/profile/password/change
Local credential owner
PRO-04
POST
/profile/email-change
A, H
PRO-05
GET
/profile/email-change
All
PRO-06
POST
/profile/email-change/{changeId}/otp
Affected employee
PRO-07
POST
/profile/email-change/{changeId}/verify
Affected employee
## 31. Employee Management Endpoints
ID
Method
Endpoint
Access
EMP-01
GET
/employees
A, H
EMP-02
GET
/employees/{employeeId}
A, H
EMP-03
PATCH
/employees/{employeeId}/name
A, H
EMP-04
POST
/employees/{employeeId}/email-change
A, H
EMP-05
GET
/employees/{employeeId}/role-change-preview
A, H
EMP-06
POST
/employees/{employeeId}/role-change
A, H
EMP-07
GET
/employees/{employeeId}/deletion-preview
A, H
EMP-08
GET
/employees/{employeeId}/deletion-candidates
A, H
EMP-09
POST
/employees/{employeeId}/delete
A, H
The employee deletion endpoint shall use POST because it executes a complex permanent deletion workflow with a structured transfer plan.
It shall not represent soft deletion.
## 32. Task Management Endpoints
ID
Method
Endpoint
Access
TASK-01
POST
/tasks
A, H, D
TASK-02
GET
/tasks
All
TASK-03
GET
/tasks/my
H, D, M
TASK-04
GET
/tasks/{taskId}
Authorized viewer
TASK-05
GET
/tasks/assignment-candidates
A, H, D
TASK-06
PATCH
/tasks/{taskId}
CA
TASK-07
POST
/tasks/{taskId}/open
CE
TASK-08
GET
/tasks/{taskId}/reassignment-candidates
CA
TASK-09
POST
/tasks/{taskId}/reassign
CA
TASK-10
GET
/tasks/{taskId}/recovery-candidates
CA
TASK-11
POST
/tasks/{taskId}/recover
CA
TASK-12
DELETE
/tasks/{taskId}
CA
Static paths such as /tasks/my and /tasks/assignment-candidates shall be registered safely to avoid conflicts with dynamic UUID routes.
## 33. Completion Verification Endpoints
ID
Method
Endpoint
Access
COMP-01
POST
/tasks/{taskId}/completions
CE
COMP-02
GET
/tasks/{taskId}/completions
Authorized viewer
COMP-03
GET
/tasks/{taskId}/completions/{submissionId}
Authorized viewer
COMP-04
POST
/tasks/{taskId}/completions/{submissionId}/accept
CA
COMP-05
POST
/tasks/{taskId}/completions/{submissionId}/reject
CA
## 34. Private Query Endpoints
ID
Method
Endpoint
Access
QUERY-01
POST
/tasks/{taskId}/queries
CE
QUERY-02
GET
/tasks/{taskId}/queries
Participant
QUERY-03
GET
/tasks/{taskId}/queries/{queryId}
Participant
QUERY-04
GET
/tasks/{taskId}/queries/{queryId}/replies
Participant
QUERY-05
POST
/tasks/{taskId}/queries/{queryId}/replies
Participant
QUERY-06
POST
/tasks/{taskId}/queries/{queryId}/resolve
Participant
QUERY-07
POST
/tasks/{taskId}/queries/{queryId}/reopen
Participant
## 35. Dashboard and Workload Endpoints
ID
Method
Endpoint
Access
DASH-01
GET
/dashboard/overview
All
DASH-02
GET
/dashboard/action-required
All
DASH-03
GET
/dashboard/distributions
All
DASH-04
GET
/dashboard/trends
All
DASH-05
GET
/dashboard/my-work
All
DASH-06
GET
/dashboard/task-age
All
DASH-07
GET
/dashboard/completions
All
DASH-08
GET
/dashboard/private-queries
All
DASH-09
GET
/dashboard/registrations
A, H
DASH-10
GET
/dashboard/employees
A, H
DASH-11
GET
/dashboard/recent-tasks
All
DASH-12
GET
/dashboard/recent-activities
All
DASH-13
GET
/dashboard/entities
All
WORK-01
GET
/workload
All
WORK-02
GET
/workload/{employeeId}
Authorized viewer
## 36. Notification Endpoints
ID
Method
Endpoint
Access
NOT-01
GET
/notifications
Owner
NOT-02
GET
/notifications/summary
Owner
NOT-03
GET
/notifications/recent
Owner
NOT-04
POST
/notifications/{notificationId}/read
Owner
NOT-05
POST
/notifications/read-all
Owner
NOT-06
DELETE
/notifications/{notificationId}
Owner
NOT-07
POST
/notifications/clear
Owner
NOT-08
GET
/notifications/{notificationId}/destination
Owner
## 37. Synchronization Endpoint
ID
Method
Endpoint
Access
SYNC-01
GET
/synchronization
All
## 38. Operational Endpoints
ID
Method
Endpoint
Access
OPS-01
GET
/health/live
Infrastructure
OPS-02
GET
/health/ready
Infrastructure
OPS-03
GET
/operations/{operationId}
Original actor with current authorization
Health endpoints shall not expose business information, database credentials or detailed infrastructure configuration. OPS-03 is an authenticated operation-status endpoint, not a public health endpoint. It returns only the original actor’s safe operation status/result according to TECH-REC-001 v1.1.
## 39. Endpoint Count Summary
Module
Endpoints
Authentication
8
Registration
11
Password recovery
3
Profile and account security
7
Employee management
9
Task management
12
Completion verification
5
Private queries
7
Dashboard
13
Workload
2
Notifications
8
Synchronization
1
Operations
3
Total
89
The registry contains 89 proposed HTTP operations.
These operations do not represent 89 separate frontend pages or 89 database tables.

# PART D — AUTHENTICATION API CONTRACTS
## 40. CSRF Token Retrieval
Endpoint:
GET /auth/csrf
Purpose:
Provide a CSRF token bound to an appropriate pre-authentication or authenticated context.
Response:
{
  "success": true,
  "data": {
    "csrfToken": "protected-csrf-token"
  }
}
The token shall not be treated as an authentication credential.
## 41. Local Login
Endpoint:
POST /auth/login
Request:
{
  "email": "employee@example.com",
  "password": "user-supplied-password"
}
Validation:
Valid email format.
Required password.
Existing eligible local credentials.
Applicable rate-limit checks.
Successful response:
{
  "success": true,
  "data": {
    "account": {
      "id": "account-uuid",
      "fullName": "Employee Name",
      "role": "MEMBER",
      "status": "ACTIVE"
    },
    "sessionScope": "EMPLOYEE"
  }
}
The server shall establish the session through the secure cookie.
Pending and rejected applicants shall receive the restricted session scope.
Invalid credentials shall produce a generic authentication error.
The response shall not disclose whether a supplied email address exists.
## 42. Google Authentication
Endpoints:
GET /auth/google
GET /auth/google/callback
The initiation endpoint may accept an approved intent:
LOGIN.
REGISTRATION.
The backend shall:
Generate protected OAuth state.
Establish nonce and PKCE protections where applicable.
Redirect to Google.
Validate the callback.
Validate the provider identity.
Validate issuer, audience, signature, expiration and nonce.
Identify the account through issuer and subject.
Apply the approved account lifecycle policy.
Establish an eligible application session or registration continuation.
Redirect to an approved frontend destination.
Google email equality alone shall not automatically link existing accounts.
Provider access tokens shall not be returned to the frontend.
## 43. Session Retrieval
Endpoint:
GET /auth/session
Response:
{
  "success": true,
  "data": {
    "account": {
      "id": "account-uuid",
      "fullName": "Employee Name",
      "email": "employee@example.com",
      "role": "MEMBER",
      "status": "ACTIVE"
    },
    "sessionScope": "EMPLOYEE",
    "authenticationMethod": "LOCAL",
    "expiresAt": "2026-12-08T12:00:00.000Z"
  }
}
The response shall reflect current account status and role.
## 44. Logout
Endpoint:
POST /auth/logout
Behavior:
Revoke the current authenticated session.
Clear the session cookie.
Return 204.
Permit safe repeated logout behavior.
Logout shall not create an in-app notification.
## 45. Recent Reauthentication
Endpoint:
POST /auth/reauthenticate
Local authentication request:
{
  "password": "current-password"
}
Successful response:
{
  "success": true,
  "data": {
    "reauthenticatedAt": "2026-12-08T05:30:00.000Z"
  }
}
Google-authenticated employees shall use the Google reauthentication flow where required.
Recent reauthentication shall be recorded against the applicable authenticated session.

# PART E — REGISTRATION API DESIGN
## 46. Registration OTP Request
Endpoint:
POST /registration/email/otp
Request:
{
  "email": "applicant@example.com"
}
The API shall:
Normalize and validate the email.
Apply applicable technical rate limits.
Establish a secure operation scope.
Create an eligible OTP challenge.
Persist the required email outbox event.
Return a non-enumerating response.
The response shall not reveal whether the address belongs to an existing account.
## 47. Registration OTP Verification
Endpoint:
POST /registration/email/verify
Request:
{
  "otp": "123456"
}
The challenge shall be identified through the securely bound operation context.
The API shall validate:
Challenge purpose.
Operation scope.
Destination.
Expiration.
Current challenge status.
Remaining verification attempts.
OTP digest.
Successful verification shall establish a short-lived protected registration verification proof.
The proof shall be bound to the verified email and registration operation.
Its exact persistence mechanism shall be finalized during security design without silently introducing a new application table.
## 48. Local Registration
Endpoint:
POST /registration
Request:
{
  "fullName": "Applicant Name",
  "email": "applicant@example.com",
  "password": "a-long-secure-passphrase",
  "requestedRole": "MEMBER"
}
Required conditions:
Verified email.
Valid registration proof.
Eligible requested role.
Unique normalized live email.
Valid password policy.
Valid operation context.
Successful transaction:
Create permanent identity.
Create Pending live account.
Persist password credentials.
Create registration request.
Allocate readable Request ID.
Create required reviewer notifications.
Update required revisions.
Persist idempotency result.
Commit.
Response:
{
  "success": true,
  "data": {
    "registration": {
      "id": "registration-uuid",
      "requestId": "REQ-000001",
      "status": "PENDING",
      "requestedRole": "MEMBER"
    }
  }
}
HTTP status: 201.
## 49. Google Registration Completion
Endpoint:
POST /registration/google/complete
Request:
{
  "fullName": "Applicant Name",
  "requestedRole": "HOD"
}
The verified Google registration context shall supply the provider identity and verified email.
A local password shall not be mandatory.
The operation shall create the approved Pending account and registration request.
## 50. Applicant Registration Status
Endpoint:
GET /registration/me
Response:
{
  "success": true,
  "data": {
    "requestId": "REQ-000001",
    "fullName": "Applicant Name",
    "email": "applicant@example.com",
    "requestedRole": "MEMBER",
    "status": "REJECTED",
    "rejectionReason": "Optional rejection reason",
    "createdAt": "2026-12-08T05:30:00.000Z",
    "canReapply": true
  }
}
The applicant shall receive only their latest registration attempt.
Previous registration attempts shall remain accessible only through approved reviewer interfaces.
## 51. Registration Reapplication
Endpoint:
POST /registration/reapply
Request:
{
  "fullName": "Updated Applicant Name",
  "requestedRole": "HOD"
}
Rules:
Applicant must be Rejected.
Existing account identity shall be preserved.
Existing verified email shall remain read-only.
Existing valid verification may be reused.
New verification shall be required if previous verification is no longer valid.
Previous rejected requests shall remain immutable.
New request shall receive a new UUID and readable Request ID.
Pending or approved applicants cannot reapply.
## 52. Registration Request Listing
Endpoint:
GET /registration-requests
Supported filters:
status
requestedRole
search
createdFrom
createdTo
reviewedFrom
reviewedTo
page
pageSize
sort
Only Admin and Head may access the Request Log.
The collection shall include all authorized registration attempts.
## 53. Registration Request Details
Endpoint:
GET /registration-requests/{requestId}
Response fields:
Internal request identifier.
Readable Request ID.
Applicant identity.
Full Name snapshot.
Email snapshot.
Requested Role.
Current request status.
Creation timestamp.
Reviewer information where applicable.
Review timestamp.
Optional rejection reason.
Version.
Available actions.
## 54. Registration History
Endpoint:
GET /registration-requests/{requestId}/history
The API shall identify previous attempts using the permanent applicant identity.
Historical matching shall not depend solely on email address.
## 55. Registration Approval
Endpoint:
POST /registration-requests/{requestId}/approve
Request:
{
  "expectedVersion": "1"
}
Transaction:
Lock applicant account and registration request.
Revalidate reviewer authorization.
Verify Pending state.
Activate existing account.
Apply approved requested role.
Mark registration Approved.
Record reviewer and review timestamp.
Revoke restricted sessions.
Persist approval email event.
Update required revisions.
Persist idempotency result.
Commit.
The first valid committed review decision shall remain authoritative.
## 56. Registration Rejection
Endpoint:
POST /registration-requests/{requestId}/reject
Request:
{
  "expectedVersion": "1",
  "reason": "Optional rejection reason"
}
The rejection reason may be omitted.
Maximum reason length: 2,000 characters.
The rejection email shall communicate the decision without including the private rejection reason.
The reason shall remain available through the authorized applicant interface.

# PART F — PASSWORD RECOVERY AND PROFILE APIs
## 57. Password Recovery OTP
Endpoint:
POST /auth/password-recovery/otp
Request:
{
  "email": "employee@example.com"
}
The response shall remain generic regardless of account existence.
Only eligible local credential accounts shall proceed through the applicable recovery workflow.
## 58. Password Recovery Verification
Endpoint:
POST /auth/password-recovery/verify
Request:
{
  "otp": "123456"
}
Successful verification shall establish a protected, short-lived, purpose-bound recovery proof.
Failed verification attempts shall remain durably recorded.
## 59. Password Reset
Endpoint:
POST /auth/password-recovery/reset
Request:
{
  "newPassword": "new-long-secure-passphrase"
}
The operation shall require a valid recovery proof.
Successful reset shall:
Update password credentials.
Consume the recovery authorization.
Revoke existing sessions.
Persist required notifications and email events.
Update applicable revisions.
Commit atomically.
Restricted applicants shall receive applicable email notification only.
## 60. Personal Profile Retrieval
Endpoint:
GET /profile
Response:
{
  "success": true,
  "data": {
    "id": "account-uuid",
    "fullName": "Employee Name",
    "email": "employee@example.com",
    "role": "MEMBER",
    "status": "ACTIVE",
    "authenticationMethods": ["LOCAL"],
    "activatedAt": "2026-12-08T05:30:00.000Z",
    "version": "3",
    "availableActions": {
      "editName": false,
      "changeEmail": false,
      "changePassword": true
    }
  }
}
Available actions shall be calculated by the backend.
## 61. Own Name Modification
Endpoint:
PATCH /profile/name
Access: Admin and Head.
Request:
{
  "fullName": "Updated Name",
  "expectedVersion": "3"
}
Rules:
Minimum length: 1 character.
Maximum length: 100 characters.
Trim approved surrounding whitespace.
Reject prohibited control characters.
Permit legitimate Unicode names.
Duplicate names are permitted.
No-change requests shall not create revisions or notifications.
## 62. Own Password Change
Original app, all active employee roles with a local password. Authenticated and CSRF-protected POST operations under /api/v1/profile/password follow this order.

1. /otp accepts an empty object. Send to the signed-in account email only. Return challengeId and expiresAt.
2. /verify accepts challengeId and six-digit otp. Return proofExpiresAt after verification.
3. /change accepts challengeId, newPassword and confirmNewPassword. Enforce matching passwords, existing password policy and single-use proof consumption in the change transaction. Return changed=true and revoke all sessions.

The isolated demo retains the prior /change contract with currentPassword, newPassword and recent reauthentication. Google-only accounts remain excluded.
## 63. Own Email Change Initiation
Endpoint:
POST /profile/email-change
Access: Admin and Head.
Request:
{
  "newEmail": "new-address@example.com",
  "expectedVersion": "3"
}
Recent reauthentication shall be required.
The existing email shall remain authoritative until verification succeeds.
The API creates the initial OTP challenge and encrypted outbox within the authorized self-initiation transaction, as required by TECH-REC-001 v1.1.
## 64. Pending Email Change Retrieval
Endpoint:
GET /profile/email-change
Response:
{
  "success": true,
  "data": {
    "id": "email-change-uuid",
    "proposedEmail": "new-address@example.com",
    "status": "PENDING",
    "expiresAt": "2026-12-09T05:30:00.000Z",
    "canRequestOtp": true
  }
}
When no effective pending request exists, data may be null.
## 65. Email Change OTP Request
Endpoint:
POST /profile/email-change/{changeId}/otp
Only the affected employee may request the OTP.
Rules:
Pending request must remain valid.
Proposed email cannot be changed through this endpoint.
Initiator authority must remain valid.
Previous OTP challenge shall be superseded when required.
Resend cooldown shall be enforced.
Email change request lifetime shall not be extended.
## 66. Email Change Verification
Endpoint:
POST /profile/email-change/{changeId}/verify
Request:
{
  "otp": "123456"
}
Successful verification shall atomically:
Validate the email change request.
Validate and consume the OTP.
Recheck account eligibility.
Recheck initiating employee authority.
Recheck normalized email uniqueness.
Update the live account email.
Mark the email change request Completed.
Revoke affected employee sessions.
Persist required notifications.
Persist security alerts for previous and new email addresses.
Update applicable revisions.
Commit.
The affected employee shall authenticate again using the applicable authentication method.

# PART G — EMPLOYEE MANAGEMENT API DESIGN
## 67. Employee Listing
Endpoint:
GET /employees
Supported filters:
search
role
page
pageSize
sort
Access: Admin and Head.
The response shall include only approved employee information.
Pending and rejected applicants shall not appear as active employees.
## 68. Employee Details
Endpoint:
GET /employees/{employeeId}
Response fields:
Employee identity.
Full Name.
Email.
Role.
Activation timestamp.
Approved workload information.
Version.
Available management actions.
Head shall not receive unauthorized individual HOD task information.
## 69. Employee Name Modification
Endpoint:
PATCH /employees/{employeeId}/name
Request:
{
  "fullName": "Updated Employee Name",
  "expectedVersion": "4"
}
Rules:
Admin and Head may manage eligible HOD and Member accounts.
Protected Admin and Head accounts cannot be modified through this endpoint.
Historical registration and deletion snapshots shall remain unchanged.
No-change requests shall not generate side effects.
## 70. Manager-Initiated Email Change
POST /employees/{employeeId}/email-change. Preserve request fields newEmail and expectedVersion, manager eligibility and recent reauthentication. Initiation atomically persists pending request, initial OTP challenge, encrypted OTP outbox, notification/receipt, revisions and idempotency result. The affected employee alone verifies or requests controlled resend. Follow TECH-REC-001 v1.1; no target-requested initial issuance step.

## 71. Role Change Preview
Endpoint:
GET /employees/{employeeId}/role-change-preview
Query parameter:
targetRole=MEMBER
Response:
{
  "success": true,
  "data": {
    "currentRole": "HOD",
    "targetRole": "MEMBER",
    "canChange": false,
    "unfinishedPersonallyAssignedCount": 2,
    "assignerTransferCount": 5,
    "employeeVersion": "4",
    "previewToken": "protected-preview-token"
  }
}
The preview shall not modify data.
The preview token shall bind the relevant operation and state without granting independent authorization.
Restricted HOD information shall remain limited to approved aggregate values.
## 72. Employee Role Change
Endpoint:
POST /employees/{employeeId}/role-change
Request:
{
  "targetRole": "MEMBER",
  "expectedVersion": "4",
  "previewToken": "protected-preview-token"
}
Permitted role transitions:
HOD to Member.
Member to HOD.
The operation shall be prohibited if the employee has unfinished personally assigned tasks.
When required, unfinished tasks managed by the demoted HOD shall transfer to Head.
The API shall revalidate all conditions inside the transaction.
## 73. Employee Deletion Preview
Endpoint:
GET /employees/{employeeId}/deletion-preview
Response:
{
  "success": true,
  "data": {
    "employeeId": "employee-uuid",
    "employeeRole": "HOD",
    "unfinishedPersonallyAssignedCount": 5,
    "assignerTransferCount": 3,
    "allowedDeletionModes": [
      "WITH_TRANSFER",
      "WITHOUT_TRANSFER"
    ],
    "employeeVersion": "4",
    "previewToken": "protected-preview-token"
  }
}
The response shall be role-aware.
Head deleting an HOD shall receive only the approved aggregate information and permitted deletion mode.
Unauthorized task details shall not be exposed.
## 74. Employee Deletion Candidates
Endpoint:
GET /employees/{employeeId}/deletion-candidates
Applicable query parameters:
taskId
search
page
pageSize
The API shall return eligible replacement employees for the applicable task and deletion workflow.
Candidate eligibility shall account for:
Acting employee role.
Deleted employee role.
Final current assigner.
Replacement employee role.
Replacement employee active status.
Self-assignment restrictions.
Approved deletion transfer rules.
## 75. Employee Deletion
Endpoint:
POST /employees/{employeeId}/delete
Request:
{
  "mode": "WITH_TRANSFER",
  "expectedVersion": "4",
  "previewToken": "protected-preview-token",
  "transfers": [
    {
      "taskId": "task-uuid-1",
      "replacementEmployeeId": "employee-uuid-2"
    },
    {
      "taskId": "task-uuid-3",
      "replacementEmployeeId": "employee-uuid-4"
    }
  ]
}
Deletion without transfer:
{
  "mode": "WITHOUT_TRANSFER",
  "expectedVersion": "4",
  "previewToken": "protected-preview-token"
}
The API shall reject unauthorized or stale transfer plans.
The local business transaction shall:
Lock affected accounts.
Revalidate deletion authority.
Lock affected tasks.
Revalidate transfer candidates.
Transfer eligible selected tasks.
Unassign applicable remaining tasks.
Transfer unfinished assigner responsibilities to Head.
Preserve or supersede completion submissions as required.
Close affected assignment relationships.
Create applicable replacement relationships.
Preserve historical identity references.
Revoke and remove live authentication dependencies.
Remove the live account.
Create deletion accountability records.
Create local reconciliation records.
Create required notifications.
Update synchronization revisions.
Persist idempotency result.
Commit.
The success acknowledgement shall follow the independently durable deletion policy established during infrastructure and recovery design.
The API shall not claim disaster-recovery-safe deletion before that policy is implemented.

# PART H — TASK MANAGEMENT API DESIGN
## 76. Task Resource Schema
A task response may contain:
{
  "id": "task-uuid",
  "taskId": "TASK-000125",
  "title": "Client Site Visit",
  "entityName": "ABC INDUSTRIES",
  "taskDate": "2026-12-08",
  "description": "Visit the client and complete the assigned inspection.",
  "priority": "NORMAL",
  "status": "ASSIGNED",
  "currentAssigner": {
    "id": "assigner-uuid",
    "fullName": "Assigning Employee"
  },
  "currentAssignee": {
    "id": "assignee-uuid",
    "fullName": "Assigned Employee"
  },
  "isUnassigned": false,
  "createdAt": "2026-12-08T05:30:00.000Z",
  "assignedAt": "2026-12-08T05:30:00.000Z",
  "lastModifiedAt": "2026-12-08T05:30:00.000Z",
  "completedAt": null,
  "version": "1",
  "availableActions": {
    "edit": true,
    "reassign": true,
    "delete": true,
    "open": false,
    "recover": false,
    "submitCompletion": false,
    "verifyCompletion": false,
    "createQuery": false
  }
}
This is an illustrative current-assigner response.
Actual fields and available actions shall depend on the authenticated viewer.
Original creator remains internal in ordinary active-task projections; authorized completed-task details expose the required historical creator under CR-001.
## 77. Task Generation
Endpoint:
POST /tasks
Access: Admin, Head and HOD.
Request:
{
  "title": "Client Site Visit",
  "entityName": "ABC Industries",
  "taskDate": "2026-12-08",
  "description": "Visit the client and complete the assigned inspection.",
  "assigneeId": "employee-uuid",
  "priority": "NORMAL"
}
Validation:
Field
Requirement
title
Required, 1–200 characters
entityName
Required, 1–150 characters
taskDate
Valid calendar date
description
Required, 1–5,000 characters
assigneeId
Valid eligible active employee
priority
NORMAL or URGENT; defaults to NORMAL when omitted
Entity Name normalization:
Trim surrounding whitespace.
Collapse approved repeated internal whitespace.
Convert to uppercase.
Task generation shall create:
Task UUID.
Readable Task ID.
Original creator.
Current assigner.
Current assignee.
Initial assignment relationship.
Assigned status.
Initial version.
Initial query counter.
Required notification.
Required synchronization revisions.
Response status: 201.
## 78. Task Log Retrieval
GET /tasks. Existing active filters remain: search, status, priority, ownership, assignerId, assigneeId, entityName, dateType, dateFrom, dateTo, assignmentState, page, pageSize, sort. Add view=active (default) or completed. Active ownership retains ALL/MANAGED_BY_ME/ASSIGNED_TO_ME and active date/status semantics. Completed view uses search/entityName/historicalAssignerId/completedEmployeeId/taskDateFrom/taskDateTo/completedFrom/completedTo/priority/limit/cursor from HISTORICAL_TASK_CONTRACTS.md. Reject incompatible filter modes with 422 VALIDATION_FAILED. Active view excludes COMPLETED; completed view applies the exact historical predicate. Completed collection uses the standard success envelope: data is the item array, meta.pagination contains limit, nextCursor and hasMore, and meta.requestId is retained. No historical total is required.

## 79. My Tasks Retrieval
Endpoint:
GET /tasks/my
Access: Head, HOD and Member.
The response shall contain tasks personally assigned to the authenticated employee.
Admin shall not access the My Tasks endpoint.
Ordinary retrieval shall not automatically transition task status.
## 80. Task Details
GET /tasks/{taskId}; taskId path parameter is the internal UUID. Apply active authorization or the CR-001 completed predicate as applicable. Employee deletion does not independently hide completed tasks. Return allowed actions and event-specific historical fields; separately authorize queries. Ordinary GET never changes status. Authorized completed details may expose originalCreator under CR-001; active ordinary projections retain prior field restrictions.

## 81. Assignment Candidates
Endpoint:
GET /tasks/assignment-candidates
Supported filters:
search
role
page
pageSize
Assignment hierarchy:
Assigning Role
Candidates
Admin
Active Head, HOD and Member
Head
Active Member
HOD
Active Member
Member
None
Self-assignment shall be prohibited.
The returned candidate list shall not guarantee eligibility at a later transaction time.
## 82. Task Modification
Endpoint:
PATCH /tasks/{taskId}
Request:
{
  "title": "Updated Client Visit",
  "entityName": "ABC INDUSTRIES",
  "taskDate": "2026-12-09",
  "description": "Updated inspection instructions.",
  "priority": "URGENT",
  "expectedVersion": "3"
}
Only the current assigner may modify an eligible task.
Editable fields:
Title.
Entity Name.
Date.
Description.
Priority.
Eligible statuses:
ASSIGNED.
IN_PROGRESS.
REOPENED.
Assignee changes shall use the reassignment or recovery endpoint.
Under Review and Completed tasks shall not be editable.
No-change requests shall not update modification timestamps or generate notifications.
## 83. Deliberate Task Opening
POST /tasks/{taskId}/open with expectedVersion. Only current assignee may open eligible active tasks. ASSIGNED/REOPENED becomes IN_PROGRESS; IN_PROGRESS and UNDER_REVIEW remain unchanged under existing rules. A visible COMPLETED task rejects business actions with TASK_COMPLETED_IMMUTABLE rather than permitting a lifecycle change. Ordinary GET and notification navigation never open tasks.

## 84. Reassignment Candidates
Endpoint:
GET /tasks/{taskId}/reassignment-candidates
The API shall:
Verify current assigner authority.
Verify eligible task status.
Exclude the existing assigned employee.
Exclude inactive employees.
Apply current assigner assignment hierarchy.
## 85. Task Reassignment
Endpoint:
POST /tasks/{taskId}/reassign
Request:
{
  "replacementEmployeeId": "replacement-employee-uuid",
  "expectedVersion": "4"
}
The operation shall:
Preserve task identity.
Preserve original creator.
Preserve current assigner.
Preserve approved task fields.
Close the previous assignment relationship.
Create the replacement relationship.
Update current assignee.
Reset task status to Assigned.
Preserve historical private queries.
Create reassignment history.
Create required notifications.
Update revisions.
Reassignment to the same employee shall be rejected.
## 86. Unassigned Task Recovery Candidates
Endpoint:
GET /tasks/{taskId}/recovery-candidates
The task must:
Have no current assignee.
Be in Assigned, In Progress or Reopened.
Be managed by the authenticated current assigner.
Under Review tasks shall not be directly recoverable.
## 87. Unassigned Task Recovery
Endpoint:
POST /tasks/{taskId}/recover
Request:
{
  "assigneeId": "eligible-employee-uuid",
  "expectedVersion": "5"
}
Successful recovery shall:
Preserve task identity.
Preserve original creator.
Preserve current assigner.
Establish new assignment relationship.
Assign the eligible employee.
Reset status to Assigned.
Preserve historical communication.
Create required notification.
Update revisions.
Ordinary recovery shall not create an ordinary reassignment history record.
## 88. Permanent Task Deletion
Endpoint:
DELETE /tasks/{taskId}
Required headers:
Idempotency-Key: {uuid}
If-Match: "5"
The If-Match value shall represent the expected task version.
Only the current assigner may delete eligible tasks.
Eligible statuses:
ASSIGNED.
IN_PROGRESS.
REOPENED.
The operation shall:
Revalidate authorization.
Revalidate expected version.
Preserve approved deletion accountability.
Remove approved dependent business records.
Safely invalidate notification destinations.
Persist required notification events.
Persist local reconciliation.
Update revisions.
Commit.
Successful response: 204 after the applicable deletion acknowledgement requirements are satisfied.
## 89. Task Lifecycle Contract
Operation
Previous State
Result
Generate
None
Assigned
Deliberate opening
Assigned
In Progress
Submit completion
In Progress
Under Review
Accept completion
Under Review
Completed
Reject completion
Under Review
Reopened
Deliberate opening
Reopened
In Progress
Resubmit completion
Reopened or In Progress, subject to approved workflow
Under Review
Ordinary reassignment
Assigned, In Progress, Reopened
Assigned
Unassigned recovery
Assigned, In Progress, Reopened
Assigned
Employee deletion transfer
Eligible unfinished state
Assigned
Employee deletion without transfer
Unfinished state
Preserve status
Current assigner transfer
Unfinished state
Preserve status
Unassignment shall not become an independent task status.
Completed tasks shall remain terminal for ordinary business operations.

# PART I — COMPLETION VERIFICATION API DESIGN
## 90. Completion Submission
Endpoint:
POST /tasks/{taskId}/completions
Request:
{
  "remarks": "The client visit and inspection have been completed.",
  "expectedVersion": "5"
}
Requirements:
Authenticated current assigned employee.
Eligible active assignment relationship.
Eligible task lifecycle state.
Mandatory remarks.
Maximum remarks length: 5,000 characters.
No conflicting pending submission.
Successful response:
{
  "success": true,
  "data": {
    "submissionId": "submission-uuid",
    "status": "PENDING",
    "taskStatus": "UNDER_REVIEW",
    "submittedAt": "2026-12-08T06:30:00.000Z",
    "taskVersion": "6"
  }
}
The task status and pending completion submission shall be persisted atomically.
## 91. Completion History
Endpoint:
GET /tasks/{taskId}/completions
The API shall return authorized completion submission history.
Response fields may include:
Submission identity.
Submitting employee.
Remarks.
Submission timestamp.
Submission status.
Reviewer.
Review timestamp.
Rejection instructions.
Supersession timestamp.
Version.
Completion visibility shall follow approved task and field-level permissions.
## 92. Completion Details
Endpoint:
GET /tasks/{taskId}/completions/{submissionId}
The API shall validate that the submission belongs to the specified task.
An unrelated submission identifier shall not bypass task authorization.
## 93. Completion Acceptance
Endpoint:
POST /tasks/{taskId}/completions/{submissionId}/accept
Request:
{
  "expectedTaskVersion": "6",
  "expectedSubmissionVersion": "1"
}
Only the current assigner may accept the active pending submission.
The transaction shall:
Lock task and pending submission.
Revalidate current assigner authority.
Verify Under Review status.
Verify pending submission.
Mark submission Accepted.
Record reviewer and review timestamp.
Mark task Completed.
Update applicable versions.
Create required notification.
Update revisions.
Commit.
The completing employee shall be derived from the accepted submission.
## 94. Completion Rejection
Endpoint:
POST /tasks/{taskId}/completions/{submissionId}/reject
Request:
{
  "instructions": "Please complete the remaining inspection and resubmit.",
  "expectedTaskVersion": "6",
  "expectedSubmissionVersion": "1"
}
Rejection instructions:
Mandatory.
Non-empty.
Maximum 5,000 characters.
The operation shall mark the submission Rejected and the task Reopened.
## 95. Unassigned Under Review Tasks
Preserve the pending submission when unassigned without transfer. Current assigner may accept or reject; direct recovery/reassignment remains prohibited until review. Acceptance captures the original submitter from the accepted submission, using validated pre-deletion evidence if needed, and creates permanently retained authorized Completed history. Rejection leaves unassigned REOPENED, eligible for ordinary recovery. Apply exact snapshot and lock contracts from TECH-REC-002 v1.1.

# PART J — PRIVATE QUERY API DESIGN

## 96. Private Query Creation
Endpoint:
POST /tasks/{taskId}/queries
Request:
{
  "message": "Please confirm the required inspection documents.",
  "expectedTaskVersion": "5"
}
Only the current assigned employee may create a query.
Eligible communication states:
IN_PROGRESS.
UNDER_REVIEW.
REOPENED.
Message requirements:
Mandatory.
Non-empty.
Maximum 5,000 characters.
Successful creation shall:
Allocate sequential query number.
Bind query to current assignment relationship.
Record original creator.
Set status Open.
Record latest actual message author and timestamp.
Create counterpart notification.
Update private query revisions.
## 97. Private Query Listing
Endpoint:
GET /tasks/{taskId}/queries
Supported filters:
status
awaitingMyReply
cursor
limit
The response shall include only queries accessible to the authenticated original relationship participant.
Monitoring visibility shall not grant private query access.
## 98. Private Query Resource Schema
{
  "id": "query-uuid",
  "queryNumber": 3,
  "message": "Please confirm the required inspection documents.",
  "status": "OPEN",
  "createdBy": {
    "id": "employee-uuid",
    "fullName": "Assigned Employee"
  },
  "createdAt": "2026-12-08T05:30:00.000Z",
  "lastMessageAt": "2026-12-08T05:30:00.000Z",
  "isHistorical": false,
  "isReadOnly": false,
  "awaitingMyReply": true,
  "version": "1",
  "availableActions": {
    "reply": true,
    "resolve": true,
    "reopen": false
  }
}
Historical and read-only values shall be derived.
They shall not become additional query lifecycle statuses.
## 99. Query Details
Endpoint:
GET /tasks/{taskId}/queries/{queryId}
The API shall verify:
Task visibility.
Query association with the task.
Original participant identity.
Active account.
Applicable historical access rules.
Unauthorized requests shall return a non-disclosing 404 response.
## 100. Query Reply Retrieval
Endpoint:
GET /tasks/{taskId}/queries/{queryId}/replies
Replies shall be ordered by replyNumber.
Cursor pagination shall support chronological retrieval.
## 101. Query Reply Creation
Endpoint:
POST /tasks/{taskId}/queries/{queryId}/replies
Request:
{
  "message": "Please carry the previous inspection report.",
  "expectedQueryVersion": "1"
}
The API shall:
Verify original participant.
Verify current relationship eligibility.
Verify Open query status.
Verify communication-eligible task state.
Lock the parent query.
Allocate next reply number.
Persist immutable reply.
Update latest actual message metadata.
Create counterpart notification.
Update revisions.
## 102. Query Resolution
Endpoint:
POST /tasks/{taskId}/queries/{queryId}/resolve
Request:
{
  "expectedQueryVersion": "2"
}
Either eligible original participant may resolve an Open query.
Resolution shall not:
Modify task status.
Modify completion submission status.
Create a reply.
Change the latest actual message author.
## 103. Query Reopening
Endpoint:
POST /tasks/{taskId}/queries/{queryId}/reopen
Request:
{
  "expectedQueryVersion": "3"
}
Either eligible original participant may reopen a Resolved query.
Historical relationships shall not regain communication eligibility.
## 104. Awaiting My Reply Calculation
A query shall count as awaiting the authenticated employee's reply only when:
Query is Open.
Assignment relationship is currently communication-eligible.
Task permits private communication.
Authenticated employee is an original participant.
Latest actual message author is the other participant.
Resolution and reopening shall not be treated as actual messages.
Unresolved private queries shall not prevent completion verification.

# PART K — DASHBOARD, WORKLOAD AND FILTERING APIs
## 105. Dashboard Architecture
Dashboard information shall be generated through authorized live aggregation.
No independent dashboard aggregation table shall be introduced.
Each dashboard endpoint shall apply the same task visibility policy used by operational task retrieval.
## 106. Dashboard Overview
GET /dashboard/overview. For ADMIN/HEAD/HOD, totalTasks and unfinishedTasks both count authorized active tasks; statusCounts contains assigned, inProgress, underReview and reopened only; priorityCounts and managed/assigned counts use active tasks. Omit completed-count/rate/percentage fields. Preserve Member personal analytics. Member has no managedByMe; Admin has no assignedToMe. Use the standard success envelope.

## 107. Action Required
Endpoint:
GET /dashboard/action-required
Applicable response fields:
Newly assigned personal tasks.
Urgent unfinished tasks.
Personally reopened tasks.
Completion approvals awaiting the current assigner.
Pending registrations for Admin and Head.
Private queries awaiting reply.
Unassigned tasks requiring applicable action.
Every count shall follow current authorization.
## 108. Status and Priority Distributions
GET /dashboard/distributions. Management roles aggregate authorized active tasks only. Member behavior is unchanged. Do not use deleted-employee hiding as the history authorization rule.

## 109. Dashboard Trends
GET /dashboard/trends retains dateFrom/dateTo/granularity DAY/WEEK/MONTH. For management roles, return authorized generation points and omit completed totals, completion rates and historical completion series. Member personal behavior remains unchanged. Use original generation timestamps and the existing success envelope.

## 110. My Work
Endpoint:
GET /dashboard/my-work
The response shall contain role-applicable information concerning:
Personal work for the selected Task Date.
Personally assigned unfinished work.
Managed by Me tasks.
Approved related counts.
Task Date shall not be interpreted as a due date.
## 111. Task Age
Endpoint:
GET /dashboard/task-age
Approved unfinished task age groups:
Bucket
Age
0–2
0 to 2 days
3–7
3 to 7 days
8–15
8 to 15 days
16–30
16 to 30 days
30+
More than 30 days
Age shall be calculated from original task generation.
Age shall not represent overdue status.
## 112. Completion Dashboard
GET /dashboard/completions. For management roles expose pending operational completion verification information only, scoped to authorized active tasks. Omit accepted/completed totals and completion analytics. Member-specific personal behavior remains unchanged. Historical review information belongs to authorized Task Log completed details, not management analytic widgets.

## 113. Private Query Dashboard
Endpoint:
GET /dashboard/private-queries
Applicable metrics:
Queries raised.
Queries received.
Open queries.
Resolved queries.
Awaiting my reply.
Only authorized original participant information shall be aggregated.
## 114. Registration Dashboard
Endpoint:
GET /dashboard/registrations
Access: Admin and Head.
Response fields:
Pending registration requests.
Approved registration requests.
Rejected registration requests.
Total registration attempts.
Counts shall represent registration attempts rather than unique applicants unless explicitly stated.
## 115. Employee Dashboard
Endpoint:
GET /dashboard/employees
Access: Admin and Head.
Response fields:
Total active employees.
Active employee role distribution.
Approved employee overview metrics.
Pending and rejected applicants shall not count as active employees.
## 116. Recent Tasks
GET /dashboard/recent-tasks. Maximum/default five. Head/HOD scopes assigned-to-me and assigned-by-me use the exact current assignment and effective max(assigned_at,assigner_responsibility_since) ordering in TECH-REC-002 v1.1, with UUID tie-breaker. Existing general scope remains authorized, using createdAt/id ordering, and management results exclude completed tasks. Admin has no assigned-to-me scope.

## 117. Recent Activities
Endpoint:
GET /dashboard/recent-activities
The API shall derive recent authorized activity from existing approved business records.
The endpoint shall not introduce:
General-purpose audit log.
Employee activity surveillance.
Unapproved historical event persistence.
Only activities supported by existing records shall be represented.
The API shall not claim a complete historical activity timeline when earlier events are not retained.
## 118. Entity Distribution
GET /dashboard/entities replaces /dashboard/companies with no operation-count increase. Group authorized records by normalized entityName. Management results use active tasks only; Member personal behavior remains unchanged. No Entity Management table or module.

## 119. Employee Workload
GET /workload retains existing role scopes. Management responses omit completed counts and completion analytics; totalTasks and unfinishedTasks use authorized active tasks, alongside assigned/inProgress/underReview/reopened and urgentUnfinished. Member personal workload behavior remains unchanged. No ranking/productivity score. Restricted HOD details remain inaccessible to Head except the expressly permitted employee-operation aggregates.

## 120. Individual Workload
Endpoint:
GET /workload/{employeeId}
The API shall verify that the authenticated employee may view the requested employee's workload.
The endpoint shall not expose restricted HOD task information to Head.
## 121. Common Dashboard Filters
Applicable dashboard endpoints shall support approved combinations of:
Date type.
Date range.
Task status.
Task priority.
Ownership.
Current assigner.
Current assignee.
Entity Name.
Supported date types:
TASK_DATE.
GENERATION_DATE.
SUBMISSION_DATE.
APPROVAL_DATE.
Date filtering shall use the authoritative field for the selected date type.
Submission date filtering shall not multiply task counts when a task has multiple matching submissions.
Unsupported filter combinations shall return a controlled validation error.

# PART L — NOTIFICATION API DESIGN
## 122. Notification Categories
TASK_MANAGEMENT
COMPLETION_VERIFICATION
PRIVATE_QUERIES
REGISTRATION
EMPLOYEE_MANAGEMENT
ACCOUNT_SECURITY
## 123. Notification Resource Schema
{
  "id": "notification-uuid",
  "eventType": "TASK_ASSIGNED",
  "category": "TASK_MANAGEMENT",
  "title": "New task assigned",
  "summary": "A new task has been assigned to you.",
  "createdAt": "2026-12-08T05:30:00.000Z",
  "readAt": null,
  "isRead": false,
  "hasAvailableDestination": true
}
Notification previews shall remain safe after authorization changes.
Actual private query and reply content shall not appear in notification summaries.
## 124. Notification Listing
Endpoint:
GET /notifications
Supported filters:
readState
category
search
cursor
limit
Read-state values:
ALL.
UNREAD.
READ.
The API shall return only notifications owned by the authenticated account.
Admin shall not access another employee's notifications.
## 125. Notification Summary
Endpoint:
GET /notifications/summary
Response:
{
  "success": true,
  "data": {
    "totalCount": 25,
    "unreadCount": 7
  }
}
Unread count shall represent all owned unread notifications, not only the latest five.
## 126. Recent Notifications
Endpoint:
GET /notifications/recent
Maximum records: 5.
The response shall support the notification bell.
Ordering shall remain deterministic.
## 127. Mark Individual Notification as Read
Endpoint:
POST /notifications/{notificationId}/read
Behavior:
Verify notification ownership.
Set read timestamp when unread.
Preserve existing read timestamp when already read.
Update applicable revision only when state changes.
Repeated requests shall remain safe.
## 128. Mark All Notifications as Read
Endpoint:
POST /notifications/read-all
Response:
{
  "success": true,
  "data": {
    "updatedCount": 7
  }
}
The operation shall apply to all owned notifications within the operation's established server-side cutoff.
It shall not be restricted to the current frontend filter.
New notifications outside the operation cutoff shall remain unaffected.
The implementation shall use a transactionally consistent target set rather than relying solely on wall-clock timestamps.
## 129. Delete Individual Notification
Endpoint:
DELETE /notifications/{notificationId}
The operation shall:
Verify ownership.
Delete the notification.
Remove dependent effect references.
Preserve required notification deduplication receipts.
Update applicable revision.
Successful response: 204.
## 130. Clear All Notifications
Endpoint:
POST /notifications/clear
The frontend shall display the approved confirmation dialog.
The backend shall:
Establish the operation target set.
Delete applicable owned notifications.
Preserve required deduplication receipts.
Preserve newer notifications outside the cutoff.
Update revisions.
Response:
{
  "success": true,
  "data": {
    "deletedCount": 25
  }
}
## 131. Notification Destination Resolution
Endpoint:
GET /notifications/{notificationId}/destination
Example response:
{
  "success": true,
  "data": {
    "available": true,
    "type": "TASK",
    "resourceId": "task-uuid"
  }
}
Unavailable destination:
{
  "success": true,
  "data": {
    "available": false,
    "type": "NONE"
  }
}
The API shall revalidate destination authorization at retrieval time.
Selecting a notification shall mark it as read through the read endpoint.
Destination resolution shall not independently transition task status.

# PART M — SYNCHRONIZATION API DESIGN
## 132. Synchronization Endpoint
Endpoint:
GET /synchronization
Response:
{
  "success": true,
  "data": {
    "revisions": {
      "TASKS": "120",
      "WORKLOAD": "85",
      "COMPLETIONS": "35",
      "EMPLOYEES": "12",
      "REGISTRATIONS": "7",
      "PRIVATE_QUERIES": "22",
      "AUTHORIZATION": "4",
      "PROFILE": "3",
      "NOTIFICATIONS": "91"
    }
  }
}
Only domains applicable to the authenticated account shall be exposed.
The endpoint shall not return other employees' revision values.
## 133. Synchronization Polling
Function
Foreground Interval
Synchronization revisions
5 seconds
Notifications
3 seconds
Polling shall:
Pause when appropriate for hidden tabs.
Pause when offline.
Resume on focus.
Resume after reconnection.
Stop when the session becomes invalid.
Apply controlled retry backoff.
## 134. Revision Change Handling
When a domain revision changes, the frontend shall:
Identify affected query keys.
Mark inactive cached queries stale.
Refetch active affected queries.
Remove inaccessible protected information.
Reject obsolete responses.
Preserve account-scoped cache isolation.
A revision change shall not automatically authorize resource access.
## 135. Synchronization Failure Handling
Temporary synchronization failures shall not reverse successful business operations.
The frontend shall:
Retain safe current information.
Mark applicable information as potentially stale.
Retry according to controlled backoff.
Refresh on reconnection.
Clear protected information when authentication becomes invalid.
Protected application data shall not be persisted in browser localStorage, sessionStorage or IndexedDB.

# PART N — VALIDATION, PAGINATION AND SEARCH
## 136. Request Validation Architecture
All request bodies, path parameters and query parameters shall be validated.
The backend shall use shared Zod schemas where appropriate.
Frontend validation shall improve usability.
Backend validation shall remain authoritative.
Unknown or prohibited mutation fields shall be rejected rather than silently applied.
## 137. Field Validation Registry
Field
Validation
Full Name
1–100 characters
Email
Valid format, maximum 254 subject to byte limits
Password
15–128 characters
OTP
Exactly 6 digits
Task Title
1–200 characters
Entity Name
1–150 characters
Task Description
1–5,000 characters
Completion Remarks
1–5,000 characters
Rejection Instructions
1–5,000 characters
Registration Rejection Reason
Optional, maximum 2,000
Query Message
1–5,000 characters
Reply Message
1–5,000 characters
Search
1–200 characters when supplied
Internal ID
Valid UUID
Version
Valid positive decimal string
Revision
Valid non-negative decimal string
Text length shall be measured consistently across frontend, backend and database enforcement.
## 138. Request Body Size
Recommended initial request size limits:
Request Type
Maximum
Standard JSON operation
64 KiB
Complex employee deletion operation
2 MiB
The employee deletion limit shall be verified against the maximum supported transfer plan.
The software shall not support arbitrary file uploads through these APIs.
## 139. Offset Pagination
Example:
GET /tasks?page=1&pageSize=25
Response:
{
  "success": true,
  "data": [],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 25,
      "totalItems": 120,
      "totalPages": 5,
      "hasNextPage": true,
      "hasPreviousPage": false
    }
  }
}
Page numbering shall begin at 1.
The total count shall reflect authorized and filtered results.
## 140. Cursor Pagination
Example:
GET /notifications?limit=25&cursor=opaque-cursor
Response:
{
  "success": true,
  "data": [],
  "meta": {
    "pagination": {
      "limit": 25,
      "nextCursor": "next-opaque-cursor",
      "hasMore": true
    }
  }
}
Cursors shall bind the applicable ordering and filter context.
Cursors shall not grant resource authorization.
## 141. Pagination Limits
Module
Default
Maximum
Task Log
25
100
My Tasks
25
100
Employee Management
25
100
Request Log
25
100
Notifications
25
100
Private queries
20
50
Completion history
20
50
Query replies
50
100
Assignment candidates
25
50
Recent tasks
5
5
Recent notifications
5
5
Invalid page sizes shall produce validation errors.
## 142. Sorting Standards
Recommended sort syntax:
sort=-createdAt
sort=fullName
sort=taskDate
A leading minus sign shall indicate descending order.
The backend shall maintain a whitelist of permitted sort fields per endpoint.
Arbitrary database column names shall not be accepted.
Every ordering shall include a deterministic unique tie-breaker.
## 143. Search Standards
Search shall:
Use approved searchable fields.
Apply authorization.
Use parameterized database queries.
Normalize applicable search text.
Support PostgreSQL search indexing.
Apply pagination.
Prevent unauthorized metadata disclosure.
Frontend search debounce: 300 milliseconds.
Searchable fields shall be module-specific.
Private query message search across unrelated tasks shall not be introduced.
## 144. Date Range Validation
Date range filters shall:
Require valid dates.
Reject inverted ranges.
Apply Asia/Kolkata calendar boundaries where applicable.
Use UTC event timestamp boundaries internally.
Preserve DATE semantics for Task Date.
Timestamp range implementation should use inclusive start and exclusive end boundaries.

# PART O — API ERROR HANDLING
## 145. Centralized Error Architecture
NestJS shall use centralized exception handling.
The application shall map domain and database errors into stable public error codes.
Errors shall include a safe user-facing message and request identifier.
## 146. Authentication and Security Error Registry
Error Code
HTTP Status
AUTHENTICATION_REQUIRED
401
INVALID_CREDENTIALS
401
SESSION_EXPIRED
401
SESSION_REVOKED
401
REAUTHENTICATION_REQUIRED
403
ACCOUNT_NOT_ACTIVE
403
INVALID_SESSION_SCOPE
403
FORBIDDEN
403
CSRF_VALIDATION_FAILED
403
INVALID_OAUTH_STATE
400
OAUTH_AUTHENTICATION_FAILED
401
RATE_LIMIT_EXCEEDED
429
PASSWORD_POLICY_FAILED
422
INVALID_VERIFICATION_PROOF
422
Public authentication and recovery responses shall avoid account enumeration.
## 147. Registration Error Registry
Error Code
HTTP Status
INVALID_REQUESTED_ROLE
422
EMAIL_VERIFICATION_REQUIRED
422
REGISTRATION_ALREADY_PENDING
409
REGISTRATION_ALREADY_REVIEWED
409
REAPPLICATION_NOT_ALLOWED
409
REGISTRATION_NOT_FOUND
404
Detailed conflict codes shall be exposed only when the caller is authorized to know the relevant account or request state.
## 148. Employee Management Error Registry
Error Code
HTTP Status
EMPLOYEE_NOT_FOUND
404
PROTECTED_ACCOUNT
403
INVALID_ROLE_TRANSITION
422
ROLE_CHANGE_BLOCKED
409
EMPLOYEE_DELETION_NOT_ALLOWED
403
INVALID_DELETION_MODE
422
INVALID_TRANSFER_PLAN
422
TRANSFER_CANDIDATE_INELIGIBLE
409
EMPLOYEE_PREVIEW_STALE
409
## 149. Task Error Registry
Error Code
HTTP Status
TASK_NOT_FOUND
404
TASK_MODIFICATION_NOT_ALLOWED
409
TASK_REASSIGNMENT_NOT_ALLOWED
409
TASK_DELETION_NOT_ALLOWED
409
TASK_RECOVERY_NOT_ALLOWED
409
ASSIGNEE_NOT_ELIGIBLE
422
SELF_ASSIGNMENT_NOT_ALLOWED
422
SAME_ASSIGNEE_NOT_ALLOWED
422
INVALID_TASK_TRANSITION
409
TASK_ALREADY_COMPLETED
409
TASK_REQUIRES_COMPLETION_REVIEW
409
## 150. Completion Error Registry
Error Code
HTTP Status
SUBMISSION_NOT_FOUND
404
COMPLETION_SUBMISSION_NOT_ALLOWED
409
COMPLETION_ALREADY_PENDING
409
COMPLETION_ALREADY_REVIEWED
409
COMPLETION_REMARKS_REQUIRED
422
REJECTION_INSTRUCTIONS_REQUIRED
422
SUBMISSION_NOT_ACTIVE
409
## 151. Private Query Error Registry
Error Code
HTTP Status
QUERY_NOT_FOUND
404
QUERY_CREATION_NOT_ALLOWED
409
QUERY_REPLY_NOT_ALLOWED
409
QUERY_ALREADY_RESOLVED
409
QUERY_ALREADY_OPEN
409
QUERY_READ_ONLY
409
QUERY_MESSAGE_REQUIRED
422
The API shall not expose private query-specific errors to unauthorized callers.
## 152. OTP and Email Change Error Registry
Error Code
HTTP Status
OTP_INVALID
422
OTP_EXPIRED
422
OTP_ATTEMPTS_EXHAUSTED
429
OTP_RESEND_COOLDOWN
429
OTP_CHALLENGE_INVALID
422
EMAIL_CHANGE_NOT_FOUND
404
EMAIL_CHANGE_EXPIRED
409
EMAIL_CHANGE_INVALIDATED
409
EMAIL_UNAVAILABLE
409
Public responses shall remain appropriately non-enumerating.
## 153. Technical Error Registry
Error Code
HTTP Status
VALIDATION_FAILED
422
INVALID_IDENTIFIER
400
INVALID_CURSOR
400
VERSION_CONFLICT
409
EXPECTED_VERSION_REQUIRED
422
IDEMPOTENCY_KEY_REQUIRED
422
IDEMPOTENCY_PAYLOAD_CONFLICT
409
OPERATION_IN_PROGRESS
409
TRANSACTION_RETRY_EXHAUSTED
503
TRANSACTION_TIMEOUT
503
DATABASE_UNAVAILABLE
503
OUTCOME_UNKNOWN
503
INTERNAL_ERROR
500
## 154. Error Handling Rules
The API shall:
Return stable machine-readable codes.
Avoid exposing raw SQL.
Avoid exposing internal table names.
Avoid exposing secrets.
Avoid exposing stack traces.
Preserve field-level validation details where safe.
Provide correlation identifiers.
Distinguish retryable failures from permanent conflicts.
The frontend shall use error codes rather than matching message text.

# PART P — IDEMPOTENCY, CONCURRENCY AND TRANSACTIONS
## 155. Idempotency Architecture
Idempotency shall prevent duplicate execution of designated business operations.
Required header:
Idempotency-Key: {uuid}
Retention: 24 hours.
The frontend shall generate one key per intended business operation.
Retries of the same intended operation shall reuse the original key.
A deliberately new business operation shall use a new key.
## 156. Idempotency Requirement Matrix
Operation
Idempotency
Registration submission
Required
Google registration completion
Required
Registration reapplication
Required
Registration approval or rejection
Required
Task generation
Required
Task modification
Required
Task reassignment
Required
Task recovery
Required
Task deletion
Required
Completion submission
Required
Completion acceptance or rejection
Required
Private query creation
Required
Query reply creation
Required
Query resolution or reopening
Required
Employee name modification
Required
Employee role modification
Required
Employee deletion
Required
Email change initiation
Required
Email change completion
Required
Password change or reset
Required
Own name modification
Required
OTP issuance or resend
Required
Mark individual notification read
Naturally idempotent
Mark all notifications read
Required
Clear all notifications
Required
Individual notification deletion
Naturally idempotent
Task opening
Naturally idempotent transition
Ordinary GET requests
Not required
OTP verification attempts shall use their security-specific replay rules so that transport retries do not incorrectly bypass or multiply failed-attempt accounting.
## 157. Idempotency Scope
The approved database uniqueness scope shall remain:
scope_type
scope_fingerprint
operation
idempotency_key
Request fingerprints shall use canonical validated input.
Sensitive values shall be protected and shall not be stored in plaintext.
The operation identifier shall include the intended resource and action context where required.
## 158. Idempotency Replay
For the same key and equivalent canonical request:
Do not repeat the business operation.
Do not generate duplicate notifications.
Do not generate duplicate email events.
Do not increment revisions again.
Return an authorized safe operation result.
Current authorization shall be revalidated before returning a stored result.
For the same key and different canonical request:
Return 409.
Return IDEMPOTENCY_PAYLOAD_CONFLICT.
## 159. Unknown Operation Outcome
If a client receives a network failure after submission:
Preserve the original idempotency key.
Retry only through the approved idempotency mechanism.
Reconcile the original operation result.
Avoid creating a new key automatically.
If the outcome remains unknown after the retention window, the frontend shall not blindly repeat the operation.
An operation-specific reconciliation process shall be used.
## 160. Optimistic Concurrency
Mutable resources shall expose approved version values.
Example:
{
  "expectedVersion": "5"
}
The backend shall compare the expected version with the current database version.
If the version is stale:
{
  "success": false,
  "error": {
    "code": "VERSION_CONFLICT",
    "message": "This record has changed. Refresh and try again."
  }
}
HTTP status: 409.
The frontend shall refetch the resource before submitting another intended modification.
## 161. Pessimistic Concurrency
Critical workflows shall use explicit database locking.
Applicable workflows include:
Employee deletion.
Employee role modification.
Assignment eligibility validation.
Registration decisions.
Task reassignment.
Completion verification.
Query numbering.
Reply numbering.
OTP consumption.
Email change completion.
Idempotency ownership.
The approved global database lock ordering shall be followed.
## 162. Transaction Isolation
Operation Type
Isolation
Standard business transaction
READ COMMITTED
Consistent multi-query retrieval
REPEATABLE READ where required
Exceptional concurrency-sensitive workflow
Selective SERIALIZABLE
Isolation levels shall be selected according to the approved database design.
## 163. Transaction Configuration
Configuration
Value
Standard transaction timeout
5 seconds
Complex transaction timeout
30 seconds
Maximum total attempts
3
Retry strategy
Controlled backoff and jitter
Retries shall be limited to approved transient failures where rollback is established.
Unknown commit outcomes shall use idempotency reconciliation.
## 164. Atomic Side Effects
Required business transaction effects shall include applicable:
Business record changes.
Historical relationship changes.
Completion changes.
In-app notifications.
Notification receipts.
Email outbox records.
Synchronization revisions.
Idempotency results.
Deletion accountability.
Local reconciliation records.
Failure to persist a required local effect shall roll back the business operation.
External email delivery shall occur after commit.
## 165. Business Transaction Matrix
Workflow
Required Atomic Persistence
Registration
Identity, account, credentials, request, notifications, revisions
Registration approval
Request decision, account activation, session revocation, outbox
Registration rejection
Request decision, account state, outbox
Task generation
Task, relationship, notification, revisions
Task modification
Task update, applicable notification, revisions
Reassignment
Task, relationship closure, new relationship, history, notifications
Completion submission
Submission, task state, notification
Completion acceptance
Submission decision, task state, notification
Completion rejection
Submission decision, task state, notification
Query creation
Query counter, query, notification
Reply creation
Reply number, reply, query metadata, notification
Role modification
Role update, applicable task transfers, notifications
Employee deletion
All approved task and account deletion effects
Email change
OTP consumption, email update, session revocation, security events
Password reset
Recovery authorization, credential update, session revocation, security events
Idempotency and synchronization persistence shall additionally apply wherever required.

# PART Q — API SECURITY DESIGN
## 166. Transport Security
Production API traffic shall use HTTPS.
The infrastructure shall enforce:
Valid TLS certificates.
Secure reverse proxy configuration.
HTTP-to-HTTPS redirection where appropriate.
Secure cookie transport.
Approved transport security headers.
## 167. CSRF Protection
Cookie-authenticated state-changing requests shall require applicable CSRF protection.
The implementation shall validate:
CSRF token.
Session or pre-authentication context.
Request origin where applicable.
Approved content type.
OAuth callbacks shall use securely validated OAuth state rather than ordinary JSON CSRF tokens.
## 168. CORS Policy
Production shall use the approved same-origin architecture.
Cross-origin access shall remain disabled unless explicitly required.
Development and staging origins shall use explicit allowlists.
Wildcard origins shall not be combined with credentialed requests.
## 169. Input Security
The API shall prevent:
SQL injection.
Mass assignment.
Unsafe HTML injection.
Invalid enum manipulation.
Oversized requests.
Malformed JSON.
Invalid identifiers.
Unapproved nested objects.
Unauthorized filter manipulation.
Plain-text business content shall remain plain text.
The frontend shall safely render user-supplied content.
## 170. Password Security
The API shall enforce:
Minimum 15 characters.
Maximum 128 characters.
No mandatory composition rules.
Approved compromised password checking.
Argon2id hashing.
Unique salts.
Secure credential verification.
No plaintext logging.
No silent truncation.
Exact cryptographic parameters shall be finalized during security design.
## 171. OTP Security
Parameter
Approved Value
OTP length
6 digits
Validity
5 minutes
Resend cooldown
60 seconds
Failed attempts
Maximum 5 per challenge
Active challenge
One per scope and purpose
The API shall protect against:
OTP replay.
Cross-purpose verification.
Challenge substitution.
Expired challenge use.
Concurrent double consumption.
Attempt counter rollback.
Uncontrolled resend.
## 172. Rate-Limit Architecture
Rate limits shall be enforced through shared PostgreSQL-backed counters.
Applicable scopes:
IP.
Account.
Email.
Secure operation.
Global.
Rate-limit requirements shall distinguish:
Authentication.
Registration.
OTP issuance.
OTP verification.
Password recovery.
Sensitive mutations.
Ordinary retrieval.
Polling.
Expensive aggregation.
Exact request thresholds shall be finalized in Stage 15.
Polling limits shall accommodate approved normal synchronization behavior.
## 173. Resource-Level Authorization
Every resource identifier shall be treated as untrusted input.
The backend shall verify authorization for:
Direct resource retrieval.
Nested resource retrieval.
Resource modification.
Resource deletion.
Candidate selection.
Search results.
Aggregate counts.
Notification destinations.
Idempotency replay.
The software shall specifically test for broken object-level authorization.
## 174. Field-Level Authorization
Do not serialize password/session hashes, OTP digests, raw verification proofs, protected outbox payloads, internal rate-limit/idempotency fingerprints or unauthorized queries. Original creator remains omitted from ordinary active-task responses; CR-001 explicitly permits original creator identity and necessary event snapshot in authorized completed-task details. This narrow projection exception does not grant operational rights or private-query access.

## 175. API Logging
Logs may include:
Request identifier.
Route template.
HTTP method.
HTTP status.
Duration.
Safe operation identifier.
Sanitized error code.
Applicable authenticated internal identity where justified.
Logs shall exclude:
Passwords.
OTP values.
Session cookies.
Authorization secrets.
Verification proofs.
Private query content.
Completion remarks.
Rejection instructions.
Sensitive email payloads.
Technical logging shall not introduce an employee-facing audit module.
## 176. Protected Response Caching
Protected API responses shall use no-store caching behavior.
The frontend may maintain approved in-memory TanStack Query caches.
Protected data shall not be persisted through:
Browser localStorage.
Browser sessionStorage.
IndexedDB.
Public CDN caching.
Shared server-side response caches.
## 177. API Security Monitoring
Monitoring shall cover:
Authentication failures.
OTP abuse.
Rate-limit violations.
Repeated authorization failures.
Unexpected server errors.
Database failures.
Suspicious request patterns.
Email worker failures.
Session-related security events.
Monitoring shall avoid unnecessary personal information collection.

# PART R — ROLE AND PERMISSION MATRIX
## 178. General Role Matrix
Operation
Admin
Head
HOD
Member
Access Dashboard
Yes
Yes
Yes
Yes
Generate Task
Yes
Yes
Yes
No
Access My Tasks
No
Yes
Yes
Yes
Access Task Log
Yes
Yes
Yes
Yes
Access Request Log
Yes
Yes
No
No
Access Employee Management
Yes
Yes
No
No
Access Notifications
Own
Own
Own
Own
Access My Profile
Own
Own
Own
Own
Modify Own Name
Yes
Yes
No
No
Initiate Own Email Change
Yes
Yes
No
No
Change Established Local Password
Yes
Yes
Yes
Yes
## 179. Task Operation Matrix
Operation
Authorization Requirement
Generate task
Admin, Head or HOD
View task
Approved current visibility
Modify task
Current assigner and eligible status
Open task
Current assigned employee
Reassign task
Current assigner and eligible status
Recover task
Current assigner and eligible unassigned condition
Delete task
Current assigner and eligible status
Submit completion
Current assigned employee
Accept completion
Current assigner
Reject completion
Current assigner
Create query
Current assigned employee
Reply to query
Eligible original participant
Resolve query
Eligible original participant
Reopen query
Eligible original participant
## 180. Employee Management Matrix
Operation
Admin
Head
View approved employee list
Yes
Yes
Modify HOD name
Yes
Yes
Modify Member name
Yes
Yes
Initiate HOD email change
Yes
Yes
Initiate Member email change
Yes
Yes
Promote Member to HOD
Conditional
Conditional
Demote HOD to Member
Conditional
Conditional
Delete Member with transfer
Yes
Yes
Delete Member without transfer
Yes
Yes
Delete HOD with transfer
Yes
No
Delete HOD without transfer
Yes
Yes
Delete protected Admin or Head
No
No
Modify protected counterpart
No
No
Direct employee creation
No
No
All permitted actions remain subject to the approved business conditions.
## 181. Employee Deletion Transfer Matrix
Acting Role
Deleted Role
Replacement Scope
Admin
HOD
Eligible other HOD or Member
Admin
Member
Eligible HOD or Member
Head
Member
Eligible Member
Head
HOD
Transfer prohibited
Replacement eligibility shall additionally follow the final current assigner hierarchy and approved deletion exceptions.
## 182. Private Communication Matrix
Viewer
Access
Original assigner
Conditional participant access
Original employee
Conditional participant access
Unrelated Admin
No
Unrelated Head
No
Replacement employee
No previous relationship access
New current assigner
No inherited previous relationship access
Deleted employee
No authenticated access
## 183. Registration Permission Matrix
Operation
Applicant
Admin
Head
View own latest request
Yes
Through authorized reviewer interface
Through authorized reviewer interface
Reapply after rejection
Yes
No
No
View all registration requests
No
Yes
Yes
View previous attempts
No
Yes
Yes
Approve request
No
Yes
Yes
Reject request
No
Yes
Yes
Modify submitted applicant details
No while Pending
No
No

# PART S — BACKGROUND EMAIL AND EXTERNAL SERVICES
## 184. Email API Architecture
The frontend shall not directly invoke the email provider.
Required email events shall be persisted in the transactional outbox.
The worker shall process eligible committed outbox records.
No public endpoint shall permit arbitrary email sending.
## 185. Email Worker Configuration
Configuration
Value
Polling interval
1 second
Claim batch size
20
Concurrency
5 per worker replica
Maximum attempts
5
Lease duration
60 seconds
Lease renewal
Every 20 seconds
Provider request timeout
10 seconds
Retry base delays:
5 seconds.
15 seconds.
45 seconds.
120 seconds.
Controlled jitter shall be applied.
## 186. Email Delivery Semantics
A successful API business response shall not guarantee inbox delivery.
The API shall distinguish:
Business operation committed.
Email event queued.
Email provider accepted.
External delivery outcome unknown.
Ordinary employee APIs shall not expose internal worker records.
## 187. External Service Failure Handling
External service failures shall not reverse already committed business operations.
Applicable failures include:
Email provider unavailability.
Provider timeout.
Google authentication service failure.
External monitoring failure.
Authentication flows requiring Google verification shall fail safely when verification cannot be completed.
## 188. External Deletion Reconciliation
Permanent deletion recovery protection shall follow the independently durable reconciliation mechanism established during infrastructure design.
No ordinary public API shall expose internal deletion reconciliation administration.
The deletion acknowledgement contract shall be finalized before production implementation.

# PART T — OPENAPI AND SWAGGER DOCUMENTATION
## 189. OpenAPI Standard
The software shall maintain an OpenAPI 3.1-compatible specification.
The specification shall document:
API information.
Server environments.
Endpoint paths.
HTTP methods.
Operation identifiers.
Authentication schemes.
Request headers.
Path parameters.
Query parameters.
Request schemas.
Response schemas.
Error responses.
Examples.
Idempotency requirements.
Applicable authorization requirements.
## 190. OpenAPI Tags
Recommended tags:
Authentication
Registration
Password Recovery
Profile
Account Security
Employee Management
Tasks
Completion Verification
Private Queries
Dashboard
Workload
Notifications
Synchronization
Operations
## 191. Security Scheme
Illustrative OpenAPI definition:
openapi: 3.1.0

info:
  title: Task Management API
  version: 1.0.0

servers:
  - url: /api/v1

components:
  securitySchemes:
    sessionCookie:
      type: apiKey
      in: cookie
      name: __Host-session

    csrfToken:
      type: apiKey
      in: header
      name: X-CSRF-Token

security:
  - sessionCookie: []
Public endpoints shall explicitly override global security requirements.
Applicable authenticated mutations shall document both session and CSRF requirements.
## 192. OpenAPI Task Generation Example
paths:
  /tasks:
    post:
      operationId: createTask
      tags:
        - Tasks
      summary: Generate and assign a task

      security:
        - sessionCookie: []
          csrfToken: []

      parameters:
        - name: Idempotency-Key
          in: header
          required: true
          schema:
            type: string
            format: uuid

      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              additionalProperties: false

              required:
                - title
                - entityName
                - taskDate
                - description
                - assigneeId

              properties:
                title:
                  type: string
                  minLength: 1
                  maxLength: 200

                entityName:
                  type: string
                  minLength: 1
                  maxLength: 150

                taskDate:
                  type: string
                  format: date

                description:
                  type: string
                  minLength: 1
                  maxLength: 5000

                assigneeId:
                  type: string
                  format: uuid

                priority:
                  type: string
                  enum:
                    - NORMAL
                    - URGENT
                  default: NORMAL

      responses:
        "201":
          description: Task successfully created

        "401":
          description: Authentication required

        "403":
          description: Operation prohibited

        "409":
          description: Business or concurrency conflict

        "422":
          description: Validation failed

        "429":
          description: Rate limit exceeded

        "503":
          description: Temporary service unavailability
This example shall be expanded with reusable response schema references during implementation.
## 193. Swagger Environment Policy
Recommended documentation routes:
/api/docs
/api/openapi.json
Swagger shall be available in development and authorized staging environments.
Production Swagger access shall be disabled or appropriately restricted.
Production documentation shall not expose secrets or internal infrastructure details.
## 194. API Contract Generation
Shared validation schemas and TypeScript contracts shall support consistent frontend and backend implementation.
The development workflow shall:
Define request and response schemas.
Define domain error codes.
Implement controller contract.
Generate or maintain OpenAPI documentation.
Validate generated documentation.
Verify frontend contract compatibility.
Execute API contract tests.
OpenAPI generation compatibility with the selected NestJS and Zod integration shall be verified before final tooling configuration.

# PART U — API IMPLEMENTATION STRUCTURE
## 195. Recommended Backend Structure
apps/
└── api/
    └── src/
        ├── main.ts
        ├── app.module.ts
        │
        ├── modules/
        │   ├── auth/
        │   ├── registration/
        │   ├── account-security/
        │   ├── profile/
        │   ├── employees/
        │   ├── tasks/
        │   ├── completions/
        │   ├── queries/
        │   ├── dashboard/
        │   ├── workload/
        │   ├── notifications/
        │   ├── synchronization/
        │   └── operations/
        │
        ├── common/
        │   ├── guards/
        │   ├── decorators/
        │   ├── filters/
        │   ├── interceptors/
        │   ├── middleware/
        │   ├── validation/
        │   ├── pagination/
        │   ├── errors/
        │   └── security/
        │
        ├── workflows/
        │   ├── registration/
        │   ├── employee-deletion/
        │   ├── role-modification/
        │   ├── task-assignment/
        │   ├── completion-verification/
        │   └── account-security/
        │
        └── configuration/
## 196. Feature Module Structure
Recommended task module structure:
tasks/
├── tasks.module.ts
├── tasks.controller.ts
├── tasks.service.ts
├── tasks.repository.ts
├── schemas/
├── contracts/
├── policies/
├── mappers/
├── errors/
└── tests/
Controllers shall delegate business logic to application services and workflows.
## 197. Shared API Contracts
packages/
└── contracts/
    └── src/
        ├── auth/
        ├── registration/
        ├── profile/
        ├── employees/
        ├── tasks/
        ├── completions/
        ├── queries/
        ├── dashboard/
        ├── notifications/
        ├── synchronization/
        └── common/
Shared contracts shall not expose backend-only database models.
## 198. Frontend API Client
The frontend shall maintain a centralized API client.
Responsibilities:
Base URL configuration.
Cookie-based authentication.
CSRF header handling.
Request serialization.
Response parsing.
Error normalization.
Idempotency key handling.
Request cancellation.
Session expiration handling.
Correlation identifier handling.
Feature-specific API functions shall remain organized by module.
## 199. Frontend Mutation Handling
Critical business operations shall use confirmed server responses.
The frontend shall:
Disable repeated submission while pending.
Preserve form input after failure.
Reuse the original idempotency key for retries.
Refresh affected resources after success.
Handle stale versions.
Handle authorization changes.
Avoid optimistic business lifecycle changes.
Optimistic updates shall remain limited to approved notification read-state operations.
## 200. API Performance Architecture
The API shall use:
Authorized database queries.
Explicit field selection.
Appropriate indexes.
Pagination.
Controlled aggregation.
Connection pooling.
Short transactions.
Background email processing.
Controlled request concurrency.
Unnecessary N+1 database queries shall be avoided.
Dashboard endpoints may be requested concurrently within a controlled frontend loading strategy.
## 201. API Performance Targets
Requirement
Target
Standard API latency
p95 ≤ 500 ms
Dashboard API latency
p95 ≤ 1 second
Task generation
≤ 2 seconds
Search retrieval
≤ 1 second
Workload retrieval
≤ 1 second
In-app notification availability
≤ 5 seconds under normal conditions
Unexpected server errors
Below 0.1%
Normal concurrent users
50
Peak concurrent users
100
Stress testing
200
These are acceptance targets, not verified performance results.

# PART V — API TESTING AND ACCEPTANCE
## 202. API Testing Tools
Testing Type
Recommended Tool
Backend unit testing
Jest
API integration testing
Supertest
Database integration
Testcontainers
API manual testing
Postman
Frontend contract testing
Vitest
End-to-end testing
Playwright
Load testing
k6
Security testing
OWASP ZAP
OpenAPI validation
OpenAPI-compatible validator
## 203. API Testing Categories
The API acceptance suite shall cover:
Authentication.
Google authentication.
Session management.
Registration OTP.
Local registration.
Google registration.
Registration reapplication.
Registration approval and rejection.
Password recovery.
Profile management.
Email change.
Employee listing.
Employee role modification.
Employee deletion.
Task generation.
Task visibility.
Task modification.
Task opening.
Task reassignment.
Unassigned recovery.
Task deletion.
Completion submission.
Completion verification.
Private query creation.
Private query replies.
Private query resolution and reopening.
Dashboard aggregation.
Workload.
Search and filtering.
Pagination.
Notifications.
Synchronization.
Request validation.
Error handling.
Idempotency.
Concurrency.
Transaction rollback.
Security.
Performance.
OpenAPI contract compliance.
Recovery-related API behavior.
## 204. Proposed API Acceptance Test Allocation
Test Category Group
Proposed Scenarios
Authentication and sessions
40
Registration
35
Password recovery and profile security
35
Employee management
50
Task management
65
Completion verification
30
Private queries
40
Dashboard and workload
30
Notifications
25
Synchronization
20
Validation, search and pagination
25
Authorization and security
40
Idempotency and concurrency
35
Performance and reliability
20
OpenAPI and contract compliance
10
Total proposed scenarios
500
The allocation is an initial test planning target.
Individual executable test cases shall be mapped to approved requirements and the 89-operation endpoint registry.
## 205. Mandatory Authentication Tests
Valid local login succeeds.
Invalid password fails safely.
Unknown email does not leak account existence.
Expired session is rejected.
Revoked session is rejected.
Restricted applicant cannot access employee endpoints.
Approved applicant requires fresh authentication.
Logout revokes the current session.
Google account linking does not occur solely through email equality.
Invalid OAuth state is rejected.
Recent reauthentication requirements are enforced.
## 206. Mandatory Task Authorization Tests
Retain current active task hierarchy, actor-operation eligibility, non-disclosing UUID access and private-query separation. Replace hidden-completed tests with CR-001 historical predicate tests, including deleted submitter, promotion/demotion, self access, reviewer management access and role-change cache invalidation. Admin cannot gain modification rights from monitoring visibility.

## 207. Mandatory Task Lifecycle Tests
Task generation creates Assigned state.
Ordinary task retrieval does not change state.
Deliberate assigned employee opening transitions to In Progress.
Repeated opening does not duplicate transitions.
Completion submission transitions to Under Review.
Acceptance transitions to Completed.
Rejection transitions to Reopened.
Ordinary Under Review modification is rejected.
Completed reassignment is rejected.
Same-employee reassignment is rejected.
Unassigned Under Review recovery is rejected.
Eligible unassigned Reopened recovery succeeds.
## 208. Mandatory Employee Deletion Tests
Preserve protected-account, Head/HOD no-transfer restriction, candidate revalidation, pending submission preservation/supersession, assigner transfer, credential/session removal and atomic effects tests. Completed tasks remain permanently preserved and readable to authorized roles; capture pre-deletion evidence for later acceptance. Test the narrowly permitted completed linkage maintenance and rejection of all other history changes.

## 209. Mandatory Private Query Tests
Current assigned employee can create an eligible query.
Unrelated Admin cannot read private queries.
New assignee cannot inherit previous conversations.
New current assigner cannot inherit previous conversations.
Historical relationship cannot reactivate.
Resolved query cannot receive a reply until eligible reopening.
Completed task cannot receive new communication.
Query numbering remains unique under concurrency.
Reply numbering remains unique under concurrency.
Resolution does not change task status.
Unresolved query does not block completion acceptance.
## 210. Mandatory Notification Tests
Required notification persists with business operation.
Rolled-back business operation creates no notification.
Notification retrieval does not generate new events.
Another employee's notification cannot be accessed.
Admin cannot override notification ownership.
Latest notification retrieval returns at most five.
Unread count includes all owned unread notifications.
Read-all preserves notifications outside its cutoff.
Clear-all preserves notifications outside its cutoff.
Notification deletion preserves required deduplication.
Inaccessible destinations return safe results.
Private content is excluded from notification summaries.
## 211. Mandatory Idempotency Tests
Repeated task generation with the same key creates one task.
Same key with different payload returns conflict.
Concurrent identical requests create one business result.
Replayed operation does not duplicate notifications.
Replayed operation does not duplicate email outbox events.
Replayed operation does not duplicate revisions.
Current authorization is revalidated.
Unknown commit outcome is reconciled safely.
Expired idempotency retention does not permit blind automatic replay.
## 212. Mandatory Concurrency Tests
Simultaneous registration approval and rejection.
Simultaneous completion acceptance and rejection.
Simultaneous task modification.
Simultaneous task reassignment.
Task reassignment during employee deletion.
Role modification during assignment.
Concurrent email uniqueness conflict.
Concurrent OTP verification.
Concurrent query numbering.
Concurrent reply numbering.
Concurrent notification creation and clear-all.
Deadlock retry exhaustion.
Stale version rejection.
Transaction timeout handling.
## 213. Mandatory Security Tests
SQL injection attempts.
Broken object-level authorization.
Mass assignment attempts.
CSRF attacks.
Session fixation.
Session replay after revocation.
OTP replay.
OTP brute-force attempts.
Account enumeration.
Unauthorized private query retrieval.
Unauthorized notification retrieval.
Malicious sorting parameters.
Invalid cursor manipulation.
Oversized JSON payload.
Sensitive data leakage through errors.
Sensitive data leakage through logs.
Unauthorized role escalation.
Invalid Google callback.
## 214. Performance Testing
Representative testing shall include:
50 normal concurrent users.
100 peak concurrent users.
200 stress testing users.
100,000 synthetic tasks.
100,000 synthetic private queries.
Representative registration history.
Representative completion history.
Representative notification records.
Concurrent background email processing.
Normal synchronization polling.
Reconnection and polling bursts.
Complex employee deletion operations.
Performance testing shall use realistic authorized queries rather than unrestricted database reads.
## 215. API Contract Testing
Every documented endpoint shall be tested for:
Correct HTTP method.
Correct route.
Authentication requirement.
Authorization requirement.
Request validation.
Response schema.
Error schema.
Required headers.
Applicable pagination.
Applicable idempotency.
Applicable version checks.
Implementation behavior and OpenAPI documentation shall remain consistent.
## 216. API Acceptance Criteria
Requirement
Acceptance Condition
Critical API tests
100% passed
Authorization tests
100% passed
Critical business workflows
100% passed
API contract validation
All documented operations validated
Critical security vulnerabilities
Zero unresolved
Critical functional defects
Zero unresolved
Core business logic coverage
Minimum 80%
Performance
Approved targets demonstrated
Database integrity
No unexplained invariant violations
Recovery-related behavior
Required scenarios verified
Production acceptance shall require actual test execution and supporting evidence.

# PART W — API DESIGN REVIEW AND FINALIZATION
## 217. API Design Risk Register
Risk
Priority
Mitigation
Unauthorized task access
Critical
Centralized resource policies
Private communication leakage
Critical
Participant authorization
Duplicate business operations
High
Idempotency
Concurrent invalid task transitions
High
Versions and locking
Employee deletion inconsistency
Critical
Atomic local workflow
Restored deleted data exposure
Critical
Independent reconciliation
Stale frontend permissions
High
Revision synchronization
OTP abuse
High
Shared rate limits and atomic attempts
Session compromise
High
Secure cookies and revocation
Dashboard performance degradation
Medium
Authorized indexing and load testing
Notification destination leakage
High
Current authorization validation
Duplicate external email delivery
Medium
Outbox, fencing and provider idempotency
API documentation drift
High
Contract generation and tests
Database/API field mismatch
High
Schema reconciliation
## 218. Decisions Finalized in This Document
The following API-level decisions are established as the recommended design baseline:
REST architecture.
URL-based v1 versioning.
JSON camelCase contracts.
Standard success and error envelopes.
Secure cookie-based authentication.
CSRF token endpoint.
Explicit business transition endpoints.
Internal UUID resource paths.
BIGINT decimal string serialization.
Hybrid pagination.
Whitelisted sorting.
Structured filtering.
89-operation endpoint registry.
Centralized error code registry.
Explicit expected-version contracts.
Required idempotency for critical mutations.
Protected employee deletion previews.
Separate notification destination resolution.
OpenAPI 3.1 documentation target.
Proposed 500-scenario API testing allocation.
## 219. Outstanding Implementation Dependencies
The following items shall be completed before affected implementation or production acceptance:
Security
Exact session lifetime.
Exact inactivity timeout.
Recent reauthentication validity.
Password hashing parameters.
OTP verification proof mechanism.
Email normalization policy.
Rate-limit thresholds.
Cryptographic key management.
CSRF token lifecycle.
Protected preview token format.
Cursor integrity protection.
Database
Exact Prisma schema reconciliation.
Physical constraint manifest.
Foreign key and cascade verification.
Lock acquisition matrix.
Retention schedule reconciliation.
Database privilege matrix.
Infrastructure
Production domains.
Hosting provider.
Database sizing.
Reverse proxy configuration.
Independent deletion reconciliation.
Independent readable identifier high-water protection.
Monitoring and alerting infrastructure.
API Implementation
Executable NestJS controllers.
Complete request and response Zod schemas.
Authorization policy implementation.
Complete generated OpenAPI specification.
Repository implementation.
Workflow implementation.
API integration tests.
API security tests.
API load tests.
## 220. API Design Completion Checklist
Architecture
REST architecture defined. 
API versioning defined. 
URL conventions defined. 
HTTP method conventions defined. 
Response envelope defined. 
Error handling architecture defined. 
Business Modules
Authentication APIs designed. 
Registration APIs designed. 
Password recovery APIs designed. 
Profile APIs designed. 
Employee management APIs designed. 
Task management APIs designed. 
Completion verification APIs designed. 
Private query APIs designed. 
Dashboard APIs designed. 
Workload APIs designed. 
Notification APIs designed. 
Synchronization API designed. 
Technical Contracts
Validation standards defined. 
Pagination standards defined. 
Search standards defined. 
Sorting standards defined. 
Authorization matrix defined. 
Idempotency requirements defined. 
Concurrency contracts defined. 
Transaction requirements defined. 
API security requirements defined. 
Documentation and Testing
Endpoint registry defined. 
Representative request and response examples defined. 
OpenAPI documentation standards defined. 
Acceptance testing categories defined. 
Complete machine-readable OpenAPI specification generated. 
Executable API implementation completed. 
Automated API tests implemented. 
API security tests executed. 
Performance targets verified. 
Production acceptance completed. 
## 221. API Design Deliverable Registry
Deliverable
Status
Master API design specification
Prepared
API architectural standards
Defined
Endpoint registry
Defined
Module-wise API contracts
Defined at design level
Authorization matrix
Defined
Validation standards
Defined
Error code registry
Defined
Pagination and filtering standards
Defined
Transaction contracts
Defined
Idempotency contracts
Defined
Concurrency contracts
Defined
Security requirements
Defined
OpenAPI documentation standards
Defined
Acceptance test planning
Defined
Complete executable OpenAPI specification
Pending
API implementation
Pending
Automated test evidence
Pending
## 222. Final API Design Summary
Parameter
Final Baseline
Document ID
API-DES-001
Version
1.1
API architecture
REST
API version
v1
Backend
NestJS
Authentication
Server-side sessions
Database
PostgreSQL
ORM
Prisma
API operation count
89
Employee roles
4
Task statuses
5
Task priorities
2
Synchronization domains
9
Notification categories
6
Proposed API acceptance scenarios
500
Testing categories
41
API design sections
223
Implementation tests executed
0
Design status
DESIGN_BASELINE_PREPARED
Production acceptance
NOT_READY
## 223. Finalization and Next Stage
The API design establishes the intended communication contract between the frontend, backend, database and approved external services.
The API architecture shall preserve the existing functional requirements and 25-table database design.
No additional employee-facing business module is introduced.
The design shall serve as the primary reference for:
Backend development.
Frontend integration.
API contract implementation.
Security implementation.
Database integration.
API testing.
Client acceptance testing.
The API design documentation is prepared.
Exact source reconciliation, executable implementation, complete machine-readable OpenAPI documentation and actual verification remain pending.
Next Development Stage:
STAGE 15 — SECURITY ARCHITECTURE AND DESIGN.
END OF DOCUMENT

## Reconciliation history

08 December 2026: fully located and read API-DES-001 source; verified 88 original method/path pairs; renamed DASH-13 and added OPS-03, yielding 89. Restored original response envelope, UUID paths, decimal version serialization, Asia/Kolkata UI timezone and active-list filters. Reconciled CR-001 history/dashboard rules and manager OTP issuance. All related schema/authorization/proof/recovery contracts remain normative in TECH-REC-001 v1.1 and TECH-REC-002 v1.1.

## AUTH-004 — 12 December 2026 · Approved amendment

POST /api/v1/auth/google/link requires LINK intent. The existing Google callback validates the attempt without associating accounts. POST /api/v1/auth/google/link/confirm accepts attemptId and PREVIEW, CANCEL or CONFIRM. Only CSRF-protected CONFIRM writes the association. See API Documentation/v1.1/AUTH-004.openapi.json. The 89-operation baseline omitted CR-002 transfer and transfer-candidates. Controller comparison established 91 existing operations and 93 after the two approved additions. Callback and operation polling reuse existing routes.

## CR-003 · Assignee transfer authority · 15 December 2026

TRANSFER-01 GET /api/v1/tasks/{taskId}/transfer-candidates filters active recipients by the [CR-003 matrix](<../../Task Document/CURRENT_REQUIREMENTS.md>). TRANSFER-02 POST /api/v1/tasks/{taskId}/transfer rechecks the same policy under lock. Existing UUID, CSRF, Idempotency-Key and request body (replacementEmployeeId, expectedVersion) are unchanged. Non-assignees receive 404. Ineligible recipients receive 403, self-transfer 422, stale versions and invalid states 409. No reason field.

## CR-004 · Temporary employee chat · 17 December 2026

Under /api/v1/chat, GET employees, conversations, unread and messages, POST messages and read. See CR-004.openapi.json. Peer is an employee UUID. The session always supplies the other endpoint of the pair. A new eligible peer returns an empty history. The before cursor never grants access. The temporary unread projection is the only source of chat notices.
