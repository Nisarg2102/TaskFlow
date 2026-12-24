# Master LLD v1.1 — Consolidated and Corrected

Employee Visit and Task Management Software  
Prepared: 8 December 2026  
Status: **Conditionally approved at design level — final integrated review pending**

## Document control

The original 48 master chapter numbers are retained. The corrected requirements replace affected baseline functional text in place. Embedded correction subsection numbers are local to their correction ID: for example, COR-007 §20 is inside master §19. Approved correction status describes the decision, not evidence of implementation or production approval. Historical “pending integration” statements within COR-010 record the supplied approval gates; this version prepares that integration but does not self-certify final approval.

The final reconciliation governs email OTP timing and transaction boundaries. The corrected detailed text below applies these changes directly. No business functionality is introduced by this editorial consolidation. Source files remain unchanged. Supporting source hashes and the correction-to-chapter mapping are in `Reconciliation Review.md`.

### Controlling cross-module contract

All business mutations revalidate current authorization, record state and concurrency conditions inside their transaction. Persist mandatory business changes, in-app notifications, email outbox events, synchronization revisions and idempotency results together before commit. Failed mandatory persistence rolls back the operation. Only committed records are visible to other readers/workers; external delivery runs afterward and cannot reverse the business outcome.

Email change creates the initial OTP at initiation, including manager-initiated changes. The pending request lasts 24 hours; each OTP lasts five minutes, bounded by request expiry. Resend invalidates its predecessor without extending the request. The affected employee verifies; final verification rechecks both expiry boundaries, initiator authority, target eligibility and email uniqueness atomically with challenge consumption, email change, session revocation and security effects.

Unassigned is an assignment condition, not a task status. Under Review recovery is blocked until Current Assigner acceptance or rejection. Acceptance produces hidden Completed status where the assignee was deleted; rejection leaves an unassigned Reopened task eligible for recovery. Completed tasks personally assigned to deleted employees remain internally preserved and invisible to every role and aggregate. Deleting an Original Creator does not hide tasks of other active assignees.

Private queries have Open/Resolved states. Access requires original participation, current authorized task visibility and the applicable relationship rules. Closed relationship conversations remain read-only when still authorized and never reactivate, even when the same people are paired again. There is no Admin privacy override. The task query counter never resets.

### Chapter index

- §1 — Purpose
- §2 — Finalized Implementation Decisions
- §3 — Implementation Principles
- §4 — Application Structure
- §5 — Backend Layer Implementation
- §6 — Backend Module Inventory
- §7 — Module 01 — Authentication
- §8 — Module 02 — Authorization
- §9 — Module 03 — Account Security
- §10 — Module 04 — Registration
- §11 — Module 05 — Employee Management
- §12 — Module 06 — Task Management
- §13 — Task Lifecycle Service
- §14 — Module 07 — Task Assignment
- §15 — Module 08 — Completion Verification
- §16 — Module 09 — Private Queries
- §17 — Module 10 — Dashboard
- §18 — Module 11 — Notifications
- §19 — Module 12 — Profile
- §20 — Module 13 — Background Processing
- §21 — Module 14 — Database
- §22 — Module 15 — Infrastructure
- §23 — Repository Design
- §24 — Logical Read and Write Services
- §25 — Workflow Coordinator Design
- §26 — Transaction Management
- §27 — Record Identifier Strategy
- §28 — Concurrency Control
- §29 — Idempotency Implementation
- §30 — Shared API Contract Design
- §31 — Error Handling Design
- §32 — Frontend Low-Level Architecture
- §33 — Frontend Server-State Management
- §34 — Frontend Cache Invalidation Matrix
- §35 — Frontend Form Implementation
- §36 — Date and Time Implementation
- §37 — Backend Source Organization
- §38 — Module Dependency Rules
- §39 — Testing Strategy
- §40 — Critical Acceptance Test Matrix
- §41 — Implementation Performance Requirements
- §42 — Security Implementation Constraints
- §43 — Development and Code Quality Rules
- §44 — Implementation Rules for Codex
- §45 — Definition of Done for Individual Modules
- §46 — Low-Level Design Decision Records
- §47 — Pending Detailed Technical Decisions
- §48 — Finalization Statement




## 1. Purpose


This document defines the implementation-level architecture of the software.

It establishes the internal responsibilities, class structures, service interfaces, domain policies, repository responsibilities, workflow coordination, transaction management, concurrency protection, frontend architecture, background processing and testing requirements.

The document shall be used alongside the finalized:

Functional Requirements Document.

Non-Functional Requirements Document.

Technology Stack Specification.

High-Level Design Document.

Business Workflows.

Business Rules.

Role and Permission Matrix.

Exceptional Scenario Requirements.

Approved UI/UX Designs.

Implementation shall not independently introduce functionality outside the approved requirements.


## 2. Finalized Implementation Decisions


Category

Finalized decision

Repository design

Repository per major business entity

Transaction management

Explicit transaction context passing

Workflow coordinator organization

Separate workflows directory

Domain policy design

Dedicated reusable policy classes

Internal record identifiers

UUID v7

User-facing Task ID

Separate readable sequential identifier

Concurrency versioning

Integer version field

Task query numbering

Atomic per-task counter

Idempotency storage

PostgreSQL

Idempotency retention

24 hours

Worker polling interval

1 second

Worker batch size

20 events

Worker concurrency per replica

5 events

Maximum email delivery attempts

5 attempts

Frontend architecture

Feature-based architecture

Frontend server-state management

TanStack Query

Shared API contracts

Shared Zod schemas and TypeScript types

Error handling

Custom domain errors and global exception filter

Testing strategy

Jest, Vitest, Supertest, Testcontainers, Playwright and k6

Additional requirements

None


## 3. Implementation Principles


The software shall follow the following implementation principles:

Separation of concerns.

Single responsibility.

Explicit module boundaries.

Dependency injection.

Reusable business policies.

Centralized authorization.

Controlled database access.

Explicit transaction management.

Transactional consistency.

Secure default behaviour.

Record-level privacy.

Predictable error handling.

Independent testability.

Minimal unnecessary abstraction.

Consistent implementation conventions.

Maintainable and extensible code.

Requirements-driven development.

The implementation shall avoid unnecessary architectural complexity.


## 4. Application Structure


The software shall contain three separately deployable applications.

Application

Location

Responsibility

Frontend

apps/web

User interface and interaction

Backend API

apps/api

Authentication, authorization and business operations

Background Worker

apps/worker

Durable asynchronous processing

Shared packages shall support common technical requirements.

Package

Responsibility

packages/database

Prisma schema, migrations and database infrastructure

packages/shared

Shared types, constants and enumerations

packages/validation

Shared Zod schemas and API contracts

packages/config

Shared non-sensitive configuration and development tooling

Backend-only packages shall not be imported into browser-executed frontend code.


## 5. Backend Layer Implementation


### 5.1 Controller Layer

Controllers shall:

Receive HTTP requests.

Receive validated request parameters.

Retrieve authenticated actor context.

Invoke appropriate application services.

Return appropriate API responses.

Define endpoint-level authentication requirements.

Define applicable endpoint-level role restrictions.

Controllers shall not:

Execute complex business logic.

Directly access Prisma.

Independently modify database records.

Implement duplicate authorization policies.

Manage cross-module transactions.

### 5.2 Application Service Layer

Application services shall:

Coordinate individual business operations.

Invoke domain policies.

Invoke repositories.

Invoke workflow coordinators.

Manage applicable transaction boundaries.

Return authorized business results.

Produce applicable domain errors.

Application services shall not depend on HTTP-specific response objects.

### 5.3 Domain Policy Layer

Dedicated reusable policy classes shall implement business rules.

Domain policies shall:

Validate operational permissions.

Validate record visibility.

Validate task lifecycle conditions.

Validate assignment eligibility.

Validate employee management restrictions.

Validate private query participation.

Validate historical access conditions.

Validate account eligibility.

Policies shall be independently testable.

Policies should operate on explicitly supplied domain information wherever practical.

Policies shall not directly manage HTTP requests or independently commit database transactions.

### 5.4 Repository Layer

Repositories shall provide controlled database access.

Repositories shall:

Retrieve records.

Create records.

Update records.

Delete records.

Execute authorized filtering.

Execute database aggregation.

Support transaction-compatible operations.

Support conditional updates.

Support selective database locking where required.

Repositories shall not independently determine business permissions.

### 5.5 Workflow Coordination Layer

Workflow coordinators shall manage business operations involving multiple modules.

Workflow coordinators shall reside within a separate workflows directory.

Each coordinator shall manage a defined business operation rather than unrelated business functionality.


## 6. Backend Module Inventory


Module ID

Module

MOD-01

Authentication

MOD-02

Authorization

MOD-03

Account Security

MOD-04

Registration

MOD-05

Employee Management

MOD-06

Task Management

MOD-07

Task Assignment

MOD-08

Completion Verification

MOD-09

Private Queries

MOD-10

Dashboard

MOD-11

Notifications

MOD-12

Profile

MOD-13

Background Processing

MOD-14

Database

MOD-15

Infrastructure

Modules represent logical business boundaries within the modular monolith.

They shall not be implemented as independent business microservices.


## 7. Module 01 — Authentication


### 7.1 Purpose

Manage employee identity authentication and backend-managed sessions.

### 7.2 Internal Components

Component

Responsibility

AuthController

Authentication endpoints

AuthService

Authentication coordination

LocalAuthService

Email and password authentication

GoogleAuthService

Google OAuth/OIDC authentication

SessionService

Session lifecycle management

SessionRepository

PostgreSQL session persistence

SessionGuard

Protected request authentication

AccountEligibilityPolicy

Current account eligibility

GoogleIdentityRepository

External identity persistence

### 7.3 Method Responsibilities

Method

Responsibility

loginWithPassword()

Authenticate local credentials

initiateGoogleLogin()

Initiate Google authentication

handleGoogleCallback()

Validate Google authentication response

createSession()

Create a protected server-side session

validateSession()

Validate current session and account

getCurrentAccount()

Return authorized account information

revokeSession()

Revoke a specific session

revokeAllSessions()

Revoke applicable account sessions

logout()

Terminate the current session

### 7.4 Local Authentication Workflow

Receive login credentials.

Validate request structure.

Normalize applicable email information.

Retrieve the account.

Verify the password.

Validate account eligibility.

Validate registration status.

Create the appropriate session.

Return the protected session cookie.

Return authorized account information.

Authentication failures shall not unnecessarily disclose account existence.

### 7.5 Google Authentication Workflow

Initiate OAuth/OpenID Connect authentication.

Generate and validate applicable OAuth security parameters.

Receive the authorization callback.

Exchange the authorization code.

Validate the Google-issued identity information.

Resolve the securely linked account.

Validate registration approval and account eligibility.

Create an appropriate server-side session.

Return the protected session cookie.

Google authentication shall not bypass registration approval.

### 7.6 Session Implementation

Sessions shall be stored in PostgreSQL.

The browser shall receive an opaque cryptographically secure session credential through an appropriately configured HttpOnly cookie.

Each protected request shall validate:

Session existence.

Session expiration.

Session revocation.

Current account eligibility.

Current employee role.

Applicable authorization scope.

Application-issued JWT access tokens and refresh tokens shall not be implemented.

Google-issued JWT-formatted ID tokens may be verified exclusively for external identity authentication.

### 7.7 Critical Tests

Valid login.

Invalid credentials.

Expired session.

Revoked session.

Deleted employee session.

Modified employee role.

Pending applicant restrictions.

Rejected applicant restrictions.

Invalid Google authentication callback.

Unauthorized identity linking.

Logout.


## 8. Module 02 — Authorization


### 8.1 Purpose

Enforce role-based, record-level, operation-level and privacy-specific authorization.

### 8.2 Internal Components

Component

Responsibility

AuthorizationService

Authorization coordination

RolesGuard

Endpoint-level role validation

TaskVisibilityPolicy

Task visibility

TaskActionPolicy

Task operation authorization

AssignmentEligibilityPolicy

Employee assignment eligibility

EmployeeManagementPolicy

Employee management authorization

RegistrationReviewPolicy

Registration review authorization

QueryAccessPolicy

Private query authorization

HistoricalAccessPolicy

Historical record access

NotificationAccessPolicy

Notification ownership

AuthorizedTaskScopeBuilder

Authorized database query conditions

### 8.3 Method Responsibilities

Method

Responsibility

canViewTask()

Validate task visibility

canGenerateTask()

Validate task generation permission

canEditTask()

Validate editing authority

canReassignTask()

Validate reassignment authority

canDeleteTask()

Validate task deletion authority

canSubmitCompletion()

Validate completion submission authority

canVerifyCompletion()

Validate completion verification authority

canAccessQuery()

Validate individual conversation access

canManageEmployee()

Validate employee management authority

canModifyEmployeeRole()

Validate role modification authority

canDeleteEmployee()

Validate employee deletion authority

canReviewRegistration()

Validate registration review authority

buildAuthorizedTaskScope()

Construct authorized task query conditions

### 8.4 Authorization Evaluation Order

Validate authentication.

Validate account eligibility.

Validate endpoint-level role permission.

Validate record visibility.

Validate operation-specific authority.

Validate current business state.

Validate applicable privacy restrictions.

Revalidate transaction-sensitive conditions.

### 8.5 Task Assignment Hierarchy

Generator

Eligible assigned employees

Admin

HOD (Head), HOD and Member

HOD (Head)

Member

HOD

Member

Member

Cannot generate tasks

Employee deletion-related transfers shall follow separately approved exceptional rules.

### 8.6 Task Visibility

Assigned employee role

Admin

HOD (Head)

HOD

Member

HOD (Head)

All

Own

None

None

HOD

All

None

Own

None

Member

All

All

All

Own

The following restrictions shall override ordinary visibility:

Unassigned task restrictions.

Completed tasks personally assigned to deleted employees.

Private query confidentiality.

Historical conversation restrictions.

Restricted aggregate workload information.

### 8.7 Operation-Level Authorization

Task visibility shall not automatically authorize:

Editing.

Reassignment.

Deletion.

Completion verification.

Private query access.

Each operation shall validate its applicable Current Assigner or assigned employee relationship.

### 8.8 Authorized Query Scope

The AuthorizedTaskScopeBuilder shall construct reusable database filtering conditions.

The same visibility rules shall apply to:

Task Log.

My Tasks.

Task Details.

Dashboard.

Search.

Filters.

Workload.

Company analysis.

Recent tasks.

Applicable statistics.

Authorization shall occur before aggregation and pagination.

### 8.9 Critical Tests

Every role against every protected operation.

Direct unauthorized API requests.

Unauthorized task identifier access.

Unauthorized private query access.

Admin privacy override attempts.

Restricted HOD workload access.

Hidden completed task access.

Unassigned task access.

Permission changes during active sessions.


## 9. Module 03 — Account Security


### 9.1 Purpose

Manage credentials, password security, OTP verification and account recovery.

### 9.2 Internal Components

Component

Responsibility

AccountSecurityController

Security-related endpoints

PasswordService

Password hashing and verification

PasswordPolicy

Password requirement validation

CompromisedPasswordService

Compromised-password protection

OtpService

OTP lifecycle

PasswordRecoveryService

Password recovery

EmailVerificationService

Email ownership verification

OtpRepository

OTP persistence

CredentialRepository

Credential persistence

### 9.3 Method Responsibilities

hashPassword(): Securely hash a password.

verifyPassword(): Verify a supplied password.

validatePasswordPolicy(): Enforce approved password requirements.

checkCompromisedPassword(): Check compromised-password information.

generateOtp(): Generate a cryptographically secure OTP.

verifyOtp(): Validate the OTP and associated challenge.

invalidateOtp(): Invalidate consumed or superseded challenges.

requestPasswordReset(): Initiate password recovery.

resetPassword(): Complete authorized password recovery.

changePassword(): Modify an existing local password.

verifyEmail(): Verify email ownership.

OTP and recovery: six digits, five minutes, 60-second resend cooldown, five failures per challenge, secure generation/storage, defined account/purpose binding, durable attempt counting and cross-challenge rate limits. Superseded, expired or consumed challenges cannot authorize changes. Recovery uses safe account-independent responses, transactional challenge/outbox issuance and short-lived reset authorization. Successful reset updates the hash, consumes authorization, revokes sessions and persists security effects atomically. OTP verification alone never establishes an unrestricted employee session. Email change follows §19.


<a id="cor-001"></a>

## LLD CORRECTION 1 — PASSWORD POLICY RECONCILIATION

**Correction ID:** LLD-COR-001  
**Status:** Approved and Finalized  
**Priority:** High  
**Category:** Account Security and Requirements Reconciliation  
**Selected Option:** Option 3 — Length-Based Password Policy  
**Applicable LLD Sections:** §9.4, §9.7, §42

---

### 1. Purpose

This correction establishes a single authoritative password policy for the software and resolves inconsistencies between the previously approved functional requirements, Correction 15, Non-Functional Requirements and Low-Level Design.

The software shall implement a length-based password policy with compromised-password protection instead of mandatory character composition requirements.

---

### 2. Superseded Requirements

The following previously defined requirements shall no longer apply:

- Minimum password length of 8 characters.
- Minimum password length of 12 characters.
- Mandatory uppercase character.
- Mandatory lowercase character.
- Mandatory numeric character.
- Mandatory special character.
- Mandatory combination of different character categories.

All applicable documents shall use the revised password policy defined in this correction.

---

### 3. Finalized Password Policy

| Parameter | Finalized requirement |
|---|---|
| Minimum password length | 15 characters |
| Maximum supported password length | At least 64 characters |
| Mandatory uppercase character | No |
| Mandatory lowercase character | No |
| Mandatory numeric character | No |
| Mandatory special character | No |
| Spaces | Allowed |
| Passphrases | Allowed |
| Unicode characters | Supported |
| Compromised-password protection | Mandatory |
| Common-password protection | Mandatory |
| Password manager support | Required |
| Password pasting | Allowed |
| Forced periodic password changes | Not required |
| Password hashing algorithm | Argon2id |
| Plaintext password storage | Prohibited |
| Silent password truncation | Prohibited |
| Backend password validation | Mandatory |
| Frontend password validation | Required |

Employees may voluntarily use uppercase letters, lowercase letters, numbers and special characters.

The software shall not require a particular combination of these character categories.

---

### 4. Applicable Operations

The finalized password policy shall apply consistently to:

1. Employee registration using email and password.
2. Change Password functionality.
3. Forgot Password and Reset Password functionality.
4. Initial local password configuration.
5. Protected default account credential setup.
6. Any subsequently approved local password establishment operation.

The policy shall apply to all four roles:

- Admin.
- HOD (Head).
- HOD.
- Member.

Google-only accounts shall not be required to establish a local password unless an approved secure password establishment workflow is implemented.

---

### 5. Password Validation Rules

#### 5.1 Length Validation

The software shall reject passwords containing fewer than 15 characters.

The software shall support passwords containing at least 64 characters.

The exact maximum accepted length shall be finalized during Security Architecture Design.

Passwords exceeding the configured maximum shall be rejected with an appropriate validation message rather than silently truncated.

#### 5.2 Character Validation

The software shall permit passwords containing:

- Uppercase letters.
- Lowercase letters.
- Numbers.
- Special characters.
- Spaces.
- Supported Unicode characters.

The absence of any individual character category shall not independently cause password rejection.

#### 5.3 Passphrase Support

Employees shall be permitted to create passwords using multiple words or passphrases.

Passphrases shall remain subject to minimum length and compromised-password validation.

#### 5.4 Password Input Handling

The software shall not silently:

- Remove spaces.
- Trim password input.
- Change character case.
- Truncate password values.
- Modify password content.

Any Unicode normalization strategy shall be explicitly defined during Security Architecture Design and consistently applied during password establishment and verification.

---

### 6. Compromised-Password Protection

All newly established or modified local passwords shall be checked against an approved compromised-password and common-password blocklist.

A password shall be rejected if it is identified as:

- A commonly used password.
- A previously compromised password.
- A context-specific password included in the approved blocklist.

Meeting the minimum length requirement shall not override compromised-password protection.

The compromised-password checking mechanism shall not transmit plaintext passwords to an external service.

An approved privacy-preserving checking mechanism shall be used.

The exact provider, blocklist strategy and external service failure behaviour shall be finalized during Security Architecture Design.

---

### 7. Password Hashing and Storage

Passwords shall be hashed using Argon2id before database persistence.

The implementation shall:

- Generate an appropriate unique salt for each password.
- Use approved Argon2id configuration parameters.
- Store only the resulting password hash and required algorithm metadata.
- Verify passwords using the approved password hashing library.
- Support future hashing parameter upgrades.
- Prevent plaintext password persistence.

Passwords shall never be included in:

- Application logs.
- Technical monitoring.
- Notification records.
- Email messages.
- Outbox event payloads.
- API responses.
- Idempotency response records.
- Deletion accountability records.

Exact Argon2id memory, iteration and parallelism parameters shall be finalized during Security Architecture Design.

---

### 8. Frontend Implementation

The frontend shall use React Hook Form and shared Zod validation schemas.

Password interfaces shall provide:

- Minimum length validation.
- Maximum supported length validation.
- Appropriate password requirement information.
- Password visibility toggle.
- Password confirmation where applicable.
- Password mismatch validation.
- Password manager compatibility.
- Password pasting support.
- Accessible validation messages.

The frontend shall not display mandatory character composition checklists.

#### Recommended Password Requirement Text

"Use at least 15 characters. You can use a passphrase containing words, spaces, numbers or symbols. Common or compromised passwords are not permitted."

#### Recommended Validation Messages

| Condition | Message |
|---|---|
| Password too short | Password must contain at least 15 characters. |
| Password too long | Password exceeds the maximum supported length. |
| Compromised password | This password is commonly used or has appeared in a data breach. Please choose a different password. |
| Password mismatch | Passwords do not match. |
| Incorrect current password | The current password is incorrect. |

Final visual presentation shall follow the approved UI/UX designs.

---

### 9. Backend Implementation

The Account Security Module shall enforce the finalized password policy.

#### 9.1 Responsible Components

| Component | Responsibility |
|---|---|
| PasswordPolicy | Password length and policy validation |
| PasswordService | Password hashing and verification |
| CompromisedPasswordService | Common and compromised-password checking |
| CredentialRepository | Secure credential persistence |
| PasswordRecoveryService | Password recovery coordination |
| SessionService | Applicable session revocation |
| PasswordChangeCoordinator | Transactional password modification |
| Shared Zod schemas | Structural password validation |

#### 9.2 Method Responsibilities

- validatePasswordPolicy(): Validate approved password requirements.
- checkCompromisedPassword(): Check the password against approved blocklists.
- hashPassword(): Generate the secure Argon2id password hash.
- verifyPassword(): Verify a supplied password against the stored hash.
- changePassword(): Execute an authorized password modification.
- resetPassword(): Execute an authorized password recovery operation.
- revokeAllSessions(): Revoke applicable existing sessions.

Frontend validation shall not replace authoritative backend validation.

---

### 10. Password Establishment Workflow

The following sequence shall apply whenever a new local password is established:

1. Receive the password through a protected request.
2. Validate the request structure.
3. Validate the minimum password length.
4. Validate the configured maximum password length.
5. Validate password confirmation where applicable.
6. Check common and compromised-password information.
7. Reject the password if any applicable validation fails.
8. Generate the Argon2id password hash.
9. Persist the credential through the authorized business operation.
10. Complete the corresponding registration, recovery or credential establishment workflow.

No mandatory character composition validation shall occur.

---

### 11. Password Change Workflow

1. Authenticate the current employee.
2. Validate account eligibility.
3. Verify the current password.
4. Validate the new password against the finalized policy.
5. Validate password confirmation.
6. Check compromised-password information.
7. Generate the new Argon2id password hash.
8. Begin the database transaction.
9. Revalidate applicable credential and account conditions.
10. Update the stored password hash.
11. Revoke applicable existing sessions.
12. Create applicable security notification records and outbox events.
13. Commit the transaction.
14. Require authentication again according to the approved session workflow.

A failed password change shall not replace the existing credential.

---

### 12. Password Recovery Workflow

The existing approved OTP-based password recovery workflow shall remain unchanged except for the revised password validation policy.

The recovery operation shall continue to require:

- Valid password recovery authorization.
- Secure OTP verification.
- OTP expiration enforcement.
- OTP attempt restrictions.
- Single-use recovery authorization.
- New password validation.
- Compromised-password protection.
- Argon2id hashing.
- Applicable session revocation.

Successful OTP verification shall not bypass the finalized password policy.

---

### 13. Existing Password Verification

Ordinary login shall verify the supplied password against the stored credential hash.

The software shall not reject an otherwise valid existing credential solely because it does not satisfy a newly introduced password establishment policy.

The revised policy shall be enforced when a password is established, changed or reset.

Since the software is currently in the design stage, all newly provisioned local credentials shall follow the finalized 15-character policy.

Any future migration involving existing credentials shall require an explicitly defined migration strategy.

---

### 14. Periodic Password Changes

The software shall not require employees to change passwords solely because a predetermined time interval has elapsed.

Password changes or resets may be required when:

- A credential is suspected to be compromised.
- A credential is confirmed to be compromised.
- An approved security incident response requires credential replacement.

The software shall not introduce unnecessary password expiration requirements.

---

### 15. Password Policy Examples

The following examples demonstrate structural validation only.

All structurally valid passwords remain subject to compromised-password checking.

| Example | Length | Structural result |
|---|---:|---|
| Task@123 | 8 | Rejected |
| TaskSoftware | 12 | Rejected |
| TaskManager@2026 | 15 | Accepted |
| abcdefghijklmno | 15 | Accepted structurally |
| green river quiet morning | 25 | Accepted structurally |
| 123456789012345 | 15 | Accepted structurally |
| MySecureTask@2026 | 16 | Accepted structurally |

Structurally valid but common or compromised passwords shall still be rejected.

These examples are illustrative and shall not be used as actual account passwords.

---

### 16. Security Requirements

The revised password policy shall operate alongside existing security requirements:

- HTTPS communication.
- Backend-managed PostgreSQL sessions.
- Secure HttpOnly cookies.
- Applicable CSRF protection.
- Authentication rate limiting.
- Secure OTP generation.
- Password recovery restrictions.
- Account eligibility validation.
- Session revocation.
- Secure credential storage.
- Sensitive log redaction.
- Protected account restrictions.

The removal of mandatory character composition requirements shall not remove any other approved authentication or account security controls.

---

### 17. Acceptance Test Cases

| Test ID | Test scenario | Expected result |
|---|---|---|
| LLD-COR-001-TC-01 | Password contains 8 characters | Rejected |
| LLD-COR-001-TC-02 | Password contains 12 characters | Rejected |
| LLD-COR-001-TC-03 | Password contains 14 characters | Rejected |
| LLD-COR-001-TC-04 | Password contains 15 characters and passes blocklist validation | Accepted |
| LLD-COR-001-TC-05 | Valid password contains no uppercase characters | Accepted |
| LLD-COR-001-TC-06 | Valid password contains no lowercase characters | Accepted |
| LLD-COR-001-TC-07 | Valid password contains no numbers | Accepted |
| LLD-COR-001-TC-08 | Valid password contains no special characters | Accepted |
| LLD-COR-001-TC-09 | Valid passphrase contains spaces | Accepted |
| LLD-COR-001-TC-10 | Valid password contains 64 characters | Accepted |
| LLD-COR-001-TC-11 | Password exceeds configured maximum | Rejected without truncation |
| LLD-COR-001-TC-12 | Password satisfies length but appears in compromised-password blocklist | Rejected |
| LLD-COR-001-TC-13 | Password satisfies length but appears in common-password blocklist | Rejected |
| LLD-COR-001-TC-14 | Password confirmation does not match | Rejected |
| LLD-COR-001-TC-15 | Frontend validation is bypassed | Backend enforces policy |
| LLD-COR-001-TC-16 | Employee pastes a valid password | Allowed |
| LLD-COR-001-TC-17 | Employee uses a password manager | Supported |
| LLD-COR-001-TC-18 | Password contains leading or trailing spaces | No silent trimming |
| LLD-COR-001-TC-19 | Successful password establishment | Argon2id hash persisted |
| LLD-COR-001-TC-20 | Password change fails validation | Existing credential preserved |
| LLD-COR-001-TC-21 | Successful password reset | Applicable sessions revoked |
| LLD-COR-001-TC-22 | Successful password change | Applicable sessions revoked |
| LLD-COR-001-TC-23 | Employee has not changed password for an extended period | No automatic periodic expiration |
| LLD-COR-001-TC-24 | Google-only account without local password | No mandatory local password establishment |
| LLD-COR-001-TC-25 | Password appears in technical logs | Security test fails |
| LLD-COR-001-TC-26 | Valid supported Unicode password | Accepted and consistently verified |

Acceptance of structurally valid passwords assumes that all other applicable validation requirements are satisfied.

---

### 18. Required Document Synchronization

The following documents and specifications shall be updated wherever conflicting password requirements exist:

| Document | Required modification |
|---|---|
| Functional Requirements Document | Replace previous password policy |
| Correction 15 — Account Security | Supersede 8-character composition-based policy |
| Non-Functional Requirements | Replace 12-character minimum with 15 characters |
| Authentication Workflow | Apply revised password validation |
| Registration Workflow | Apply revised password validation |
| Change Password Workflow | Apply revised password validation |
| Forgot Password Workflow | Apply revised password validation |
| Exceptional Scenario Requirements | Update password validation scenarios |
| LLD §9.4 | Replace password requirements |
| LLD §9.7 | Update Account Security tests |
| LLD §42 | Update security implementation constraints |
| UI/UX Designs | Remove mandatory composition checklist if present |
| Acceptance Test Specifications | Replace obsolete password test expectations |
| Security Architecture | Use finalized policy as authoritative baseline |
| API Contracts | Implement revised password validation |
| Shared Zod Schemas | Implement revised structural validation |

The previously approved password policies shall remain identifiable as superseded decisions but shall not remain active implementation requirements.

---

### 19. Implementation Rules for Codex

Codex shall:

1. Implement a minimum password length of 15 characters.
2. Support passwords containing at least 64 characters.
3. Avoid mandatory character composition requirements.
4. Support passphrases and spaces.
5. Support approved Unicode handling.
6. Implement compromised-password protection.
7. Implement common-password protection.
8. Use Argon2id for password hashing.
9. Permit password pasting.
10. Support password managers.
11. Avoid forced periodic password changes.
12. Prevent plaintext password storage.
13. Prevent password logging.
14. Prevent silent password truncation.
15. Reuse centralized password validation logic.
16. Enforce backend validation independently.
17. Preserve approved OTP and session security workflows.
18. Implement applicable automated acceptance tests.
19. Report any remaining conflicting password requirements.
20. Avoid independently introducing additional password restrictions.

---

### 20. Pending Security Architecture Decisions

The following technical parameters shall be finalized during Security Architecture Design:

- Exact maximum accepted password length.
- Argon2id memory cost.
- Argon2id iteration count.
- Argon2id parallelism.
- Compromised-password checking provider.
- Common-password blocklist implementation.
- Compromised-password service failure handling.
- Unicode normalization strategy.
- Authentication rate limits.
- Password hashing parameter upgrade strategy.

These pending technical decisions shall not independently change the approved minimum password length or introduce mandatory character composition requirements.

---

### 21. Finalization Statement

The software shall implement a minimum password length of 15 characters without mandatory uppercase, lowercase, numeric or special-character composition requirements.

The software shall support passwords containing at least 64 characters, passphrases, spaces, supported Unicode characters, password managers and password pasting.

Common and compromised passwords shall be rejected.

Local passwords shall be securely hashed using Argon2id.

Forced periodic password changes shall not be required.

The finalized password policy shall apply consistently across all applicable local credential establishment, registration, password change and password recovery operations.

This correction supersedes the previous password requirements defined in Correction 15, the Non-Functional Requirements Document and the Low-Level Design Document.

LLD Correction 1 is approved and finalized.

**End of Correction Document**



## 10. Module 04 — Registration


### 10.1 Purpose

Manage registration requests, approval, rejection and employee activation.

### 10.2 Internal Components

Component

Responsibility

RegistrationController

Registration endpoints

RegistrationReadService

Request retrieval

RegistrationWriteService

Registration operations

RegistrationPolicy

Registration eligibility

RegistrationRepository

Registration persistence

RegistrationApprovalCoordinator

Atomic approval and activation

RegistrationRejectionCoordinator

Rejection coordination

### 10.3 Method Responsibilities

createRegistrationRequest()

getRegistrationStatus()

listRegistrationRequests()

getRegistrationDetails()

approveRegistration()

rejectRegistration()

reapplyForRegistration()

getRegistrationStatistics()


<a id="cor-009"></a>

## LLD CORRECTION 9 — REGISTRATION REAPPLICATION

**Correction ID:** LLD-COR-009  
**Status:** Approved and Finalized  
**Priority:** Medium  
**Category:** Employee Registration, Reapplication, Account Identity, Approval Management, Authentication and Historical Data Integrity.

---

### 1. Purpose

This correction establishes the complete implementation requirements governing registration reapplication, applicant identity preservation, registration request identity generation, historical registration records, restricted applicant access, approval and rejection workflows.

The correction shall ensure consistent implementation across:

- Employee Registration.
- Registration Reapplication.
- Authentication.
- Account Security.
- Email Verification.
- Session Management.
- Request Log.
- Request Details.
- Employee Management.
- Role-Based Access Control.
- Dashboard.
- Notification Management.
- Database Integrity.
- Transaction Management.
- Concurrency Management.
- Idempotency.
- Frontend Cache Invalidation.
- Cross-Session Synchronization.

This correction shall supersede incomplete or conflicting registration reapplication requirements in the original Low-Level Design.

---

### 2. Approved Implementation Decisions

| Decision | Finalized requirement |
|---|---|
| Reapplication eligibility | Latest registration request is Rejected |
| Applicant account identity | Reuse existing identity |
| Internal Request ID | New UUIDv7 |
| Readable Request ID | New unique identifier |
| Previous requests | Preserve unchanged |
| New request status | Pending |
| Full Name | Editable |
| Requested Role | Editable |
| Email | Read-only |
| Existing password | Reused where applicable |
| Existing Google identity | Reused where securely linked |
| Email verification | Reuse existing valid verification |
| Invalid or absent verification | Complete verification before reapplication |
| Applicant registration history | Latest request only |
| Reviewer registration history | Previous attempts within existing Request Details |
| Maximum reapplication attempts | Unlimited |
| Mandatory business waiting period | None |
| Technical rate limiting | Mandatory |
| Maximum simultaneous Pending requests | One per applicant |
| Pending request editing | Prohibited |
| Pending request withdrawal | Prohibited |
| Approval authority | Admin and HOD (Head) |
| Rejection authority | Admin and HOD (Head) |
| Rejection reason | Optional |
| Account access following approval | Fresh login required |
| Existing restricted sessions after approval | Revoked |
| Permanently deleted employee registration | New account identity and approval |
| Idempotency retention | 24 hours |
| Additional requirements | None |

---

### 3. Fundamental Business Principles

The software shall enforce the following principles:

1. Rejected applicants shall be permitted to reapply.
2. Reapplication shall reuse the existing applicant account identity.
3. Every reapplication shall create a new registration request.
4. Every registration request shall have a unique Request ID.
5. Previous registration requests shall remain unchanged.
6. Reapplication shall not create duplicate employee accounts.
7. Reapplication shall not automatically activate an applicant.
8. Every new registration request shall initially receive Pending status.
9. Only Admin and HOD (Head) shall approve or reject registration requests.
10. Applicants shall not receive employee permissions before approval.
11. Existing valid email verification shall be reusable.
12. Applicants shall be permitted to modify Full Name and Requested Role during reapplication.
13. The existing verified email shall remain read-only.
14. Applicants shall be permitted unlimited reapplication attempts.
15. No mandatory business-level waiting period shall apply.
16. Technical rate limiting and abuse prevention shall remain mandatory.
17. Multiple simultaneous Pending requests shall be prohibited.
18. Pending requests shall not be editable or withdrawable.
19. Applicants shall only see their latest registration request.
20. Authorized reviewers shall see previous attempts within existing Request Details.
21. Approval shall revoke existing restricted applicant sessions.
22. Newly approved employees shall authenticate again.
23. Permanently deleted employee identities shall never be restored through registration.
24. Required business records, notifications, synchronization revisions and idempotency results shall remain transactionally consistent.
25. All previously approved business requirements shall remain preserved.

---

### 4. Registration Status Model

The software shall support exactly three registration request statuses.

| Status | Description |
|---|---|
| Pending | Registration request awaiting review |
| Approved | Registration request successfully approved |
| Rejected | Registration request rejected |

Reapplication shall represent a business operation rather than a registration status.

The software shall not introduce:

- Reapplied.
- Resubmitted.
- Withdrawn.
- Cancelled.
- Suspended.
- Under Review.

Each registration request shall have an independent lifecycle.

---

### 5. Registration Status Transitions

| Current status | Operation | Result |
|---|---|---|
| No existing request | Initial registration | New Pending request |
| Pending | Approve | Approved |
| Pending | Reject | Rejected |
| Rejected | Reapply | New Pending request |
| Approved | Reapply | Prohibited |
| Pending | Reapply | Prohibited |
| Rejected | Approve previous request | Prohibited |
| Approved | Reject previous request | Prohibited |

Reapplication shall not modify the status of a previous Rejected request.

Approved and Rejected shall be terminal statuses for an individual registration request.

A new registration request shall be required for every legitimate reapplication.

---

### 6. Account Identity and Registration Request Identity

The software shall maintain a distinction between applicant accounts and registration requests.

| Attribute | Applicant account | Registration request |
|---|---|---|
| Internal identity | Immutable account UUIDv7 | Unique request UUIDv7 |
| Readable Request ID | Not applicable | Required |
| Authentication credentials | Associated with account | Not stored |
| Email verification | Associated with account | Verified email snapshot |
| Requested Role | Not authoritative employee role | Request-specific value |
| Approval decision | Determines account eligibility | Request-specific decision |
| Historical attempts | Associated through account identity | Individually preserved |
| Reused during reapplication | Yes | No |

One applicant account may have multiple historical registration requests.

One applicant account shall not have multiple simultaneous Pending registration requests.

Approval shall activate the existing applicant account rather than create another account.

---

### 7. Reapplication Eligibility

An applicant shall be eligible to reapply only when all applicable conditions are satisfied:

1. The applicant successfully authenticates.
2. The applicant account exists.
3. The account has not been permanently deleted.
4. The account is not an approved employee account.
5. The latest registration request has Rejected status.
6. No Pending registration request exists for the account.
7. The account has valid email verification.
8. The applicant satisfies applicable security restrictions.
9. The operation satisfies technical rate-limit requirements.

The backend shall determine reapplication eligibility using authoritative account and registration information.

Frontend eligibility checks shall not replace backend enforcement.

---

### 8. Reapplication Eligibility Matrix

| Applicant condition | Reapplication permitted |
|---|---|
| Latest request is Rejected | Yes |
| Latest request is Pending | No |
| Latest request is Approved | No |
| Existing account is an approved employee | No |
| Applicant is unauthenticated | No |
| Email verification is invalid | No, until verified |
| Email verification is absent | No, until verified |
| Account is permanently deleted | No |
| Applicant has multiple previous rejections | Yes |
| Applicant was rejected recently | Yes |
| Technical rate limit exceeded | Temporarily restricted |
| Protected Admin account | No |
| Protected Head account | No |

A permanently deleted employee may complete new registration under a new account identity when otherwise eligible.

---

### 9. Registration Request Identity Generation

Every initial registration and reapplication shall receive:

- A unique internal registration request UUIDv7.
- A unique readable Request ID.
- A backend-generated submission timestamp.
- An initial Pending status.
- A reference to the applicable applicant account.
- Request-specific submitted information.

The internal Request ID shall remain immutable.

The readable Request ID shall remain immutable.

Previously allocated Request IDs shall never be reused.

The exact readable identifier format and sequence implementation shall be finalized during Database Design.

Illustrative identifiers:

- REQ-000001.
- REQ-000002.
- REQ-000003.

These formats are illustrative and do not establish the final physical identifier convention.

---

### 10. Reapplication Identity Example

Consider an applicant with account identity ACCOUNT-A.

| Request ID | Account identity | Requested Role | Status |
|---|---|---|---|
| REQ-000101 | ACCOUNT-A | HOD | Rejected |
| REQ-000145 | ACCOUNT-A | HOD | Rejected |
| REQ-000180 | ACCOUNT-A | Member | Pending |

The software shall maintain:

- One applicant account.
- Three independent registration requests.
- Two historical rejected requests.
- One current Pending request.

If REQ-000180 is approved, ACCOUNT-A shall become an approved Member employee.

The previous rejected requests shall remain unchanged.

---

### 11. Historical Registration Request Preservation

The software shall preserve every successfully submitted registration request under the approved historical retention requirements.

| Historical information | Required behaviour |
|---|---|
| Internal Request ID | Preserve |
| Readable Request ID | Preserve |
| Applicant account reference | Preserve |
| Submitted Full Name | Preserve |
| Submitted Email | Preserve |
| Requested Role | Preserve |
| Registration submission timestamp | Preserve |
| Final registration status | Preserve |
| Reviewer identity | Preserve |
| Decision timestamp | Preserve |
| Rejection reason | Preserve when provided |

Reapplication shall not overwrite, replace or delete historical registration requests.

Historical request information shall represent the information submitted during the corresponding application attempt.

---

### 12. Registration Snapshot Independence

Registration request snapshots shall remain independent of subsequent employee profile modifications.

For example:

An applicant initially submits:

- Full Name: Employee A.
- Email: employee@example.com.
- Requested Role: HOD.

The application is rejected.

The applicant subsequently submits:

- Full Name: Employee A Kumar.
- Email: employee@example.com.
- Requested Role: Member.

The second application is approved.

The original request shall continue to display Employee A and HOD.

The second request shall display Employee A Kumar and Member.

Subsequent authorized employee name changes, email changes or role modifications shall not overwrite either historical request.

---

### 13. Reapplication Form Fields

The reapplication form shall contain the approved existing registration information.

| Field | Initial value | Editable |
|---|---|---|
| Full Name | Latest rejected request's submitted name | Yes |
| Email | Existing verified account email | No |
| Requested Role | Latest rejected request's requested role | Yes |
| Previous Request ID | Latest rejected Request ID | No |
| Previous rejection reason | Existing reason, if provided | No |

The existing authentication credential shall remain associated with the account.

Password creation shall not be required solely because the applicant is reapplying.

The software shall not introduce additional mandatory reapplication business fields.

---

### 14. Full Name Modification During Reapplication

The applicant shall be permitted to modify their Full Name before submitting a new registration request.

The Full Name shall follow the approved validation requirements established in LLD Correction 7.

The software shall:

- Initialize the field using the latest rejected request.
- Permit valid name corrections.
- Reject missing or invalid names.
- Apply approved normalization.
- Prevent silent truncation.
- Safely render user-entered text.
- Preserve the previous registration request's submitted name.
- Store the newly submitted name in the new request.

The newly submitted Full Name shall become the employee's approved profile name only after successful approval.

The employee profile restrictions established in LLD Correction 7 shall apply after account activation.

---

### 15. Requested Role Modification During Reapplication

The applicant shall be permitted to modify the Requested Role.

| Role | Available |
|---|---|
| Admin | No |
| HOD (Head) | No |
| HOD | Yes |
| Member | Yes |

The software shall permit an applicant to:

- Retain a previously requested HOD role.
- Change a previously requested HOD role to Member.
- Retain a previously requested Member role.
- Change a previously requested Member role to HOD.

The requested role shall not become the applicant's effective employee role before approval.

Changing the requested role shall not modify any previous registration request.

---

### 16. Read-Only Email Behaviour

The reapplication form shall display the existing verified account email as read-only.

The applicant shall not be permitted to:

- Enter a replacement email through reapplication.
- Override the existing account email through API parameters.
- Submit a different email as the registration request email.
- Bypass verification using client-provided information.
- Change the account identity associated with the request.

The backend shall derive the registration request's submitted email from the authenticated account.

Email modification shall not be introduced as part of the reapplication workflow.

---

### 17. Email Verification Reuse

The software shall reuse existing valid email verification during reapplication.

A new OTP challenge shall not be mandatory solely because:

- A previous registration request was rejected.
- The applicant is submitting another request.
- The applicant changes their Full Name.
- The applicant changes their Requested Role.
- The applicant has multiple previous registration attempts.

The backend shall verify that the existing verification remains applicable to the current account email.

A historical verification record for a different email shall not satisfy this requirement.

---

### 18. Email Verification Exceptions

A new verification operation shall be required when:

- Existing email verification is absent.
- Existing verification has been invalidated.
- The verified email no longer matches the account email.
- The verification condition is otherwise invalid under approved security policies.

The software shall not accept a new registration request until the required verification has been successfully completed.

Applicable OTP verification shall follow the previously approved account security requirements.

| OTP parameter | Approved requirement |
|---|---|
| OTP length | 6 digits |
| OTP validity | 5 minutes |
| Resend interval | 60 seconds |
| Maximum attempts per challenge | 5 |
| OTP reuse | Prohibited |
| Plaintext OTP logging | Prohibited |

Additional technical rate limits shall be finalized during Security Architecture.

---

### 19. Email and Password Authentication

Applicants registered using email and password shall authenticate using their existing credentials.

The workflow shall be:

1. Applicant opens Login.
2. Applicant enters existing email.
3. Applicant enters existing password.
4. Backend validates authentication.
5. Backend retrieves the existing account.
6. Backend determines account eligibility.
7. Backend establishes restricted applicant access.
8. Software displays the latest registration request.
9. Rejected applicants receive the Reapply action when eligible.

Reapplication shall not create a new password credential.

Password recovery shall remain available through the approved account recovery workflow.

All local password operations shall follow LLD Correction 1.

---

### 20. Google Authentication

Applicants registered through Google shall authenticate using the approved Google authentication flow.

The software shall:

1. Validate the Google authentication response.
2. Resolve the securely linked existing Google identity.
3. Retrieve the associated applicant account.
4. Determine current account eligibility.
5. Establish restricted applicant access.
6. Display the latest registration request.
7. Permit reapplication when eligible.

The software shall not create another account when the authenticated Google identity is already securely linked to an existing live account.

The software shall not automatically link accounts solely because their email addresses match.

Google-only applicants shall not be required to establish a local password solely to reapply.

Google identity verification and account linking shall follow the approved authentication architecture.

---

### 21. Restricted Applicant Sessions

Successful authentication shall not independently grant employee permissions.

The software shall distinguish between:

- Authenticated restricted applicant sessions.
- Authenticated approved employee sessions.

A restricted applicant session shall only permit explicitly authorized registration and account security operations.

The backend shall enforce account eligibility independently of authentication success.

An applicant requesting HOD shall not receive HOD permissions before approval.

An applicant requesting Member shall not receive Member permissions before approval.

---

### 22. Restricted Applicant Permission Matrix

| Functionality | Pending applicant | Rejected applicant |
|---|---|---|
| Authenticate | Yes | Yes |
| View latest registration request | Yes | Yes |
| View latest rejection reason | Not applicable | Yes, if provided |
| Reapply | No | Yes, when eligible |
| Edit Pending request | No | No |
| Withdraw Pending request | No | No |
| Delete registration request | No | No |
| View all historical attempts | No | No |
| Complete required email verification | Yes, when applicable | Yes, when applicable |
| Password recovery | Yes, when applicable | Yes, when applicable |
| Logout | Yes | Yes |
| Dashboard | No | No |
| Generate Task | No | No |
| My Tasks | No | No |
| Task Log | No | No |
| Request Log | No | No |
| Employee Management | No | No |
| Internal Notifications page | No | No |
| Employee My Profile | No | No |
| Private task queries | No | No |
| Completion verification | No | No |

Restricted applicant sessions shall not be treated as ordinary employee sessions.

---

### 23. Applicant Registration History Visibility

Applicants shall only be permitted to view their latest registration request.

The restricted registration interface shall display applicable information such as:

- Latest Request ID.
- Submitted Full Name.
- Submitted Email.
- Requested Role.
- Registration submission date.
- Current registration status.
- Decision date, when applicable.
- Rejection reason, when provided.
- Reapply action, when eligible.
- Logout action.

The software shall not expose all previous registration attempts to the applicant.

The applicant shall not receive a separate registration history page.

Backend authorization shall prevent retrieval of previous requests through direct identifier manipulation.

---

### 24. Rejected Applicant Interface

When the latest registration request has Rejected status, the software shall display:

- Registration Rejected status.
- Latest Request ID.
- Submitted registration information.
- Applicable decision date.
- Optional rejection reason.
- Reapply action.
- Logout action.

The Reapply action shall only be available when the applicant satisfies applicable eligibility requirements.

If the reviewer did not provide a rejection reason, the software shall not fabricate one.

The interface shall follow the approved Stitch designs and existing restricted registration experience.

---

### 25. Pending Applicant Interface

When the latest registration request has Pending status, the software shall display:

- Registration Pending status.
- Latest Request ID.
- Submitted Full Name.
- Submitted Email.
- Requested Role.
- Registration submission date.
- Appropriate awaiting-review information.
- Logout action.

The software shall not display:

- Reapply action.
- Edit Request action.
- Withdraw Request action.
- Delete Request action.
- Employee navigation.
- Employee Dashboard.

The applicant shall remain restricted until the request is approved.

---

### 26. Reapplication Attempt Policy

The software shall permit unlimited legitimate reapplication attempts.

No business-level maximum attempt count shall be introduced.

No mandatory business-level waiting period shall apply following rejection.

| Scenario | Required behaviour |
|---|---|
| First rejection | Reapplication permitted |
| Second rejection | Reapplication permitted |
| Multiple historical rejections | Reapplication permitted |
| Rejection occurred recently | Reapplication permitted |
| Existing Pending request | Reapplication prohibited |
| Technical rate limit exceeded | Temporarily restrict operation |

Previous rejection count shall not independently determine reapplication eligibility.

The software shall not automatically blacklist an applicant solely because of repeated legitimate registration rejections.

---

### 27. Technical Rate Limiting and Abuse Prevention

Unlimited business-level reapplication attempts shall not imply unlimited API request frequency.

The software shall enforce applicable:

- Authentication rate limits.
- Registration submission rate limits.
- Reapplication rate limits.
- Email verification rate limits.
- OTP resend restrictions.
- Password recovery rate limits.
- Duplicate submission protection.
- Request payload limits.
- Automated abuse prevention.

Rate limiting shall operate consistently across application replicas.

Exact thresholds, rate-limit windows, storage mechanisms and abuse response policies shall be finalized during Security Architecture.

Technical rate limits shall not be represented as permanent business-level reapplication bans.

---

### 28. Complete Reapplication Workflow

1. Applicant opens Login.
2. Applicant authenticates using existing credentials or Google.
3. Backend validates authentication.
4. Backend resolves the existing applicant identity.
5. Backend retrieves the latest registration request.
6. Backend determines that the latest request is Rejected.
7. Software displays restricted registration status.
8. Applicant selects Reapply.
9. Backend validates preliminary reapplication eligibility.
10. Frontend initializes Full Name from the latest rejected request.
11. Frontend displays the existing account email as read-only.
12. Frontend initializes Requested Role from the latest rejected request.
13. Applicant modifies Full Name if required.
14. Applicant modifies Requested Role if required.
15. Backend validates existing email verification.
16. Applicant completes verification if existing verification is invalid or absent.
17. Applicant selects Submit New Registration Request.
18. Frontend validates editable fields.
19. Frontend establishes the applicable idempotency key.
20. Frontend prevents unnecessary duplicate submissions.
21. Backend authenticates the requesting applicant.
22. Backend validates account eligibility.
23. Backend validates request structure.
24. Backend validates submitted Full Name.
25. Backend validates Requested Role.
26. Backend derives the existing account email.
27. Backend begins the applicable business transaction.
28. Backend protects applicable account and registration records.
29. Backend revalidates applicant eligibility.
30. Backend revalidates email verification.
31. Backend resolves applicable idempotency state.
32. Backend confirms the latest registration request is Rejected.
33. Backend confirms no existing Pending request.
34. Backend generates a new internal registration request identity.
35. Backend allocates a new readable Request ID.
36. Backend creates a new Pending registration request.
37. Backend preserves all previous registration requests.
38. Backend persists required Admin and Head notifications.
39. Backend persists applicable external email outbox events.
40. Backend persists required synchronization revisions.
41. Backend persists the applicable idempotency result.
42. Database transaction commits.
43. Backend returns confirmed successful reapplication.
44. Frontend displays the new Request ID.
45. Frontend displays Pending registration status.
46. Frontend removes the Reapply action.
47. Authorized Admin and Head sessions receive updated registration information.
48. The new registration request awaits approval or rejection.

---

### 29. Pending Request Restrictions

After successful reapplication, the new Pending request shall become immutable to the applicant.

| Operation | Permitted |
|---|---|
| View current Pending request | Yes |
| Change submitted Full Name | No |
| Change submitted Email | No |
| Change Requested Role | No |
| Withdraw request | No |
| Delete request | No |
| Submit another registration request | No |
| Logout | Yes |

The applicant shall not bypass these restrictions through direct API requests.

Admin and Head shall not modify submitted registration information while reviewing the request.

They shall only perform the approved decision operations.

---

### 30. Maximum Simultaneous Pending Requests

The software shall enforce a maximum of one Pending registration request per applicant account.

This restriction shall apply across:

- Multiple browser tabs.
- Multiple devices.
- Concurrent API requests.
- Repeated button clicks.
- Requests using different idempotency keys.
- Network retries.
- Multiple backend application replicas.

Frontend button disabling alone shall not satisfy this requirement.

Transactional application validation and database-level integrity protection shall enforce the restriction.

---

### 31. Request Log Integration

Admin and Head shall retain authorized access to all registration requests through Request Log.

Each application attempt shall appear as an independent record.

| Field | Requirement |
|---|---|
| Request ID | Unique per request |
| Full Name | Request-specific submitted name |
| Email | Request-specific submitted email |
| Requested Role | Request-specific requested role |
| Registration Date | Request-specific submission date |
| Status | Pending, Approved or Rejected |
| Reviewed By | Applicable reviewer |
| Decision Date | Applicable decision timestamp |
| Action | According to current request status |

Reapplication shall not replace the previous rejected row in Request Log.

No additional mandatory Request Log columns shall be introduced.

---

### 32. Request Log Search, Filtering and Sorting

The existing approved Request Log functionality shall remain applicable to every registration attempt.

Authorized reviewers shall be permitted to:

- Search by Request ID.
- Search by submitted Full Name.
- Search by submitted Email.
- Filter by Requested Role.
- Filter by registration status.
- Apply approved registration date filters.
- Apply approved decision date filters.
- Sort applicable request information.
- Open authorized Request Details.

Historical requests shall remain searchable under their submitted information.

A subsequent employee email change shall not overwrite the email associated with a historical request.

---

### 33. Reviewer Access to Previous Registration Attempts

Admin and Head shall be permitted to view previous registration attempts directly within the existing Request Details interface.

The previous registration attempts shall be associated using immutable applicant account identity.

The software shall not rely exclusively on matching:

- Full Name.
- Email address.
- Requested Role.
- Google email.
- Other mutable profile information.

Previous attempts shall remain read-only.

The software shall not introduce a separate registration history page.

---

### 34. Previous Registration Attempts Information

The existing Request Details interface shall display applicable previous registration attempt information.

| Information | Required |
|---|---|
| Previous Request ID | Yes |
| Submitted Full Name | Available |
| Submitted Email | Available |
| Requested Role | Yes |
| Registration Date | Yes |
| Registration Status | Yes |
| Reviewed By | When applicable |
| Decision Date | When applicable |
| Rejection Reason | When provided |

The currently selected request shall remain distinguishable from previous attempts.

Reviewers shall not be permitted to modify previous registration requests.

Historical request details shall remain subject to backend authorization.

---

### 35. Historical Identity Isolation

The software shall prevent registration histories from being incorrectly combined across different account identities.

For example:

Historical account:

- Account identity: ACCOUNT-A.
- Email: employee@example.com.
- Account condition: Permanently deleted.

New applicant account:

- Account identity: ACCOUNT-B.
- Email: employee@example.com.
- Account condition: Pending registration.

The previous-attempts section for ACCOUNT-B shall not automatically include registration requests belonging to ACCOUNT-A.

Admin and Head may still retrieve authorized historical requests through the existing Request Log.

Matching email addresses shall not establish identity equivalence.

---

### 36. Registration Review Permission Matrix

| Role | View Request Log | View Request Details | Approve | Reject |
|---|---|---|---|---|
| Admin | Yes | Yes | Yes | Yes |
| HOD (Head) | Yes | Yes | Yes | Yes |
| HOD | No | No | No | No |
| Member | No | No | No | No |
| Restricted applicant | No | No | No | No |

Admin and Head shall independently retain registration review authority.

Neither role shall require the other role's approval.

The first valid committed decision shall determine the final request outcome.

---

### 37. Approval Eligibility

A registration request shall be eligible for approval only when:

1. The reviewer is authenticated.
2. The reviewer account remains eligible.
3. The reviewer has Admin or Head authority.
4. The registration request exists.
5. The registration request is Pending.
6. The request belongs to an eligible applicant account.
7. The request is the applicable current Pending request.
8. Required email verification remains valid.
9. The submitted email remains consistent with the verified account email.
10. The requested role is HOD or Member.
11. The account has not already been activated through another operation.
12. Applicable concurrency and idempotency requirements are satisfied.

The backend shall revalidate these conditions during transaction execution.

---

### 38. Complete Registration Approval Workflow

1. Admin or Head opens Request Log.
2. Reviewer selects a Pending request.
3. Backend validates reviewer authority.
4. Backend retrieves authorized Request Details.
5. Software displays the current request.
6. Software displays previous attempts associated with the same account.
7. Reviewer selects Approve.
8. Frontend establishes the applicable mutation identity.
9. Backend validates authentication and authorization.
10. Backend begins the applicable business transaction.
11. Backend protects applicable reviewer, applicant and registration records.
12. Backend resolves applicable idempotency state.
13. Backend revalidates reviewer authority.
14. Backend revalidates Pending request status.
15. Backend revalidates applicant eligibility.
16. Backend revalidates email verification.
17. Backend validates the requested role.
18. Registration request status becomes Approved.
19. Reviewer identity is recorded.
20. Decision timestamp is recorded.
21. Existing applicant account becomes an approved employee account.
22. Approved submitted Full Name becomes the employee profile name.
23. Approved requested role becomes the effective employee role.
24. Existing verified account email remains associated with the account.
25. Applicable employee approval information is recorded.
26. Existing restricted applicant sessions are revoked.
27. Required registration decision notifications and email outbox events are persisted.
28. Required synchronization revisions are persisted.
29. Applicable idempotency result is persisted.
30. Database transaction commits.
31. Reviewer receives confirmed approval feedback.
32. Request Log and applicable Dashboard information refresh.
33. Employee Management includes the newly approved employee.
34. Applicable assignment candidate information refreshes.
35. Applicant receives the approved registration decision through the applicable channel.
36. Applicant authenticates again.
37. Backend establishes an approved employee session.
38. Employee receives access according to the approved role.

---

### 39. Account Activation Rules

Successful approval shall activate the existing applicant account.

The software shall not:

- Generate a second account identity.
- Duplicate authentication credentials.
- Create a new Google identity association unnecessarily.
- Duplicate the employee account.
- Restore a permanently deleted historical identity.
- Grant a role different from the approved requested role.
- Modify previous rejected registration requests.

The employee's effective role shall be derived from the approved request.

The approved Full Name shall become the employee's profile name.

The employee shall remain associated with the existing verified email.

---

### 40. Account Access After Approval

Following successful approval, the software shall revoke all existing restricted applicant sessions associated with the approved account.

The software shall require fresh authentication before granting employee access.

| Session condition | Required behaviour |
|---|---|
| Existing restricted session | Revoke |
| Existing restricted browser tab | Clear restricted session state when detected |
| Existing restricted cached data | Clear applicable protected caches |
| Applicant attempts to reuse revoked session | Reject |
| Applicant authenticates again successfully | Establish approved employee session |
| Applicant receives approval email | Informational only; does not grant access |

The software shall not automatically elevate a restricted applicant session into an employee session.

The approval email shall not independently establish authentication.

---

### 41. Fresh Login Requirements

The newly approved employee shall authenticate using their existing approved authentication method.

#### Email and password account

The employee shall authenticate using the existing email and password.

#### Google authentication account

The employee shall authenticate through the existing securely linked Google identity.

Successful authentication shall retrieve the employee's current effective role and eligibility.

The software shall establish a new authorized employee session.

The software shall not require a new registration request or password solely because approval has occurred.

---

### 42. Session Revocation Transaction Integration

Restricted applicant session revocation shall form part of the successful account activation operation.

The software shall ensure that:

- Account activation and required session invalidation remain transactionally consistent.
- Existing restricted sessions cannot gain employee permissions.
- Revoked sessions cannot be reused.
- New employee sessions are established only after fresh authentication.
- Protected frontend cache information is cleared when the previous session becomes invalid.
- Obsolete in-flight responses cannot repopulate cleared protected caches.

Exact session storage, revocation representation and session concurrency mechanisms shall be finalized during Database Design and Security Architecture.

---

### 43. Registration Rejection Eligibility

A registration request shall be eligible for rejection only when:

- The reviewer is authenticated.
- The reviewer has current Admin or Head authority.
- The reviewer account remains eligible.
- The registration request exists.
- The registration request remains Pending.
- The request belongs to the applicable applicant account.
- Applicable concurrency and idempotency requirements are satisfied.

A previously Approved or Rejected request shall not be eligible for another rejection decision.

The reviewer shall not modify submitted applicant information during rejection.

---

### 44. Complete Registration Rejection Workflow

1. Admin or Head opens Request Log.
2. Reviewer selects a Pending registration request.
3. Backend validates reviewer authority.
4. Software displays authorized Request Details.
5. Software displays applicable previous registration attempts.
6. Reviewer selects Reject.
7. Reviewer optionally enters a rejection reason.
8. Frontend validates applicable rejection information.
9. Backend authenticates and authorizes the reviewer.
10. Backend begins the applicable business transaction.
11. Backend protects applicable account and registration records.
12. Backend resolves applicable idempotency state.
13. Backend revalidates reviewer authority.
14. Backend revalidates Pending status.
15. Registration request status becomes Rejected.
16. Reviewer identity is recorded.
17. Decision timestamp is recorded.
18. Optional rejection reason is recorded.
19. Applicant remains ineligible for employee functionality.
20. Previous registration requests remain unchanged.
21. Required registration decision notifications and email outbox events are persisted.
22. Required synchronization revisions are persisted.
23. Applicable idempotency result is persisted.
24. Database transaction commits.
25. Reviewer receives confirmed rejection feedback.
26. Request Log and applicable Dashboard information refresh.
27. Applicant receives applicable rejection information.
28. Applicant may reapply again when eligible.

---

### 45. Optional Rejection Reason

The registration rejection reason shall remain optional.

The software shall permit:

- Rejection with a valid reason.
- Rejection without a reason.

When a rejection reason is provided, it shall be preserved as part of the corresponding registration request decision.

When a rejection reason is not provided, the software shall not generate or infer a reason.

The reason shall remain read-only following the committed decision.

Exact rejection reason validation limits shall be finalized during API Design unless already established in the approved registration specification.

---

### 46. Applicant Access Following Rejection

Following successful rejection:

- The applicant account shall remain available for approved restricted authentication.
- The applicant shall remain ineligible for employee functionality.
- The latest registration request shall display Rejected status.
- The applicable rejection reason shall be available when provided.
- Reapplication shall become available when eligibility requirements are satisfied.
- Existing valid email verification may be reused.
- Previous authentication credentials shall remain associated with the account.

Rejection shall not independently require password replacement or new account creation.

Existing restricted sessions shall remain subject to current eligibility checks and approved session security policies.

---

### 47. Permanently Deleted Employee Registration

Registration after permanent employee deletion shall remain separate from rejected applicant reapplication.

A permanently deleted employee shall not reuse their historical account identity.

When permitted to register again, the individual shall receive:

- A new account UUIDv7.
- A new registration request UUIDv7.
- A new readable Request ID.
- New applicable authentication credential associations.
- Required email verification.
- Pending registration status.
- A new approval requirement.

The historical deleted identity shall remain inaccessible.

---

### 48. Deleted Employee Registration Versus Reapplication

| Attribute | Rejected applicant | Permanently deleted employee |
|---|---|---|
| Existing account identity reused | Yes | No |
| New account identity required | No | Yes |
| New registration request required | Yes | Yes |
| Existing valid verification reused | Yes | No, new identity must establish verification |
| Previous requests associated with current identity | Yes | No |
| Previous task permissions restored | Not applicable | No |
| Previous query permissions restored | Not applicable | No |
| Approval required | Yes | Yes |
| Previous employee role automatically restored | No | No |
| Previous sessions restored | No | No |

The software shall never reactivate a permanently deleted employee identity through ordinary registration or reapplication.

---

### 49. Historical Employee Data Protection

New registration using a previously deleted employee's available email shall not grant access to historical information associated with the deleted identity.

The new account shall not automatically receive access to:

- Previously assigned tasks.
- Previously managed tasks.
- Historical private queries.
- Previous completion submissions.
- Previous employee notifications.
- Previous account sessions.
- Previous employee permissions.
- Historical registration requests through the applicant interface.

Historical business records shall remain governed by their existing approved visibility and retention rules.

---

### 50. Duplicate Account Prevention

The software shall prevent multiple live accounts from using the same normalized email identity.

| Existing email association | Required behaviour |
|---|---|
| Approved employee | Prevent duplicate account creation |
| Pending applicant | Use existing account authentication |
| Rejected applicant | Use existing account authentication and reapplication |
| Protected Admin account | Prevent duplicate account creation |
| Protected Head account | Prevent duplicate account creation |
| Permanently deleted historical identity only | Permit new registration when otherwise eligible |
| Existing securely linked Google identity | Resolve existing live account |
| Conflicting Google identity | Apply secure account linking rules |

Public authentication and registration responses shall avoid unnecessary account enumeration.

The software shall not disclose private registration status to an unauthenticated person merely because they supply an email address.

---

### 51. Concurrent Account Registration Protection

The software shall prevent duplicate live accounts when multiple registration operations execute concurrently.

Applicable protection shall include:

- Authoritative normalized email comparison.
- Database-level live email uniqueness.
- Transactional account creation.
- Secure Google identity uniqueness.
- Idempotency protection.
- Account eligibility revalidation.
- Safe handling of uniqueness conflicts.

Historical deleted identity records shall not incorrectly prevent legitimate new account creation.

Exact live identity uniqueness mechanisms shall be finalized during Database Design.

---

### 52. Dashboard Registration Statistics

Registration request statistics shall remain distinct from employee account statistics.

| Metric | Calculation |
|---|---|
| Total Registration Requests | Count individual registration requests |
| Pending Registration Requests | Count Pending requests |
| Approved Registration Requests | Count historical Approved requests |
| Rejected Registration Requests | Count historical Rejected requests |
| Active Employees | Count current approved active employee identities |

Reapplication shall increase registration request counts without increasing active employee counts.

Approval shall activate the applicable account only once.

Employee deletion shall remove the employee from applicable active employee counts without deleting historical registration requests.

---

### 53. Dashboard Statistics Example

Assume the following registration history:

| Applicant | Pending requests | Approved requests | Rejected requests |
|---|---:|---:|---:|
| Applicant A | 1 | 0 | 2 |
| Applicant B | 0 | 1 | 0 |
| Applicant C | 0 | 0 | 2 |

The resulting registration statistics shall be:

- Total Registration Requests: 6.
- Pending Registration Requests: 1.
- Approved Registration Requests: 1.
- Rejected Registration Requests: 4.

Assuming Applicant B remains active, one approved employee exists among these three applicant identities.

The example excludes unrelated employees and protected default accounts.

The software shall not introduce a new unique-applicant Dashboard metric solely through this correction.

---

### 54. Employee Management Integration

Reapplication shall not create an active employee record before approval.

| Event | Employee Management effect |
|---|---|
| Initial registration submitted | No active employee added |
| Registration rejected | No active employee added |
| Reapplication submitted | No active employee added |
| Reapplication rejected | No active employee added |
| Reapplication approved | Existing account becomes active employee |
| Duplicate approval replay | No duplicate employee |
| Employee permanently deleted | Remove from active employee management |
| Deleted individual registers again | No active employee until new approval |

The newly approved employee shall appear according to the approved Employee Management permissions and information requirements.

---

### 55. Assignment Candidate Integration

Pending and Rejected applicants shall not appear as eligible assignment candidates.

Successful approval shall make the newly approved employee available only to assignment operations permitted by the approved role hierarchy.

For example:

- An approved Member may become an eligible candidate for Admin, Head and HOD.
- An approved HOD may become an eligible candidate for Admin.
- A Pending applicant shall not appear in any assignment candidate list.
- A Rejected applicant shall not appear in any assignment candidate list.

Assignment eligibility shall continue to be revalidated during task generation and reassignment transactions.

---

### 56. Reapplication Notifications

Reapplication shall be treated as a new registration request for notification purposes.

| Event | Recipient | Channel |
|---|---|---|
| New reapplication submitted | Admin | In-app |
| New reapplication submitted | HOD (Head) | In-app |
| Reapplication approved | Applicant | Email |
| Reapplication rejected | Applicant | Email |
| Required email verification | Applicant | Email OTP |
| Reapplication validation fails | None | None |
| Duplicate reapplication replay | No additional notification | None |
| Historical request preserved | None | None |

No separate reapplication-specific notification category shall be required.

The exact consolidated notification event identifiers, recipient rules and applicable additional channels are specified in COR-010, master §18.

---

### 57. Notification Transaction Integration

Required registration notifications shall follow finalized LLD Correction 2.

The software shall ensure that:

- Required in-app notifications are persisted within the applicable business transaction.
- Required external email outbox events are persisted within the applicable business transaction.
- Required notification persistence failures prevent successful transaction commit.
- Duplicate request replay does not create duplicate notification effects.
- External email provider calls do not execute inside the business transaction.
- Post-commit email delivery failures do not reverse committed registration decisions.
- External email delivery follows the approved outbox retry architecture.

Restricted applicants shall not receive access to the employee Notifications page solely to retrieve registration decisions.

---

### 58. Backend Architecture Responsibilities

| Component | Responsibility |
|---|---|
| RegistrationController | Handle registration and reapplication requests |
| RegistrationReadService | Retrieve authorized registration information |
| RegistrationWriteService | Execute registration mutations |
| RegistrationPolicy | Enforce registration business rules |
| RegistrationReapplicationPolicy | Validate reapplication eligibility |
| RegistrationReapplicationCoordinator | Coordinate complete reapplication workflow |
| RegistrationRepository | Persist and retrieve registration requests |
| RegistrationNumberService | Allocate readable Request IDs |
| RegistrationApprovalCoordinator | Coordinate registration approval |
| RegistrationRejectionCoordinator | Coordinate registration rejection |
| RegistrationReviewPolicy | Enforce reviewer permissions |
| AccountEligibilityPolicy | Determine applicant and employee eligibility |
| EmployeeRepository | Retrieve and persist applicable employee information |
| EmailVerificationService | Validate email verification |
| GoogleAuthService | Resolve securely linked Google identities |
| SessionService | Manage session revocation and authentication sessions |
| SessionRepository | Persist applicable session information |
| NotificationService | Persist required in-app notifications |
| OutboxService | Persist applicable external email events |
| SynchronizationRevisionService | Persist required synchronization revisions |
| TransactionManager | Coordinate atomic business transactions |
| ConcurrencyService | Protect concurrent operations |
| IdempotencyService | Prevent duplicate committed effects |

These names represent logical implementation responsibilities.

Exact class signatures and source placement shall follow the approved repository architecture.

---

### 59. Logical Backend Methods

The backend shall support logical operations equivalent to:

- reapplyForRegistration(context, request, idempotencyKey).
- validateReapplicationEligibility(account).
- getLatestRegistrationRequest(accountId).
- getApplicantRegistrationStatus(context).
- getReviewerRegistrationHistory(context, accountId).
- validateNoPendingRegistration(accountId).
- validateApplicantEmailVerification(account).
- validateRequestedRole(role).
- validateRegistrationFullName(fullName).
- generateReadableRequestId().
- createRegistrationRequest(account, request).
- approveRegistrationRequest(context, requestId, idempotencyKey).
- rejectRegistrationRequest(context, requestId, reason, idempotencyKey).
- activateApprovedApplicant(account, request).
- revokeRestrictedApplicantSessions(accountId).
- persistRegistrationNotifications(request).
- persistRegistrationRevisions(request).
- reconcileRegistrationOperation(context, idempotencyKey).

These methods describe logical responsibilities rather than finalized source-code signatures.

---

### 60. Logical Reapplication Request Contract

The logical reapplication request shall contain:

- fullName: Required string.
- requestedRole: Required controlled value, HOD or MEMBER.

Illustrative request:

```json
{
  "fullName": "Employee A",
  "requestedRole": "MEMBER"
}
```

The backend shall derive:

- Applicant account identity.
- Existing verified email.
- Registration request identity.
- Readable Request ID.
- Submission timestamp.
- Initial Pending status.

The applicable idempotency key shall be supplied through the approved API mechanism.

Exact endpoints, request headers and validation schemas shall be finalized during API Design.

---

### 61. Logical Reapplication Response Contract

Following confirmed successful reapplication, the backend shall return sufficient authorized information to display the new registration request.

Illustrative response:

```json
{
  "requestId": "REQ-000145",
  "status": "PENDING",
  "fullName": "Employee A",
  "email": "employee@example.com",
  "requestedRole": "MEMBER",
  "submittedAt": "2026-12-08T17:30:00Z"
}
```

The response shall not expose:

- Password hashes.
- Google authentication credentials.
- Session secrets.
- OTP secrets.
- Internal database transaction information.
- Unauthorized historical registration records.
- Internal security configuration.

Exact response schemas shall be finalized during API Design.

---

### 62. Mass-Assignment Protection

The backend shall use an explicit request field allowlist.

The reapplication operation shall not accept unrestricted client-controlled values for:

- accountId.
- employeeId.
- email.
- emailVerified.
- emailVerifiedAt.
- internalRequestId.
- readableRequestId.
- registrationStatus.
- effectiveRole.
- reviewedBy.
- decisionAt.
- rejectionReason.
- approvedAt.
- accountActivationStatus.
- sessionAuthorization.
- authorizationOverride.
- notificationOverride.

Unexpected or prohibited properties shall be rejected according to the approved API validation architecture.

The software shall not directly persist unrestricted client-submitted registration objects.

---

### 63. Reapplication Transaction Boundaries

Reapplication shall execute within a single applicable PostgreSQL business transaction.

The transaction shall include:

1. Retrieve and protect the applicant account.
2. Revalidate authentication and account eligibility.
3. Revalidate existing email verification.
4. Resolve applicable idempotency state.
5. Retrieve authoritative latest registration information.
6. Confirm the latest registration request is Rejected.
7. Confirm no existing Pending request.
8. Validate submitted Full Name.
9. Validate Requested Role.
10. Derive the verified account email.
11. Allocate a new internal request identity.
12. Allocate a new readable Request ID.
13. Create a new Pending registration request.
14. Preserve previous registration requests.
15. Persist required in-app notifications.
16. Persist applicable external email outbox events.
17. Persist required synchronization revisions.
18. Persist applicable idempotency result.
19. Commit transaction.

The previous rejected request shall remain unchanged.

External network operations shall not execute inside the business transaction.

---

### 64. Approval Transaction Boundaries

Registration approval shall execute within a single applicable business transaction.

The transaction shall include:

- Reviewer authorization revalidation.
- Applicant eligibility revalidation.
- Current Pending request validation.
- Email verification revalidation.
- Requested role validation.
- Applicable concurrency protection.
- Applicable idempotency resolution.
- Registration status modification.
- Reviewer identity recording.
- Decision timestamp recording.
- Existing account activation.
- Approved profile name establishment.
- Approved employee role establishment.
- Restricted session revocation.
- Required notification persistence.
- Applicable email outbox persistence.
- Required synchronization revision persistence.
- Applicable idempotency result persistence.

The transaction shall not leave an Approved request associated with an incompletely activated employee account.

---

### 65. Rejection Transaction Boundaries

Registration rejection shall execute within a single applicable business transaction.

The transaction shall include:

- Reviewer authorization revalidation.
- Current Pending request validation.
- Applicable applicant account validation.
- Applicable concurrency protection.
- Applicable idempotency resolution.
- Registration status modification to Rejected.
- Reviewer identity recording.
- Decision timestamp recording.
- Optional rejection reason persistence.
- Preservation of restricted applicant eligibility.
- Required notification persistence.
- Applicable email outbox persistence.
- Required synchronization revision persistence.
- Applicable idempotency result persistence.

Previous registration requests shall remain unchanged.

---

### 66. Transactional Failure Behaviour

| Failure condition | Required behaviour |
|---|---|
| Authentication fails | Reject operation |
| Reviewer authorization fails | Reject operation |
| Applicant eligibility fails | Reject operation |
| Email verification invalid | Reject until verified |
| Existing Pending request detected | Reject additional request |
| Registration persistence fails | Roll back transaction |
| Account activation fails | Roll back approval |
| Required session revocation fails | Roll back approval |
| Required notification persistence fails | Roll back transaction |
| Required outbox persistence fails | Roll back transaction |
| Required synchronization persistence fails | Roll back transaction |
| Required idempotency persistence fails | Roll back transaction |
| Database commit outcome uncertain | Reconcile outcome |
| External email delivery fails after commit | Preserve committed business outcome |
| Frontend refresh fails after commit | Preserve committed business outcome |

The software shall not display successful registration, approval or rejection before confirmed transaction commit.

---

### 67. Concurrency Management

The software shall follow the approved first valid committed operation principle.

Applicable concurrency protection shall include:

- Account-level coordination.
- Registration request-level coordination.
- Current status revalidation.
- Reviewer authority revalidation.
- Email verification revalidation.
- Database uniqueness constraints.
- Applicable version checks.
- Idempotency uniqueness.
- Atomic business persistence.

Exact database lock ordering, transaction isolation and conflict handling mechanisms shall be finalized during Database Design.

---

### 68. Concurrent Operation Matrix

| Concurrent scenario | Required behaviour |
|---|---|
| Applicant submits reapplication from two tabs | Only one Pending request created |
| Same key submitted concurrently | One committed request |
| Different keys submitted concurrently | At most one Pending request |
| Admin and Head approve same request | One committed approval |
| Admin approves while Head rejects | First valid committed decision wins |
| Admin and Head reject same request | One committed rejection |
| Applicant reapplies while request remains Pending | Reject |
| Rejection commits before new reapplication validation | Reapplication permitted when otherwise eligible |
| Approval commits before another review decision | Subsequent decision rejected |
| Account becomes ineligible before commit | Reject operation |
| Reviewer loses authority before commit | Reject operation |
| Required email verification becomes invalid | Reject approval or reapplication as applicable |
| Required notification persistence fails | Roll back operation |
| Response lost after successful commit | Reconcile existing outcome |

A concurrent request shall not be permitted to bypass historical request preservation or account uniqueness requirements.

---

### 69. Idempotency Management

Registration reapplication, approval and rejection shall follow the approved idempotency architecture.

The software shall:

1. Associate each intentional mutation with an idempotency key.
2. Scope the key to the applicable actor and operation.
3. Validate the canonical request fingerprint.
4. Preserve the key during applicable retries.
5. Prevent duplicate committed business effects.
6. Prevent duplicate registration requests.
7. Prevent duplicate account activation effects.
8. Prevent duplicate committed notifications.
9. Persist the committed outcome transactionally.
10. Revalidate current authorization during replay.
11. Maintain the approved 24-hour retention period.

The software shall not use matching Full Name, Email or Requested Role as a substitute for idempotency.

---

### 70. Idempotency Replay Behaviour

| Scenario | Required result |
|---|---|
| Same key and same canonical payload | Existing authorized outcome |
| Same key and different canonical payload | Conflict |
| Different keys while a request is Pending | Reject additional request |
| Original reapplication later approved | Replay does not create another request |
| Original reapplication later rejected | Replay does not create another request |
| New intentional reapplication following rejection | New key permitted |
| Original approval replayed | No duplicate employee activation |
| Original rejection replayed | No duplicate decision |
| Authorization revoked before replay | Do not disclose protected information |
| Replay beyond retention period | No indefinite duplicate-prevention guarantee |

The software shall distinguish an intentional new reapplication from a retry of an earlier operation.

A replay response shall not incorrectly represent a previously Pending request as still Pending if authoritative current information has changed.

---

### 71. Unknown Transaction Outcome

A network timeout or lost response shall not automatically establish that a registration operation failed.

When the outcome is uncertain, the software shall:

1. Preserve the applicable idempotency key.
2. Preserve relevant submitted form information.
3. Avoid automatically creating another operation.
4. Display appropriate uncertain outcome feedback.
5. Perform authorized outcome reconciliation.
6. Retry using the original key when permitted.
7. Retrieve authoritative current registration information.
8. Display the confirmed result.
9. Avoid blindly replaying unresolved operations beyond the approved retention period.

If approval revoked the applicant's restricted session, subsequent access shall require fresh authentication.

Exact reconciliation contracts shall be finalized during API Design.

---

### 72. Frontend Reapplication Form Initialization

The reapplication form shall initialize using:

| Field | Initial value |
|---|---|
| Full Name | Latest rejected request's submitted name |
| Email | Existing verified account email |
| Requested Role | Latest rejected request's requested role |

The previous Request ID and applicable rejection reason shall remain read-only contextual information.

The software shall not automatically change the Requested Role based on previous rejection decisions.

The applicant shall determine whether to retain or modify the requested role.

---

### 73. Frontend Validation and Submission Behaviour

The frontend shall:

- Validate Full Name using approved shared validation rules.
- Restrict Requested Role to HOD and Member.
- Display the existing email as read-only.
- Display applicable email verification requirements.
- Prevent unnecessary duplicate submission.
- Preserve entered values while submission is pending.
- Preserve entered values after confirmed validation failure.
- Display appropriate loading feedback.
- Avoid displaying a new Request ID before confirmation.
- Avoid displaying Pending status before successful commit.
- Handle unknown transaction outcomes safely.

Backend validation shall remain authoritative.

---

### 74. Successful Reapplication Frontend Behaviour

Following confirmed successful reapplication, the software shall:

1. Display successful submission feedback.
2. Display the new readable Request ID.
3. Display the new Pending registration status.
4. Display the newly submitted registration information.
5. Remove the Reapply action.
6. Clear completed reapplication form state.
7. Refresh authoritative latest registration information.
8. Preserve restricted applicant access.
9. Prevent further reapplication while the request remains Pending.

The software shall not navigate the applicant to an employee Dashboard.

The software shall not grant employee permissions before approval and fresh authentication.

---

### 75. Failed Reapplication Frontend Behaviour

If reapplication fails before commit, the software shall:

- Preserve the previous authoritative registration status.
- Preserve entered Full Name.
- Preserve selected Requested Role.
- Display applicable validation or business error feedback.
- Re-enable permitted submission actions.
- Refresh authoritative eligibility information when required.
- Avoid displaying a new successful Request ID.
- Avoid displaying a new Pending request.
- Avoid creating another applicant account.

If another session has already created a Pending request, the frontend shall refresh and display the authoritative latest registration status.

---

### 76. Frontend Cache Invalidation Matrix

| Cache domain | Reapplication | Approval | Rejection |
|---|---|---|---|
| Applicant registration status | Refresh | Clear or revalidate session | Refresh |
| Request Log | Refresh | Refresh | Refresh |
| Request Details | New request available | Refresh decision | Refresh decision |
| Previous attempts | Refresh applicable history | Refresh applicable history | Refresh applicable history |
| Registration Dashboard | Refresh counts | Refresh counts | Refresh counts |
| Action Required | Add applicable Pending request | Remove decided request | Remove decided request |
| Employee Management | No active employee added | Refresh | Unchanged |
| Employee counts | Unchanged | Refresh | Unchanged |
| Assignment Candidates | Unchanged | Refresh applicable scopes | Unchanged |
| Notifications | Refresh applicable recipients | Refresh applicable recipients | Refresh applicable recipients |
| Authorization cache | Preserve restricted access | Invalidate applicable account authorization | Preserve restricted access |
| Employee profile cache | No activation | Available after fresh login | No activation |

Cache invalidation shall follow finalized LLD Correction 5.

---

### 77. Cross-Session Synchronization

The approved foreground synchronization intervals shall remain:

| Mechanism | Interval |
|---|---|
| Business revision synchronization | 5 seconds |
| Notification polling | 3 seconds |

Successful reapplication shall update applicable authorized registration scopes.

Successful approval shall update:

- Registration information.
- Employee Management.
- Employee statistics.
- Assignment candidate information.
- Applicable authorization state.
- Applicable notification information.

Successful rejection shall update applicable registration scopes and applicant status.

Restricted applicant sessions shall only receive synchronization information for explicitly authorized applicant operations.

The employee Notifications polling mechanism shall not grant restricted applicants access to employee notification data.

Session invalidation and current backend authorization shall remain authoritative.

---

### 78. Database Design — Logical Account Information

The subsequent Database Design shall support the following logical account information.

| Information | Required integrity |
|---|---|
| Account ID | Immutable UUIDv7 |
| Account Email | Normalized live account email |
| Email Verification | Authoritative verification condition |
| Email Verification Timestamp | Applicable verification information |
| Authentication Credentials | Associated with account |
| Google Identity | Securely linked identity when applicable |
| Account Eligibility | Distinguishes applicant and employee access |
| Effective Employee Role | Assigned through approved activation |
| Account Creation Timestamp | Preserved |
| Approval Information | Established through successful approval |
| Permanent Deletion Condition | Governed by employee deletion rules |
| Authorization Version | Applicable authorization consistency mechanism |

The physical account model shall preserve historical identity references while preventing access through permanently deleted identities.

---

### 79. Database Design — Logical Registration Request Information

| Information | Required integrity |
|---|---|
| Internal Request ID | Unique UUIDv7 |
| Readable Request ID | Unique and immutable |
| Applicant Account ID | Required identity reference |
| Submitted Full Name | Required request-specific snapshot |
| Submitted Email | Required request-specific snapshot |
| Requested Role | HOD or Member |
| Status | Pending, Approved or Rejected |
| Submission Timestamp | Required |
| Reviewed By | Required following a decision |
| Decision Timestamp | Required following a decision |
| Rejection Reason | Optional for Rejected request |
| Version | Applicable concurrency protection |

The physical registration request model shall not store password hashes, Google authentication tokens, OTP secrets or session credentials.

---

### 80. Required Database Integrity Properties

The database and transactional application policies shall enforce:

- Unique internal registration request identities.
- Unique readable Request IDs.
- Valid applicant account references.
- Valid reviewer references.
- Valid requested roles.
- Valid registration statuses.
- At most one Pending request per applicant account.
- No duplicate live normalized email identities.
- Secure Google identity uniqueness.
- Preservation of submitted registration snapshots.
- Valid reviewer and decision information for decided requests.
- Prevention of duplicate committed account activation.
- Preservation of historical registration requests after employee deletion.
- Prevention of permanently deleted identity reactivation.

Exact tables, columns, indexes, partial unique constraints, foreign keys and check constraints shall be finalized during Database Design.

---

### 81. Registration Request Decision Integrity

The physical database design shall support the following logical consistency requirements.

| Status | Reviewer | Decision timestamp | Rejection reason |
|---|---|---|---|
| Pending | None | None | None |
| Approved | Required | Required | None |
| Rejected | Required | Required | Optional |

The software shall not persist inconsistent registration decision information.

Historical decision information shall remain preserved following subsequent employee profile modifications or employee deletion.

The precise enforcement combination of database constraints and transactional policies shall be finalized during Database Design.

---

### 82. Security Requirements

| Security risk | Required protection |
|---|---|
| Duplicate applicant accounts | Live account uniqueness |
| Multiple Pending requests | Transactional and database protection |
| Unauthorized reapplication | Authenticated applicant eligibility |
| Applicant privilege escalation | Restricted session authorization |
| Requested role manipulation | Controlled requested role values |
| Unauthorized approval | Admin and Head authorization |
| Unauthorized rejection | Admin and Head authorization |
| Historical request modification | Immutable submitted snapshots |
| Email ownership bypass | Authoritative verification enforcement |
| Account enumeration | Safe public authentication responses |
| Unauthorized historical access | Identity-scoped authorization |
| Deleted identity restoration | New account identity requirement |
| Duplicate submission | Idempotency |
| Concurrent conflicting decisions | Transactional concurrency protection |
| Mass assignment | Explicit request field allowlist |
| Stale applicant sessions | Mandatory revocation following approval |
| Google identity takeover | Secure identity linking |
| OTP abuse | Verification limits and rate limiting |
| Protected cache leakage | Account-specific cache isolation |
| Notification duplication | Transactional event deduplication |

Frontend restrictions shall not replace backend security enforcement.

---

### 83. Proposed API Error Handling

| Error condition | Proposed error code | HTTP status |
|---|---|---:|
| Authentication required | AUTHENTICATION_REQUIRED | 401 |
| Account ineligible | ACCOUNT_INELIGIBLE | 403 |
| Reapplication prohibited | REAPPLICATION_NOT_ALLOWED | 409 |
| Existing Pending request | REGISTRATION_ALREADY_PENDING | 409 |
| Account already approved | ACCOUNT_ALREADY_APPROVED | 409 |
| Email verification required | EMAIL_VERIFICATION_REQUIRED | 403 |
| Invalid Full Name | INVALID_FULL_NAME | 422 |
| Invalid requested role | INVALID_REQUESTED_ROLE | 422 |
| Request already reviewed | REGISTRATION_ALREADY_REVIEWED | 409 |
| Reviewer unauthorized | REGISTRATION_REVIEW_FORBIDDEN | 403 |
| Request inaccessible | REGISTRATION_NOT_FOUND | 404 |
| Invalid request structure | VALIDATION_ERROR | 400 |
| Idempotency conflict | IDEMPOTENCY_CONFLICT | 409 |
| Session revoked | SESSION_INVALID | 401 |
| Rate limit exceeded | RATE_LIMIT_EXCEEDED | 429 |
| Temporary service failure | SERVICE_UNAVAILABLE | 503 |
| Unexpected internal failure | INTERNAL_ERROR | 500 |

Exact machine-readable error codes, response structures and status classifications shall be finalized during API Design.

Error responses shall not expose unauthorized account or registration information.

---

### 84. Exceptional Scenario Handling

| Scenario | Required behaviour |
|---|---|
| Applicant forgets existing password | Use approved password recovery |
| Google-only applicant reapplies | Reuse securely linked Google identity |
| Existing email verification remains valid | No new OTP required |
| Existing verification is invalid | Complete verification |
| Applicant modifies Full Name | Store new request snapshot |
| Applicant modifies Requested Role | Store new request snapshot |
| Applicant attempts email modification | Reject |
| Applicant submits while Pending | Reject |
| Applicant has many previous rejections | Permit when otherwise eligible |
| Applicant was recently rejected | No mandatory business waiting period |
| Technical rate limit exceeded | Temporarily restrict |
| Applicant opens previous request directly | Reject unauthorized historical access |
| Reviewer opens previous attempts | Permit authorized read-only access |
| Reviewer attempts historical request modification | Reject |
| Reviewer approves already rejected request | Reject |
| Reviewer rejects already approved request | Reject |
| Two reviewers submit conflicting decisions | First valid committed decision wins |
| Approval succeeds while applicant is logged in | Revoke restricted sessions |
| Applicant reuses revoked session | Reject and require fresh authentication |
| Permanently deleted employee registers again | New identity and approval required |
| New identity uses previous available email | Do not restore historical permissions |
| Reapplication response is lost | Reconcile original operation |
| Required notification persistence fails | Roll back operation |
| External email delivery fails after commit | Preserve committed decision |
| Frontend cache refresh fails after commit | Preserve committed outcome |

---

### 85. Acceptance Tests — Reapplication Eligibility

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-01 | Rejected applicant reapplies | Accepted |
| LLD-COR-009-TC-02 | Pending applicant reapplies | Rejected |
| LLD-COR-009-TC-03 | Approved employee reapplies | Rejected |
| LLD-COR-009-TC-04 | Unauthenticated applicant reapplies | Rejected |
| LLD-COR-009-TC-05 | Permanently deleted identity reapplies | Rejected |
| LLD-COR-009-TC-06 | Applicant requests Admin role | Rejected |
| LLD-COR-009-TC-07 | Applicant requests Head role | Rejected |
| LLD-COR-009-TC-08 | Applicant requests HOD role | Accepted |
| LLD-COR-009-TC-09 | Applicant requests Member role | Accepted |
| LLD-COR-009-TC-10 | Applicant lacks required email verification | Verification required |

---

### 86. Acceptance Tests — Identity and Historical Integrity

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-11 | Rejected applicant reapplies | Same account identity |
| LLD-COR-009-TC-12 | Reapplication succeeds | New internal Request ID |
| LLD-COR-009-TC-13 | Reapplication succeeds | New readable Request ID |
| LLD-COR-009-TC-14 | Reapplication succeeds | New submission timestamp |
| LLD-COR-009-TC-15 | Reapplication succeeds | New Pending request |
| LLD-COR-009-TC-16 | Reapplication succeeds | Previous Rejected request unchanged |
| LLD-COR-009-TC-17 | Previous rejection reason exists | Preserved |
| LLD-COR-009-TC-18 | Previous reviewer information exists | Preserved |
| LLD-COR-009-TC-19 | Previous decision timestamp exists | Preserved |
| LLD-COR-009-TC-20 | Applicant reapplies multiple times | Independent request records |
| LLD-COR-009-TC-21 | Approved employee later changes name | Historical request name unchanged |
| LLD-COR-009-TC-22 | Approved employee later changes email | Historical request email unchanged |

---

### 87. Acceptance Tests — Approval and Rejection

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-23 | Admin approves Pending request | Accepted |
| LLD-COR-009-TC-24 | Head approves Pending request | Accepted |
| LLD-COR-009-TC-25 | HOD attempts approval | Rejected |
| LLD-COR-009-TC-26 | Member attempts approval | Rejected |
| LLD-COR-009-TC-27 | Admin rejects Pending request | Accepted |
| LLD-COR-009-TC-28 | Head rejects Pending request | Accepted |
| LLD-COR-009-TC-29 | Reviewer attempts approval of previous Rejected request | Rejected |
| LLD-COR-009-TC-30 | Reviewer attempts modification of submitted role | Rejected |
| LLD-COR-009-TC-31 | Reapplication approved | Existing account becomes active employee |
| LLD-COR-009-TC-32 | Reapplication approved | Approved requested role assigned |
| LLD-COR-009-TC-33 | Reapplication approved | Previous requests preserved |
| LLD-COR-009-TC-34 | Reapplication rejected | Applicant remains restricted |
| LLD-COR-009-TC-35 | Rejection reason omitted | Rejection permitted |
| LLD-COR-009-TC-36 | Pending applicant attempts withdrawal | Rejected |
| LLD-COR-009-TC-37 | Pending applicant attempts request editing | Rejected |

---

### 88. Acceptance Tests — Concurrency and Idempotency

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-38 | Reapply clicked twice | One committed request |
| LLD-COR-009-TC-39 | Same key replayed | Existing authorized outcome |
| LLD-COR-009-TC-40 | Same key with different payload | Conflict |
| LLD-COR-009-TC-41 | Two tabs submit different keys | One Pending request |
| LLD-COR-009-TC-42 | Admin and Head approve concurrently | One committed decision |
| LLD-COR-009-TC-43 | Admin approves while Head rejects | First valid committed decision wins |
| LLD-COR-009-TC-44 | Required notification persistence fails | Transaction rolled back |
| LLD-COR-009-TC-45 | Required revision persistence fails | Transaction rolled back |
| LLD-COR-009-TC-46 | Required idempotency persistence fails | Transaction rolled back |
| LLD-COR-009-TC-47 | Response lost after successful commit | Existing outcome reconciled |
| LLD-COR-009-TC-48 | External email delivery fails after commit | Committed outcome preserved |

---

### 89. Acceptance Tests — Deleted Employee Registration

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-49 | Deleted employee registers using available previous email | New account identity |
| LLD-COR-009-TC-50 | Deleted employee registers again | New Request ID |
| LLD-COR-009-TC-51 | Deleted employee registers again | Approval required |
| LLD-COR-009-TC-52 | New account attempts old task access | Rejected |
| LLD-COR-009-TC-53 | New account attempts old private query access | Rejected |
| LLD-COR-009-TC-54 | New account attempts old session reuse | Rejected |
| LLD-COR-009-TC-55 | Previous registration records exist | Preserved |
| LLD-COR-009-TC-56 | Same email belongs to active employee | Duplicate account prevented |
| LLD-COR-009-TC-57 | Same email belongs to rejected applicant | Existing account reapplication required |

---

### 90. Acceptance Tests — Frontend and Statistics

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-58 | Rejected applicant authenticates | Restricted status interface displayed |
| LLD-COR-009-TC-59 | Pending applicant authenticates | Pending status displayed |
| LLD-COR-009-TC-60 | Reapplication succeeds | New Request ID displayed |
| LLD-COR-009-TC-61 | Reapplication succeeds | Pending status displayed |
| LLD-COR-009-TC-62 | Reapplication fails | Previous authoritative status preserved |
| LLD-COR-009-TC-63 | Reapplication succeeds | Request Log refreshed |
| LLD-COR-009-TC-64 | Reapplication succeeds | Pending registration count refreshed |
| LLD-COR-009-TC-65 | Reapplication succeeds | Active employee count unchanged |
| LLD-COR-009-TC-66 | Reapplication approved | Active employee count refreshed |
| LLD-COR-009-TC-67 | Reapplication approved | Assignment eligibility refreshed |
| LLD-COR-009-TC-68 | Reapplication submitted | Admin notified |
| LLD-COR-009-TC-69 | Reapplication submitted | Head notified |
| LLD-COR-009-TC-70 | Duplicate request replayed | No duplicate notification |
| LLD-COR-009-TC-71 | Restricted applicant accesses Dashboard directly | Rejected |
| LLD-COR-009-TC-72 | Restricted applicant accesses task API directly | Rejected |

---

### 91. Acceptance Tests — Approved Editable Fields

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-73 | Reapplication form opens | Previous Full Name initialized |
| LLD-COR-009-TC-74 | Applicant modifies Full Name | Accepted when valid |
| LLD-COR-009-TC-75 | Applicant submits invalid Full Name | Rejected |
| LLD-COR-009-TC-76 | Applicant changes HOD request to Member | Accepted |
| LLD-COR-009-TC-77 | Applicant changes Member request to HOD | Accepted |
| LLD-COR-009-TC-78 | Applicant retains previous requested role | Accepted |
| LLD-COR-009-TC-79 | Applicant attempts email editing through frontend | Prohibited |
| LLD-COR-009-TC-80 | Applicant submits replacement email through API | Rejected |
| LLD-COR-009-TC-81 | Modified Full Name request approved | Approved name becomes employee profile name |
| LLD-COR-009-TC-82 | Applicant modifies requested role | Previous request role unchanged |

---

### 92. Acceptance Tests — Email Verification and Authentication

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-83 | Existing email verification remains valid | Reused |
| LLD-COR-009-TC-84 | Existing email verification invalidated | New verification required |
| LLD-COR-009-TC-85 | Verification belongs to different email | Rejected |
| LLD-COR-009-TC-86 | Applicant changes Full Name | No new OTP solely for name change |
| LLD-COR-009-TC-87 | Applicant changes Requested Role | No new OTP solely for role change |
| LLD-COR-009-TC-88 | Local account reapplies | Existing credential reused |
| LLD-COR-009-TC-89 | Google-only applicant reapplies | Existing securely linked identity reused |
| LLD-COR-009-TC-90 | Google-only applicant has no local password | Reapplication permitted |
| LLD-COR-009-TC-91 | Google email matches unrelated existing account | No unsafe automatic linking |
| LLD-COR-009-TC-92 | Client supplies false verified email condition | Rejected |

---

### 93. Acceptance Tests — History and Attempt Policy

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-93 | Applicant views registration status | Latest request only |
| LLD-COR-009-TC-94 | Applicant requests previous historical request | Rejected |
| LLD-COR-009-TC-95 | Admin opens Request Details | Previous same-account attempts available |
| LLD-COR-009-TC-96 | Head opens Request Details | Previous same-account attempts available |
| LLD-COR-009-TC-97 | Reviewer attempts previous request editing | Rejected |
| LLD-COR-009-TC-98 | New identity uses deleted identity's email | Previous-attempts section remains identity-isolated |
| LLD-COR-009-TC-99 | Applicant has multiple previous rejections | Reapplication permitted |
| LLD-COR-009-TC-100 | Applicant reapplies immediately after rejection | Permitted subject to technical limits |
| LLD-COR-009-TC-101 | Technical rate limit exceeded | Temporarily restricted |
| LLD-COR-009-TC-102 | Applicant exceeds an arbitrary historical attempt count | No business-level rejection solely for count |

---

### 94. Acceptance Tests — Session Revocation and Fresh Login

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-103 | Applicant approved while logged in | Restricted session revoked |
| LLD-COR-009-TC-104 | Applicant has multiple restricted sessions | All applicable restricted sessions revoked |
| LLD-COR-009-TC-105 | Applicant reuses revoked session | Rejected |
| LLD-COR-009-TC-106 | Approved applicant authenticates again | Approved employee session established |
| LLD-COR-009-TC-107 | Approved applicant does not authenticate again | No employee access |
| LLD-COR-009-TC-108 | Approval email received | Does not independently establish authentication |
| LLD-COR-009-TC-109 | Required session revocation persistence fails | Approval rolled back |
| LLD-COR-009-TC-110 | Restricted cache remains after session invalidation | Cleared |
| LLD-COR-009-TC-111 | Obsolete response arrives after session invalidation | Protected cache not repopulated |
| LLD-COR-009-TC-112 | Applicant rejected | No employee permission elevation |

---

### 95. Acceptance Tests — Additional Data Integrity

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-009-TC-113 | Same reapplication replayed after later rejection | No additional request |
| LLD-COR-009-TC-114 | New intentional reapplication after rejection uses new key | New request created |
| LLD-COR-009-TC-115 | Concurrent registrations use same normalized email | One live identity |
| LLD-COR-009-TC-116 | Required outbox persistence fails | Transaction rolled back |
| LLD-COR-009-TC-117 | Approval account activation fails | Request remains Pending after rollback |
| LLD-COR-009-TC-118 | Reviewer attempts rejection of Approved request | Rejected |
| LLD-COR-009-TC-119 | Reviewer attempts to override applicant email | Rejected |
| LLD-COR-009-TC-120 | Email verification becomes invalid before approval | Approval rejected |
| LLD-COR-009-TC-121 | Reviewer loses authority before transaction commit | Decision rejected |
| LLD-COR-009-TC-122 | Employee deletion occurs after previous approval | Historical Approved request preserved |
| LLD-COR-009-TC-123 | Reapplication fails after form modification | Editable values preserved |
| LLD-COR-009-TC-124 | Reapplication outcome uncertain | Original idempotency key preserved |

The finalized correction shall contain 124 unique numbered acceptance test cases.

---

### 96. Testing Strategy

#### 96.1 Backend Unit Testing — Jest

Unit tests shall cover:

- RegistrationPolicy.
- RegistrationReapplicationPolicy.
- RegistrationReviewPolicy.
- AccountEligibilityPolicy.
- Requested role validation.
- Full Name validation.
- Existing email verification reuse.
- Latest request determination.
- Pending request restrictions.
- Historical request access policy.
- Account activation rules.
- Restricted session revocation.
- Notification recipient determination.
- Synchronization scope determination.
- Idempotency payload handling.

#### 96.2 Backend Integration Testing — Testcontainers and Supertest

Integration tests shall validate:

- Initial registration.
- Registration reapplication.
- Historical request preservation.
- Live account uniqueness.
- Single Pending request enforcement.
- Concurrent reapplication.
- Concurrent approval and rejection.
- Account activation.
- Restricted session revocation.
- Transaction rollback.
- Notification persistence.
- Email outbox persistence.
- Synchronization revision persistence.
- Idempotency persistence.
- Deleted identity isolation.
- Authorized reviewer history retrieval.
- Unauthorized historical request retrieval.

#### 96.3 Frontend Unit Testing — Vitest

Frontend tests shall validate:

- Rejected applicant interface.
- Pending applicant interface.
- Reapplication form initialization.
- Editable Full Name.
- Editable Requested Role.
- Read-only Email.
- Shared validation rules.
- Pending submission feedback.
- Duplicate submission prevention.
- Successful reapplication feedback.
- Failed submission value preservation.
- Latest request-only visibility.
- Reviewer previous-attempts presentation.
- Session invalidation.
- Protected cache clearing.

#### 96.4 End-to-End Testing — Playwright

End-to-end tests shall validate:

- Rejected applicant authentication.
- Reapplication using existing credentials.
- Reapplication using Google authentication.
- Reapplication with modified Full Name.
- Reapplication with modified Requested Role.
- Existing valid email verification reuse.
- Repeated rejection and reapplication.
- Admin registration approval.
- Head registration approval.
- Registration rejection.
- Previous request history.
- Concurrent reviewer decisions.
- Restricted applicant session revocation.
- Fresh employee login after approval.
- Employee Management integration.
- Assignment candidate integration.
- Deleted employee registration under new identity.
- Cross-session synchronization.

#### 96.5 Performance Testing — k6

Performance testing shall evaluate:

- Reapplication submission latency.
- Registration status retrieval latency.
- Request Log retrieval latency.
- Previous registration attempts retrieval latency.
- Concurrent reapplication behaviour.
- Concurrent registration review.
- Account uniqueness contention.
- Session revocation overhead.
- Notification persistence overhead.
- Synchronization revision persistence overhead.

Testing shall follow the approved overall testing architecture and applicable NFR performance targets.

---

### 97. Features Explicitly Excluded

This correction shall not introduce:

- Additional registration statuses.
- Automatic registration approval.
- Direct employee creation.
- Registration request withdrawal.
- Pending request editing.
- Historical request editing.
- Historical request deletion through ordinary registration operations.
- Multiple simultaneous Pending requests.
- Duplicate live employee identities.
- Business-level maximum reapplication attempts.
- Mandatory business waiting periods.
- Separate applicant registration history page.
- Separate reviewer registration history page.
- Automatic account linking based solely on email.
- Mandatory local password creation for Google-only applicants.
- Automatic employee session elevation after approval.
- Restoration of permanently deleted employee accounts.
- Automatic restoration of previous employee roles.
- Restoration of previous task permissions.
- Restoration of previous private query permissions.
- Registration attachments.
- Additional employee roles.
- Bulk registration approval.
- Bulk registration rejection.
- Applicant access to employee modules.
- New unique-applicant Dashboard metrics solely through this correction.

---

### 98. Required Document Synchronization

| Document or specification | Required modification |
|---|---|
| Functional Requirements Document | Complete reapplication behaviour |
| Business Rules | Identity reuse, historical preservation and attempt policy |
| Registration Specification | Reapplication workflow and editable fields |
| Authentication Specification | Restricted applicant authentication |
| Account Security Specification | Verification reuse and session revocation |
| Role Permission Matrix | Applicant and reviewer permissions |
| Request Log Specification | Independent registration attempts |
| Request Details Specification | Previous attempts within existing interface |
| Employee Management Specification | Account activation and deleted identity handling |
| Dashboard Specification | Registration request counts versus employee counts |
| Assignment Specification | Approved employee eligibility |
| Notification Specification | Reapplication and decision events |
| Frontend Architecture | Restricted interfaces and cache invalidation |
| HLD | Applicable registration workflow coordination |
| LLD | Reapplication policies and transaction boundaries |
| Database Design | Account and registration request relationships |
| API Design | Request contracts and error handling |
| Security Architecture | Identity protection and restricted session enforcement |
| Testing Specification | Registration reapplication acceptance tests |
| Codex Implementation Instructions | Mandatory implementation restrictions |

Conflicting or incomplete registration reapplication descriptions shall be superseded by this correction.

---

### 99. Implementation Rules for Codex

Codex shall:

1. Preserve the four approved employee roles.
2. Preserve exactly three registration request statuses.
3. Treat reapplication as an operation rather than a status.
4. Permit reapplication for eligible rejected applicants.
5. Require applicant authentication.
6. Reuse the existing applicant account identity.
7. Prevent duplicate account creation during reapplication.
8. Generate a new internal request UUIDv7.
9. Generate a new unique readable Request ID.
10. Prevent Request ID reuse.
11. Generate a new registration submission timestamp.
12. Initialize every new request with Pending status.
13. Preserve previous registration requests.
14. Preserve previous submitted Full Names.
15. Preserve previous submitted Emails.
16. Preserve previous Requested Roles.
17. Preserve previous registration decisions.
18. Preserve previous reviewer identities.
19. Preserve previous decision timestamps.
20. Preserve applicable previous rejection reasons.
21. Prevent historical request modification.
22. Permit Full Name modification during reapplication.
23. Apply approved Full Name validation.
24. Permit Requested Role modification during reapplication.
25. Restrict Requested Role to HOD and Member.
26. Display the existing verified email as read-only.
27. Derive the email from the authenticated account.
28. Reject client-controlled replacement email values.
29. Reuse existing valid email verification.
30. Require verification when existing verification is absent or invalid.
31. Prevent unnecessary OTP challenges.
32. Preserve approved OTP security requirements.
33. Reuse existing local authentication credentials.
34. Reuse existing securely linked Google identities.
35. Prevent unsafe automatic account linking.
36. Prevent mandatory local password creation for Google-only applicants.
37. Preserve restricted applicant authentication.
38. Prevent employee access before approval.
39. Display only the latest registration request to the applicant.
40. Prevent applicant retrieval of previous historical requests.
41. Display previous attempts within existing reviewer Request Details.
42. Associate previous attempts using immutable account identity.
43. Prevent history merging based solely on email.
44. Preserve read-only historical reviewer access.
45. Permit unlimited legitimate reapplication attempts.
46. Prevent mandatory business waiting periods.
47. Enforce technical rate limiting.
48. Enforce applicable abuse prevention.
49. Permit at most one Pending request per applicant account.
50. Prevent Pending request editing.
51. Prevent Pending request withdrawal.
52. Prevent Pending request deletion.
53. Prevent reapplication while a request remains Pending.
54. Permit Admin registration approval.
55. Permit Head registration approval.
56. Permit Admin registration rejection.
57. Permit Head registration rejection.
58. Prevent HOD registration review.
59. Prevent Member registration review.
60. Prevent unauthorized reviewer access.
61. Prevent modification of submitted registration information during review.
62. Preserve optional rejection reasons.
63. Enforce first valid committed registration decisions.
64. Prevent approval of previously Rejected requests.
65. Prevent rejection of previously Approved requests.
66. Activate the existing applicant account following approval.
67. Prevent duplicate employee activation.
68. Assign the approved requested role.
69. Establish the approved submitted Full Name.
70. Preserve the existing verified account email.
71. Revoke restricted applicant sessions following approval.
72. Require fresh authentication after approval.
73. Prevent automatic restricted session privilege elevation.
74. Clear applicable protected frontend caches.
75. Prevent obsolete responses from repopulating cleared caches.
76. Preserve restricted applicant access following rejection.
77. Permit subsequent reapplication following rejection.
78. Prevent reactivation of permanently deleted identities.
79. Require new account identity for deleted employee registration.
80. Require new registration approval for deleted employee registration.
81. Prevent restoration of previous task permissions.
82. Prevent restoration of previous private query permissions.
83. Prevent restoration of previous sessions.
84. Preserve historical registration records after employee deletion.
85. Enforce live normalized email uniqueness.
86. Enforce secure Google identity uniqueness.
87. Prevent unauthorized account enumeration.
88. Preserve registration request-specific statistics.
89. Distinguish registration request counts from employee counts.
90. Prevent active employee count increases during reapplication.
91. Refresh employee counts after successful approval.
92. Prevent Pending applicants from appearing in assignment candidates.
93. Prevent Rejected applicants from appearing in assignment candidates.
94. Refresh applicable assignment candidates after approval.
95. Execute reapplication within an applicable business transaction.
96. Execute approval within an applicable business transaction.
97. Execute rejection within an applicable business transaction.
98. Revalidate account eligibility during transaction execution.
99. Revalidate reviewer authority during transaction execution.
100. Revalidate applicable email verification.
101. Revalidate authoritative registration status.
102. Persist required notifications transactionally.
103. Persist required external email outbox events transactionally.
104. Persist required synchronization revisions transactionally.
105. Persist applicable idempotency results transactionally.
106. Roll back business operations when mandatory persistence fails.
107. Keep external email provider calls outside business transactions.
108. Preserve committed outcomes following external email delivery failure.
109. Enforce the approved 24-hour idempotency retention period.
110. Preserve original keys during applicable retries.
111. Reject conflicting idempotency payloads.
112. Prevent duplicate committed registration requests.
113. Prevent duplicate committed registration decisions.
114. Prevent duplicate committed notifications.
115. Revalidate current authorization during replay.
116. Reconcile uncertain transaction outcomes safely.
117. Prevent blind replay beyond the approved retention period.
118. Preserve entered form values during pending submission.
119. Preserve entered form values following confirmed failure.
120. Display successful reapplication only after confirmed commit.
121. Display the new Request ID after confirmed success.
122. Display authoritative Pending status following reapplication.
123. Remove the Reapply action while Pending.
124. Prevent premature employee navigation.
125. Invalidate affected authorized frontend caches.
126. Preserve five-second business revision synchronization.
127. Preserve three-second employee notification polling.
128. Prevent unauthorized synchronization metadata exposure.
129. Use explicit request field allowlists.
130. Prevent client-controlled system-managed fields.
131. Return safe authentication, authorization and validation errors.
132. Follow approved Stitch interface designs.
133. Implement all applicable acceptance tests.
134. Preserve finalized LLD Corrections 1 through 8.
135. Avoid introducing functionality outside the approved scope.

---

### 100. Pending Technical Specifications

#### 100.1 Database Design

The following shall be finalized during Database Design:

- Physical applicant account model.
- Physical employee account activation representation.
- Historical identity preservation mechanism.
- Live normalized email uniqueness mechanism.
- Google identity uniqueness mechanism.
- Registration request table structure.
- Internal request identity generation.
- Readable Request ID format.
- Readable Request ID sequence implementation.
- Registration request snapshot columns.
- Requested role representation.
- Registration status representation.
- Reviewer foreign-key relationships.
- Decision timestamp representation.
- Rejection reason storage.
- Registration version convention.
- Single Pending request constraint.
- Historical request immutability enforcement.
- Session revocation representation.
- Authorization version representation.
- Applicable indexes.
- Exact transaction isolation.
- Exact cross-module locking order.
- Idempotency storage integration.
- Synchronization revision storage integration.

#### 100.2 API Design

The following shall be finalized during API Design:

- Initial registration endpoint.
- Registration reapplication endpoint.
- Applicant latest registration status endpoint.
- Reviewer registration history retrieval endpoint or response integration.
- Registration approval endpoint.
- Registration rejection endpoint.
- Request validation schemas.
- Response schemas.
- Rejection reason validation limits.
- Exact machine-readable error codes.
- Idempotency header contract.
- Canonical payload fingerprint implementation.
- Unknown outcome reconciliation contract.
- Session invalidation response behaviour.
- Applicant registration status refresh contract.

#### 100.3 Security Architecture

The following shall be finalized during Security Architecture:

- Restricted applicant session representation.
- Session lifetime parameters.
- Session revocation mechanisms.
- Session fixation protection.
- Authentication rate-limit thresholds.
- Reapplication rate-limit thresholds.
- Shared rate-limit storage.
- Account enumeration protection.
- Google identity linking procedures.
- Email normalization rules.
- Verification invalidation conditions.
- OTP security implementation.
- Technical log redaction.
- Historical personal information protection.
- Registration history authorization.
- Abuse prevention mechanisms.

#### 100.4 Frontend Implementation

The following shall be finalized during frontend implementation:

- Approved Stitch restricted registration interface integration.
- Rejected applicant status presentation.
- Pending applicant status presentation.
- Reapplication form presentation.
- Read-only email presentation.
- Requested role selection.
- Previous rejection reason presentation.
- Reviewer previous-attempts presentation.
- Validation feedback.
- Submission loading feedback.
- Successful reapplication feedback.
- Session invalidation feedback.
- Fresh login navigation.
- Protected cache clearing.
- Unknown transaction outcome reconciliation interface.

#### 100.5 Notification Finalization

LLD Correction 10 shall finalize:

- Registration event identifiers.
- Exact notification recipients.
- Applicable notification categories.
- Registration approval email requirements.
- Registration rejection email requirements.
- Email verification event requirements.
- Applicable notification payload restrictions.
- Notification destination authorization.
- Applicable notification deduplication rules.

These pending technical specifications shall not independently modify the approved business requirements.

---

### 101. Definition of Done

Implementation of this correction shall be considered complete only when:

- Eligible rejected applicants can reapply.
- Existing applicant account identities are reused.
- Every reapplication receives a new Request ID.
- Previous registration requests remain unchanged.
- Full Name is editable during reapplication.
- Requested Role is editable during reapplication.
- Existing verified email remains read-only.
- Existing valid email verification is reused.
- Invalid or absent verification requires verification.
- Applicants can only view their latest registration request.
- Admin and Head can view previous attempts within existing Request Details.
- Previous attempts remain associated with immutable account identity.
- Unlimited legitimate reapplication attempts are supported.
- No mandatory business waiting period is introduced.
- Technical rate limiting functions correctly.
- Multiple simultaneous Pending requests are prevented.
- Pending request editing and withdrawal remain prohibited.
- Admin and Head review permissions are correctly enforced.
- Concurrent conflicting decisions are prevented.
- Approval activates the existing applicant account.
- Approval establishes the approved role and profile name.
- Approval revokes restricted applicant sessions.
- Fresh authentication is required before employee access.
- Rejection preserves restricted applicant access.
- Deleted employee registration requires a new identity.
- Historical permissions are not restored.
- Duplicate live accounts are prevented.
- Historical registration snapshots remain preserved.
- Registration statistics remain accurate.
- Employee Management integration functions correctly.
- Assignment candidate eligibility remains correct.
- Required notifications remain transactionally consistent.
- Required email outbox events remain transactionally consistent.
- Required synchronization revisions remain transactionally consistent.
- Applicable idempotency results remain transactionally consistent.
- Unknown transaction outcomes are safely reconciled.
- Failed reapplication preserves entered form values.
- Successful reapplication displays the new Pending request.
- Protected frontend caches are correctly invalidated.
- Cross-session synchronization functions correctly.
- Backend authorization remains mandatory.
- All applicable automated acceptance tests pass.
- Required security tests pass.
- Applicable performance requirements are validated.
- Conflicting documentation is reconciled.
- Implementation follows the approved UI/UX designs.

Approval of this correction establishes the finalized specification.

It does not independently establish implementation or testing completion.

---

### 102. Finalization Statement

The software shall permit eligible rejected applicants to reapply using their existing authenticated applicant account identity.

Every reapplication shall generate a new internal registration request identity, a new unique readable Request ID and a new registration submission timestamp.

Every new registration request shall initially receive Pending status.

All previous registration requests shall remain preserved without modification.

Applicants shall be permitted to modify their Full Name and Requested Role during reapplication.

The existing verified account email shall remain read-only.

Existing valid email verification shall be reused.

New email verification shall only be required when the existing verification is absent, invalidated or otherwise invalid under approved security requirements.

Applicants shall only be permitted to view their latest registration request.

Admin and HOD (Head) shall be permitted to view previous registration attempts within the existing Request Details interface.

Historical registration attempts shall be associated using immutable account identity rather than email matching alone.

Unlimited legitimate reapplication attempts shall be permitted without a mandatory business-level waiting period.

Technical rate limiting, abuse prevention and duplicate submission protection shall remain mandatory.

The software shall prevent multiple simultaneous Pending registration requests for the same applicant account.

Pending registration requests shall not be editable, withdrawable or deletable through ordinary applicant operations.

Only Admin and HOD (Head) shall approve or reject registration requests.

Approval shall activate the existing applicant account and establish the approved employee role and profile name.

All existing restricted applicant sessions shall be revoked following successful approval.

The newly approved employee shall authenticate again before receiving employee access.

Rejection shall preserve the restricted applicant account and permit subsequent eligible reapplication.

Permanently deleted employee identities shall not be restored through registration or reapplication.

A permanently deleted individual registering again shall receive a new account identity, a new registration request and a new approval requirement.

Registration requests, account activation, applicable session revocation, required notifications, email outbox events, synchronization revisions and idempotency results shall remain transactionally consistent.

The software shall preserve finalized LLD Corrections 1 through 8 and all previously approved business requirements.

No additional registration statuses, mandatory business waiting periods, applicant history pages, reviewer history pages, employee roles or unauthorized account restoration functionality shall be introduced.

This correction supersedes incomplete or conflicting registration reapplication requirements in the original Low-Level Design.

LLD Correction 9 is approved and finalized.

**End of Correction Document**



## 11. Module 05 — Employee Management


### 11.1 Purpose

Manage employee information, role modification, deletion and exceptional responsibility transfers.

### 11.2 Internal Components

Component

Responsibility

EmployeeController

Employee management endpoints

EmployeeReadService

Employee retrieval

EmployeeWriteService

Employee information modification

EmployeeRepository

Employee persistence

EmployeeManagementPolicy

Management authorization

RoleModificationPolicy

Role change eligibility

EmployeeDeletionPolicy

Employee deletion restrictions

EmployeeDeletionCoordinator

Employee deletion transaction

RoleModificationCoordinator

Role modification transaction

### 11.3 Method Responsibilities

listEmployees()

getEmployeeDetails()

updateEmployeeDetails()

getRoleModificationEligibility()

modifyEmployeeRole()

getDeletionEligibility()

getDeletionTransferOptions()

deleteEmployee()

getRestrictedUnfinishedTaskCount()

### 11.4 Protected Accounts

Admin and HOD (Head) shall remain protected accounts.

The implementation shall prevent unauthorized:

Account deletion.

Role modification.

Modification of another protected account's information.

### 11.5 Role Modification Rules

Permitted ordinary role transitions:

HOD to Member.

Member to HOD.

Personally assigned unfinished tasks shall prevent role modification.

Tasks currently managed by the employee shall not independently prevent role modification.

Applicable unfinished management responsibilities shall transfer automatically to HOD (Head) when an HOD is demoted.

### 11.6 Employee Deletion Permission Matrix

Actor

Target

With transfer

Without transfer

Admin

HOD

Allowed

Allowed

Admin

Member

Allowed

Allowed

HOD (Head)

HOD

Prohibited

Allowed

HOD (Head)

Member

Allowed

Allowed

Replacement employees shall satisfy the approved exceptional transfer eligibility rules.

### 11.7 Employee Deletion Coordinator

The coordinator shall:

Validate actor authentication.

Validate employee management authority.

Validate target employee eligibility.

Validate the requested deletion option.

Validate selected replacement employees.

Begin the database transaction.

Acquire applicable employee and task locks.

Revalidate affected records.

Transfer selected personally assigned unfinished tasks.

Mark applicable remaining unfinished tasks unassigned.

Transfer unfinished management responsibilities to HOD (Head).

Close affected assignment relationships.

Preserve historical completion information.

Apply completed-task visibility restrictions.

Remove the employee from active account access.

Revoke applicable sessions.

Record approved deletion accountability.

Create applicable notifications.

Create applicable outbox events.

Commit the transaction.

A failure in any required transactional operation shall roll back the entire operation.

### 11.8 Employee Deletion Outcomes

Transferred unfinished tasks shall reset to Assigned.

Unfinished tasks not transferred shall retain their existing status while becoming unassigned.

Completed tasks personally assigned to the deleted employee shall become invisible to all roles.

Unfinished tasks managed by a deleted HOD shall transfer to HOD (Head).

The employee shall no longer appear in active employee selection lists.

Historical identity references shall remain protected where required for data integrity.

The implementation shall not restore deleted employee access through subsequent registration.

### 11.9 Restricted HOD Information

HOD (Head) may retrieve only the approved aggregate unfinished-task count for restricted HOD tasks during:

Employee deletion.

Employee role modification.

The count shall not expose individual task details or private query information.

### 11.10 Critical Tests

Protected account deletion attempts.

Unauthorized employee management.

Role modification with unfinished tasks.

Role modification without unfinished tasks.

Automatic Current Assigner transfer.

Employee deletion with task transfer.

Employee deletion without task transfer.

Concurrent assignment during deletion.

Deleted employee session revocation.

Hidden completed tasks.

Restricted HOD aggregate access.

Transaction rollback.


### 11.11 Cross-module completion and transfer contract

Selected unfinished tasks transferred during employee deletion, including Under Review, reset to Assigned with a new relationship; the previous review is historical and inactive. Unselected tasks retain status and any valid active submission while becoming unassigned. Head may delete an HOD only without task transfer. Replacement eligibility also respects the final Current Assigner hierarchy. Role modification requires zero personally assigned unfinished tasks; managed tasks do not block it. Transactional revisions, notification events and idempotency follow §§18,26,34. Completed tasks of a deleted assignee are excluded from every user-facing list, search, count and company analysis. Restricted HOD counts are aggregate-only in role modification/deletion confirmation, with no task drill-down.



## 12. Module 06 — Task Management


### 12.1 Purpose

Manage task generation, retrieval, modification, deletion and lifecycle transitions.

### 12.2 Internal Components

Component

Responsibility

TaskController

Task endpoints

TaskReadService

Task retrieval

TaskWriteService

Task operations

TaskLifecycleService

Authorized status transitions

TaskRepository

Task persistence

TaskValidationPolicy

Task field validation

TaskActionPolicy

Operation authorization

TaskGenerationCoordinator

Task generation workflow

TaskDeletionCoordinator

Permanent deletion workflow

### 12.3 Method Responsibilities

generateTask()

getTaskDetails()

listMyTasks()

listTaskLog()

openAssignedTask()

updateTask()

deleteTask()

validateTaskTransition()

getAvailableTaskActions()


<a id="cor-008"></a>

## LLD CORRECTION 8 — TASK GENERATION VALIDATION

**Correction ID:** LLD-COR-008  
**Status:** Approved and Finalized  
**Priority:** Medium  
**Category:** Task Generation, Field Validation, Assignment Eligibility, Data Integrity and Frontend Behaviour.

---

### 1. Purpose

This correction establishes the complete implementation requirements governing task generation, field validation, field normalization, assignment eligibility, default values, task identity generation, duplicate submission prevention and post-generation behaviour.

The correction shall ensure consistent implementation across:

- Generate Task.
- Task Management.
- Employee Management.
- Assignment Management.
- Employee Workload.
- Task Lifecycle Management.
- Dashboard.
- Task Log.
- My Tasks.
- Managed by Me.
- Notification Management.
- Frontend Validation.
- Backend Validation.
- Database Integrity.
- Transaction Management.
- Concurrency Management.
- Idempotency.
- Frontend Cache Invalidation.
- Cross-Session Synchronization.

This correction shall supersede incomplete or conflicting task generation requirements in the original Low-Level Design.

---

### 2. Approved Implementation Decisions

| Decision | Finalized requirement |
|---|---|
| Number of task generation fields | Six |
| Title minimum length | 1 character |
| Title maximum length | 200 characters |
| For minimum length | 1 character |
| For maximum length | 150 characters |
| Description minimum length | 1 character |
| Description maximum length | 5,000 characters |
| Company normalization | Trim, uppercase and collapse repeated internal whitespace |
| Description format | Plain multiline text |
| Default Task Date | Today's date in Asia/Kolkata |
| Past Task Dates | Permitted |
| Future Task Dates | Permitted |
| Duplicate titles | Permitted |
| Identical intentional tasks | Permitted |
| Number of assignees | Exactly one |
| Employee workload limit | None |
| Default Priority | Normal |
| Omitted backend Priority | Default to Normal |
| Explicit null Priority | Rejected |
| Supported priorities | Normal and Urgent |
| Initial task status | Assigned |
| Duplicate submission protection | Mandatory |
| Idempotency retention | 24 hours |
| Post-generation behaviour | Reset form and remain on Generate Task |
| Success feedback | Generated Task ID and View Task action |
| Failed submission behaviour | Preserve entered values |
| Additional requirements | None |

---

### 3. Fundamental Business Principles

The software shall enforce the following principles:

1. Task generation shall be restricted to authorized employee roles.
2. Every generated task shall contain all six required business fields.
3. Every generated task shall have exactly one eligible assigned employee.
4. Assignment eligibility shall depend on the current employee role and account eligibility.
5. Employees shall not assign tasks to themselves.
6. Employee workload shall not independently prevent task assignment.
7. Duplicate task titles shall be permitted.
8. Identical independently generated tasks shall be permitted.
9. Accidental duplicate submissions shall be prevented.
10. Company names shall be consistently normalized.
11. Task Date shall default to today's date.
12. Past and future Task Dates shall be permitted.
13. Task Date shall not represent a mandatory deadline.
14. Priority shall default to Normal.
15. Only Normal and Urgent priorities shall exist.
16. Every newly generated task shall initially receive Assigned status.
17. Task identifiers shall be generated by the backend.
18. Original Creator and Current Assigner shall initially identify the authenticated task creator.
19. Task generation shall execute transactionally.
20. Required notifications shall be persisted transactionally.
21. Required synchronization revisions shall be persisted transactionally.
22. Frontend validation shall not replace backend validation.
23. Successful task generation shall reset the form without automatically navigating away.
24. Existing approved business requirements shall remain preserved.

---

### 4. Task Generation Permission Matrix

| Employee role | Generate Task | Assign to Admin | Assign to Head | Assign to HOD | Assign to Member |
|---|---|---|---|---|---|
| Admin | Yes | No | Yes | Yes | Yes |
| HOD (Head) | Yes | No | No | No | Yes |
| HOD | Yes | No | No | No | Yes |
| Member | No | No | No | No | No |

#### 4.1 Admin

Admin shall be permitted to generate tasks for:

- HOD (Head).
- Eligible HOD employees.
- Eligible Member employees.

Admin shall not assign tasks to themselves.

#### 4.2 HOD (Head)

HOD (Head) shall be permitted to generate tasks for eligible Member employees.

HOD (Head) shall not assign tasks to:

- Admin.
- Another protected Head account.
- HOD employees.
- Themselves.

#### 4.3 HOD

HOD shall be permitted to generate tasks for eligible Member employees.

HOD shall not assign tasks to:

- Admin.
- HOD (Head).
- Other HOD employees.
- Themselves.

#### 4.4 Member

Member shall not be permitted to generate tasks.

The Generate Task navigation item, page access and corresponding mutation authority shall remain unavailable to Member.

Backend authorization shall reject unauthorized direct API requests.

---

### 5. Approved Task Generation Fields

The Generate Task form shall contain exactly the following six business fields.

| Field | Required | Default | Input type |
|---|---|---|---|
| Title | Yes | Empty | Text |
| For | Yes | Empty | Text |
| Date | Yes | Today's date | Date picker |
| Description | Yes | Empty | Multiline text |
| Assign To | Yes | None | Single employee selection |
| Priority | Yes | Normal | Single priority selection |

The Generate Task action shall submit the validated form.

All six fields shall have valid values in the resulting persisted task.

The approved backend Priority default shall permit an omitted Priority property in an API request without allowing a persisted task to have an undefined or null priority.

No additional task generation business fields shall be introduced.

---

### 6. Field Validation Limits

| Field | Minimum | Maximum |
|---|---:|---:|
| Title | 1 character | 200 characters |
| For | 1 character | 150 characters |
| Description | 1 character | 5,000 characters |
| Date | Valid calendar date | Supported calendar date range |
| Assign To | 1 employee | 1 employee |
| Priority | 1 valid value | 1 valid value |

Character limits shall be evaluated after applicable field normalization.

Frontend and backend validation shall use consistent shared validation rules.

The backend shall remain authoritative.

The exact Unicode character-counting implementation shall be standardized during API Design.

The software shall not silently truncate user-entered business information.

Values exceeding the approved maximum length shall be rejected with appropriate validation feedback.

---

### 7. Title Validation

The Title field shall identify the generated task.

| Validation parameter | Requirement |
|---|---|
| Required | Yes |
| Minimum length | 1 character |
| Maximum length | 200 characters |
| Empty value | Rejected |
| Whitespace-only value | Rejected |
| Leading whitespace | Trimmed |
| Trailing whitespace | Trimmed |
| Internal spaces | Preserved |
| Unicode characters | Permitted |
| Numbers | Permitted |
| Special characters | Permitted as safe text |
| Control characters | Rejected |
| Duplicate titles | Permitted |
| Automatic uppercase conversion | No |
| Multiline title | Not supported |

#### 7.1 Title normalization

The software shall remove leading and trailing whitespace before validating and persisting the Title.

The software shall preserve the employee's intended capitalization.

The software shall not automatically convert the Title to uppercase or lowercase.

#### 7.2 Validation examples

| Submitted Title | Result |
|---|---|
| Client Visit | Accepted |
| Client Visit — Phase 2 | Accepted |
|  Client Visit  | Stored as Client Visit |
| Visit #101 | Accepted |
| Empty value | Rejected |
| Whitespace-only value | Rejected |
| More than 200 characters after normalization | Rejected |

---

### 8. Duplicate Task Title Policy

Task titles shall not be unique.

The software shall permit multiple tasks with the same title.

For example:

| Task ID | Title | For | Assigned Employee |
|---|---|---|---|
| TASK-000101 | Client Visit | ABC LTD | Employee A |
| TASK-000102 | Client Visit | ABC LTD | Employee B |
| TASK-000103 | Client Visit | ABC LTD | Employee A |

All three tasks may legitimately exist.

The database shall not introduce a unique constraint on:

- Title.
- Title and company combination.
- Title and assigned employee combination.
- Title and Task Date combination.
- A combination of all six business fields.

Two tasks containing identical values across all six fields shall be permitted when created through separate intentional task generation operations.

---

### 9. Duplicate Task Versus Duplicate Submission

The software shall distinguish intentional duplicate task generation from accidental duplicate request submission.

| Scenario | Required behaviour |
|---|---|
| Same title intentionally entered again | Generate new task |
| Identical task intentionally generated again | Generate new task |
| Generate button accidentally clicked twice | Prevent duplicate committed task |
| Network request retried using same idempotency key | Return existing authorized outcome |
| Same idempotency key and different request payload | Reject with conflict |
| Separate intentional submission with new key | Generate new task |

The software shall not use task title matching or business field matching as a replacement for idempotency protection.

---

### 10. For Field Validation

The For field shall represent the company or organization associated with the task.

| Validation parameter | Requirement |
|---|---|
| Required | Yes |
| Minimum length | 1 character |
| Maximum length | 150 characters |
| Empty value | Rejected |
| Whitespace-only value | Rejected |
| Leading whitespace | Trimmed |
| Trailing whitespace | Trimmed |
| Repeated internal whitespace | Collapsed |
| Uppercase conversion | Mandatory |
| Unicode characters | Permitted |
| Numbers | Permitted |
| Special characters | Permitted as safe text |
| Control characters | Rejected |
| Duplicate company names | Permitted |

The For field shall remain a plain single-line text field.

---

### 11. Company Name Normalization

The approved company normalization procedure shall include:

1. Validate the submitted value as text.
2. Reject prohibited control characters.
3. Remove leading whitespace.
4. Remove trailing whitespace.
5. Collapse repeated permitted internal whitespace into a single space.
6. Convert the resulting value to uppercase.
7. Validate the normalized value against the approved character limits.
8. Persist the normalized company name.

The backend shall perform authoritative normalization.

Frontend normalization shall improve usability but shall not replace backend normalization.

#### 11.1 Normalization examples

| Submitted value | Persisted value |
|---|---|
| Reliance Industries | RELIANCE INDUSTRIES |
| tata motors | TATA MOTORS |
|  Tata Motors  | TATA MOTORS |
| ABC  LTD | ABC LTD |
| abc     pvt. ltd. | ABC PVT. LTD. |
| Larsen & Toubro | LARSEN & TOUBRO |
| abc-123 | ABC-123 |

The normalization process shall preserve meaningful punctuation.

---

### 12. Company Aggregation Consistency

Normalized company values shall support consistent:

- Company-based task searching.
- Company-based filtering.
- Dashboard company analytics.
- Company-based task counts.
- Company-based task distribution.
- Authorized company-related task retrieval.

The software shall treat differently entered values that normalize to the same company string consistently.

For example:

- abc ltd
- ABC LTD
- ABC  LTD

These values shall normalize to ABC LTD.

However, the software shall not automatically assume that the following values represent the same organization:

- ABC LTD.
- ABC LIMITED.
- ABC PRIVATE LIMITED.
- ABC PVT LTD.

No automatic company alias matching, company merging or company identity resolution shall be introduced.

No separate Company Management module or company master table shall be required solely for this functionality.

---

### 13. Task Date Validation

The Date field shall represent the user-selected calendar date associated with the task.

The field shall be mandatory.

| Validation parameter | Requirement |
|---|---|
| Required | Yes |
| Default value | Today's date |
| Default timezone | Asia/Kolkata |
| Past dates | Permitted |
| Current date | Permitted |
| Future dates | Permitted |
| Invalid calendar dates | Rejected |
| Empty date | Rejected |
| Time component | Not required |
| Frontend display | DD/MM/YYYY |
| Proposed API representation | YYYY-MM-DD |

The software shall validate the actual calendar date rather than relying exclusively on string format validation.

Invalid dates such as 31 February shall be rejected.

---

### 14. Default Task Date Behaviour

When an authorized employee opens a new Generate Task form, the software shall initialize the Date field using the current calendar date in Asia/Kolkata.

The employee shall be permitted to:

- Retain today's date.
- Select a past date.
- Select a future date.
- Modify the selected date before generation.

Following successful task generation, the reset form shall recalculate today's date.

The software shall not automatically overwrite a date explicitly selected by the employee merely because the calendar date changes while the form remains open.

The backend shall require a valid Task Date in the submitted request.

The approved backend Priority default shall not imply that missing Task Date values may also be silently defaulted.

---

### 15. Past Task Date Behaviour

Past Task Dates shall be permitted without additional approval.

Selecting a past date shall not automatically:

- Reject task generation.
- Mark the task as overdue.
- Change Priority to Urgent.
- Change the initial lifecycle status.
- Generate a reminder.
- Restrict employee assignment.
- Require a special explanation.
- Require administrative approval.

The generated task shall initially receive Assigned status.

---

### 16. Future Task Date Behaviour

Future Task Dates shall be permitted without additional approval.

Selecting a future date shall not automatically:

- Delay task generation.
- Schedule future assignment.
- Prevent immediate employee access.
- Delay the assignment notification.
- Create a scheduled task.
- Create a reminder.
- Change the initial lifecycle status.

The assigned employee shall receive access to the task immediately following successful transaction commit.

The task shall initially receive Assigned status.

---

### 17. Task Date Is Not a Deadline

The software shall distinguish Task Date from a deadline or due date.

The approved Task Date shall not introduce:

- Overdue task status.
- Deadline enforcement.
- Automatic escalation.
- Automatic priority modification.
- Late completion penalties.
- Deadline reminders.
- Scheduled assignment.

Task Date may be used in approved task filtering and Dashboard date-based information.

Task Age shall be calculated from the actual generation timestamp rather than the selected Task Date.

---

### 18. Business Date and System Timestamp Separation

| Information | Source | Employee editable |
|---|---|---|
| Task Date | Task creator | Yes, subject to approved editing rules |
| Generation Timestamp | Backend | No |
| Assignment Timestamp | Backend | No |
| Last Modification Timestamp | Backend | No |
| Completion Submission Timestamp | Backend | No |
| Completion Approval Timestamp | Backend | No |
| Query Creation Timestamp | Backend | No |
| Reassignment Timestamp | Backend | No |

Task Date shall be represented as a calendar date without a time component.

System-generated timestamps shall follow the approved UTC storage and Asia/Kolkata display requirements.

#### Example

A task is generated on 08/12/2026 at 11:30 PM with a selected Task Date of 15/12/2026.

| Attribute | Value |
|---|---|
| Task Date | 15/12/2026 |
| Actual Generation Date | 08/12/2026 |
| Initial Status | Assigned |
| Employee access | Immediately after successful commit |
| Assignment notification | Persisted during task generation |
| Task Age starting point | Actual generation timestamp |

The software shall not use the selected future date as the actual generation timestamp.

---

### 19. Description Validation

The Description field shall contain the task requirements and instructions.

| Validation parameter | Requirement |
|---|---|
| Required | Yes |
| Minimum length | 1 character |
| Maximum length | 5,000 characters |
| Empty value | Rejected |
| Whitespace-only value | Rejected |
| Leading and trailing whitespace | Trimmed |
| Meaningful internal whitespace | Preserved |
| Multiple paragraphs | Permitted |
| Line breaks | Permitted |
| Unicode characters | Permitted |
| Numbers | Permitted |
| Special characters | Permitted as safe text |
| Rich text editor | Not supported |
| Executable HTML | Not supported |
| File attachments | Not supported |

The software shall permit ordinary line breaks and applicable formatting whitespace required for plain multiline text.

Other prohibited control characters shall be rejected.

---

### 20. Plain Multiline Description Format

The approved Description format shall be plain multiline text.

Employees shall be permitted to enter:

- Task instructions.
- Multiple paragraphs.
- Numbered instructions written as text.
- Bullet-style instructions written as text.
- Client visit information.
- Required activities.
- Relevant explanatory information.

Example:

Visit the client office and collect the pending documents.

1. Meet the accounts department.
2. Verify the required documents.
3. Confirm the pending information.
4. Submit completion remarks after the visit.

The software shall preserve meaningful line breaks and paragraph structure.

The frontend shall safely render the Description as text.

User-entered HTML, scripts and executable markup shall not be executed.

The software shall not introduce:

- Rich text formatting.
- Embedded images.
- Embedded videos.
- HTML rendering.
- File uploads.
- Markdown rendering requirements.
- Document editing functionality.

---

### 21. Assign To Field Validation

The Assign To field shall require exactly one eligible employee.

The selected employee shall satisfy all applicable conditions:

1. The employee exists.
2. The employee account is active.
3. The employee is eligible under the current assignment hierarchy.
4. The employee is not the task creator.
5. The employee has not been permanently deleted.
6. The employee is not a pending or rejected applicant.
7. The employee remains eligible at transaction execution time.

The backend shall validate the selected employee using their immutable internal identity.

Employee names shall not be used as unique assignment identifiers.

---

### 22. Assignment Eligibility Matrix

| Employee condition | Assignment eligibility |
|---|---|
| Active employee with permitted role | Eligible |
| Active employee with prohibited role | Ineligible |
| Task creator | Ineligible |
| Pending applicant | Ineligible |
| Rejected applicant | Ineligible |
| Permanently deleted employee | Ineligible |
| Employee with unfinished tasks | Eligible if role permits |
| Employee with urgent tasks | Eligible if role permits |
| Employee with tasks Under Review | Eligible if role permits |
| Employee with substantial workload | Eligible if role permits |
| Employee without existing tasks | Eligible if role permits |

The frontend shall retrieve assignment candidates through an authorized backend operation.

The backend shall not trust the assignment candidate list as proof of continued eligibility during task generation.

---

### 23. Assignment Dropdown Requirements

The Assign To dropdown shall display only employees eligible under the current task creator's assignment authority.

Applicable employee information shall include:

- Employee Full Name.
- Employee Role.
- Approved unfinished workload information.

The dropdown shall use immutable employee identity internally.

Duplicate employee names shall not cause incorrect employee selection.

The dropdown shall refresh applicable employee eligibility and workload information through the approved cache invalidation and synchronization architecture.

If a previously selected employee becomes ineligible, the software shall prevent successful generation using that employee.

The task creator shall be required to select another eligible employee.

---

### 24. Employee Workload Information

The assignment dropdown shall display approved unfinished workload information.

| Task status | Included in unfinished workload |
|---|---|
| Assigned | Yes |
| In Progress | Yes |
| Under Review | Yes |
| Reopened | Yes |
| Completed | No |

Unfinished Workload = Assigned + In Progress + Under Review + Reopened.

The workload calculation shall include only tasks currently assigned to the applicable employee and visible under the approved workload authorization rules.

Unassigned tasks shall not contribute to an individual employee's assigned workload.

Managed tasks shall not be incorrectly counted as personally assigned tasks.

---

### 25. Employee Workload Authorization

Employee workload information shall follow the existing authorization requirements.

#### Admin

Admin shall receive applicable workload information for eligible Head, HOD and Member assignment candidates.

#### HOD (Head)

HOD (Head) shall receive applicable workload information for eligible Member assignment candidates.

#### HOD

HOD shall receive applicable workload information for eligible Member assignment candidates.

#### Member

Member shall not receive access to the Generate Task assignment candidate operation.

The software shall not expose restricted HOD workload information through unauthorized assignment candidate APIs.

The previously approved restricted aggregate workload exception for employee deletion and role modification shall remain separate from ordinary assignment candidate retrieval.

---

### 26. No Workload-Based Assignment Limit

The software shall not introduce a maximum number of tasks that an employee may receive.

| Employee | Unfinished tasks | Eligible role | Assignment permitted |
|---|---:|---|---|
| Employee A | 0 | Member | Yes |
| Employee B | 10 | Member | Yes |
| Employee C | 25 | Member | Yes |
| Employee D | 100 | Member | Yes |

The workload values above are illustrative.

Assignment shall remain dependent on authorization and employee eligibility rather than workload size.

The software shall not introduce:

- Maximum workload limits.
- Automatic workload balancing.
- Automatic employee selection.
- Mandatory workload approval.
- Workload-based assignment rejection.
- Employee performance rankings.
- Automatic reassignment based on workload.

---

### 27. Priority Validation

The software shall support exactly two task priorities.

| Priority | Supported | Default |
|---|---|---|
| Normal | Yes | Yes |
| Urgent | Yes | No |
| Low | No | No |
| Medium | No | No |
| High | No | No |
| Critical | No | No |

Priority shall be represented by an approved controlled value rather than unrestricted user-entered text.

The frontend shall display Normal and Urgent as the available options.

---

### 28. Default Priority Behaviour

Every newly opened Generate Task form shall initialize Priority to Normal.

The employee shall be permitted to explicitly select Urgent.

Following successful task generation, the reset form shall restore Priority to Normal.

The previously selected Urgent priority shall not automatically carry forward into the next task.

---

### 29. Backend Priority Default

The approved backend behaviour shall default an omitted Priority property to Normal.

| Submitted Priority | Required result |
|---|---|
| NORMAL | Accept |
| URGENT | Accept |
| Omitted property | Default to NORMAL |
| Null | Reject |
| Empty string | Reject |
| HIGH | Reject |
| LOW | Reject |
| Unsupported value | Reject |
| Multiple priorities | Reject |

The backend shall distinguish an omitted property from an explicitly invalid value.

The frontend shall always display a valid selected Priority.

Every persisted task shall contain a valid non-null Priority.

The database shall enforce the approved priority domain.

---

### 30. Priority and Lifecycle Independence

Task Priority shall remain independent of task lifecycle status.

Generating an Urgent task shall not automatically:

- Start the task.
- Change status to In Progress.
- Change status to Under Review.
- Create a deadline.
- Create a reminder.
- Require additional approval.
- Restrict other task assignments.

Normal and Urgent tasks shall both initially receive Assigned status.

Priority shall affect only approved priority-related presentation, filtering, statistics and Action Required functionality.

---

### 31. System-Generated Task Information

The backend shall generate or determine the following information.

| Information | Initial value |
|---|---|
| Internal Task ID | UUIDv7 |
| Readable Task ID | Sequential generated identifier |
| Original Creator | Authenticated task creator |
| Current Assigner | Authenticated task creator |
| Assigned Employee | Validated selected employee |
| Task Status | Assigned |
| Generation Timestamp | Backend-generated |
| Assignment Timestamp | Backend-generated |
| Last Modification Timestamp | Initial generation timestamp |
| Assignment Relationship | Newly created active relationship |
| Task Version | Approved initial version |
| Query Counter | Zero |
| Active Completion Submission | None |
| Completed Timestamp | None |

These values shall not be accepted as unrestricted task generation input.

The exact physical representation and initial version convention shall be finalized during Database Design.

---

### 32. Internal Task Identity

Every generated task shall receive a unique internal UUIDv7 identifier.

The internal identifier shall support:

- Database relationships.
- Task retrieval.
- Assignment relationships.
- Completion submissions.
- Private queries.
- Reassignment history.
- Notifications.
- Concurrency management.
- Authorized resource operations.

The internal Task ID shall remain immutable.

UUIDv7 identifiers shall not be treated as authorization credentials.

Knowledge of a task identifier shall not grant access to the task.

---

### 33. Readable Task ID Generation

Every generated task shall receive a unique employee-facing sequential Task ID.

Illustrative format:

- TASK-000001.
- TASK-000002.
- TASK-000003.

The final identifier format shall be established during Database Design.

Readable Task IDs shall:

- Be unique.
- Be immutable.
- Support task searching.
- Remain unchanged following reassignment.
- Remain unchanged following task editing.
- Remain unchanged throughout the task lifecycle.
- Never be reused following permanent task deletion.

Sequence gaps caused by transaction rollback or identifier allocation shall be permitted.

The software shall not require a gapless task numbering sequence.

---

### 34. Original Creator and Current Assigner Initialization

At successful task generation:

Original Creator = Authenticated task creator.

Current Assigner = Authenticated task creator.

Original Creator shall remain immutable.

Current Assigner may subsequently change only through approved automatic assigner transfer workflows.

The software shall not permit the task creator to manually select a different Original Creator or Current Assigner during generation.

Existing approved Original Creator and Current Assigner business rules shall remain unchanged.

---

### 35. Initial Assignment Relationship

Successful task generation shall create the initial active assignment relationship.

The relationship shall identify:

- Generated task.
- Current Assigner.
- Assigned employee.
- Relationship identity.
- Applicable creation timestamp.
- Active relationship condition.

The initial assignment relationship shall be created within the same business transaction as the task.

The software shall not create a task without its required initial assignment relationship.

The assignment relationship shall support the previously approved private query privacy and historical relationship requirements.

Subsequent reassignment and automatic assigner transfer shall follow the approved relationship versioning rules.

---

### 36. Initial Task Lifecycle Status

Every successfully generated task shall initially receive Assigned status.

| Task generation scenario | Initial status |
|---|---|
| Normal priority | Assigned |
| Urgent priority | Assigned |
| Past Task Date | Assigned |
| Current Task Date | Assigned |
| Future Task Date | Assigned |
| Employee has no workload | Assigned |
| Employee has substantial workload | Assigned |

Task generation shall not directly create tasks with the following statuses:

- In Progress.
- Under Review.
- Reopened.
- Completed.

The approved five task lifecycle statuses shall remain unchanged.

---

### 37. Deliberate Task Opening Integration

Task generation shall not automatically start the task.

The task shall remain Assigned until the assigned employee deliberately opens the task through the approved task-opening operation.

The following shall not automatically change the task to In Progress:

- Task creator opening generated Task Details.
- Task appearing in Task Log.
- Task appearing in My Tasks.
- Dashboard aggregation.
- Background API retrieval.
- Frontend prefetching.
- Notification preview.
- Cache synchronization.
- Authorized monitoring by another employee.

The assigned employee's deliberate opening operation shall follow the previously approved lifecycle and concurrency rules.

---

### 38. Complete Task Generation Workflow

1. Authorized employee opens Generate Task.
2. Software validates page access.
3. Form initializes with today's date.
4. Form initializes Priority to Normal.
5. Frontend retrieves authorized assignment candidates.
6. Software displays applicable workload information.
7. Employee enters Title.
8. Employee enters For.
9. Employee selects or retains Task Date.
10. Employee enters Description.
11. Employee selects exactly one eligible employee.
12. Employee selects or retains Priority.
13. Frontend validates all six fields.
14. Employee selects Generate Task.
15. Frontend creates or retains the applicable idempotency key.
16. Frontend prevents unnecessary duplicate submissions.
17. Backend authenticates the requesting employee.
18. Backend validates active account eligibility.
19. Backend validates task generation authority.
20. Backend validates the request structure.
21. Backend validates and normalizes task fields.
22. Backend applies the approved Priority default when applicable.
23. Backend performs preliminary assignment eligibility validation.
24. Backend begins the applicable business transaction.
25. Backend retrieves and protects applicable employee records.
26. Backend revalidates requesting employee authority.
27. Backend revalidates selected employee eligibility.
28. Backend resolves applicable idempotency state.
29. Backend generates internal task identity.
30. Backend allocates the readable Task ID.
31. Backend creates the task with Assigned status.
32. Backend establishes Original Creator and Current Assigner.
33. Backend creates the initial assignment relationship.
34. Backend initializes applicable version and query counter information.
35. Backend persists the required assignment notification.
36. Backend persists required synchronization revisions.
37. Backend persists the applicable idempotency result.
38. Database transaction commits.
39. Backend returns confirmed successful generation.
40. Frontend invalidates affected caches.
41. Frontend displays the generated Task ID.
42. Frontend displays the View Task action.
43. Frontend resets the form.
44. Employee remains on Generate Task.
45. Assigned employee receives updated task information through the approved synchronization architecture.

---

### 39. Initial Frontend Form State

| Field | Initial value |
|---|---|
| Title | Empty |
| For | Empty |
| Date | Today's date |
| Description | Empty |
| Assign To | None |
| Priority | Normal |

The frontend shall establish the initialized values as the clean form baseline.

Default values alone shall not cause the form to be treated as containing unsaved employee changes.

---

### 40. Frontend Field Validation Behaviour

The frontend shall provide appropriate validation feedback for:

- Missing Title.
- Title exceeding 200 characters.
- Missing For value.
- For exceeding 150 characters after normalization.
- Missing Task Date.
- Invalid calendar date.
- Missing Description.
- Description exceeding 5,000 characters.
- Missing assigned employee.
- Ineligible assigned employee.
- Invalid Priority.

The frontend shall use the approved shared validation architecture.

Applicable character counters may be displayed according to the approved interface designs.

The frontend shall not silently truncate values exceeding approved limits.

The backend shall independently validate every submitted request.

---

### 41. Frontend Pending Submission Behaviour

While task generation is pending, the frontend shall:

- Display appropriate loading feedback.
- Temporarily disable the Generate Task action.
- Preserve entered form values.
- Preserve the applicable idempotency key.
- Prevent unnecessary repeated submission.
- Avoid displaying successful generation before confirmation.
- Avoid optimistically inserting an unconfirmed task into authoritative task lists.
- Avoid resetting the form before confirmed success.

Frontend loading controls shall not replace backend idempotency and transaction protection.

---

### 42. Approved Post-Generation Behaviour

Following successful task generation, the software shall:

1. Display confirmed successful generation feedback.
2. Display the generated readable Task ID.
3. Provide a View Task action.
4. Reset all six task generation fields.
5. Restore today's date.
6. Restore Normal priority.
7. Clear the previously selected employee.
8. Clear applicable validation errors.
9. Clear the unsaved changes condition.
10. Complete the previous submission's idempotency lifecycle.
11. Remain on the Generate Task page.
12. Allow the employee to intentionally generate another task.

The software shall not automatically redirect the employee to Task Details or Task Log after successful generation.

---

### 43. Success Feedback and View Task Action

Successful generation feedback shall include:

- Confirmation that the task was generated.
- The generated readable Task ID.
- An optional View Task action.

Illustrative feedback:

Task generated successfully.

Task ID: TASK-000125.

View Task.

The View Task action shall open the generated task through the existing authorized Task Details functionality.

The action shall not introduce a separate task generation history page.

Opening Task Details through this action as the task creator shall not automatically transition the task to In Progress.

The destination shall remain subject to current backend task visibility authorization.

If the employee enters additional unsaved information into the reset form before selecting View Task, the approved unsaved changes protection shall apply.

---

### 44. Form Reset Requirements

| Field | Value after confirmed successful generation |
|---|---|
| Title | Empty |
| For | Empty |
| Date | Current calendar date in Asia/Kolkata |
| Description | Empty |
| Assign To | None |
| Priority | Normal |

The software shall not retain previous task business values automatically.

The next intentional task generation operation shall receive a new idempotency key.

The previous successful operation shall remain protected against duplicate replay for the approved retention period.

---

### 45. Failed Task Generation Behaviour

If task generation fails, the frontend shall:

- Preserve entered Title.
- Preserve entered For value.
- Preserve selected Task Date.
- Preserve entered Description.
- Preserve selected employee where appropriate.
- Preserve selected Priority.
- Display applicable validation or business error feedback.
- Re-enable permitted submission actions.
- Refresh stale employee eligibility information where applicable.
- Avoid displaying a successful Task ID.
- Avoid clearing the form.
- Avoid automatically navigating away.

If the selected employee becomes ineligible, the software shall identify the invalid selection safely and require a valid replacement.

The remaining task information shall be preserved.

---

### 46. Unsaved Changes Protection

The software shall detect meaningful employee modifications to the initialized task generation form.

If the employee attempts to navigate away before successful generation, the approved unsaved changes warning shall apply.

The warning shall allow the employee to:

- Remain on the current form.
- Confirm leaving and discard unsaved information.

The software shall not introduce persistent task drafts.

The software shall not automatically save incomplete tasks to the database.

Following confirmed successful generation and form reset, the unsaved changes condition shall be cleared.

An unknown transaction outcome shall be handled separately from an ordinary unsaved form.

---

### 47. Duplicate Submission Protection

Task generation shall follow the approved idempotency architecture.

The software shall:

1. Associate each intentional generation operation with an idempotency key.
2. Scope the key to the authenticated actor and operation.
3. Validate the applicable canonical request fingerprint.
4. Preserve the key during applicable request retries.
5. Prevent concurrent duplicate committed generation effects.
6. Prevent duplicate assignment relationships.
7. Prevent duplicate assignment notifications.
8. Prevent duplicate synchronization revision effects.
9. Persist the committed outcome transactionally.
10. Revalidate current authorization during replay.
11. Maintain the approved 24-hour retention period.

The software shall not rely on title uniqueness or matching task descriptions to prevent duplicate submission.

---

### 48. Idempotency Request Behaviour

| Scenario | Required result |
|---|---|
| Same key and equivalent canonical payload | Existing authorized outcome |
| Same key and different canonical payload | Conflict |
| New key and valid identical business values | New task |
| Same key submitted concurrently | One committed generation effect |
| Transaction rolls back | No committed task |
| Required idempotency persistence fails | Business transaction rolls back |
| Replay after authorization is revoked | Protected information shall not be returned |
| Replay after task becomes inaccessible | Safe authorized response |
| Replay beyond retention period | No indefinite duplicate-prevention guarantee |

The canonical fingerprint shall consistently account for approved field normalization and backend defaults.

For example, omitted Priority and explicitly supplied Normal shall represent the same effective business value when canonicalized.

The exact canonical fingerprint implementation shall be finalized during API Design.

---

### 49. Unknown Transaction Outcome

A network failure or timeout shall not automatically establish that task generation failed.

If the frontend cannot determine whether the transaction committed, it shall:

1. Preserve the entered form values.
2. Preserve the original idempotency key.
3. Avoid automatically creating a new generation operation.
4. Display appropriate pending or uncertain outcome feedback.
5. Attempt authorized outcome reconciliation.
6. Retry using the original key when permitted.
7. Reset the form only after confirmed successful generation.
8. Preserve the form if confirmed generation failure occurs.

If the employee changes the request payload after a confirmed failure, the frontend shall establish a new intentional submission identity as appropriate.

If the previous outcome remains uncertain, the software shall not silently generate another task using a new key.

After the approved idempotency retention period, the software shall not blindly replay an unresolved operation.

Exact outcome reconciliation contracts shall be finalized during API Design.

---

### 50. Logical Backend Request Contract

The logical Generate Task request shall contain:

- title: Required string.
- for: Required string.
- date: Required calendar date string.
- description: Required string.
- assigneeId: Required employee identifier.
- priority: Optional controlled value, NORMAL or URGENT.

An omitted Priority property shall default to NORMAL.

The API shall reject explicit null and unsupported Priority values.

Illustrative request:

```json
{
  "title": "Client Office Visit",
  "for": "ABC INDUSTRIES",
  "date": "2026-12-15",
  "description": "Visit the client office and collect pending documents.",
  "assigneeId": "<employee-uuid>",
  "priority": "NORMAL"
}
```

The applicable idempotency key shall be provided through the approved API mechanism.

Exact endpoints, request headers and response schemas shall be finalized during API Design.

---

### 51. Backend Response Requirements

Following successful committed generation, the backend shall return sufficient authorized information to support:

- Successful generation confirmation.
- Generated readable Task ID.
- Internal task reference for authorized navigation.
- Initial task status.
- Applicable task version.
- Authorized View Task navigation.
- Idempotency outcome reconciliation.

The response shall not expose:

- Internal database transaction details.
- Other employees' protected information.
- Authorization override information.
- Private query content.
- Authentication secrets.
- Internal infrastructure information.

The exact response contract shall be finalized during API Design.

---

### 52. Mass-Assignment Protection

The backend shall use an explicit task generation field allowlist.

The following system-managed fields shall not be accepted as ordinary task generation input:

- taskId.
- readableTaskId.
- originalCreatorId.
- currentAssignerId.
- status.
- createdAt.
- assignedAt.
- updatedAt.
- completedAt.
- version.
- queryCounter.
- assignmentRelationshipId.
- activeCompletionSubmissionId.
- isHidden.
- authorizationOverride.
- notificationOverride.

Unauthorized or unexpected fields shall be rejected according to the approved API validation architecture.

The software shall not directly persist unrestricted client-submitted task objects.

---

### 53. Backend Architecture Responsibilities

| Component | Responsibility |
|---|---|
| TaskController | Handle task generation requests |
| TaskWriteService | Execute authorized task mutations |
| TaskGenerationCoordinator | Coordinate complete task generation |
| TaskValidationPolicy | Validate task business fields |
| TaskActionPolicy | Validate generation authority |
| AssignmentEligibilityPolicy | Validate assignment eligibility |
| TaskRepository | Persist task records |
| EmployeeRepository | Retrieve authoritative employee records |
| TaskNumberService | Allocate readable Task IDs |
| AssignmentRelationshipService | Create initial assignment relationship |
| WorkloadReadService | Retrieve authorized workload information |
| NotificationService | Persist required notifications |
| SynchronizationRevisionService | Persist required synchronization revisions |
| TransactionManager | Coordinate transaction boundaries |
| ConcurrencyService | Protect concurrent operations |
| IdempotencyService | Prevent duplicate committed effects |

These names represent logical implementation responsibilities.

Exact class signatures and source placement shall follow the approved repository architecture.

---

### 54. Logical Backend Methods

The backend shall support logical operations equivalent to:

- generateTask(context, request, idempotencyKey).
- validateTaskGenerationAuthority(context).
- validateTaskFields(request).
- normalizeTaskFields(request).
- normalizeCompanyName(value).
- applyDefaultPriority(request).
- validateAssignmentEligibility(context, employee).
- generateReadableTaskId().
- createInitialAssignmentRelationship(task, employee).
- persistTaskAssignmentNotification(task).
- getEligibleAssignmentCandidates(context).
- persistTaskGenerationRevisions(task).
- reconcileTaskGenerationOutcome(context, idempotencyKey).

These methods describe implementation responsibilities rather than finalized source-code signatures.

---

### 55. Centralized Task Validation Policy

The software shall maintain centralized reusable validation rules for applicable task fields.

The TaskValidationPolicy shall enforce:

- Title validation.
- Company normalization.
- Task Date validation.
- Description validation.
- Priority validation.
- Required field validation.
- Approved field length limits.
- Prohibited control character validation.

Applicable field validation rules shall also be reused during authorized task editing.

Task editing shall continue to follow its separate approved status and authorization restrictions.

The reuse of field validation rules shall not grant additional task editing authority.

---

### 56. Transaction Boundaries

Task generation shall execute within a single applicable PostgreSQL business transaction.

The transaction shall include:

1. Revalidate authenticated employee eligibility.
2. Revalidate current employee role.
3. Revalidate task generation authority.
4. Retrieve and protect applicable employee records.
5. Revalidate selected employee eligibility.
6. Validate authoritative normalized task fields.
7. Resolve applicable idempotency state.
8. Generate internal task identity.
9. Allocate readable Task ID.
10. Create task record.
11. Establish Original Creator and Current Assigner.
12. Initialize task status.
13. Initialize task version.
14. Initialize query counter.
15. Create initial assignment relationship.
16. Persist required assignment notification.
17. Persist required synchronization revisions.
18. Persist applicable idempotency result.
19. Commit transaction.

The transaction shall not leave a partially generated task.

Database sequence allocations may produce gaps even if the associated business transaction rolls back.

Such gaps shall not constitute a task generation integrity failure.

---

### 57. Transactional Failure Behaviour

| Failure condition | Required result |
|---|---|
| Authentication fails | Reject operation |
| Generation authority fails | Reject operation |
| Required field validation fails | Reject operation |
| Assignment eligibility fails | Reject operation |
| Task persistence fails | Roll back transaction |
| Assignment relationship persistence fails | Roll back transaction |
| Required notification persistence fails | Roll back transaction |
| Required synchronization revision persistence fails | Roll back transaction |
| Required idempotency persistence fails | Roll back transaction |
| Database commit outcome is uncertain | Perform authorized reconciliation |
| Frontend refresh fails after commit | Preserve committed task |
| Notification retrieval fails after commit | Preserve committed task |

The software shall not display successful generation before confirmed transaction commit.

External network operations shall not execute inside the task generation business transaction.

---

### 58. Task Generation Notifications

The assigned employee shall receive the required in-app notification following successful task generation.

| Event | Recipient | Channel |
|---|---|---|
| Normal task generated | Assigned employee | In-app |
| Urgent task generated | Assigned employee | In-app |
| Past-dated task generated | Assigned employee | In-app |
| Future-dated task generated | Assigned employee | In-app |
| Task generation rejected | None | None |
| Duplicate request replay | No additional recipient | No additional notification |

The task creator shall receive confirmed success feedback through the frontend.

A separate task generation notification to the creator shall not be required.

The software shall not introduce ordinary task assignment notifications through:

- Email.
- SMS.
- WhatsApp.
- Browser push.
- Scheduled reminders.

The final consolidated notification event identifiers shall be documented in LLD Correction 10.

---

### 59. Notification Transaction Integration

Required task assignment notifications shall follow finalized LLD Correction 2.

The software shall ensure:

- Required in-app notifications are persisted within the task generation transaction.
- A notification persistence failure prevents successful generation.
- Duplicate request replay does not create duplicate committed notifications.
- Notification previews remain subject to applicable authorization.
- Notification navigation revalidates current task visibility.
- Post-commit notification retrieval failure does not reverse task generation.

Ordinary task generation shall not require an external email outbox event.

---

### 60. Concurrency Management

Task generation shall follow the approved first valid committed operation principle.

Applicable concurrency protection shall include:

- Transaction-level account eligibility revalidation.
- Transaction-level role authorization revalidation.
- Transaction-level assignment eligibility revalidation.
- Selective database locking.
- Unique task identifier constraints.
- Idempotency uniqueness constraints.
- Atomic business persistence.
- Consistent transaction ordering.

The software shall not rely exclusively on employee information retrieved when the Generate Task form was initially opened.

Exact database locking order and transaction isolation requirements shall be finalized during Database Design.

---

### 61. Concurrent Operation Matrix

| Concurrent scenario | Required behaviour |
|---|---|
| Selected employee is permanently deleted before generation commits | Reject assignment |
| Selected employee role becomes ineligible before commit | Reject assignment |
| Task creator loses generation authority before commit | Reject operation |
| Task creator becomes ineligible before commit | Reject operation |
| Two creators assign tasks to the same employee | Both valid operations may succeed |
| Employee workload increases during generation | Do not reject solely because of workload |
| Two tasks have identical titles | Both valid operations may succeed |
| Two intentional tasks have identical business values | Both valid operations may succeed |
| Same idempotency key submitted concurrently | One committed generation effect |
| Readable Task ID allocation encounters conflict | Resolve safely without duplicate identity |
| Required notification persistence fails | Roll back generation |
| Required synchronization revision persistence fails | Roll back generation |
| Response is lost following successful commit | Reconcile existing outcome |

Independent valid task generation operations shall not unnecessarily block one another.

If generation commits before an employee deletion or role modification operation, the subsequent operation shall evaluate the newly committed task under its applicable approved business rules.

---

### 62. Frontend Mutation Strategy

Task generation shall follow the approved confirmed business mutation strategy.

The frontend shall not optimistically:

- Create an authoritative task record.
- Increment authoritative task statistics.
- Increment employee workload.
- Display a generated Task ID.
- Create an assignment notification.
- Reset the form.
- Display successful generation.

Following confirmed successful generation, the frontend shall invalidate applicable caches and refresh authoritative information.

The software shall not reverse a committed task merely because a frontend cache refresh fails.

---

### 63. Frontend Cache Invalidation Matrix

| Cache domain | Required effect |
|---|---|
| Task Log | Refresh authorized task lists |
| Task Details | Make generated task available through authorized retrieval |
| My Tasks | Refresh assigned employee's task list |
| Managed by Me | Refresh current assigner's managed tasks |
| Dashboard Overview | Refresh applicable task counts |
| Status Distribution | Refresh Assigned and unfinished counts |
| Priority Distribution | Refresh Normal or Urgent counts |
| Employee Workload | Refresh selected employee workload |
| Assignment Candidates | Refresh applicable workload information |
| Company Analytics | Refresh normalized company statistics |
| Task Generation Trends | Refresh actual generation statistics |
| Task Age | Refresh applicable unfinished age distribution |
| Recent Tasks | Refresh authorized recent tasks |
| Recent Activities | Refresh applicable authorized activity information |
| Action Required | Refresh applicable assigned and urgent task information |
| Notifications | Refresh assigned employee's notification information |

Cache invalidation shall follow finalized LLD Correction 5.

Only applicable authorized cache domains shall be invalidated.

The software shall avoid unnecessary invalidation of unrelated protected information.

---

### 64. Cross-Session Synchronization

The approved synchronization intervals shall remain:

| Mechanism | Foreground interval |
|---|---|
| Business revision synchronization | 5 seconds |
| Notification polling | 3 seconds |

Task generation shall persist applicable synchronization revisions within the business transaction.

The initiating frontend shall refresh affected data following confirmed success.

Other authorized sessions shall detect applicable revision changes and refresh relevant information.

Affected sessions may include:

- Current Assigner sessions.
- Assigned employee sessions.
- Authorized Admin sessions.
- Authorized Head sessions.
- Authorized HOD sessions.

The software shall determine affected scopes using approved task visibility rules.

Synchronization metadata shall not disclose inaccessible task existence, task details or employee information.

The polling intervals shall not be treated as unconditional end-to-end delivery guarantees during network failures or background-tab restrictions.

---

### 65. Security Requirements

| Security risk | Required protection |
|---|---|
| Unauthorized task generation | Current role authorization |
| Unauthorized employee assignment | Assignment eligibility policy |
| Stale employee selection | Transaction-level revalidation |
| Broken object-level authorization | Authorized employee and task retrieval |
| Mass assignment | Explicit request field allowlist |
| Executable user content | Safe plain-text rendering |
| SQL injection | Parameterized database operations |
| Oversized input | Approved field length limits and request limits |
| Duplicate committed task | Idempotency protection |
| Duplicate readable Task ID | Database uniqueness constraints |
| Unauthorized task status | Backend-managed initial status |
| Creator identity spoofing | Authenticated employee identity |
| Unauthorized workload exposure | Scoped workload queries |
| Protected cache leakage | Account-specific cache isolation |
| Unauthorized notification access | Notification access policy |

Frontend controls shall not replace backend security enforcement.

---

### 66. API Error Handling

| Error condition | Proposed error code | HTTP status |
|---|---|---:|
| Missing authentication | AUTHENTICATION_REQUIRED | 401 |
| Unauthorized task generation | TASK_GENERATION_FORBIDDEN | 403 |
| Missing required field | VALIDATION_ERROR | 400 |
| Invalid Title | INVALID_TASK_TITLE | 422 |
| Invalid For value | INVALID_TASK_COMPANY | 422 |
| Invalid Task Date | INVALID_TASK_DATE | 422 |
| Invalid Description | INVALID_TASK_DESCRIPTION | 422 |
| Invalid Priority | INVALID_TASK_PRIORITY | 422 |
| Missing or inaccessible employee | EMPLOYEE_NOT_FOUND | 404 |
| Assignment eligibility changed | ASSIGNMENT_ELIGIBILITY_CHANGED | 409 |
| Idempotency payload conflict | IDEMPOTENCY_CONFLICT | 409 |
| Rate limit exceeded | RATE_LIMIT_EXCEEDED | 429 |
| Temporary service failure | SERVICE_UNAVAILABLE | 503 |
| Unexpected internal failure | INTERNAL_ERROR | 500 |

Exact error codes, response schemas and status classifications shall be finalized during API Design.

Error responses shall not expose unauthorized employee information or internal database details.

---

### 67. Database Design Requirements

The subsequent Database Design shall support the following logical task information.

| Information | Required integrity |
|---|---|
| Internal Task ID | Unique primary identity |
| Readable Task ID | Unique and immutable |
| Title | Required, maximum 200 characters |
| For | Required, normalized, maximum 150 characters |
| Task Date | Required calendar date |
| Description | Required, maximum 5,000 characters |
| Priority | Required controlled value, default Normal |
| Status | Required approved lifecycle value |
| Original Creator | Required immutable identity reference |
| Current Assigner | Required valid identity reference |
| Assigned Employee | Required during ordinary generation |
| Generation Timestamp | Required |
| Assignment Timestamp | Required |
| Last Modification Timestamp | Required |
| Task Version | Valid version value |
| Query Counter | Non-negative, initially zero |
| Assignment Relationship | Required during ordinary generation |

The Assigned Employee reference may subsequently become empty through approved employee deletion and unassignment workflows.

The database shall not enforce a universal non-null assignee constraint that prevents approved unassignment behaviour.

The task generation transaction shall independently require a valid assigned employee.

---

### 68. Required Database Integrity Properties

The database and transactional application policies shall prevent:

- Duplicate internal Task IDs.
- Duplicate readable Task IDs.
- Invalid task priority values.
- Invalid lifecycle status values.
- Missing required business fields.
- Negative query counter values.
- Invalid employee identity references.
- Unauthorized initial assignment relationships.
- Multiple conflicting active assignment relationships.
- Duplicate committed generation effects.
- Partially generated task records.

The software shall not introduce database constraints that incorrectly prohibit:

- Duplicate task titles.
- Identical intentionally generated tasks.
- Past Task Dates.
- Future Task Dates.
- Multiple tasks for one employee.
- Multiple tasks for one company.
- Assignment to employees with substantial workload.
- Approved later unassignment.

Exact tables, columns, foreign keys, check constraints, indexes and transaction-level integrity mechanisms shall be finalized during Database Design.

---

### 69. Exceptional Scenario Handling

| Scenario | Required behaviour |
|---|---|
| No eligible employees exist | Prevent generation until an eligible employee can be selected |
| Employee selected using stale dropdown data | Revalidate eligibility |
| Employee permanently deleted before commit | Reject assignment |
| Employee role changes before commit | Revalidate role eligibility |
| Task creator loses authority | Reject generation |
| Title exceeds 200 characters | Reject |
| Normalized For exceeds 150 characters | Reject |
| Description exceeds 5,000 characters | Reject |
| Company contains repeated spaces | Normalize |
| Company contains lowercase letters | Convert to uppercase |
| Task Date is in the past | Permit |
| Task Date is in the future | Permit |
| Task Date is invalid | Reject |
| Priority omitted | Default to Normal |
| Priority explicitly null | Reject |
| Same title already exists | Permit |
| Identical intentional task already exists | Permit |
| Generate action clicked repeatedly | Prevent duplicate committed task |
| Request times out | Reconcile using original idempotency key |
| Required notification persistence fails | Roll back transaction |
| Required revision persistence fails | Roll back transaction |
| Frontend refresh fails after commit | Preserve committed outcome |
| Employee opens generated task as creator | Preserve Assigned status |
| Assigned employee deliberately opens task | Apply approved In Progress transition |

---

### 70. Acceptance Tests — Authorization and Assignment

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-01 | Admin generates task for Head | Accepted |
| LLD-COR-008-TC-02 | Admin generates task for HOD | Accepted |
| LLD-COR-008-TC-03 | Admin generates task for Member | Accepted |
| LLD-COR-008-TC-04 | Head generates task for Member | Accepted |
| LLD-COR-008-TC-05 | HOD generates task for Member | Accepted |
| LLD-COR-008-TC-06 | Member attempts task generation | Rejected |
| LLD-COR-008-TC-07 | Head assigns task to HOD | Rejected |
| LLD-COR-008-TC-08 | HOD assigns task to another HOD | Rejected |
| LLD-COR-008-TC-09 | Employee assigns task to themselves | Rejected |
| LLD-COR-008-TC-10 | Task assigned to deleted employee | Rejected |
| LLD-COR-008-TC-11 | Task assigned to pending applicant | Rejected |
| LLD-COR-008-TC-12 | Task assigned to rejected applicant | Rejected |
| LLD-COR-008-TC-13 | Task assigned without employee | Rejected |
| LLD-COR-008-TC-14 | Multiple assignees submitted | Rejected |
| LLD-COR-008-TC-15 | Eligible employee has substantial workload | Accepted |

---

### 71. Acceptance Tests — Title and Company Validation

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-16 | Empty Title | Rejected |
| LLD-COR-008-TC-17 | Whitespace-only Title | Rejected |
| LLD-COR-008-TC-18 | Duplicate Title | Accepted |
| LLD-COR-008-TC-19 | Identical intentional task generation | Accepted |
| LLD-COR-008-TC-20 | Title exceeds 200 characters | Rejected |
| LLD-COR-008-TC-21 | Title contains supported Unicode | Accepted |
| LLD-COR-008-TC-22 | Empty For field | Rejected |
| LLD-COR-008-TC-23 | Whitespace-only For field | Rejected |
| LLD-COR-008-TC-24 | Lowercase company name | Converted to uppercase |
| LLD-COR-008-TC-25 | Company name contains surrounding whitespace | Trimmed |
| LLD-COR-008-TC-26 | Duplicate company name | Accepted |
| LLD-COR-008-TC-27 | Normalized company name exceeds 150 characters | Rejected |

---

### 72. Acceptance Tests — Date and Priority

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-28 | Generate Task form opens | Today's date selected |
| LLD-COR-008-TC-29 | Past Task Date selected | Accepted |
| LLD-COR-008-TC-30 | Future Task Date selected | Accepted |
| LLD-COR-008-TC-31 | Invalid calendar date | Rejected |
| LLD-COR-008-TC-32 | Empty Task Date | Rejected |
| LLD-COR-008-TC-33 | Future-dated task generated | Immediately available after commit |
| LLD-COR-008-TC-34 | Past-dated task generated | No automatic overdue status |
| LLD-COR-008-TC-35 | Generate Task form opens | Normal priority selected |
| LLD-COR-008-TC-36 | Normal priority submitted | Accepted |
| LLD-COR-008-TC-37 | Urgent priority submitted | Accepted |
| LLD-COR-008-TC-38 | Unsupported priority submitted | Rejected |
| LLD-COR-008-TC-39 | Null priority submitted | Rejected |
| LLD-COR-008-TC-40 | Urgent task generated | Initial status remains Assigned |

---

### 73. Acceptance Tests — Description and System-Managed Fields

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-41 | Empty Description | Rejected |
| LLD-COR-008-TC-42 | Whitespace-only Description | Rejected |
| LLD-COR-008-TC-43 | Multiline Description | Accepted |
| LLD-COR-008-TC-44 | Description exceeds 5,000 characters | Rejected |
| LLD-COR-008-TC-45 | Description contains executable markup | Rendered safely as text |
| LLD-COR-008-TC-46 | Client submits Completed status | Rejected |
| LLD-COR-008-TC-47 | Client overrides Original Creator | Rejected |
| LLD-COR-008-TC-48 | Client overrides Current Assigner | Rejected |
| LLD-COR-008-TC-49 | Client overrides generation timestamp | Rejected |
| LLD-COR-008-TC-50 | Client overrides Task ID | Rejected |

---

### 74. Acceptance Tests — Transactions and Concurrency

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-51 | Generate button clicked twice | One committed task |
| LLD-COR-008-TC-52 | Same request retried after timeout | No duplicate task |
| LLD-COR-008-TC-53 | Same key with different canonical payload | Conflict |
| LLD-COR-008-TC-54 | Two intentional requests use different keys | Two tasks |
| LLD-COR-008-TC-55 | Employee deletion commits before generation eligibility validation | Assignment rejected |
| LLD-COR-008-TC-56 | Employee role becomes ineligible before generation commits | Assignment rejected |
| LLD-COR-008-TC-57 | Task creator loses generation authority | Rejected |
| LLD-COR-008-TC-58 | Required notification persistence fails | Transaction rolled back |
| LLD-COR-008-TC-59 | Assignment relationship creation fails | Transaction rolled back |
| LLD-COR-008-TC-60 | Required synchronization persistence fails | Transaction rolled back |
| LLD-COR-008-TC-61 | Required idempotency persistence fails | Transaction rolled back |
| LLD-COR-008-TC-62 | Response lost after successful commit | Existing outcome reconciled |
| LLD-COR-008-TC-63 | Two tasks concurrently generated for same employee | Both valid operations succeed |

---

### 75. Acceptance Tests — Frontend and Synchronization

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-64 | Task generation fails validation | Entered form values preserved |
| LLD-COR-008-TC-65 | Task generation succeeds | Form resets and employee remains on Generate Task |
| LLD-COR-008-TC-66 | Employee navigates away with unsaved changes | Warning displayed |
| LLD-COR-008-TC-67 | Member attempts direct Generate Task page access | Access rejected |
| LLD-COR-008-TC-68 | New task generated | Assigned employee notified |
| LLD-COR-008-TC-69 | Duplicate generation request replayed | No duplicate notification |
| LLD-COR-008-TC-70 | Task generation commits | Applicable Dashboard statistics refreshed |
| LLD-COR-008-TC-71 | Task generation commits | Employee workload refreshed |
| LLD-COR-008-TC-72 | Assigned employee session detects revision | New task becomes available |
| LLD-COR-008-TC-73 | Task creator opens generated task | Status remains Assigned |
| LLD-COR-008-TC-74 | Assigned employee deliberately opens task | Status transitions to In Progress |

---

### 76. Acceptance Tests — Approved Validation Limits

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-75 | Title contains exactly 1 valid character | Accepted |
| LLD-COR-008-TC-76 | Title contains exactly 200 characters | Accepted |
| LLD-COR-008-TC-77 | Title contains 201 characters | Rejected |
| LLD-COR-008-TC-78 | For contains exactly 150 normalized characters | Accepted |
| LLD-COR-008-TC-79 | For contains 151 normalized characters | Rejected |
| LLD-COR-008-TC-80 | Description contains exactly 5,000 characters | Accepted |
| LLD-COR-008-TC-81 | Description contains 5,001 characters | Rejected |
| LLD-COR-008-TC-82 | Title contains prohibited control characters | Rejected |
| LLD-COR-008-TC-83 | For contains prohibited control characters | Rejected |
| LLD-COR-008-TC-84 | Description contains permitted line breaks | Preserved |

---

### 77. Acceptance Tests — Approved Normalization and Defaults

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-85 | Company value contains repeated internal spaces | Collapsed to single spaces |
| LLD-COR-008-TC-86 | Company value contains lowercase and surrounding whitespace | Trimmed and uppercased |
| LLD-COR-008-TC-87 | Different company inputs normalize to same value | Consistent aggregation |
| LLD-COR-008-TC-88 | ABC LTD and ABC LIMITED submitted | Remain distinct normalized values |
| LLD-COR-008-TC-89 | Priority omitted from backend request | Defaults to Normal |
| LLD-COR-008-TC-90 | Priority submitted as empty string | Rejected |
| LLD-COR-008-TC-91 | Task Date omitted from backend request | Rejected |
| LLD-COR-008-TC-92 | Omitted Priority and explicit Normal replayed with same key | Same canonical business value |
| LLD-COR-008-TC-93 | Urgent task successfully generated | Reset form restores Normal |
| LLD-COR-008-TC-94 | Past-dated task successfully generated | Reset form restores today's date |

---

### 78. Acceptance Tests — Post-Generation Behaviour

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-008-TC-95 | Task generation succeeds | Generated readable Task ID displayed |
| LLD-COR-008-TC-96 | Task generation succeeds | View Task action displayed |
| LLD-COR-008-TC-97 | Employee selects View Task | Authorized Task Details opens |
| LLD-COR-008-TC-98 | Successful generation resets form | Previous employee selection cleared |
| LLD-COR-008-TC-99 | Successful generation resets form | Previous Title, For and Description cleared |
| LLD-COR-008-TC-100 | Successful generation resets form | Unsaved changes condition cleared |
| LLD-COR-008-TC-101 | Employee intentionally generates another task | New idempotency key used |
| LLD-COR-008-TC-102 | Transaction outcome remains unknown | Form and original key preserved |
| LLD-COR-008-TC-103 | Frontend refresh fails after confirmed commit | Committed task preserved |
| LLD-COR-008-TC-104 | Employee enters new unsaved values before selecting View Task | Unsaved changes protection applies |

The finalized correction shall contain 104 unique numbered acceptance test cases.

---

### 79. Testing Strategy

#### 79.1 Backend Unit Testing — Jest

Unit tests shall cover:

- TaskValidationPolicy.
- TaskActionPolicy.
- AssignmentEligibilityPolicy.
- Title validation.
- Company normalization.
- Description validation.
- Calendar date validation.
- Priority default handling.
- Assignment eligibility.
- Initial task status determination.
- Original Creator initialization.
- Current Assigner initialization.
- Notification recipient determination.
- Synchronization scope determination.
- Canonical idempotency payload handling.

#### 79.2 Backend Integration Testing — Testcontainers and Supertest

Integration tests shall validate:

- Authorized task generation.
- Unauthorized task generation.
- Database field integrity.
- Task identifier uniqueness.
- Duplicate task title support.
- Identical intentional task support.
- Assignment relationship persistence.
- Concurrent task generation.
- Concurrent employee deletion.
- Concurrent employee role modification.
- Idempotency protection.
- Transaction rollback.
- Notification persistence.
- Synchronization revision persistence.
- Required business record consistency.

#### 79.3 Frontend Unit Testing — Vitest

Frontend tests shall validate:

- Initial form state.
- Default Task Date.
- Default Priority.
- Field validation limits.
- Company normalization.
- Plain multiline Description.
- Employee selection.
- Loading behaviour.
- Duplicate submission prevention.
- Failed submission value preservation.
- Successful form reset.
- Generated Task ID feedback.
- View Task action.
- Unsaved changes protection.
- Cache invalidation.
- Unknown transaction outcome handling.

#### 79.4 End-to-End Testing — Playwright

End-to-end tests shall validate:

- Admin task generation.
- Head task generation.
- HOD task generation.
- Member task generation restrictions.
- Normal task generation.
- Urgent task generation.
- Past-dated task generation.
- Future-dated task generation.
- Duplicate title generation.
- Company normalization.
- Employee workload display.
- Successful form reset.
- Repeated intentional task generation.
- Assignment notification.
- Cross-session synchronization.
- Deliberate task opening behaviour.

#### 79.5 Performance Testing — k6

Performance testing shall evaluate:

- Task generation latency.
- Assignment candidate retrieval latency.
- Workload aggregation latency.
- Concurrent task generation.
- Task identifier allocation contention.
- Idempotency contention.
- Notification persistence overhead.
- Synchronization revision persistence overhead.

Testing shall follow the previously approved overall testing architecture and applicable NFR performance targets.

---

### 80. Features Explicitly Excluded

This correction shall not introduce:

- Task templates.
- Recurring tasks.
- Scheduled task assignments.
- Task deadlines.
- Overdue task statuses.
- Automatic deadline reminders.
- Task attachments.
- Embedded images.
- Rich text editors.
- Subtasks.
- Multiple assignees.
- Task categories.
- Task tags.
- Estimated task hours.
- Time tracking.
- Task dependencies.
- Persistent task drafts.
- Automatic draft saving.
- Bulk task generation.
- Automatic employee selection.
- Automatic workload balancing.
- Employee workload limits.
- Employee performance rankings.
- Separate Company Management.
- Company master data management.
- Company alias merging.
- Approval before task generation.
- Additional task priorities.
- Additional task lifecycle statuses.
- Separate task generation history page.

---

### 81. Required Document Synchronization

| Document or specification | Required modification |
|---|---|
| Functional Requirements Document | Complete task generation validation |
| Business Rules | Duplicate titles, date eligibility and priority defaults |
| Role Permission Matrix | Assignment hierarchy |
| Task Generation Specification | Approved fields, limits and normalization |
| Task Editing Specification | Reusable applicable field validation |
| Task Lifecycle Specification | Initial Assigned status |
| Assignment Specification | Single eligible employee and initial relationship |
| Dashboard Specification | Company normalization and actual generation timestamps |
| Workload Specification | Unfinished workload calculation and no assignment limit |
| Notification Specification | Task assignment notification |
| Frontend Architecture | Confirmed mutation and successful form reset |
| HLD | Applicable generation workflow coordination |
| LLD | Validation policies and transaction boundaries |
| Database Design | Task fields, identity generation and integrity constraints |
| API Design | Request validation, defaults and error contracts |
| Security Architecture | Authorization, mass-assignment and safe text rendering |
| Testing Specification | Task generation acceptance tests |
| Codex Implementation Instructions | Mandatory implementation restrictions |

Conflicting or incomplete task generation descriptions shall be superseded by this correction.

---

### 82. Implementation Rules for Codex

Codex shall:

1. Preserve the four approved employee roles.
2. Permit task generation by Admin, Head and HOD only.
3. Prevent Member task generation.
4. Enforce the approved assignment hierarchy.
5. Prevent self-assignment.
6. Require an eligible active assigned employee.
7. Prevent assignment to pending applicants.
8. Prevent assignment to rejected applicants.
9. Prevent assignment to permanently deleted employees.
10. Revalidate assignment eligibility during transaction execution.
11. Preserve exactly six task generation business fields.
12. Require valid persisted values for all six fields.
13. Enforce Title minimum length of one character.
14. Enforce Title maximum length of 200 characters.
15. Trim leading and trailing Title whitespace.
16. Preserve intended Title capitalization.
17. Permit duplicate task titles.
18. Permit identical intentionally generated tasks.
19. Reject prohibited Title control characters.
20. Enforce For minimum length of one character.
21. Enforce For maximum length of 150 characters.
22. Trim surrounding company whitespace.
23. Collapse repeated permitted internal company whitespace.
24. Convert company values to uppercase.
25. Validate company length after normalization.
26. Preserve meaningful company punctuation.
27. Prevent automatic merging of different company names.
28. Avoid introducing a separate Company Management module.
29. Default Task Date to today's date in Asia/Kolkata.
30. Permit past Task Dates.
31. Permit future Task Dates.
32. Reject invalid calendar dates.
33. Reject missing Task Date values.
34. Store Task Date as a calendar date.
35. Store system timestamps according to the approved UTC policy.
36. Preserve the distinction between Task Date and generation timestamp.
37. Prevent automatic overdue status creation.
38. Prevent future Task Date from delaying assignment.
39. Enforce Description minimum length of one character.
40. Enforce Description maximum length of 5,000 characters.
41. Use plain multiline Description text.
42. Preserve meaningful Description line breaks.
43. Render user-entered Description safely.
44. Prevent executable user-entered markup.
45. Prevent silent input truncation.
46. Require exactly one assigned employee.
47. Use immutable employee identity for assignment.
48. Display authorized unfinished workload information.
49. Calculate unfinished workload from the four approved unfinished statuses.
50. Exclude Completed tasks from unfinished workload.
51. Exclude unassigned tasks from individual assigned workload.
52. Preserve workload authorization restrictions.
53. Prevent workload-based assignment rejection.
54. Support only Normal and Urgent priorities.
55. Default frontend Priority to Normal.
56. Default omitted backend Priority to Normal.
57. Reject explicitly null Priority.
58. Reject unsupported Priority values.
59. Generate unique internal UUIDv7 task identifiers.
60. Generate unique readable sequential Task IDs.
61. Prevent Task ID reuse.
62. Permit sequence gaps.
63. Initialize Original Creator from authenticated employee identity.
64. Initialize Current Assigner from authenticated employee identity.
65. Initialize every generated task with Assigned status.
66. Create the initial active assignment relationship.
67. Initialize applicable task version.
68. Initialize the query counter to zero.
69. Prevent client-controlled system-managed fields.
70. Enforce explicit request field allowlists.
71. Execute task generation within an applicable business transaction.
72. Persist required assignment notifications transactionally.
73. Persist required synchronization revisions transactionally.
74. Persist applicable idempotency results transactionally.
75. Roll back generation when mandatory persistence fails.
76. Prevent duplicate committed task generation.
77. Prevent duplicate committed assignment relationships.
78. Prevent duplicate committed notifications.
79. Preserve the approved 24-hour idempotency retention period.
80. Preserve original idempotency keys during applicable retries.
81. Reject conflicting idempotency payloads.
82. Revalidate current authorization during replay.
83. Reconcile unknown transaction outcomes safely.
84. Prevent blind duplicate submission after an uncertain outcome.
85. Use confirmed frontend business mutations.
86. Disable unnecessary duplicate submissions while pending.
87. Preserve form values during pending generation.
88. Preserve form values after rejected generation.
89. Reset the form only after confirmed successful generation.
90. Display the generated readable Task ID.
91. Display the View Task action.
92. Remain on Generate Task following successful generation.
93. Clear previous Title, For and Description values.
94. Clear previous employee selection.
95. Restore today's date.
96. Restore Normal priority.
97. Clear applicable validation errors.
98. Clear the unsaved changes condition after successful reset.
99. Use a new key for the next intentional generation operation.
100. Apply approved unsaved changes protection.
101. Avoid persistent task drafts.
102. Prevent automatic navigation after successful generation.
103. Preserve Assigned status when the creator opens generated Task Details.
104. Apply deliberate task-opening rules for the assigned employee.
105. Invalidate affected authorized frontend caches.
106. Preserve five-second business revision synchronization.
107. Preserve three-second notification polling.
108. Prevent unauthorized synchronization metadata exposure.
109. Preserve committed task outcomes following frontend refresh failure.
110. Return safe authorization and validation errors.
111. Follow the approved Stitch interface designs.
112. Implement all applicable acceptance tests.
113. Preserve finalized LLD Corrections 1 through 7.
114. Avoid introducing functionality outside the approved scope.

---

### 83. Pending Technical Specifications

#### 83.1 Database Design

The following shall be finalized during Database Design:

- Exact task table structure.
- Internal task identity generation mechanism.
- Readable Task ID format.
- Readable Task ID sequence implementation.
- Physical Title column representation.
- Physical For column representation.
- Physical Description column representation.
- Calendar date column representation.
- Priority enum or controlled value representation.
- Lifecycle status representation.
- Initial task version convention.
- Query counter representation.
- Assignment relationship structure.
- Foreign-key relationships.
- Unique constraints.
- Field check constraints.
- Relevant indexes.
- Transaction isolation requirements.
- Exact database locking order.
- Concurrent employee modification coordination.
- Idempotency storage structure.
- Synchronization revision storage structure.

#### 83.2 API Design

The following shall be finalized during API Design:

- Generate Task endpoint.
- Assignment candidate retrieval endpoint.
- Authorized workload response structure.
- Request schema.
- Response schema.
- Exact date representation contract.
- Supported calendar date range.
- Unicode character-counting implementation.
- Company whitespace normalization implementation.
- Exact machine-readable error codes.
- Idempotency request header contract.
- Canonical payload fingerprint implementation.
- Unknown transaction outcome reconciliation.
- Authorized task navigation response contract.

#### 83.3 Security Architecture

The following shall be finalized during Security Architecture:

- Request payload size limits.
- Applicable rate-limit thresholds.
- Task generation authorization enforcement.
- Assignment candidate authorization enforcement.
- Safe text rendering requirements.
- Mass-assignment protection.
- Technical log redaction.
- Idempotency fingerprint protection.
- Unauthorized resource enumeration protection.
- Protected cache isolation.

#### 83.4 Frontend Implementation

The following shall be finalized during frontend implementation:

- Approved Stitch form integration.
- Exact field presentation.
- Character limit feedback.
- Company normalization feedback.
- Date picker implementation.
- Assignment dropdown presentation.
- Workload display.
- Priority selection presentation.
- Pending submission feedback.
- Successful generation feedback.
- View Task action presentation.
- Form reset implementation.
- Unsaved changes integration.
- Cache invalidation integration.
- Unknown outcome reconciliation interface.

These pending technical specifications shall not independently modify the approved business requirements.

---

### 84. Definition of Done

Implementation of this correction shall be considered complete only when:

- Task generation permissions are correctly enforced.
- The approved assignment hierarchy is enforced.
- Exactly six task generation fields remain supported.
- Title validation enforces the approved 200-character maximum.
- For validation enforces the approved 150-character maximum.
- Description validation enforces the approved 5,000-character maximum.
- Company names are trimmed, uppercased and normalized.
- Duplicate task titles remain permitted.
- Identical intentional tasks remain permitted.
- Accidental duplicate submissions are prevented.
- Task Date defaults to today's date.
- Past and future Task Dates remain permitted.
- Task Date remains independent of deadlines.
- Description remains plain multiline text.
- Exactly one eligible employee is required during generation.
- Employee workload does not restrict assignment.
- Priority defaults to Normal.
- Omitted backend Priority defaults to Normal.
- Invalid Priority values are rejected.
- Every generated task initially receives Assigned status.
- Internal and readable Task IDs remain unique.
- Original Creator and Current Assigner are correctly initialized.
- The initial assignment relationship is created transactionally.
- Required assignment notifications are persisted transactionally.
- Required synchronization revisions are persisted transactionally.
- Applicable idempotency information is persisted transactionally.
- Failed generation preserves entered form values.
- Unknown transaction outcomes are safely reconciled.
- Successful generation displays the generated Task ID.
- Successful generation provides the View Task action.
- Successful generation resets all six fields.
- Successful generation remains on Generate Task.
- Unsaved changes protection functions correctly.
- Applicable frontend caches are refreshed.
- Cross-session synchronization functions correctly.
- Backend authorization remains mandatory.
- All applicable automated acceptance tests pass.
- Required security tests pass.
- Applicable performance requirements are validated.
- Conflicting documentation is reconciled.
- Implementation follows the approved UI/UX designs.

Approval of this correction establishes the finalized specification.

It does not independently establish implementation or testing completion.

---

### 85. Finalization Statement

The software shall permit authorized Admin, HOD (Head) and HOD employees to generate tasks according to the approved assignment hierarchy.

Member shall not be permitted to generate tasks.

Every generated task shall contain the six approved business fields: Title, For, Date, Description, Assign To and Priority.

Title shall contain between 1 and 200 characters after applicable normalization.

For shall contain between 1 and 150 characters after trimming, collapsing repeated internal whitespace and converting the value to uppercase.

Description shall contain between 1 and 5,000 characters and shall use plain multiline text.

Duplicate task titles and identical intentionally generated tasks shall remain permitted.

Task Date shall default to today's date in Asia/Kolkata.

Past and future Task Dates shall remain permitted.

Task Date shall not represent a mandatory deadline or scheduled assignment date.

Exactly one eligible active employee shall be required during ordinary task generation.

Employee workload shall remain informational and shall not independently prevent assignment.

The software shall support only Normal and Urgent priorities.

Priority shall default to Normal.

An omitted backend Priority property shall default to Normal, while explicitly null or invalid values shall be rejected.

Every generated task shall receive a unique internal UUIDv7 identity and a unique readable sequential Task ID.

Original Creator and Current Assigner shall initially identify the authenticated task creator.

Every successfully generated task shall initially receive Assigned status.

The initial assignment relationship, required assignment notification, synchronization revisions and applicable idempotency result shall remain transactionally consistent with task generation.

Accidental duplicate submissions shall be prevented through the approved idempotency architecture.

Failed task generation shall preserve entered form values.

Unknown transaction outcomes shall be reconciled using the applicable original idempotency key.

Following confirmed successful generation, the software shall display the generated readable Task ID and a View Task action.

The Generate Task form shall reset to its approved initial state.

The employee shall remain on Generate Task and shall not be automatically redirected to another page.

The software shall preserve finalized LLD Corrections 1 through 7 and all previously approved business requirements.

No additional task generation fields, task priorities, task statuses, workload limits, scheduled assignments, persistent drafts or Company Management modules shall be introduced.

This correction supersedes incomplete or conflicting task generation requirements in the original Low-Level Design.

LLD Correction 8 is approved and finalized.

**End of Correction Document**



<a id="cor-006"></a>

## LLD CORRECTION 6 — TASK DELETION AND REASSIGNMENT RESTRICTIONS

**Correction ID:** LLD-COR-006  
**Status:** Approved and Finalized  
**Priority:** Medium  
**Category:** Task Lifecycle, Authorization, Business Rules, Data Integrity and Transaction Management  
**Applicable Specifications:** Task Management, Task Lifecycle, Assignment Management, Employee Management, Completion Verification, Private Query Management, Authorization, Transaction Management and Frontend Architecture.

---

### 1. Purpose

This correction establishes the complete implementation requirements governing ordinary task deletion, ordinary task reassignment, unassigned task recovery and exceptional task transfer operations.

The correction shall ensure consistent enforcement across:

- Frontend action availability.
- Backend authorization.
- Task lifecycle management.
- Task reassignment.
- Permanent task deletion.
- Employee deletion.
- Employee role modification.
- Automatic Current Assigner transfer.
- Completion verification.
- Private query management.
- Assignment relationship management.
- Employee workload calculation.
- Dashboard statistics.
- Notification management.
- Frontend cache invalidation.
- Cross-session synchronization.
- Database transactions.
- Concurrency management.
- Idempotency.

No module shall independently introduce exceptions that conflict with the approved task lifecycle and authorization rules.

---

### 2. Approved Implementation Decisions

| Decision | Finalized requirement |
|---|---|
| Ordinary task reassignment authority | Current Assigner only |
| Ordinary task deletion authority | Current Assigner only |
| Ordinary operation eligibility | Assigned, In Progress and Reopened |
| Under Review ordinary modification | Prohibited |
| Completed task modification | Prohibited |
| Same employee reassignment | Reject operation |
| Prohibited frontend actions | Hidden |
| Permanent deletion confirmation | Standard confirmation dialog |
| Mandatory deletion reason | Not required |
| Mandatory reassignment reason | Not required |
| Ordinary reassignment status | Reset to Assigned |
| Task deletion method | Permanent deletion |
| Task restoration | Not supported |
| Employee deletion transfer exception | Supported under approved conditions |
| Automatic Current Assigner transfer | Supported under approved conditions |
| Business mutation strategy | Confirmed updates |
| Transactional notifications | Mandatory where applicable |
| Transactional synchronization revisions | Mandatory where applicable |
| Additional requirements | None |

These decisions shall supersede incomplete or conflicting implementation descriptions in the original Low-Level Design.

---

### 3. Fundamental Business Principles

The software shall enforce the following principles:

1. Task visibility shall not automatically grant task management authority.
2. Ordinary task management authority shall belong to the Current Assigner.
3. Original Creator identity shall not independently grant operational authority.
4. Ordinary reassignment shall be restricted to eligible unfinished tasks.
5. Ordinary deletion shall be restricted to eligible unfinished tasks.
6. Under Review tasks shall require completion verification before ordinary modification.
7. Completed tasks shall remain protected against further ordinary modification.
8. Exceptional employee deletion transfers shall remain separate from ordinary reassignment.
9. Automatic Current Assigner transfer shall remain separate from employee reassignment.
10. Unassigned shall represent an assignment condition rather than a lifecycle status.
11. Historical completion submissions shall remain preserved during reassignment.
12. Historical private conversations shall remain protected.
13. Permanent task deletion shall remove associated task-specific business records.
14. Minimum deletion accountability shall remain preserved separately.
15. Deleted Task IDs shall never be reused.
16. All critical operations shall remain transactionally consistent.
17. Frontend restrictions shall not replace backend authorization.
18. Concurrent operations shall follow the first valid committed operation principle.
19. Required notifications and synchronization revisions shall remain transactionally consistent.
20. No unauthorized override mechanism shall be introduced.

---

### 4. Task Lifecycle Statuses

The approved task lifecycle statuses shall remain:

| Status | Description |
|---|---|
| Assigned | Task assigned to an employee and awaiting deliberate opening |
| In Progress | Task deliberately opened by the assigned employee |
| Under Review | Completion submitted and awaiting verification |
| Reopened | Completion rejected and further work required |
| Completed | Completion accepted by the Current Assigner |

No additional lifecycle status shall be introduced.

The following shall not be implemented as task statuses:

- Unassigned.
- Deleted.
- Cancelled.
- Archived.
- On Hold.
- Overdue.
- Draft.

Unassigned shall remain a separate assignment condition.

Permanent deletion shall remove the task record rather than change its lifecycle status.

---

### 5. Ordinary Task Operation Eligibility Matrix

| Task status | Edit | Reassign | Permanently delete |
|---|---|---|---|
| Assigned | Permitted | Permitted | Permitted |
| In Progress | Permitted | Permitted | Permitted |
| Under Review | Prohibited | Prohibited | Prohibited |
| Reopened | Permitted | Permitted | Permitted |
| Completed | Prohibited | Prohibited | Prohibited |

Every permitted operation shall additionally require:

- Valid authenticated session.
- Active employee account.
- Current Assigner authority.
- Applicable task visibility.
- Valid task version.
- Current business eligibility.
- Successful transaction-level validation.

Ordinary reassignment shall require an existing assigned employee.

Unassigned tasks shall follow the separate recovery workflow.

Eligible unassigned tasks may be edited or permanently deleted by their Current Assigner.

---

### 6. Role-Based Operational Authority

| Role | Own currently managed tasks | Tasks managed by another employee |
|---|---|---|
| Admin | Permitted subject to lifecycle restrictions | Prohibited |
| HOD (Head) | Permitted subject to lifecycle restrictions | Prohibited |
| HOD | Permitted subject to lifecycle restrictions | Prohibited |
| Member | Not applicable | Prohibited |

The Current Assigner shall be the only employee authorized to perform ordinary:

- Task editing.
- Task reassignment.
- Permanent task deletion.
- Unassigned task recovery.
- Completion acceptance.
- Completion rejection.

Employee deletion and automatic Current Assigner transfer shall remain separately authorized exceptional workflows.

#### 6.1 Admin Restrictions

Admin shall not receive unrestricted ordinary task modification authority merely because Admin has broad task visibility.

Admin shall not ordinarily:

- Edit another employee's managed task.
- Reassign another employee's managed task.
- Delete another employee's managed task.
- Accept another employee's pending completion submission.
- Reject another employee's pending completion submission.
- Recover an unassigned task managed by another employee.

#### 6.2 Original Creator Restrictions

Original Creator identity shall remain immutable.

If Current Assigner responsibility transfers to another employee, the Original Creator shall lose operational authority associated with the previous management relationship.

The Original Creator shall retain only independently authorized visibility and historical access.

#### 6.3 Monitoring Authority

Employees who can monitor a task shall not automatically receive authority to modify it.

Monitoring authority shall remain distinct from Current Assigner authority.

---

### 7. Ordinary Task Reassignment

Ordinary task reassignment shall allow the Current Assigner to replace the currently assigned employee with another eligible employee.

The task shall retain its original identity.

The replacement employee shall receive a new assignment relationship and shall be responsible for performing the task.

#### 7.1 Eligibility Conditions

Ordinary reassignment shall require:

1. Authenticated employee.
2. Active employee account.
3. Current Assigner authority.
4. Existing task record.
5. Existing assigned employee.
6. Task status of Assigned, In Progress or Reopened.
7. Active replacement employee.
8. Replacement employee different from the currently assigned employee.
9. Compliance with the approved assignment hierarchy.
10. Valid task version.
11. Valid reassignment confirmation.
12. Successful transaction-level authorization and business validation.

Failure of any mandatory condition shall prevent reassignment.

---

### 8. Replacement Employee Eligibility

The approved assignment hierarchy shall remain:

| Current Assigner | Eligible replacement employees |
|---|---|
| Admin | HOD (Head), HOD and Member |
| HOD (Head) | Member |
| HOD | Member |
| Member | None |

Replacement employees shall:

- Have an active approved employee account.
- Satisfy the Current Assigner's assignment hierarchy.
- Remain eligible at transaction execution time.
- Be different from the currently assigned employee.

Pending applicants, rejected applicants and permanently deleted employees shall not appear as eligible replacement employees.

The software shall not allow assignment to the Current Assigner's own account.

---

### 9. Replacement Employee Workload Information

The replacement employee dropdown shall display applicable authorized workload information.

Unfinished workload shall include:

- Assigned tasks.
- In Progress tasks.
- Under Review tasks.
- Reopened tasks.

Completed tasks shall not contribute to unfinished workload.

Eligible employees with zero unfinished tasks shall remain available.

The currently assigned employee shall not appear as a valid replacement option.

The software shall not introduce:

- Maximum workload restrictions.
- Automatic reassignment.
- Automatic employee selection.
- Employee performance rankings.
- Workload-based assignment blocking.

Workload information shall support the Current Assigner's decision without independently determining assignment eligibility.

---

### 10. Same Employee Reassignment Restriction

Reassignment to the currently assigned employee shall be rejected.

This operation shall not be treated as a successful no-change reassignment.

#### 10.1 Frontend Enforcement

The frontend shall exclude the currently assigned employee from eligible replacement options.

If a stale interface or manipulated request attempts to select the same employee, the backend shall independently reject the operation.

#### 10.2 Backend Enforcement

The backend shall compare the replacement employee identity against the authoritative current assigned employee identity.

If both identities are identical:

- Reassignment shall be rejected.
- Task status shall remain unchanged.
- Task version shall remain unchanged.
- Assignment relationship shall remain unchanged.
- Reassignment history shall not be created.
- Notifications shall not be generated.
- Business synchronization revisions shall not be incremented.
- Completion submissions shall remain unchanged.
- Private conversations shall remain unchanged.
- Employee workload shall remain unchanged.

#### 10.3 Proposed Error Message

Select a different employee to reassign this task.

The exact API error code shall be finalized during API Design.

---

### 11. Ordinary Reassignment Workflow

1. Current Assigner opens an authorized task.
2. Backend provides authoritative task action availability.
3. Frontend displays the Reassign action if permitted.
4. Current Assigner selects Reassign.
5. Software retrieves eligible replacement employees.
6. Software retrieves applicable authorized workload information.
7. Current Assigner selects a replacement employee.
8. Frontend displays the reassignment confirmation dialog.
9. Current Assigner confirms the operation.
10. Frontend submits the reassignment request.
11. Backend authenticates the requesting employee.
12. Backend validates account eligibility.
13. Backend begins the applicable database transaction.
14. Backend retrieves and locks required records.
15. Backend revalidates Current Assigner authority.
16. Backend revalidates task status.
17. Backend revalidates task version.
18. Backend revalidates replacement employee eligibility.
19. Backend rejects same-employee reassignment.
20. Previous assignment relationship is terminated.
21. Previous private conversations become historical.
22. Applicable completion submissions remain historical.
23. A new assignment relationship is created.
24. Assigned employee identity is updated.
25. Task status is reset to Assigned.
26. Current assignment opening state is initialized.
27. Reassignment history is created.
28. Task version is incremented.
29. Required notifications are persisted.
30. Required synchronization revisions are persisted.
31. Applicable idempotency result is persisted.
32. Database transaction commits.
33. Frontend receives the confirmed business result.
34. Affected caches are invalidated.
35. Inaccessible protected data is removed.
36. Authorized task lists, workload and Dashboard statistics are refreshed.
37. Success feedback is displayed.

If any mandatory pre-commit operation fails, the complete transaction shall roll back.

---

### 12. Reassignment Data Preservation Matrix

| Information | Reassignment behaviour |
|---|---|
| Internal task identity | Preserved |
| Readable Task ID | Preserved |
| Task Title | Preserved |
| For — Company | Preserved |
| Task Date | Preserved |
| Task Description | Preserved |
| Priority | Preserved |
| Original Creator | Preserved |
| Current Assigner | Preserved |
| Original generation timestamp | Preserved |
| Assigned employee | Replaced |
| Task status | Reset to Assigned |
| Previous assignment relationship | Terminated and preserved historically |
| New assignment relationship | Created |
| Current assignment opening state | Initialized |
| Previous assignment opening information | Preserved where required by the relationship history |
| Previous completion submissions | Preserved historically |
| Previous verification decisions | Preserved historically |
| Previous rejection instructions | Preserved historically |
| Previous private queries | Preserved historically |
| Previous query replies | Preserved historically |
| Query numbering sequence | Preserved |
| Task version | Incremented |
| Reassignment timestamp | Recorded |
| Reassignment history | New record created |

Ordinary reassignment shall not create a new task.

The replacement employee shall not inherit the previous employee's execution progress or private communication rights.

The replacement employee shall deliberately open the task before it transitions from Assigned to In Progress.

---

### 13. Reassignment History

The software shall maintain task-specific reassignment history.

#### 13.1 Required Information

| Field | Purpose |
|---|---|
| Task ID | Identify the affected task |
| Previous employee ID | Identify the previous assignment |
| Replacement employee ID | Identify the replacement assignment |
| Reassigned by | Identify the employee performing the operation |
| Reassignment timestamp | Record when the operation occurred |
| Previous task status | Preserve status before reassignment |
| Reassignment source | Distinguish ordinary reassignment from employee deletion transfer |

#### 13.2 Reassignment Source

The reassignment source shall distinguish:

- Ordinary reassignment.
- Employee deletion task transfer.

Unassigned task recovery shall preserve its approved relationship and recovery information, with the exact history representation finalized during Database Design.

Automatic Current Assigner transfer shall not be incorrectly recorded as replacement of the assigned employee.

#### 13.3 History Restrictions

Reassignment history shall:

- Remain associated with the original task.
- Preserve accurate employee identity references.
- Remain protected by applicable authorization rules.
- Remain immutable through ordinary user operations.
- Be removed when the associated task is permanently deleted.

No mandatory reassignment reason shall be introduced.

No separate reassignment audit page shall be introduced.

---

### 14. Reassignment and Completion Submission History

Ordinary reassignment shall preserve previous completion submission records.

Previously rejected completion submissions shall remain historical.

The replacement employee shall not:

- Modify previous completion remarks.
- Withdraw previous submissions.
- Reuse previous submissions as their own.
- Submit completion on behalf of the previous employee.
- Inherit previous completion verification authority.

A new completion submission shall be required when the replacement employee completes the task.

Ordinary reassignment shall never directly invalidate an active Under Review submission because ordinary reassignment is prohibited during Under Review.

The exceptional employee deletion transfer workflow shall follow its separately approved submission handling rules.

---

### 15. Reassignment and Private Query Management

Private query management shall follow finalized LLD Correction 4 and the approved historical query access requirements.

#### 15.1 Previous Assignment Relationship

When ordinary reassignment occurs:

- The previous assignment relationship shall terminate.
- Previous conversations shall become historical.
- Previous conversations shall become read-only.
- Previous query communication rights shall terminate.
- Applicable actionable awaiting-reply statistics shall be refreshed.

#### 15.2 Replacement Employee

The replacement employee shall not inherit:

- Previous query content.
- Previous query replies.
- Previous query resolution history.
- Previous query participant permissions.
- Previous employee's private query statistics.

#### 15.3 Current Assigner

The Current Assigner may retain historical read-only access to previous conversations where all approved access conditions remain satisfied.

Current Assigner authority alone shall not grant access to conversations in which that employee was not an original participant.

#### 15.4 Returning Employee

If a previous employee is assigned to the same task again:

- A new assignment relationship shall be created.
- Previous assignment relationships shall remain terminated.
- Previous conversations shall remain historical.
- Historical visibility shall be independently revalidated.
- New communication shall require a new query.
- Task-specific query numbering shall continue without resetting.

---

### 16. Ordinary Reassignment Workload Effects

Following successful ordinary reassignment:

| Workload component | Required effect |
|---|---|
| Previous employee unfinished workload | Decrease by one |
| Replacement employee unfinished workload | Increase by one |
| Previous status contribution | Removed from previous employee |
| Assigned status contribution | Added to replacement employee |
| Organization-wide unfinished task total | Unchanged |
| Current Assigner managed task total | Unchanged |
| Urgent workload | Transferred if the task is Urgent |

Role-scoped Dashboard statistics may change when the reassignment changes task visibility.

All workload calculations shall originate from authoritative backend data.

---

### 17. Ordinary Reassignment Confirmation

Ordinary reassignment shall require a confirmation dialog.

#### 17.1 Required Confirmation Information

The dialog shall display:

- Task ID.
- Task Title.
- Current assigned employee.
- Selected replacement employee.
- Status reset information.
- Historical completion information.
- Historical private conversation restrictions.

#### 17.2 Confirmation Message

Reassigning this task will reset its status to Assigned. The replacement employee will receive a new assignment. Previous completion submissions and private conversations will remain historical and subject to their applicable access restrictions.

#### 17.3 Confirmation Actions

- Cancel.
- Confirm Reassignment.

Cancelling the confirmation shall not modify business data.

No mandatory reassignment reason shall be required.

The final visual implementation shall follow the approved Stitch designs.

---

### 18. Permanent Task Deletion

Permanent task deletion shall remove an eligible task and its associated task-specific business records.

Permanent deletion shall be irreversible through the software.

The operation shall not be implemented as:

- Soft deletion.
- Archiving.
- Temporary deletion.
- Status modification.
- Recycle bin movement.

A separate minimum accountability record shall remain preserved according to approved requirements.

---

### 19. Permanent Task Deletion Eligibility

Permanent task deletion shall require:

1. Authenticated employee.
2. Active employee account.
3. Existing task record.
4. Current Assigner authority.
5. Task status of Assigned, In Progress or Reopened.
6. Valid task version.
7. Explicit deletion confirmation.
8. Successful transaction-level authorization.
9. Successful transaction-level business validation.

Eligible unassigned tasks may also be permanently deleted by their Current Assigner.

Under Review and Completed tasks shall not be eligible for ordinary permanent deletion.

No employee role shall receive an ordinary deletion override.

---

### 20. Permanent Task Deletion Confirmation

The approved confirmation mechanism shall be a standard confirmation dialog.

#### 20.1 Required Confirmation Information

The confirmation dialog shall display:

- Task ID.
- Task Title.
- Permanent deletion warning.
- Associated business record deletion warning.
- Irreversibility warning.

#### 20.2 Confirmation Message

Permanently deleting this task will remove its associated completion submissions, private queries and assignment history. This action cannot be undone.

#### 20.3 Confirmation Actions

- Cancel.
- Delete Task.

#### 20.4 Confirmation Restrictions

The software shall not require:

- Typing the Task ID.
- Typing a confirmation phrase.
- Entering a mandatory deletion reason.
- Entering a password solely for ordinary task deletion.
- Additional approval from another employee.

The standard confirmation dialog shall not replace backend authorization or transaction-level validation.

---

### 21. Permanent Task Deletion Workflow

1. Current Assigner opens an authorized eligible task.
2. Backend provides authoritative task action availability.
3. Frontend displays the Delete Task action.
4. Current Assigner selects Delete Task.
5. Frontend displays the standard confirmation dialog.
6. Current Assigner confirms permanent deletion.
7. Frontend submits the deletion request.
8. Backend authenticates the requesting employee.
9. Backend validates account eligibility.
10. Backend begins the applicable database transaction.
11. Backend retrieves and locks required records.
12. Backend revalidates Current Assigner authority.
13. Backend revalidates task status.
14. Backend revalidates task version.
15. Backend captures the approved minimum accountability information.
16. Backend determines applicable notification recipients.
17. Backend determines affected synchronization scopes.
18. Backend creates the deletion accountability record.
19. Backend removes associated dependent business records.
20. Backend removes the task record.
21. Backend persists applicable deletion notifications.
22. Backend persists required synchronization revisions.
23. Backend persists applicable idempotency result.
24. Database transaction commits.
25. Frontend receives the confirmed result.
26. Associated task-specific protected caches are removed.
27. Affected task lists are invalidated.
28. Dashboard statistics are refreshed.
29. Employee workload information is refreshed.
30. Applicable notification information is refreshed.
31. Success feedback is displayed.
32. The employee is returned to an authorized interface.

If any mandatory pre-commit operation fails, the complete transaction shall roll back.

---

### 22. Permanently Deleted Information

Following successful permanent task deletion, the following task-specific information shall be removed:

| Information | Required behaviour |
|---|---|
| Task record | Permanently deleted |
| Task Title in the operational task record | Permanently deleted |
| Task Description | Permanently deleted |
| Company information in the task record | Permanently deleted |
| Task Date | Permanently deleted |
| Priority | Permanently deleted |
| Assignment relationships | Permanently deleted |
| Reassignment history | Permanently deleted |
| Task-specific opening information | Permanently deleted |
| Completion submissions | Permanently deleted |
| Completion remarks | Permanently deleted |
| Completion verification records | Permanently deleted |
| Rejection instructions | Permanently deleted |
| Private queries | Permanently deleted |
| Query replies | Permanently deleted |
| Query resolution metadata | Permanently deleted |
| Query reopening metadata | Permanently deleted |
| Task-specific query counter | Permanently deleted |
| Latest task modification information | Permanently deleted |
| Task-specific frontend caches | Removed |
| Minimum deletion accountability | Preserved separately |

The Task Title shall remain only within the approved minimum deletion accountability record and other independently authorized retained records, where applicable.

Exact foreign-key deletion behaviour shall be finalized during Database Design.

---

### 23. Minimum Task Deletion Accountability

The software shall preserve a separate minimum accountability record for permanently deleted tasks.

#### 23.1 Required Retained Information

| Field | Required |
|---|---|
| Task ID | Yes |
| Task Title | Yes |
| Current Assigner identity | Yes |
| Assigned employee identity, if applicable | Yes |
| Task status immediately before deletion | Yes |
| Deleted by | Yes |
| Deletion timestamp | Yes |

#### 23.2 Information Not Retained in Accountability

The accountability record shall not contain:

- Task Description.
- Completion remarks.
- Completion verification instructions.
- Rejection instructions.
- Private query content.
- Query replies.
- Full assignment history.
- Full task modification history.
- Mandatory deletion reason.
- A restorable copy of the task.

#### 23.3 Accountability Restrictions

The accountability record shall:

- Remain independent of the deleted operational task record.
- Preserve the approved minimum information.
- Remain protected from unauthorized access.
- Remain immutable through ordinary user operations.
- Not create a user-facing deletion history page.
- Not create a restoration mechanism.
- Not create a separate activity or audit module.

The accountability record shall be created within the same transaction as permanent task deletion.

---

### 24. Task ID Non-Reuse

Permanently deleted Task IDs shall never be reused.

The software shall not reset or decrement the Task ID sequence following deletion.

A newly generated task shall receive a new Task ID.

The deletion of an existing task shall not make its previous Task ID available for future generation.

Gaps in the sequential Task ID sequence shall remain acceptable.

Exact sequence configuration shall be finalized during Database Design.

---

### 25. Permanent Deletion and Existing Notifications

Existing notifications shall not provide access to deleted task content.

Following permanent deletion:

- Notification destinations shall be revalidated.
- Deleted task details shall not be retrievable through old notification links.
- Private query content shall not remain accessible through notification previews.
- Inaccessible protected preview information shall be removed or safely redacted.
- Applicable deletion notifications shall remain available to eligible recipients.
- Notification ownership restrictions shall remain enforced.

Existing notification records may remain according to the approved notification retention requirements, provided they do not expose deleted or inaccessible protected content.

A deletion notification shall not depend on the deleted task continuing to exist.

---

### 26. Permanent Deletion Workload Effects

#### 26.1 Assigned Unfinished Task

When an assigned unfinished task is permanently deleted:

- Assigned employee unfinished workload shall decrease by one.
- Applicable status count shall decrease by one.
- Applicable priority count shall decrease by one.
- Current Assigner managed task count shall decrease.
- Authorized task totals shall decrease.
- Applicable company statistics shall be recalculated.
- Applicable task age statistics shall be recalculated.
- Applicable completion and query statistics shall be recalculated.

#### 26.2 Unassigned Unfinished Task

When an eligible unassigned task is permanently deleted:

- Unassigned task count shall decrease by one.
- Applicable unfinished task statistics shall decrease.
- Current Assigner managed task count shall decrease.
- No individual assigned employee workload shall be reduced.

#### 26.3 Authoritative Calculations

Dashboard and workload values shall be recalculated using authoritative backend information.

The frontend shall not independently assume that all cached statistics remain valid following deletion.

---

### 27. Under Review Task Restrictions

An Under Review task shall be protected against ordinary:

- Editing.
- Reassignment.
- Permanent deletion.
- Unassigned task recovery.

The Current Assigner shall first perform valid completion verification.

#### 27.1 Completion Acceptance

If the active submission is accepted:

- Task status shall become Completed.
- The accepted completion submission shall remain preserved.
- Ordinary editing shall remain prohibited.
- Ordinary reassignment shall remain prohibited.
- Ordinary deletion shall remain prohibited.
- Private conversations shall become read-only.
- Applicable workload and Dashboard statistics shall be refreshed.

#### 27.2 Completion Rejection

If the active submission is rejected:

- Mandatory correction instructions shall be required.
- Task status shall become Reopened.
- The rejected submission shall become historical.
- Ordinary editing shall become available where authorized.
- Ordinary reassignment shall become available where authorized.
- Ordinary deletion shall become available where authorized.
- Unassigned recovery shall become available if the task is unassigned.

Rejection shall remain a separate valid completion verification operation.

The software shall not silently reject a completion submission as part of an ordinary reassignment or deletion request.

---

### 28. Under Review Private Query Communication

Under Review task restrictions shall not prohibit independently authorized private query communication.

For an active eligible assignment relationship, the following shall remain available according to finalized LLD Correction 4:

- Query creation.
- Query replies.
- Query resolution.
- Query reopening.

Unresolved private queries shall not prevent:

- Completion acceptance.
- Completion rejection.

Private query operations shall not independently change task lifecycle status.

An unassigned Under Review task shall not permit new private communication under a terminated assignment relationship.

---

### 29. Completed Task Restrictions

Completed tasks shall remain protected against further ordinary modification.

| Operation | Completed task eligibility |
|---|---|
| View authorized task details | Permitted |
| View authorized completion history | Permitted |
| View authorized historical private queries | Permitted |
| Edit task | Prohibited |
| Reassign task | Prohibited |
| Permanently delete task | Prohibited |
| Recover unassigned task | Prohibited |
| Reopen task | Prohibited |
| Submit another completion | Prohibited |
| Accept another completion | Prohibited |
| Reject another completion | Prohibited |
| Create private query | Prohibited |
| Submit query reply | Prohibited |
| Resolve query | Prohibited |
| Reopen query | Prohibited |
| Employee deletion task transfer | Prohibited |
| Automatic Current Assigner transfer | Prohibited |

All permitted viewing operations shall remain subject to approved task visibility and private query access restrictions.

Completed task status shall not be changed through employee management operations.

---

### 30. Hidden Completed Tasks

Completed tasks associated with permanently deleted assigned employees shall remain hidden from all employee roles.

This restriction shall apply to:

- Admin.
- HOD (Head).
- HOD.
- Member.

Hidden Completed tasks shall be excluded from:

- Task Log.
- My Tasks.
- Managed by Me.
- Dashboard task totals.
- Completed task statistics.
- Completion percentages.
- Company analysis.
- Employee workload information.
- Search results.
- Filter results.
- Recent tasks.
- Recent activities.
- User-facing completion history.
- User-facing private query retrieval.
- Notification destination retrieval.

The underlying historical records shall remain preserved internally according to approved data integrity requirements.

Hiding a Completed task shall not be treated as permanent task deletion.

Completed tasks generated by a deleted employee for another eligible employee shall not automatically become hidden solely because the Original Creator or historical Current Assigner was deleted.

The approved visibility policy shall determine their continued availability.

---

### 31. Exceptional Workflow Separation

The software shall distinguish the following operations:

| Operation | Purpose |
|---|---|
| Ordinary reassignment | Replace an existing assigned employee |
| Unassigned task recovery | Assign an eligible unassigned task |
| Employee deletion task transfer | Transfer personally assigned unfinished tasks during employee deletion |
| Employee deletion unassignment | Remove assignment when the employee is deleted without transfer |
| Automatic Current Assigner transfer | Transfer management responsibility to HOD (Head) |

These operations shall use separate business policies and authorization requirements.

The software shall not treat all operations as unrestricted task reassignment.

Exceptional workflow permissions shall not become available through ordinary task reassignment or deletion endpoints.

---

### 32. Employee Deletion With Task Transfer

The approved employee deletion workflow may transfer unfinished personally assigned tasks to eligible replacement employees.

This exceptional workflow may include Under Review tasks.

#### 32.1 Transfer Eligibility Matrix

| Previous task status | Eligible for employee deletion transfer | Resulting status |
|---|---|---|
| Assigned | Yes | Assigned |
| In Progress | Yes | Assigned |
| Under Review | Yes | Assigned |
| Reopened | Yes | Assigned |
| Completed | No | Completed |

#### 32.2 Employee Management Authority

Employee deletion shall remain restricted to authorized Admin and HOD (Head) operations.

The approved employee deletion restrictions shall remain unchanged:

- Admin may delete eligible HOD and Member accounts with or without task transfer.
- HOD (Head) may delete eligible Member accounts with or without task transfer.
- HOD (Head) may delete eligible HOD accounts only without transferring their personally assigned tasks.
- Protected default Admin and HOD (Head) accounts shall not be deleted.

Replacement employees shall satisfy both the applicable employee deletion transfer rules and the resulting Current Assigner's approved assignment hierarchy.

#### 32.3 Exceptional Transfer Restrictions

Employee deletion task transfer shall:

- Execute only within the authorized employee deletion workflow.
- Remain part of the applicable atomic employee deletion transaction.
- Require current employee deletion authority.
- Require replacement employee eligibility.
- Preserve the original Task ID.
- Reset transferred tasks to Assigned.
- Terminate previous assignment relationships.
- Create new assignment relationships.
- Preserve applicable historical records.
- Persist applicable notifications.
- Persist required synchronization revisions.

The exception shall not become available after the employee deletion transaction has completed.

---

### 33. Employee Deletion Transfer of Under Review Tasks

When an Under Review task is transferred during authorized employee deletion:

- The previous active completion submission shall become historical and inactive.
- The previous submission shall not remain eligible for acceptance or rejection.
- The previous submission shall not be incorrectly marked as accepted.
- The previous submission shall not be incorrectly marked as rejected solely because of the transfer.
- The previous assignment relationship shall terminate.
- Previous private conversations shall become historical.
- A new assignment relationship shall be created.
- The replacement employee shall become the assigned employee.
- Task status shall reset to Assigned.
- Current assignment opening state shall be initialized.
- The replacement employee shall deliberately open the task.
- The replacement employee shall submit their own completion after performing the task.

The exact physical representation of a historical inactive submission shall be finalized during Database Design.

This exceptional operation shall not require the Current Assigner to reject the previous submission before employee deletion transfer.

---

### 34. Employee Deletion Without Task Transfer

When an employee is permanently deleted without transferring applicable unfinished tasks, those tasks shall become unassigned.

| Previous task status | Resulting task status | Assignment condition |
|---|---|---|
| Assigned | Assigned | Unassigned |
| In Progress | In Progress | Unassigned |
| Under Review | Under Review | Unassigned |
| Reopened | Reopened | Unassigned |
| Completed | Completed | Hidden historical task |

#### 34.1 Required Behaviour

For applicable unfinished tasks:

- Task identity shall remain unchanged.
- Task metadata shall remain unchanged.
- Task lifecycle status shall remain unchanged.
- Assigned employee relationship shall terminate.
- Current assigned employee reference shall become unassigned.
- Previous private conversations shall become historical.
- Previous individual employee workload shall be removed.
- Applicable unassigned task statistics shall be refreshed.
- Current Assigner authority shall remain preserved unless automatic management transfer is independently required.

#### 34.2 Under Review Submission

An active completion submission associated with an unassigned Under Review task shall remain preserved and eligible for verification.

Employee deletion without transfer shall not automatically reject or invalidate the pending completion submission.

---

### 35. Unassigned Under Review Task Restrictions

Unassigned Under Review tasks shall follow finalized LLD Correction 3.

The Current Assigner shall not directly:

- Edit the task.
- Recover the task.
- Reassign the task.
- Permanently delete the task.

#### 35.1 Acceptance

If the Current Assigner accepts the active submission:

- Task status shall become Completed.
- The accepted submission shall remain preserved internally.
- The hidden Completed-task restriction shall apply.
- User-facing task access shall be removed.
- User-facing completion access shall be removed.
- User-facing private query access shall be removed.
- Applicable unassigned and Dashboard statistics shall be refreshed.

The newly hidden Completed task shall not increase visible Completed-task statistics.

#### 35.2 Rejection

If the Current Assigner rejects the active submission:

- Mandatory correction instructions shall be required.
- Task status shall become Reopened.
- The task shall remain unassigned.
- The rejected submission shall become historical.
- Eligible editing shall become available.
- Eligible permanent deletion shall become available.
- Eligible unassigned task recovery shall become available.

#### 35.3 Exceptional Transfer Restriction

The employee deletion transfer exception shall not be reused to recover an already unassigned Under Review task.

Once the employee deletion transaction has completed, the ordinary unassigned Under Review recovery restrictions shall apply.

---

### 36. Unassigned Task Recovery

Unassigned task recovery shall remain separate from ordinary reassignment.

#### 36.1 Eligible Statuses

- Assigned.
- In Progress.
- Reopened.

#### 36.2 Prohibited Statuses

- Under Review.
- Completed.

#### 36.3 Recovery Authority

Only the Current Assigner shall perform unassigned task recovery.

Admin visibility alone shall not grant recovery authority.

#### 36.4 Recovery Behaviour

Following successful recovery:

- An eligible replacement employee shall become the assigned employee.
- Task status shall reset to Assigned.
- A new assignment relationship shall be created.
- Previous relationships shall remain historical.
- Previous private conversations shall remain historical.
- Previous completion submissions shall remain historical.
- Original Task ID shall remain unchanged.
- Original Creator shall remain unchanged.
- Current Assigner shall remain unchanged.
- Replacement employee workload shall increase.
- Unassigned task statistics shall decrease.
- Applicable notifications shall be generated.
- Required synchronization revisions shall be persisted.

All additional requirements from finalized LLD Correction 3 shall remain applicable.

---

### 37. Automatic Current Assigner Transfer

Automatic Current Assigner transfer shall remain distinct from reassignment of the assigned employee.

The approved workflow shall transfer management responsibility to HOD (Head) when an applicable HOD is:

- Permanently deleted.
- Demoted to Member.

#### 37.1 Eligible Tasks

Automatic Current Assigner transfer shall apply to applicable unfinished tasks with statuses:

- Assigned.
- In Progress.
- Under Review.
- Reopened.

Both assigned and unassigned unfinished tasks shall be included.

Completed tasks shall not undergo automatic Current Assigner transfer.

#### 37.2 Transfer Behaviour

| Information | Required behaviour |
|---|---|
| Current Assigner | Changed to HOD (Head) |
| Original Creator | Preserved |
| Task ID | Preserved |
| Assigned employee | Preserved |
| Task status | Preserved |
| Active completion submission | Preserved |
| Previous completion submissions | Preserved |
| Task metadata | Preserved |
| Original generation timestamp | Preserved |
| Verification authority | Transferred |
| Ordinary task management authority | Transferred |
| Previous private conversations | Historical |
| New assignment relationship version | Established where applicable |
| Personal employee workload | Unchanged by management transfer alone |

#### 37.3 Verification Authority

If an Under Review task undergoes automatic Current Assigner transfer:

- The active submission shall remain valid.
- Task status shall remain Under Review.
- HOD (Head) shall receive completion verification authority.
- The previous Current Assigner shall lose verification authority.

#### 37.4 Historical Private Conversations

Automatic Current Assigner transfer shall not grant HOD (Head) access to previous private conversations solely because management responsibility has transferred.

Historical private query access shall remain governed by original participant identity, current task visibility and active account eligibility.

#### 37.5 No Automatic Return

If a previously demoted employee is subsequently promoted to HOD, previously transferred tasks shall not automatically return to that employee.

---

### 38. Consolidated Task Operation Eligibility Matrix

| Operation | Assigned | In Progress | Under Review | Reopened | Completed |
|---|---|---|---|---|---|
| Ordinary editing | Yes | Yes | No | Yes | No |
| Ordinary reassignment | Yes | Yes | No | Yes | No |
| Ordinary deletion | Yes | Yes | No | Yes | No |
| Unassigned recovery | Yes | Yes | No | Yes | No |
| Employee deletion task transfer | Yes | Yes | Yes | Yes | No |
| Employee deletion unassignment | Yes | Yes | Yes | Yes | No |
| Automatic Current Assigner transfer | Yes | Yes | Yes | Yes | No |
| Completion acceptance | No | No | Yes | No | No |
| Completion rejection | No | No | Yes | No | No |

Every operation shall additionally satisfy its own:

- Role authorization.
- Record-level authorization.
- Current Assigner requirements.
- Assignment conditions.
- Employee eligibility requirements.
- Completion submission requirements.
- Transaction-level validation.
- Concurrency requirements.

The matrix shall not be interpreted as granting unconditional permission solely based on task status.

---

### 39. Backend Architecture Responsibilities

| Component | Responsibility |
|---|---|
| TaskController | Receive ordinary task management requests |
| TaskActionPolicy | Determine ordinary task operation eligibility |
| TaskLifecycleService | Enforce approved lifecycle transitions |
| TaskVisibilityPolicy | Determine authorized task visibility |
| TaskDeletionCoordinator | Coordinate permanent task deletion |
| ReassignmentCoordinator | Coordinate ordinary task reassignment |
| AssignmentEligibilityPolicy | Validate replacement employee eligibility |
| AssignmentRelationshipService | Maintain immutable relationship versions |
| EmployeeDeletionCoordinator | Coordinate exceptional employee deletion operations |
| EmployeeDeletionPolicy | Validate employee deletion authority |
| AssignerTransferService | Transfer Current Assigner responsibility |
| CompletionVerificationPolicy | Validate completion acceptance and rejection |
| QueryRelationshipPolicy | Enforce private communication relationship restrictions |
| TaskRepository | Retrieve and persist task records |
| AssignmentRepository | Retrieve and persist assignment information |
| CompletionRepository | Retrieve and persist completion submissions |
| QueryRepository | Retrieve and persist private query records |
| AccountabilityRepository | Persist minimum deletion accountability |
| NotificationService | Coordinate required notification persistence |
| SynchronizationRevisionService | Coordinate required revision persistence |
| TransactionManager | Maintain atomic transaction boundaries |
| ConcurrencyService | Enforce concurrent operation consistency |
| IdempotencyService | Prevent duplicate committed mutation effects |

These names represent logical implementation responsibilities.

Exact class signatures and source placement shall follow the finalized repository architecture.

---

### 40. Centralized Task Action Policy

The backend shall maintain centralized task operation policies.

Proposed logical policy methods shall include:

- canEditTask(context, task)
- canReassignTask(context, task)
- canDeleteTask(context, task)
- canRecoverUnassignedTask(context, task)
- canTransferDuringEmployeeDeletion(context, task)
- canTransferCurrentAssigner(context, task)
- canVerifyCompletion(context, task)

Each policy shall evaluate its applicable:

- Authenticated employee identity.
- Account eligibility.
- Current employee role.
- Current Assigner identity.
- Task lifecycle status.
- Assignment condition.
- Replacement employee eligibility.
- Applicable exceptional workflow context.
- Current business restrictions.

Policies shall remain reusable across applicable backend workflows.

The software shall avoid duplicating inconsistent status and authorization checks across controllers and repositories.

---

### 41. Exceptional Workflow Authorization Protection

Exceptional workflow authorization shall remain controlled by trusted backend orchestration.

The software shall not accept client-controlled override parameters such as:

- forceReassignment.
- forceDeletion.
- ignoreStatusRestriction.
- bypassAuthorization.
- skipCompletionVerification.
- overrideCurrentAssigner.
- employeeDeletionOverride.

A client shall not obtain exceptional employee deletion permissions merely by including an exceptional workflow flag in an ordinary request.

Exceptional transfer authorization shall be established by the applicable backend coordinator after validating the complete employee deletion operation.

Ordinary task endpoints shall remain incapable of bypassing Under Review or Completed task restrictions.

---

### 42. Ordinary Reassignment Transaction Boundary

Ordinary reassignment shall execute within a single PostgreSQL transaction.

The logical transaction shall include:

1. Revalidate requesting employee.
2. Retrieve and lock applicable records.
3. Revalidate Current Assigner authority.
4. Revalidate task status.
5. Revalidate task version.
6. Revalidate current assignment relationship.
7. Revalidate replacement employee eligibility.
8. Reject same-employee reassignment.
9. Terminate previous assignment relationship.
10. Preserve applicable historical completion records.
11. Preserve applicable historical private conversations.
12. Create new assignment relationship.
13. Update assigned employee.
14. Reset task status to Assigned.
15. Initialize current assignment opening state.
16. Increment task version.
17. Persist reassignment history.
18. Persist required in-app notifications.
19. Persist applicable external email outbox events, if required by the approved event matrix.
20. Persist required synchronization revisions.
21. Persist applicable idempotency result.
22. Commit transaction.

No external email provider network request shall execute inside the database transaction.

Exact physical locking order shall be finalized during Database Design.

---

### 43. Permanent Deletion Transaction Boundary

Permanent task deletion shall execute within a single PostgreSQL transaction.

The logical transaction shall include:

1. Revalidate requesting employee.
2. Retrieve and lock applicable records.
3. Revalidate Current Assigner authority.
4. Revalidate task status.
5. Revalidate task version.
6. Determine applicable notification recipients.
7. Determine affected previous authorization scopes.
8. Capture approved minimum accountability information.
9. Persist deletion accountability.
10. Remove dependent task-specific business records.
11. Remove task record.
12. Persist applicable in-app notifications.
13. Persist applicable external email outbox events, if required.
14. Persist required synchronization revisions.
15. Persist applicable idempotency result.
16. Commit transaction.

The transaction shall not leave:

- Partially deleted tasks.
- Orphaned private queries.
- Orphaned completion submissions.
- Invalid assignment relationships.
- Missing required deletion accountability.
- Missing required notification records.
- Missing required synchronization revisions.

The physical schema shall support deletion accountability and applicable notifications independently of the continued existence of the deleted task.

---

### 44. Exceptional Employee Deletion Transaction Boundary

Exceptional task transfer or unassignment shall remain part of the applicable employee deletion transaction.

The transaction shall coordinate:

- Employee deletion authorization.
- Protected default account restrictions.
- Replacement employee eligibility.
- Personally assigned unfinished task transfer.
- Personally assigned unfinished task unassignment.
- Under Review submission handling.
- Historical relationship termination.
- New assignment relationship creation.
- Automatic Current Assigner responsibility transfer.
- Completed task visibility restrictions.
- Employee account access removal.
- Session revocation.
- Employee deletion accountability.
- Applicable notifications.
- Required synchronization revisions.
- Applicable idempotency persistence.

The transaction shall not commit partially completed employee deletion operations.

If any mandatory operation fails, the complete applicable transaction shall roll back.

---

### 45. Transaction Failure Behaviour

| Failure condition | Required result |
|---|---|
| Authorization validation fails | Reject operation |
| Task status validation fails | Reject operation |
| Task version validation fails | Reject operation |
| Replacement employee validation fails | Reject operation |
| Same employee selected | Reject operation |
| Assignment relationship update fails | Roll back transaction |
| Historical record persistence fails | Roll back transaction |
| Task update fails | Roll back transaction |
| Reassignment history persistence fails | Roll back transaction |
| Deletion accountability persistence fails | Roll back transaction |
| Dependent record deletion fails | Roll back transaction |
| Required notification persistence fails | Roll back transaction |
| Required synchronization revision persistence fails | Roll back transaction |
| Required idempotency persistence fails | Roll back transaction |
| Confirmed post-commit frontend refresh fails | Preserve committed business outcome |
| Post-commit external delivery fails | Preserve committed business outcome |

Required notification persistence shall follow finalized LLD Correction 2.

Required synchronization revision persistence shall follow finalized LLD Correction 5.

---

### 46. Concurrency Management

The software shall enforce the first valid committed operation principle.

Task versions, database transactions, selective locking and transaction-level authorization revalidation shall prevent conflicting business mutations.

#### 46.1 Task Version Requirements

Ordinary task reassignment and deletion shall require the expected current task version.

A stale task version shall not silently overwrite or remove newer authoritative task state.

Successful reassignment shall increment the task version.

Permanent deletion shall remove the task record and invalidate further operations against that identity.

#### 46.2 Authorization Revalidation

Current Assigner authority shall be revalidated within the applicable transaction.

The software shall not rely exclusively on authorization determined when the employee initially opened the task.

#### 46.3 Replacement Employee Revalidation

Replacement employee eligibility shall be revalidated within the transaction.

The software shall prevent assignment to an employee whose account or role becomes ineligible before the operation commits.

#### 46.4 Database Locking

Required task, employee, relationship and dependent records shall be locked or otherwise protected using the approved concurrency architecture.

Exact lock acquisition order and transaction isolation requirements shall be finalized during Database Design.

---

### 47. Concurrent Operation Matrix

| Concurrent scenario | Required behaviour |
|---|---|
| Completion submission commits before deletion | Deletion rejected because task is Under Review |
| Completion submission commits before reassignment | Ordinary reassignment rejected |
| Reassignment commits before previous employee submission | Previous employee submission rejected |
| Deletion commits before completion submission | Submission rejected because task no longer exists |
| Two reassignment requests use the same version | Only the first valid committed operation succeeds |
| Reassignment and deletion occur concurrently | First valid committed operation succeeds; stale operation rejected |
| Two deletion requests occur concurrently | Only one permanent deletion effect |
| Completion acceptance and ordinary deletion occur concurrently | Deletion prohibited under Under Review and Completed |
| Completion rejection commits before stale reassignment | Stale request rejected; current state must be refreshed |
| Completion rejection commits before stale deletion | Stale request rejected; current state must be refreshed |
| Replacement employee is concurrently deleted | Prevent assignment to an ineligible account |
| Replacement employee role changes | Revalidate assignment hierarchy |
| Current Assigner responsibility transfers | Revalidate requesting employee authority |
| Task editing commits before reassignment | Stale reassignment rejected |
| Task editing commits before deletion | Stale deletion rejected |
| Private query mutation occurs during reassignment | Enforce current relationship validity and historical restrictions |
| Private query mutation occurs during deletion | Prevent orphaned or restored private records |

All operations shall remain consistent with the approved transaction and locking architecture.

---

### 48. Idempotency Requirements

Ordinary task reassignment and permanent task deletion shall follow the approved idempotency architecture.

#### 48.1 Required Behaviour

The software shall:

- Associate applicable requests with an idempotency key.
- Scope the key to the authenticated actor and operation.
- Validate the applicable request fingerprint.
- Prevent duplicate committed business effects.
- Prevent duplicate reassignment history.
- Prevent duplicate deletion accountability.
- Prevent duplicate notifications.
- Prevent duplicate synchronization revision increments.
- Revalidate current authorization during replay.
- Avoid exposing inaccessible historical response data.

#### 48.2 Retention Period

The approved idempotency retention period shall remain 24 hours.

#### 48.3 Unknown Commit Outcome

If a request response is lost after a possible commit:

- The frontend shall preserve the original idempotency key.
- The original operation outcome shall be reconciled.
- The software shall not blindly submit a new mutation.
- Authoritative task state shall be refreshed where applicable.

An unresolved operation shall not be blindly repeated after the approved idempotency retention period.

#### 48.4 Deletion Replay

A valid replay of a successfully committed deletion shall not create another deletion accountability record or another notification.

The idempotency architecture shall support applicable safe outcome reconciliation without requiring the deleted task record to continue existing.

---

### 49. Frontend Action Availability

The frontend shall display task actions according to authoritative backend permissions.

The approved strategy shall be to hide prohibited actions.

#### 49.1 Current Assigner — Eligible Assigned Task

Applicable actions may include:

- Edit Task.
- Reassign Task.
- Delete Task.

#### 49.2 Current Assigner — Eligible Unassigned Task

Applicable actions may include:

- Edit Task.
- Recover Task.
- Delete Task.

The ordinary Reassign action shall not replace the unassigned recovery action.

#### 49.3 Current Assigner — Under Review Task

Applicable management actions shall include:

- Accept Completion.
- Reject Completion.

The following shall remain hidden:

- Edit Task.
- Reassign Task.
- Recover Task.
- Delete Task.

Independently authorized private query actions shall remain available according to their own rules.

#### 49.4 Completed Task

Completed task details shall remain read-only.

Ordinary task modification actions shall remain hidden.

#### 49.5 Monitoring Employee

Employees with monitoring visibility but without Current Assigner authority shall not receive ordinary task management actions.

#### 49.6 Backend Enforcement

Hidden frontend actions shall not replace backend authorization.

Direct API requests attempting prohibited operations shall remain rejected.

---

### 50. Frontend Action Availability Matrix

| Context | Edit | Reassign | Recover | Delete | Verify completion |
|---|---|---|---|---|---|
| Current Assigner, eligible assigned task | Show | Show | Hide | Show | Hide |
| Current Assigner, eligible unassigned task | Show | Hide | Show | Show | Hide |
| Current Assigner, assigned Under Review task | Hide | Hide | Hide | Hide | Show |
| Current Assigner, unassigned Under Review task | Hide | Hide | Hide | Hide | Show |
| Current Assigner, Completed task | Hide | Hide | Hide | Hide | Hide |
| Monitoring employee without management authority | Hide | Hide | Hide | Hide | Hide |
| Original Creator without current management authority | Hide | Hide | Hide | Hide | Hide |

Every displayed action shall remain subject to current backend eligibility.

The frontend shall refresh action availability when task state or authorization changes.

---

### 51. Frontend Confirmation and Mutation Behaviour

Critical task operations shall use confirmed business mutations.

The frontend shall not optimistically:

- Change the assigned employee.
- Reset task status.
- Remove the task from authoritative lists.
- Remove completion history.
- Change employee workload.
- Display committed reassignment success.
- Display committed deletion success.

#### 51.1 Pending Operation

While a mutation is pending:

- The confirmation action shall prevent unnecessary duplicate submission.
- Applicable loading feedback shall be displayed.
- The frontend shall preserve the operation's idempotency key.
- The pending state shall not represent committed business success.

#### 51.2 Successful Operation

Following backend confirmation:

- Apply approved cache invalidation.
- Remove inaccessible protected data.
- Refresh authoritative task information.
- Refresh applicable Dashboard statistics.
- Refresh applicable workload information.
- Display success feedback.

#### 51.3 Failed Operation

If the backend rejects the operation:

- Do not display successful completion.
- Display safe error feedback.
- Refresh authoritative task state where required.
- Revalidate action availability.
- Preserve authorized interface information.

---

### 52. Notification Requirements

Applicable notifications shall follow finalized LLD Correction 2 and the approved notification event requirements.

| Operation | Applicable recipient |
|---|---|
| Ordinary reassignment | Previous assigned employee and replacement employee |
| Permanent task deletion | Current assigned employee, if active |
| Unassigned task recovery | Replacement employee |
| Employee deletion task transfer | Eligible replacement employee |
| Automatic Current Assigner transfer | HOD (Head) |
| Completion rejection before reassignment | Current assigned employee, if active |
| Completion rejection before deletion | Current assigned employee, if active |

#### 52.1 Notification Restrictions

Notifications shall not:

- Grant task access.
- Grant private query access.
- Expose inaccessible completion remarks.
- Expose previous private conversation content.
- Restore deleted task content.
- Independently change task status.
- Be generated for rolled-back business operations.

#### 52.2 Recipient Eligibility

Notification recipients shall be determined using approved event-specific recipient policies.

If no eligible recipient exists under the applicable policy, this shall not independently constitute a notification persistence failure.

#### 52.3 Notification Transaction Boundary

Required in-app notification records shall be persisted within the applicable business transaction.

External email delivery, where required, shall follow the approved transactional outbox architecture.

Exact event and recipient consolidation shall be completed in LLD Correction 10.

---

### 53. Frontend Cache Invalidation

All operations shall follow finalized LLD Correction 5.

#### 53.1 Ordinary Reassignment

Invalidate applicable:

- Task Details.
- My Tasks.
- Task Log.
- Managed by Me.
- Dashboard.
- Previous employee workload.
- Replacement employee workload.
- Assignment candidates.
- Completion submission history.
- Assignment relationship information.
- Private query permissions.
- Query statistics.
- Awaiting-reply statistics.
- Notifications.

Remove inaccessible previous assignment data.

#### 53.2 Permanent Task Deletion

Remove applicable:

- Task Details caches.
- Completion submission caches.
- Private query caches.
- Query reply caches.
- Assignment relationship caches.
- Inaccessible notification previews.
- Protected task-specific component and form state.

Invalidate applicable:

- Task lists.
- Dashboard.
- Employee workload.
- Assignment candidates.
- Company analysis.
- Completion statistics.
- Query statistics.
- Unassigned task statistics.
- Notifications.

#### 53.3 Employee Deletion Task Transfer

Invalidate applicable:

- Employee Management.
- Task lists.
- Task Details.
- Dashboard.
- Employee workload.
- Completion history.
- Assignment relationships.
- Private query permissions.
- Notifications.

#### 53.4 Automatic Current Assigner Transfer

Invalidate applicable:

- Managed by Me.
- Task Details.
- Task Log.
- Dashboard.
- Verification authority.
- Recovery authority.
- Assignment relationship information.
- Private query permissions.
- Notifications.

---

### 54. Cross-Session Synchronization

Required synchronization revisions shall be persisted transactionally.

The synchronization architecture shall account for:

- Previous assigned employee.
- Replacement employee.
- Current Assigner.
- Previous Current Assigner where applicable.
- New Current Assigner where applicable.
- Authorized monitoring employees.
- Employees gaining task visibility.
- Employees losing task visibility.
- Authorized private query participants.

The approved synchronization configuration shall remain:

| Mechanism | Foreground interval |
|---|---|
| Business revision synchronization | 5 seconds |
| Notification polling | 3 seconds |

Authorization-sensitive changes shall trigger protected cache removal when detected.

Synchronization metadata shall not disclose unauthorized task or private query activity.

A failed post-commit synchronization request shall not reverse the committed business operation.

---

### 55. API Error Handling Requirements

| Error condition | Proposed HTTP status |
|---|---|
| Missing or invalid authentication | 401 |
| Inactive or unauthorized account | 403 |
| Missing or inaccessible task | 404 |
| Invalid request structure | 400 |
| Same employee reassignment | 422 |
| Invalid replacement employee | 422 |
| Ineligible task operation | 422 |
| Concurrent task modification | 409 |
| Stale task version | 409 |
| Idempotency payload conflict | 409 |
| Rate limit exceeded | 429 |
| Temporary service unavailability | 503 |
| Unexpected internal failure | 500 |

Exact error classifications and machine-readable error codes shall be finalized during API Design.

Error responses shall not expose:

- Unauthorized task content.
- Unauthorized employee information.
- Private query content.
- Internal database errors.
- Internal SQL statements.
- Stack traces.
- Authentication secrets.

An inaccessible resource may return a safe unavailable response where necessary to prevent unauthorized resource existence disclosure.

---

### 56. Database Design Requirements

The subsequent Database Design shall support:

- Immutable internal task identity.
- Unique readable Task ID.
- Current Assigner reference.
- Original Creator reference.
- Nullable current assigned employee reference.
- Task lifecycle status.
- Task version.
- Assignment relationship versions.
- Current assignment opening information.
- Reassignment history.
- Historical completion submissions.
- Active completion submission restrictions.
- Historical private queries.
- Task-specific query numbering.
- Minimum task deletion accountability.
- Employee deletion accountability.
- Notification persistence.
- Transactional outbox persistence.
- Synchronization revision persistence.
- Idempotency persistence.
- Historical employee identity references.

#### 56.1 Required Integrity Properties

The database and transactional application policies shall prevent:

- Duplicate active assignment relationships.
- Invalid current assignment references.
- Invalid replacement employee references.
- Multiple active pending completion submissions for one task.
- Orphaned private queries.
- Orphaned query replies.
- Orphaned completion records.
- Duplicate reassignment effects.
- Duplicate deletion accountability effects.
- Reuse of deleted Task IDs.
- Partial task deletion.
- Partial employee deletion transfer.

#### 56.2 Foreign-Key Requirements

Permanent task deletion shall remove dependent task-specific business records.

Employee deletion shall not incorrectly cascade into retained historical task, completion or private query records.

Deletion accountability shall remain independent of the deleted task record.

Notification and idempotency persistence shall support applicable deletion outcomes without requiring a surviving operational task reference.

Exact primary keys, foreign keys, indexes, constraints and cascade behaviour shall be finalized during Database Design.

---

### 57. Security Requirements

The software shall enforce:

1. Backend authentication for every protected operation.
2. Active account validation.
3. Current Assigner authorization.
4. Record-level task visibility.
5. Transaction-level authorization revalidation.
6. Replacement employee eligibility.
7. Same-employee reassignment rejection.
8. Under Review modification restrictions.
9. Completed task modification restrictions.
10. Exceptional workflow authorization isolation.
11. Historical query participant restrictions.
12. Protected cache removal.
13. Session and authorization scope revalidation.
14. Safe notification destination retrieval.
15. Safe error responses.
16. Idempotency replay authorization.
17. Protection against manipulated client requests.
18. Protection against stale task mutations.
19. Protection against unauthorized resource existence disclosure.
20. Protection against sensitive data exposure through technical logs.

Technical logging shall not retain unnecessary deleted task descriptions, private query content or completion remarks.

The software shall not introduce a user-facing activity or audit module.

---

### 58. Exceptional Scenario Handling

| Scenario | Required behaviour |
|---|---|
| Current Assigner selects the same employee | Reject reassignment |
| Replacement employee becomes inactive | Reject reassignment |
| Replacement employee changes to an ineligible role | Reject reassignment |
| Task becomes Under Review while reassignment dialog is open | Reject stale operation and refresh task |
| Task becomes Under Review while deletion dialog is open | Reject stale operation and refresh task |
| Task is permanently deleted while details are open | Remove protected task information |
| Current Assigner responsibility transfers while dialog is open | Remove unavailable actions and reject stale request |
| Previous employee attempts completion after reassignment | Reject submission |
| Previous employee attempts query reply after reassignment | Reject communication under terminated relationship |
| Replacement employee attempts to access previous queries | Deny unauthorized access |
| Current Assigner attempts to delete Completed task | Reject operation |
| Admin attempts to delete another employee's managed task | Reject ordinary deletion |
| Admin attempts to reassign another employee's managed task | Reject ordinary reassignment |
| Employee deletion transfers Under Review task | Apply approved exceptional transfer |
| Employee deletion leaves Under Review task unassigned | Preserve pending submission |
| Unassigned Under Review task accepted | Complete and hide task |
| Unassigned Under Review task rejected | Preserve unassigned condition and enable eligible recovery |
| Required notification persistence fails | Roll back transaction |
| Required synchronization persistence fails | Roll back transaction |
| Mutation succeeds but frontend refresh fails | Preserve committed outcome |
| Mutation response lost | Apply idempotency reconciliation |
| Old notification links to deleted task | Return safe unavailable destination |
| Browser receives obsolete protected response | Discard obsolete response |
| User cancels confirmation dialog | No business mutation |

---

### 59. Acceptance Test Cases — Ordinary Reassignment

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-006-TC-01 | Reassign Assigned task | Permitted |
| LLD-COR-006-TC-02 | Reassign In Progress task | Permitted |
| LLD-COR-006-TC-03 | Reassign Reopened task | Permitted |
| LLD-COR-006-TC-04 | Reassign Under Review task | Rejected |
| LLD-COR-006-TC-05 | Reassign Completed task | Rejected |
| LLD-COR-006-TC-12 | Admin reassigns another employee's managed task | Rejected |
| LLD-COR-006-TC-13 | Original Creator loses Current Assigner authority | Ordinary modification rejected |
| LLD-COR-006-TC-14 | Reassign to same employee | Rejected without business changes |
| LLD-COR-006-TC-15 | Reassign to permanently deleted employee | Rejected |
| LLD-COR-006-TC-16 | Reassign to ineligible employee role | Rejected |
| LLD-COR-006-TC-17 | Successful ordinary reassignment | Status reset to Assigned |
| LLD-COR-006-TC-18 | Successful ordinary reassignment | Task ID preserved |
| LLD-COR-006-TC-19 | Successful ordinary reassignment | Historical queries preserved |
| LLD-COR-006-TC-20 | Successful ordinary reassignment | Historical submissions preserved |
| LLD-COR-006-TC-21 | Successful ordinary reassignment | Previous relationship terminated |
| LLD-COR-006-TC-22 | Successful ordinary reassignment | New relationship created |

---

### 60. Acceptance Test Cases — Permanent Task Deletion

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-006-TC-06 | Delete Assigned task | Permitted |
| LLD-COR-006-TC-07 | Delete In Progress task | Permitted |
| LLD-COR-006-TC-08 | Delete Reopened task | Permitted |
| LLD-COR-006-TC-09 | Delete Under Review task | Rejected |
| LLD-COR-006-TC-10 | Delete Completed task | Rejected |
| LLD-COR-006-TC-11 | Admin deletes another employee's managed task | Rejected |
| LLD-COR-006-TC-23 | Successful permanent deletion | Minimum accountability preserved |
| LLD-COR-006-TC-24 | Successful permanent deletion | Dependent business records removed |
| LLD-COR-006-TC-25 | Generate task after permanent deletion | Previous Task ID not reused |

---

### 61. Acceptance Test Cases — Exceptional Workflows

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-006-TC-26 | Employee deletion transfers Under Review task | Permitted within approved exception |
| LLD-COR-006-TC-27 | Employee deletion transfers Under Review task | Previous pending submission becomes historical and inactive |
| LLD-COR-006-TC-28 | Employee deletion without transfer | Under Review status and pending submission preserved |
| LLD-COR-006-TC-29 | Direct recovery of unassigned Under Review task | Rejected |
| LLD-COR-006-TC-30 | Direct deletion of unassigned Under Review task | Rejected |
| LLD-COR-006-TC-31 | Reject unassigned Under Review submission | Eligible recovery becomes available |
| LLD-COR-006-TC-32 | Automatic Current Assigner transfer | Task status preserved |
| LLD-COR-006-TC-33 | Automatic Current Assigner transfer | Active completion submission preserved |
| LLD-COR-006-TC-34 | Automatic Current Assigner transfer for Completed task | Prohibited |
| LLD-COR-006-TC-35 | Client attempts forced reassignment | Rejected |
| LLD-COR-006-TC-46 | Completed task hidden after employee deletion | No user-facing access |

---

### 62. Acceptance Test Cases — Concurrency and Transaction Integrity

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-006-TC-36 | Completion submission commits before deletion | Deletion rejected |
| LLD-COR-006-TC-37 | Reassignment commits before previous employee submission | Submission rejected |
| LLD-COR-006-TC-38 | Concurrent replacement employee deletion | Invalid assignment prevented |
| LLD-COR-006-TC-39 | Stale task version | Operation rejected |
| LLD-COR-006-TC-40 | Duplicate reassignment request | No duplicate committed effects |
| LLD-COR-006-TC-41 | Duplicate deletion request | No duplicate committed effects |
| LLD-COR-006-TC-42 | Required notification persistence failure | Complete transaction rolled back |
| LLD-COR-006-TC-43 | Required synchronization revision failure | Complete transaction rolled back |
| LLD-COR-006-TC-44 | Cache refresh failure after successful commit | Committed business outcome preserved |
| LLD-COR-006-TC-45 | Deleted task remains accessible in frontend cache after detection | Cache security test fails |

The 46 acceptance test identifiers shall remain unique across the complete correction.

---

### 63. Additional Acceptance Conditions

The applicable acceptance tests shall also verify the finalized frontend decisions.

#### 63.1 Same Employee Reassignment

- Currently assigned employee excluded from replacement dropdown.
- Manipulated same-employee request rejected.
- Task status remains unchanged.
- Task version remains unchanged.
- No reassignment history generated.
- No notification generated.
- No business revision increment generated.

#### 63.2 Hidden Prohibited Actions

- Under Review task does not display Edit, Reassign or Delete.
- Completed task does not display ordinary modification actions.
- Monitoring employee does not receive management actions.
- Previous Current Assigner loses management actions after transfer.
- Unassigned Under Review task does not display recovery.
- Direct API attempts remain rejected independently of frontend visibility.

#### 63.3 Standard Deletion Confirmation

- Confirmation dialog displays Task ID and Task Title.
- Irreversible deletion warning is displayed.
- Cancel action does not modify business data.
- Confirm action submits the authorized deletion request.
- Typing Task ID is not required.
- Mandatory deletion reason is not required.

These conditions shall be incorporated into applicable frontend, backend and end-to-end test scenarios.

---

### 64. Testing Strategy

#### 64.1 Backend Unit Testing — Jest

Unit tests shall cover:

- TaskActionPolicy.
- TaskLifecycleService.
- AssignmentEligibilityPolicy.
- Same-employee reassignment restriction.
- Current Assigner authority.
- Under Review restrictions.
- Completed task restrictions.
- Employee deletion transfer exception.
- Automatic Current Assigner transfer.
- Unassigned task recovery restrictions.
- Private query relationship termination.
- Deletion accountability construction.
- Notification recipient determination.
- Synchronization scope determination.

#### 64.2 Backend Integration Testing — Testcontainers and Supertest

Integration tests shall use PostgreSQL to validate:

- Ordinary reassignment transaction.
- Permanent deletion transaction.
- Dependent record deletion.
- Historical completion preservation.
- Historical query preservation.
- Assignment relationship uniqueness.
- Deletion accountability persistence.
- Transaction rollback.
- Concurrent task mutations.
- Concurrent employee deletion.
- Task version conflicts.
- Notification transaction consistency.
- Synchronization revision consistency.
- Idempotency replay.
- Exceptional employee deletion transfer.
- Automatic Current Assigner transfer.

#### 64.3 Frontend Unit Testing — Vitest

Frontend tests shall cover:

- Task action availability.
- Hidden prohibited actions.
- Replacement employee filtering.
- Same-employee reassignment prevention.
- Confirmation dialog behaviour.
- Pending mutation state.
- Successful mutation handling.
- Failed mutation handling.
- Cache invalidation.
- Protected cache removal.
- Authorization scope changes.
- Late response protection.

#### 64.4 End-to-End Testing — Playwright

End-to-end tests shall validate:

- Authorized ordinary reassignment.
- Unauthorized reassignment attempts.
- Authorized permanent deletion.
- Unauthorized deletion attempts.
- Standard deletion confirmation.
- Cancellation without business mutation.
- Under Review restrictions.
- Completed task restrictions.
- Employee deletion transfer.
- Employee deletion without transfer.
- Unassigned Under Review verification.
- Current Assigner responsibility transfer.
- Previous employee access removal.
- Replacement employee access establishment.
- Historical private query restrictions.
- Cross-session Dashboard refresh.
- Employee workload consistency.

#### 64.5 Performance Testing — k6

Performance testing shall evaluate:

- Ordinary reassignment transaction duration.
- Permanent task deletion transaction duration.
- Dependent record deletion cost.
- Concurrent task mutation behaviour.
- Database lock contention.
- Employee deletion involving multiple tasks.
- Synchronization revision update overhead.
- Notification persistence overhead.
- Dashboard refresh overhead.

All applicable tests shall be incorporated into the approved software testing strategy.

---

### 65. Features Explicitly Excluded

This correction shall not introduce:

- Force reassignment.
- Force deletion.
- Admin ordinary task modification override.
- Client-controlled authorization bypass.
- Soft deletion.
- Temporary deletion.
- Task restoration.
- Recycle bin.
- Archived task status.
- Deleted task status.
- Bulk task deletion.
- Bulk task reassignment.
- Mandatory deletion reason.
- Mandatory reassignment reason.
- Typed Task ID deletion confirmation.
- Completed task reopening.
- Automatic reassignment.
- Workload-based assignment blocking.
- Additional task lifecycle statuses.
- Additional employee roles.
- Separate reassignment history page.
- Separate deletion history page.
- Separate activity tracking module.
- Separate audit log module.

---

### 66. Required Document Synchronization

| Document or specification | Required modification |
|---|---|
| Functional Requirements Document | Explicit ordinary deletion and reassignment restrictions |
| Business Rules | Consolidated operation eligibility matrix |
| Role Permission Matrix | Current Assigner-only ordinary management authority |
| Task Lifecycle Specification | Under Review and Completed restrictions |
| Task Reassignment Workflow | Replacement eligibility and same-employee rejection |
| Task Deletion Workflow | Permanent deletion and standard confirmation |
| Employee Deletion Workflow | Exceptional transfer and unassignment restrictions |
| Employee Role Modification Workflow | Automatic Current Assigner transfer |
| Completion Verification Workflow | Verification before ordinary modification |
| Private Query Specification | Historical relationship handling |
| Dashboard Specification | Authorized statistics and workload effects |
| Notification Specification | Applicable deletion and reassignment events |
| Frontend Architecture | Hidden prohibited actions and confirmed mutations |
| HLD | Exceptional workflow separation and transaction consistency |
| LLD | Centralized policies and coordinator responsibilities |
| Database Design | Historical records, accountability and deletion dependencies |
| API Design | Operation-specific authorization and validation |
| Security Architecture | Prevention of unauthorized overrides |
| Testing Specification | Lifecycle, authorization and concurrency tests |
| Codex Implementation Instructions | Mandatory operation enforcement |

Conflicting or incomplete task deletion and reassignment descriptions shall be superseded by this correction.

---

### 67. Implementation Rules for Codex

Codex shall:

1. Preserve the approved five task lifecycle statuses.
2. Treat Unassigned as an assignment condition.
3. Restrict ordinary task management authority to the Current Assigner.
4. Distinguish task visibility from task modification authority.
5. Preserve immutable Original Creator identity.
6. Prevent Original Creator identity from granting obsolete management authority.
7. Permit ordinary reassignment only for Assigned, In Progress and Reopened tasks.
8. Permit ordinary deletion only for Assigned, In Progress and Reopened tasks.
9. Prohibit ordinary modification of Under Review tasks.
10. Prohibit ordinary modification of Completed tasks.
11. Prevent Admin from overriding ordinary task management authority.
12. Validate replacement employee eligibility.
13. Enforce the approved assignment hierarchy.
14. Exclude the currently assigned employee from replacement options.
15. Reject same-employee reassignment at the backend.
16. Prevent business side effects from rejected same-employee reassignment.
17. Preserve Task ID during reassignment.
18. Preserve task metadata during reassignment.
19. Preserve Original Creator during reassignment.
20. Preserve Current Assigner during ordinary reassignment.
21. Reset reassigned tasks to Assigned.
22. Initialize current assignment opening state.
23. Terminate previous assignment relationships.
24. Create new immutable assignment relationship versions.
25. Preserve historical completion submissions.
26. Preserve historical verification decisions.
27. Preserve historical private queries.
28. Preserve task-specific query numbering.
29. Prevent replacement employees from inheriting previous private conversations.
30. Prevent terminated relationships from regaining active communication rights.
31. Persist approved reassignment history.
32. Avoid mandatory reassignment reasons.
33. Display applicable authorized replacement employee workload.
34. Avoid maximum workload restrictions.
35. Require ordinary reassignment confirmation.
36. Require standard permanent deletion confirmation.
37. Avoid typed Task ID confirmation.
38. Avoid mandatory deletion reasons.
39. Permanently remove eligible deleted task records.
40. Permanently remove associated task-specific business records.
41. Preserve approved minimum deletion accountability.
42. Prevent deleted Task ID reuse.
43. Prevent task restoration functionality.
44. Prevent deleted task access through notification destinations.
45. Remove inaccessible notification preview information.
46. Preserve approved notification ownership restrictions.
47. Prevent ordinary deletion of Under Review tasks.
48. Prevent ordinary reassignment of Under Review tasks.
49. Require valid completion rejection before eligible ordinary modification.
50. Require mandatory correction instructions for completion rejection.
51. Prevent automatic rejection as part of ordinary reassignment.
52. Prevent automatic rejection as part of ordinary deletion.
53. Preserve authorized private query communication during Under Review.
54. Prevent unresolved queries from blocking completion verification.
55. Preserve Completed task read-only restrictions.
56. Preserve hidden Completed-task restrictions.
57. Exclude hidden Completed tasks from user-facing statistics.
58. Distinguish ordinary reassignment from employee deletion transfer.
59. Distinguish ordinary reassignment from unassigned task recovery.
60. Distinguish employee reassignment from Current Assigner transfer.
61. Permit Under Review transfer only within approved employee deletion exceptions.
62. Make previous pending submissions historical and inactive during exceptional employee deletion transfer.
63. Preserve pending submissions during employee deletion without transfer.
64. Preserve lifecycle status when unfinished tasks become unassigned.
65. Prevent direct recovery of unassigned Under Review tasks.
66. Prevent direct deletion of unassigned Under Review tasks.
67. Follow finalized LLD Correction 3 for unassigned Under Review verification.
68. Transfer applicable unfinished Current Assigner responsibilities to HOD (Head).
69. Preserve task status during automatic Current Assigner transfer.
70. Preserve assigned employee during automatic Current Assigner transfer.
71. Preserve active completion submissions during automatic Current Assigner transfer.
72. Prevent automatic Current Assigner transfer for Completed tasks.
73. Prevent automatic return of transferred tasks after employee promotion.
74. Prevent client-controlled exceptional workflow overrides.
75. Maintain centralized task action policies.
76. Maintain separate exceptional workflow authorization policies.
77. Execute critical business operations transactionally.
78. Revalidate authorization within applicable transactions.
79. Revalidate task status within applicable transactions.
80. Revalidate task versions.
81. Revalidate replacement employee eligibility.
82. Enforce the first valid committed operation principle.
83. Prevent stale task mutations.
84. Prevent duplicate reassignment effects.
85. Prevent duplicate deletion effects.
86. Persist required notifications transactionally.
87. Persist required synchronization revisions transactionally.
88. Persist applicable idempotency results transactionally.
89. Roll back operations when mandatory pre-commit persistence fails.
90. Preserve committed business outcomes after post-commit refresh failures.
91. Hide prohibited frontend actions.
92. Maintain backend enforcement independently of frontend action visibility.
93. Use confirmed business mutations.
94. Prevent duplicate confirmation submissions.
95. Apply finalized frontend cache invalidation requirements.
96. Remove inaccessible task and private query caches.
97. Refresh authoritative employee workload.
98. Refresh authorized Dashboard statistics.
99. Preserve approved five-second business synchronization.
100. Preserve approved three-second notification polling.
101. Prevent unauthorized synchronization metadata disclosure.
102. Return safe authorization and business validation errors.
103. Protect sensitive information in technical logs.
104. Implement all applicable acceptance tests.
105. Avoid introducing additional business functionality outside the approved scope.

---

### 68. Pending Technical Specifications

The following details shall be finalized during subsequent technical design stages.

#### 68.1 Database Design

- Physical task table structure.
- Assignment relationship table structure.
- Reassignment history table structure.
- Historical completion submission representation.
- Inactive pending submission representation.
- Unassigned recovery history representation.
- Deletion accountability table structure.
- Historical employee identity references.
- Foreign-key relationships.
- Cascading deletion rules.
- Restrictive deletion rules.
- Database uniqueness constraints.
- Database check constraints.
- Task version data type.
- Task ID sequence configuration.
- Database indexes.
- Exact cross-module locking order.
- Transaction isolation requirements.
- Durable deletion reconciliation requirements for backup recovery.

#### 68.2 API Design

- Exact reassignment endpoint.
- Exact permanent deletion endpoint.
- Exact unassigned recovery endpoint.
- Request schemas.
- Response schemas.
- Expected task version representation.
- Idempotency request contracts.
- Exact machine-readable error codes.
- Replacement employee retrieval contract.
- Task action availability response contract.
- Safe deletion replay response contract.

#### 68.3 Security Architecture

- Transaction-level authorization implementation.
- Exceptional workflow context protection.
- Session and role revalidation.
- Protected historical identity handling.
- Sensitive data logging restrictions.
- Notification destination authorization.
- Deletion accountability access controls.
- Backup recovery deletion reconciliation controls.

#### 68.4 Frontend Implementation

- Final confirmation dialog implementation.
- Replacement employee dropdown integration.
- Workload display integration.
- Backend action availability integration.
- Hidden action rendering.
- Mutation loading states.
- Cache dependency integration.
- Authorization-sensitive cache removal.
- Conflict handling.
- Approved Stitch design integration.

These pending technical specifications shall not independently change the approved business rules.

---

### 69. Definition of Done

Implementation of this correction shall be considered complete only when:

- Ordinary reassignment eligibility is enforced.
- Ordinary deletion eligibility is enforced.
- Current Assigner authority is enforced.
- Same-employee reassignment is rejected.
- Under Review restrictions are enforced.
- Completed task restrictions are enforced.
- Standard deletion confirmation is implemented.
- Prohibited frontend actions are hidden.
- Historical completion records remain protected.
- Historical private query records remain protected.
- Employee deletion transfer exceptions are correctly implemented.
- Employee deletion unassignment is correctly implemented.
- Unassigned Under Review restrictions are correctly implemented.
- Automatic Current Assigner transfer is correctly implemented.
- Permanent deletion removes dependent business records.
- Minimum deletion accountability is preserved.
- Deleted Task IDs cannot be reused.
- Concurrent operations remain consistent.
- Required notifications remain transactionally consistent.
- Required synchronization revisions remain transactionally consistent.
- Idempotency prevents duplicate committed effects.
- Protected frontend caches are correctly removed.
- Applicable Dashboard and workload statistics remain consistent.
- All applicable automated tests pass.
- Required security tests pass.
- Applicable performance requirements are validated.
- Conflicting documentation is reconciled.
- Implementation follows the approved UI/UX designs.

Approval of this correction establishes the specification. It does not independently establish implementation or testing completion.

---

### 70. Finalization Statement

The software shall permit ordinary task reassignment and permanent task deletion only when the task is Assigned, In Progress or Reopened and the requesting employee possesses valid Current Assigner authority.

Under Review tasks shall remain protected against ordinary editing, reassignment, deletion and unassigned recovery.

The Current Assigner shall perform valid completion verification before an Under Review task becomes eligible for further ordinary modification.

Completed tasks shall remain protected against further ordinary modification.

Same-employee reassignment shall be rejected without modifying task state, assignment relationships, historical records, notifications, workload or synchronization revisions.

Successful ordinary reassignment shall preserve the original Task ID, task metadata, Original Creator and Current Assigner while creating a new assignment relationship and resetting task status to Assigned.

Previous completion submissions and private conversations shall remain historical and subject to approved access restrictions.

Permanent task deletion shall require a standard confirmation dialog and shall permanently remove associated task-specific business records while preserving only the approved minimum deletion accountability.

Deleted Task IDs shall never be reused.

Prohibited frontend actions shall remain hidden.

Backend authorization and transaction-level validation shall remain mandatory regardless of frontend action availability.

Employee deletion task transfer shall remain a separately authorized exceptional workflow that may transfer Under Review tasks under approved conditions.

Employee deletion without transfer shall preserve the lifecycle status of applicable unfinished tasks and shall preserve active completion submissions associated with unassigned Under Review tasks.

Automatic Current Assigner transfer shall preserve task status, assigned employee and active completion submissions while transferring applicable management responsibility to HOD (Head).

Completed tasks associated with permanently deleted assigned employees shall remain hidden from all employee roles.

All applicable business operations shall remain transactionally consistent with required notifications, synchronization revisions, idempotency persistence, authorization revalidation and concurrency protection.

The software shall preserve finalized LLD Corrections 1 through 5 and all previously approved business requirements.

No force deletion, force reassignment, Admin ordinary management override, task restoration, additional lifecycle status or separate audit module shall be introduced.

This correction supersedes incomplete or conflicting task deletion and reassignment restrictions in the original Low-Level Design.

LLD Correction 6 is approved and finalized.

**End of Correction Document**



## 13. Task Lifecycle Service


### 13.1 Responsibility

TaskLifecycleService shall be the centralized implementation of task status transitions.

Task status shall not be directly modified through generic editing operations.

### 13.2 Permitted Transitions

Current state

Operation

Result

Assigned

Assigned employee opens task

In Progress

In Progress

Submit completion

Under Review

Under Review

Accept completion

Completed

Under Review

Reject completion

Reopened

Reopened

Assigned employee opens task

In Progress

Assigned

Authorized reassignment

Assigned

In Progress

Authorized reassignment

Assigned

Reopened

Authorized reassignment

Assigned

Exceptional employee deletion-related transfers may reset applicable Under Review tasks to Assigned.

### 13.3 Task Opening

Opening individual Task Details by the assigned employee shall trigger the applicable transition.

Ordinary read-only retrieval shall not trigger a transition.

The implementation shall distinguish:

Deliberate task opening.

Task list retrieval.

Dashboard retrieval.

Monitoring access.

Notification preview.

Browser prefetching.

Background refresh.

A dedicated state-changing operation shall perform the automatic task-opening transition.

### 13.4 Transition Validation

The lifecycle service shall validate:

Current task state.

Authorized actor.

Current assignment relationship.

Expected record version where applicable.

Operation-specific conditions.

Applicable completion submission state.

### 13.5 Transition Restrictions

The software shall not introduce:

Manual Start Task functionality.

On Hold status.

Cancelled status.

Overdue status.

Draft status.

Progress percentage.

Ordinary reopening of Completed tasks.

Automatic task opening and status progression shall not independently generate notifications.


## 14. Module 07 — Task Assignment


### 14.1 Purpose

Manage assignment eligibility, workload, reassignment, unassignment and Current Assigner responsibility transfer.

### 14.2 Internal Components

Component

Responsibility

AssignmentController

Assignment endpoints

AssignmentService

Assignment coordination

AssignmentEligibilityPolicy

Assignment validation

WorkloadReadService

Employee workload

AssignmentRepository

Assignment persistence

AssignmentRelationshipService

Relationship version management

TaskReassignmentCoordinator

Reassignment transaction

AssignerTransferService

Automatic Current Assigner transfer

### 14.3 Method Responsibilities

getEligibleEmployees()

getEmployeeWorkload()

assignTask()

reassignTask()

unassignTask()

recoverUnassignedTask()

transferCurrentAssigner()

createAssignmentRelationship()

closeAssignmentRelationship()

Current workload is Assigned + In Progress + Under Review + Reopened; exclude Completed and unassigned tasks from employee workload. Apply authorization before aggregation. No workload limit is introduced. Ordinary reassignment follows COR-006 in §12. Unassigned recovery follows COR-003 below.

When an HOD is deleted or demoted, transfer only unfinished Current Assigner responsibilities to HOD (Head). Preserve Original Creator, task details, status, assigned employee, generation time and active completion submission. Close old relationships and create a new one where an assignee exists. Completed responsibilities do not transfer. Re-promotion does not automatically restore prior responsibilities.


<a id="cor-003"></a>

## LLD CORRECTION 3 — UNASSIGNED UNDER REVIEW TASK RECOVERY

**Correction ID:** LLD-COR-003  
**Status:** Approved and Finalized  
**Priority:** Medium  
**Category:** Task Lifecycle, Business Validation and Recovery  
**Applicable LLD Section:** §14.6 and associated task assignment, completion verification, authorization and domain policy specifications.

---

### 1. Purpose

This correction explicitly defines the recovery restrictions applicable to unassigned tasks that remain in Under Review status following employee deletion.

The software shall prevent ordinary task recovery from bypassing mandatory completion verification.

The correction shall ensure consistency between:

- Task assignment workflows.
- Employee deletion workflows.
- Completion verification workflows.
- Unassigned task recovery workflows.
- Task lifecycle policies.
- Historical completion submissions.
- Private query privacy.
- Role-based authorization.
- Record-level operational authority.

This correction clarifies previously approved business requirements without introducing additional task statuses or user-facing modules.

---

### 2. Existing Implementation Gap

The original Low-Level Design describes unassigned task recovery as creating a new assignment relationship and resetting the task status to Assigned.

However, the recovery specification does not explicitly exclude tasks currently in Under Review status.

Without this restriction, ordinary recovery could incorrectly invalidate an active completion submission without requiring the Current Assigner to accept or reject it.

The software shall enforce explicit recovery status preconditions to prevent this behaviour.

---

### 3. Finalized Business Rules

The following requirements shall be mandatory:

1. Unassigned shall remain an assignment condition rather than an independent task status.
2. Ordinary recovery shall be permitted only for unassigned tasks in Assigned, In Progress or Reopened status.
3. Ordinary recovery of Under Review tasks shall be prohibited.
4. An active completion submission shall be verified before ordinary recovery becomes available.
5. Only the Current Assigner shall accept or reject the active completion submission.
6. Acceptance shall change the task status to Completed.
7. Rejection shall change the task status to Reopened.
8. Rejection shall not automatically assign the task to another employee.
9. A Reopened unassigned task shall become eligible for ordinary recovery.
10. Completed tasks shall not be eligible for recovery.
11. Historical completion submissions shall remain preserved.
12. Historical private queries shall remain subject to approved privacy restrictions.
13. Employee deletion with authorized task transfer shall remain a separate exceptional workflow.
14. The exceptional employee deletion transfer rules shall not be accessible through ordinary recovery operations.

---

### 4. Task Recovery Eligibility Matrix

| Task status | Unassigned recovery permitted | Required condition |
|---|---|---|
| Assigned | Yes | Eligible replacement employee selected |
| In Progress | Yes | Eligible replacement employee selected |
| Under Review | No | Completion verification required |
| Reopened | Yes | No active completion submission |
| Completed | No | Recovery permanently prohibited |

All permitted recovery operations shall additionally require:

- Active Current Assigner account.
- Valid operational authority.
- Valid task visibility.
- Unassigned task condition.
- Eligible replacement employee.
- Valid concurrency version.
- Absence of an active completion submission.
- Successful transactional validation.

---

### 5. Origin of an Unassigned Under Review Task

An unassigned Under Review task may occur when an employee is permanently deleted without transferring a task for which completion has already been submitted.

#### 5.1 Example Before Employee Deletion

| Property | Value |
|---|---|
| Task ID | TASK-000125 |
| Current Assigner | Admin |
| Assigned employee | Member A |
| Task status | Under Review |
| Completion submission | Active |
| Assignment relationship | Active |

#### 5.2 Example After Employee Deletion Without Transfer

| Property | Value |
|---|---|
| Task ID | TASK-000125 |
| Current Assigner | Admin |
| Assigned employee | Unassigned |
| Task status | Under Review |
| Completion submission | Active |
| Previous assignment relationship | Historical |
| Previous private queries | Frozen |

The employee deletion operation shall not automatically accept, reject or invalidate the active completion submission when the task is left unassigned.

The existing submission shall remain available to the authorized Current Assigner for verification.

If automatic Current Assigner responsibility transfer is also required, that transfer shall follow the separately approved employee deletion rules.

---

### 6. Unassigned Under Review Task Behaviour

When an unassigned task remains Under Review, the software shall preserve:

- Internal task identifier.
- Readable Task ID.
- Original Creator.
- Current Assigner, subject to approved responsibility transfer.
- Task title.
- Company information.
- Task date.
- Task description.
- Priority.
- Original generation timestamp.
- Active completion submission.
- Historical assignment relationships.
- Historical completion submissions.
- Historical private queries.
- Task-specific query numbering.

The software shall not automatically:

- Reset the task status.
- Create a new assignment relationship.
- Select a replacement employee.
- Reject the active completion submission.
- Accept the active completion submission.
- Delete the task.
- Reopen historical private conversations.

---

### 7. Permitted Operations During Under Review

| Operation | Permission |
|---|---|
| View task details | Authorized roles only |
| View active completion submission | Subject to approved visibility rules |
| Accept completion | Current Assigner only |
| Reject completion | Current Assigner only |
| Edit task title | Prohibited |
| Edit company information | Prohibited |
| Edit task date | Prohibited |
| Edit task description | Prohibited |
| Change priority | Prohibited |
| Ordinary task reassignment | Prohibited |
| Ordinary task recovery | Prohibited |
| Permanent task deletion | Prohibited |
| Manual task status modification | Prohibited |
| Create new private query | Prohibited |
| Reply to historical private query | Prohibited |
| Resolve historical private query | Prohibited |
| Reopen historical private query | Prohibited |

The Admin role shall not receive additional operational authority solely because a task is unassigned.

Record visibility and operational authority shall remain separate authorization concepts.

---

### 8. Completion Verification Authority

Only the Current Assigner shall be permitted to accept or reject the active completion submission.

The software shall validate:

1. Actor authentication.
2. Actor account eligibility.
3. Actor role permissions.
4. Task visibility.
5. Current Assigner identity.
6. Task status.
7. Active completion submission identity.
8. Completion submission verification state.
9. Current task version.
10. Applicable transactional business conditions.

The Original Creator shall not automatically retain completion verification authority after Current Assigner responsibility has been transferred.

Admin shall not accept or reject a submission belonging to another Current Assigner merely because Admin can monitor the task.

---

### 9. Completion Acceptance Workflow

#### 9.1 Preconditions

Completion acceptance shall require:

- An active authenticated Current Assigner.
- An accessible task.
- Under Review status.
- An active pending completion submission.
- Valid task concurrency version.
- Valid submission identity.
- No previously committed verification decision for the active submission.

The absence of an active assigned employee shall not independently prevent verification.

#### 9.2 Workflow

1. Current Assigner opens the unassigned Under Review task.
2. Software retrieves the authorized task information.
3. Software displays the active completion submission.
4. Current Assigner selects Accept.
5. Backend validates the request.
6. Backend establishes the transaction context.
7. Backend revalidates Current Assigner authority.
8. Backend validates task status and version.
9. Backend validates the active completion submission.
10. Backend records the acceptance decision.
11. Backend records the verifier identity.
12. Backend records the verification timestamp.
13. Backend finalizes the active submission as accepted.
14. Backend changes the task status to Completed.
15. Backend applies deleted-employee completed-task visibility restrictions.
16. Backend increments the applicable record version.
17. Backend evaluates applicable notification requirements.
18. Backend persists required notifications and outbox events, if applicable.
19. Backend persists the applicable idempotency result.
20. Transaction commits.
21. Frontend refreshes affected authorized data.

#### 9.3 Final Result

| Property | Final state |
|---|---|
| Task status | Completed |
| Assignment condition | Unassigned |
| Completion submission | Accepted |
| Active pending submission | None |
| Verification decision | Preserved |
| Verification timestamp | Preserved |
| Task recovery | Prohibited |
| Task editing | Prohibited |
| Task deletion | Prohibited |
| User-facing task visibility | Hidden from all roles |
| Internal task record | Preserved |

---

### 10. Completed Task Visibility Restrictions

When an unassigned Under Review task associated with a permanently deleted employee is accepted, the resulting Completed task shall become hidden from every user role.

The visibility restriction shall apply to:

- Admin.
- HOD (Head).
- HOD.
- Member.

The task shall be excluded from all user-facing:

- Task Log records.
- Task details.
- Task search results.
- Dashboard totals.
- Completed task counts.
- Completion percentages.
- Company-wise analysis.
- Task generation and completion trends.
- Employee workload statistics.
- Managed by Me results.
- My Tasks results.
- Recent task views.
- Recent activity views.
- Task filters.
- Notification-linked task previews.
- Other authorized task aggregation interfaces.

The internal task record and associated completion records shall remain preserved for data integrity.

The visibility restriction shall not be implemented as an additional task status.

The software shall not introduce a separate interface for viewing these hidden Completed tasks.

---

### 11. Completion Rejection Workflow

#### 11.1 Preconditions

Completion rejection shall require:

- An active authenticated Current Assigner.
- An accessible task.
- Under Review status.
- An active pending completion submission.
- Valid correction instructions.
- Valid task concurrency version.
- Valid submission identity.
- No previously committed verification decision for the active submission.

#### 11.2 Workflow

1. Current Assigner opens the unassigned Under Review task.
2. Software displays the active completion submission.
3. Current Assigner selects Reject.
4. Current Assigner enters mandatory correction instructions.
5. Backend validates the submitted request.
6. Backend establishes the transaction context.
7. Backend revalidates Current Assigner authority.
8. Backend validates the task status and version.
9. Backend validates the active completion submission.
10. Backend records the rejection decision.
11. Backend records the correction instructions.
12. Backend records the verifier identity.
13. Backend records the verification timestamp.
14. Backend finalizes the submission as rejected.
15. Backend removes its active pending submission designation.
16. Backend changes the task status to Reopened.
17. Backend preserves the unassigned condition.
18. Backend increments the applicable record version.
19. Backend evaluates applicable notification requirements.
20. Backend persists required notifications and outbox events, if applicable.
21. Backend persists the applicable idempotency result.
22. Transaction commits.
23. Frontend refreshes affected authorized data.
24. Ordinary task recovery becomes available.

#### 11.3 Final Result

| Property | Final state |
|---|---|
| Task status | Reopened |
| Assignment condition | Unassigned |
| Previous completion submission | Rejected and historical |
| Active pending submission | None |
| Correction instructions | Preserved |
| Verification decision | Preserved |
| Task recovery | Allowed |
| Task editing | Allowed by Current Assigner |
| Task deletion | Allowed by Current Assigner |
| Historical private queries | Read-only, subject to authorization |

The software shall not automatically select or assign a replacement employee after rejection.

---

### 12. Recovery After Completion Rejection

Once the task becomes Reopened, the Current Assigner shall be permitted to perform ordinary recovery.

#### 12.1 Recovery Preconditions

The software shall confirm that:

- The actor is authenticated.
- The actor has an active approved account.
- The actor is the Current Assigner.
- The task remains accessible.
- The task is unassigned.
- The task is in a recoverable status.
- No active pending completion submission exists.
- The replacement employee is eligible.
- The submitted task version is current.

#### 12.2 Recovery Workflow

1. Current Assigner opens the unassigned Reopened task.
2. Current Assigner selects Reassign.
3. Software retrieves eligible replacement employees.
4. Software displays applicable employee workload information.
5. Current Assigner selects a replacement employee.
6. Current Assigner confirms the reassignment.
7. Backend validates the request.
8. Backend establishes the transaction context.
9. Backend revalidates actor authority.
10. Backend validates the current task state.
11. Backend validates the unassigned condition.
12. Backend validates the task version.
13. Backend confirms the absence of an active pending completion submission.
14. Backend revalidates replacement employee eligibility.
15. Backend creates a new immutable assignment relationship.
16. Backend assigns the task to the replacement employee.
17. Backend resets the task status to Assigned.
18. Backend preserves historical completion submissions.
19. Backend preserves historical private query relationships.
20. Backend records the reassignment information.
21. Backend increments the task version.
22. Backend creates the required assignment notification.
23. Backend persists applicable outbox events.
24. Backend persists the applicable idempotency result.
25. Transaction commits.
26. Frontend refreshes affected authorized data.

The replacement employee shall receive the task in Assigned status.

The task shall subsequently change to In Progress when the replacement employee deliberately opens the individual task details according to the approved task-opening workflow.

---

### 13. Task Data Preservation During Recovery

| Data element | Recovery behaviour |
|---|---|
| Internal UUID v7 | Preserve |
| Readable Task ID | Preserve |
| Task title | Preserve |
| For (Company) | Preserve |
| Task date | Preserve |
| Task description | Preserve |
| Priority | Preserve |
| Original Creator | Preserve |
| Current Assigner | Preserve |
| Original generation timestamp | Preserve |
| Assigned employee | Replace |
| Previous assignment relationship | Preserve historically |
| New assignment relationship | Create |
| Task status | Reset to Assigned |
| Previous completion submissions | Preserve historically |
| Previous verification decisions | Preserve historically |
| Previous correction instructions | Preserve historically |
| Active pending completion submission | None |
| Historical private queries | Preserve with privacy restrictions |
| Task-specific query counter | Preserve |
| Reassignment timestamp | Record |
| Reassignment information | Record |
| Integer task version | Increment |

Ordinary recovery shall not create a new task record.

The recovered task shall retain its original internal and user-facing identifiers.

---

### 14. Replacement Employee Eligibility

Replacement employee eligibility shall follow the approved task assignment hierarchy.

| Current Assigner role | Eligible replacement roles |
|---|---|
| Admin | HOD (Head), HOD, Member |
| HOD (Head) | Member |
| HOD | Member |
| Member | Recovery prohibited |

The replacement employee shall:

- Have an active approved account.
- Satisfy the applicable assignment hierarchy.
- Remain eligible when the transaction commits.
- Not be permanently deleted.
- Not be a pending registration applicant.
- Not be a rejected registration applicant.

The backend shall independently validate employee eligibility.

Frontend dropdown filtering shall not replace authoritative backend validation.

---

### 15. Employee Workload Information

The replacement employee selection interface shall display workload information according to the approved workload visibility rules.

Unfinished workload shall include:

- Assigned tasks.
- In Progress tasks.
- Under Review tasks.
- Reopened tasks.

Completed tasks shall not contribute to unfinished workload.

Unassigned tasks shall not contribute to any individual employee's workload until successfully reassigned.

The software shall not introduce:

- Automatic replacement employee selection.
- Mandatory workload limits.
- Employee workload rankings.
- Automatic reassignment based on workload.

Workload information shall assist the Current Assigner without independently determining the replacement employee.

---

### 16. Ordinary Recovery and Employee Deletion Transfer Distinction

Ordinary unassigned task recovery and employee deletion with task transfer shall remain separate business operations.

| Requirement | Ordinary recovery | Employee deletion transfer |
|---|---|---|
| Under Review task eligible | No | Yes, under approved exception |
| Authorized actor | Current Assigner | Authorized employee deletion actor |
| Active pending submission | Must be verified first | Becomes historical and inactive |
| Replacement eligibility | Ordinary assignment hierarchy | Approved deletion-specific rules |
| New assignment relationship | Required | Required |
| Resulting status | Assigned | Assigned |
| Current Assigner | Preserved | Preserved unless approved responsibility transfer applies |
| Original Creator | Preserved | Preserved |
| Transaction scope | Individual task recovery | Complete employee deletion operation |

The employee deletion transfer exception shall apply only within an authorized employee deletion workflow.

The ordinary recovery operation shall not accept a request parameter that bypasses completion verification by claiming the employee deletion exception.

Separate workflow coordinators shall enforce the distinct authorization and business rules.

---

### 17. Historical Completion Submission Management

Previous completion submissions shall remain associated with the original task.

Following completion rejection:

- The rejected submission shall become historical.
- The rejection decision shall remain preserved.
- Correction instructions shall remain preserved.
- The original submission timestamp shall remain preserved.
- The original submitting employee identity shall remain preserved internally.
- Verification metadata shall remain preserved.
- The rejected submission shall not become active again.

Following recovery:

- The replacement employee shall not inherit an active completion submission.
- The replacement employee shall submit their own completion remarks.
- A new completion submission record shall be created.
- The new submission shall be associated with the applicable assignment relationship.
- Previous rejected or superseded submissions shall remain historical.
- Previous submissions shall not be accepted as the replacement employee's submission.

Historical completion visibility shall follow the approved task and completion access policies.

---

### 18. Historical Private Query Management

Employee deletion shall freeze private query conversations associated with the terminated assignment relationship.

Ordinary recovery shall create a new immutable assignment relationship.

The new assignment relationship shall not reactivate previous private conversations.

The following requirements shall apply:

1. Previous private queries shall remain historical.
2. Historical queries shall remain permanently read-only.
3. Historical query access shall require original participant identity.
4. Historical query access shall require current task visibility.
5. Historical query access shall require an active account.
6. Replacement employees shall not inherit previous private conversations.
7. A previous participant shall not regain active conversation rights merely through reassignment.
8. Admin shall not receive a private query visibility override.
9. Query numbering shall remain sequential within the task.
10. Recovery shall not reset the task-specific query counter.
11. New private conversations shall follow the approved current assignment relationship rules.
12. Private query operations shall not modify task status.

Detailed active query resolution and reopening rules shall be consolidated in LLD Correction 4.

---

### 19. Notification Requirements

Ordinary recovery shall generate the approved assignment notification for the newly assigned employee.

Notification persistence shall follow finalized LLD Correction 2.

#### 19.1 Completion Acceptance and Rejection

When the previous employee has been permanently deleted:

- The software shall not create an in-app notification addressed to the deleted account.
- The software shall not restore access to the deleted account for notification delivery.
- The software shall not send an unauthorized notification to a replacement or unrelated employee.
- Applicable approved notification recipients shall be evaluated according to current eligibility.

The absence of an eligible recipient shall not independently prevent completion verification.

#### 19.2 Recovery Notification

When a replacement employee is successfully assigned:

- The required assignment notification shall be created within the recovery transaction.
- The notification shall reference the recovered task.
- The notification shall comply with current task visibility.
- Historical private query information shall not be included.
- Duplicate assignment notifications shall be prevented.

#### 19.3 Notification Failure

If required notification persistence fails before commit, the entire recovery transaction shall roll back.

If notification retrieval or delivery fails after commit, the successful recovery shall remain preserved.

The complete notification event and recipient matrix are specified in COR-010, master §18.

---

### 20. Backend Component Responsibilities

| Component | Responsibility |
|---|---|
| TaskRecoveryController | Receive authorized recovery requests |
| TaskRecoveryService | Execute ordinary recovery application logic |
| TaskRecoveryWorkflow | Coordinate the complete recovery transaction |
| TaskRecoveryPolicy | Validate ordinary recovery eligibility |
| TaskAuthorizationPolicy | Validate task visibility and Current Assigner authority |
| AssignmentEligibilityPolicy | Validate replacement employee eligibility |
| TaskLifecyclePolicy | Validate permitted status transitions |
| CompletionVerificationService | Execute completion acceptance or rejection |
| CompletionVerificationPolicy | Validate verification authority and submission state |
| CompletionSubmissionRepository | Retrieve and persist completion submissions |
| TaskRepository | Retrieve and persist task records |
| AssignmentRepository | Create and retrieve assignment relationships |
| EmployeeRepository | Retrieve replacement employee eligibility information |
| NotificationService | Create required transactional notifications |
| OutboxService | Persist applicable external notification events |
| IdempotencyService | Prevent duplicate business effects |
| TransactionManager | Establish and manage transaction context |
| GlobalExceptionFilter | Return safe error responses |

The component names represent logical implementation responsibilities.

Final class and file naming shall follow the approved project organization.

---

### 21. Task Recovery Policy

The TaskRecoveryPolicy shall centrally enforce ordinary recovery eligibility.

#### 21.1 Logical Method Contract

**Method:** validateRecoveryEligibility()

**Required inputs:**

- Current task state.
- Authenticated actor identity.
- Current actor account state.
- Replacement employee identity.
- Current replacement employee account state.
- Active completion submission condition.
- Applicable authorization context.

#### 21.2 Validation Sequence

The policy shall validate:

1. Actor account eligibility.
2. Actor operational authority.
3. Current task visibility.
4. Unassigned condition.
5. Recoverable task status.
6. Absence of an active pending completion submission.
7. Replacement employee account eligibility.
8. Applicable assignment hierarchy.

#### 21.3 Recoverable Status Set

The ordinary recovery policy shall permit only:

- ASSIGNED.
- IN_PROGRESS.
- REOPENED.

The policy shall explicitly reject:

- UNDER_REVIEW.
- COMPLETED.

#### 21.4 Under Review Validation

If the task is Under Review, the policy shall return a domain error indicating that completion verification is required.

The recovery service shall not continue with:

- Assignment relationship creation.
- Assignee modification.
- Task status reset.
- Completion submission invalidation.
- Notification creation.

#### 21.5 Active Submission Validation

If a recoverable task unexpectedly contains an active pending completion submission, the software shall reject recovery.

The inconsistent state shall be recorded through appropriate internal technical monitoring without exposing sensitive completion information.

The software shall not silently invalidate the active submission to continue recovery.

---

### 22. Task Lifecycle Policy

The TaskLifecyclePolicy shall enforce the following relevant transitions:

| Operation | Previous status | Resulting status |
|---|---|---|
| Accept active completion | Under Review | Completed |
| Reject active completion | Under Review | Reopened |
| Ordinary recovery | Assigned | Assigned |
| Ordinary recovery | In Progress | Assigned |
| Ordinary recovery | Reopened | Assigned |
| Ordinary recovery | Under Review | Prohibited |
| Ordinary recovery | Completed | Prohibited |
| Authorized employee deletion transfer | Under Review | Assigned |
| Deliberate opening by assigned employee | Assigned | In Progress |

The employee deletion transfer transition shall be available only through its approved exceptional workflow.

No generic status modification endpoint shall permit bypassing these lifecycle rules.

---

### 23. Transaction Boundaries

#### 23.1 Completion Verification Transaction

Completion acceptance or rejection shall atomically include:

1. Current Assigner authority revalidation.
2. Task state validation.
3. Task version validation.
4. Active submission validation.
5. Completion decision persistence.
6. Verification metadata persistence.
7. Active submission finalization.
8. Task status modification.
9. Applicable visibility restriction enforcement.
10. Record version increment.
11. Required notification persistence.
12. Applicable outbox event persistence.
13. Applicable idempotency result persistence.
14. Transaction commit.

#### 23.2 Ordinary Recovery Transaction

Ordinary recovery shall atomically include:

1. Actor account and authority revalidation.
2. Current task state retrieval and protection.
3. Integer version validation.
4. Unassigned condition validation.
5. Recoverable status validation.
6. Active pending submission validation.
7. Replacement employee eligibility revalidation.
8. New assignment relationship creation.
9. Assignee modification.
10. Task status reset to Assigned.
11. Reassignment information persistence.
12. Record version increment.
13. Required notification persistence.
14. Applicable outbox event persistence.
15. Applicable idempotency result persistence.
16. Transaction commit.

Participating services and repositories shall use explicit transaction context passing.

No participating service shall independently commit required dependent changes.

Any required persistence failure shall roll back the complete transaction.

Exact database locking order and isolation details shall be finalized during Database Design.

---

### 24. Concurrency Management

The software shall use integer record versioning, database transactions and appropriate locking or conditional updates.

#### 24.1 Concurrent Recovery Requests

If two employees or browser sessions attempt to recover the same unassigned task concurrently:

- Only an authorized request may proceed.
- Only one valid recovery operation shall commit.
- The subsequent conflicting request shall be rejected.
- Duplicate active assignment relationships shall not be created.
- Duplicate notifications shall not be created.

#### 24.2 Concurrent Completion Decisions

If acceptance and rejection are requested simultaneously:

- Only the first valid committed decision shall succeed.
- The active completion submission shall not receive multiple final decisions.
- The conflicting operation shall be rejected.

#### 24.3 Concurrent Verification and Recovery

If recovery is requested while completion verification is processing:

- Recovery shall not proceed using an uncommitted rejection decision.
- Recovery shall validate the committed task state.
- Recovery shall validate the current task version.
- Recovery shall confirm that no active pending submission exists.

If acceptance commits first, recovery shall remain prohibited.

If rejection commits first, recovery may proceed only through a valid request using the current committed state and version.

#### 24.4 Concurrent Authority Changes

If Current Assigner responsibility changes before recovery or verification commits:

- Previous operational authority shall not remain valid.
- Backend authorization shall be revalidated.
- Unauthorized or stale requests shall be rejected.

#### 24.5 Concurrent Replacement Employee Changes

If the selected replacement employee is deleted or becomes ineligible before recovery commits:

- The replacement employee shall be rejected.
- The recovery transaction shall not commit.
- The task shall remain in its previous valid state.

---

### 25. Idempotency Requirements

Applicable recovery and completion verification operations shall use PostgreSQL-backed idempotency records.

The approved retention period shall remain 24 hours.

Repeated requests using the same valid idempotency key and equivalent payload shall not create:

- Duplicate assignment relationships.
- Duplicate completion verification decisions.
- Duplicate reassignment records.
- Duplicate notifications.
- Duplicate outbox events.

The same idempotency key used with a different request payload shall be rejected.

Idempotency replay shall revalidate current authentication, account eligibility and authorization before returning protected response data.

Unknown transaction commit outcomes shall follow finalized LLD Correction 2.

---

### 26. Exceptional Scenario Handling

| Scenario | Required behaviour |
|---|---|
| Direct recovery of unassigned Under Review task | Reject |
| Recovery of Completed task | Reject |
| Recovery of already assigned task | Reject |
| Recovery with active pending completion submission | Reject |
| Acceptance without valid active submission | Reject |
| Rejection without correction instructions | Reject |
| Unauthorized completion verification | Reject |
| Unauthorized ordinary recovery | Reject |
| Replacement employee permanently deleted | Reject |
| Replacement employee outside assignment hierarchy | Reject |
| Replacement employee becomes ineligible during transaction | Roll back |
| Task version changes before commit | Reject conflicting request |
| Current Assigner changes before commit | Revalidate authority |
| Task permanently deleted before recovery | Reject |
| Concurrent valid recovery requests | Only one commits |
| Concurrent acceptance and rejection | Only one valid decision commits |
| Required notification persistence fails | Roll back |
| Required outbox persistence fails | Roll back |
| Notification polling fails after commit | Preserve committed operation |
| External notification delivery fails after commit | Preserve committed operation |
| Repeated request with same idempotency key | Prevent duplicate effects |
| Ordinary recovery attempts to use employee deletion exception | Reject |

---

### 27. Frontend Action Availability

The frontend shall display actions according to current backend-authorized task state and operational permissions.

| Task condition | Current Assigner actions |
|---|---|
| Unassigned and Assigned | Edit, Reassign, Delete |
| Unassigned and In Progress | Edit, Reassign, Delete |
| Unassigned and Under Review | Accept, Reject |
| Unassigned and Reopened | Edit, Reassign, Delete |
| Hidden Completed task | No user-facing access or actions |

The frontend shall not display ordinary recovery actions for Under Review tasks.

Authorized monitoring users who are not the Current Assigner shall not receive Current Assigner operational actions.

Frontend action restrictions shall not replace backend authorization.

Final visual presentation shall follow the approved UI/UX designs.

---

### 28. Frontend Recovery Interface

For eligible unassigned tasks, the existing task details interface shall provide the approved reassignment functionality.

The interface shall:

- Display the unassigned condition.
- Display the current task status.
- Display eligible replacement employees.
- Display applicable workload information.
- Require replacement employee selection.
- Require reassignment confirmation.
- Prevent accidental duplicate submissions.
- Display appropriate validation messages.
- Handle stale task versions.
- Handle replacement employee eligibility changes.
- Refresh affected task data after successful recovery.

No separate unassigned task recovery page shall be introduced.

The functionality shall remain accessible through the existing authorized task details, Dashboard and Task Log navigation.

---

### 29. Frontend Cache Invalidation

After successful completion acceptance, rejection or recovery, the frontend shall invalidate and refresh applicable authorized data.

| Cached data | Acceptance | Rejection | Recovery |
|---|---|---|---|
| Task details | Remove inaccessible record | Refresh | Refresh |
| Task Log | Refresh | Refresh | Refresh |
| Dashboard statistics | Refresh | Refresh | Refresh |
| Unassigned task counts | Refresh | Refresh | Refresh |
| Completion verification data | Refresh | Refresh | Refresh |
| Managed by Me | Refresh | Refresh | Refresh |
| My Tasks | Where affected | Where affected | Where affected |
| Employee workload | Where affected | Where affected | Refresh |
| Completion submission history | Remove inaccessible data | Refresh | Refresh |
| Private query access | Remove inaccessible data | Revalidate | Revalidate |
| Notification data | Where affected | Where affected | Refresh |

These invalidation requirements shall apply to relevant active frontend query caches.

The software shall not assume that invalidating the initiating user's cache automatically refreshes another employee's browser session.

Cross-session refresh behaviour shall be handled through the approved polling, refetch and cache synchronization mechanisms.

The complete frontend mutation invalidation matrix shall be consolidated in LLD Correction 5.

---

### 30. Domain Errors and API Behaviour

The following logical domain errors shall be supported:

| Domain error | Proposed HTTP status |
|---|---:|
| COMPLETION_VERIFICATION_REQUIRED | 409 |
| TASK_NOT_UNASSIGNED | 409 |
| INVALID_TASK_STATE | 409 |
| ACTIVE_COMPLETION_EXISTS | 409 |
| TASK_VERSION_CONFLICT | 409 |
| COMPLETION_ALREADY_VERIFIED | 409 |
| FORBIDDEN_OPERATION | 403 |
| REPLACEMENT_NOT_ELIGIBLE | 422 |
| CORRECTION_INSTRUCTIONS_REQUIRED | 422 |
| TASK_NOT_FOUND | 404 |

Exact API error contracts shall be finalized during API Design.

Authorization and visibility validation shall occur before returning detailed business state errors.

An unauthorized employee shall not receive error information that reveals the existence or state of a restricted task.

#### 30.1 Recommended User-Facing Messages

**Under Review recovery attempted:**

"This task has a pending completion submission. Accept or reject the submission before reassigning the task."

**Stale task version:**

"This task has been updated. Refresh the task details and try again."

**Replacement employee no longer eligible:**

"The selected employee is no longer eligible for this task. Please select another employee."

**Task unavailable:**

"This task is unavailable or you no longer have permission to access it."

**Successful recovery:**

"Task reassigned successfully."

**Successful completion rejection:**

"Completion rejected. The unassigned task is now available for reassignment."

Internal database errors and sensitive authorization information shall not be exposed.

---

### 31. Database Design Requirements

The subsequent Database Design shall support:

- Internal UUID v7 task identifiers.
- Separate readable sequential Task IDs.
- Nullable current assignee relationships.
- Current Assigner references.
- Immutable Original Creator references.
- Integer task versioning.
- Immutable assignment relationship identities.
- Historical assignment relationships.
- Active and historical completion submission distinctions.
- Single active pending completion submission per task.
- Completion verification decisions.
- Verification metadata.
- Reassignment information.
- Deleted-employee historical identity references.
- Hidden Completed task visibility enforcement.
- Atomic task-specific query numbering.
- Notification event uniqueness.
- Applicable idempotency uniqueness.
- Transactional consistency between task and submission records.

The schema shall support an unassigned Under Review task with an active pending completion submission.

The schema shall also prevent or detect invalid combinations of task state, assignment relationships and active completion submissions.

Exact table structures, foreign keys, indexes, constraints and locking mechanisms shall be finalized during Database Design.

---

### 32. Security and Authorization Requirements

The software shall enforce:

- Backend-managed authenticated sessions.
- Current employee account eligibility.
- Current role permissions.
- Current task visibility.
- Current Assigner operational authority.
- Replacement employee eligibility.
- Completion verification authority.
- Private query participant restrictions.
- Historical assignment relationship restrictions.
- Deleted-employee access restrictions.
- Hidden Completed task restrictions.
- Transactional authorization revalidation.
- Authorization during idempotency replay.

The software shall not rely exclusively on:

- Frontend button visibility.
- Previously retrieved task details.
- Cached employee roles.
- Cached assignment relationships.
- Original Creator identity.
- Historical notification access.

All recovery and verification requests shall be independently authorized by the backend.

---

### 33. Acceptance Test Cases

| Test ID | Test scenario | Expected result |
|---|---|---|
| LLD-COR-003-TC-01 | Recover unassigned Assigned task | Allowed |
| LLD-COR-003-TC-02 | Recover unassigned In Progress task | Allowed |
| LLD-COR-003-TC-03 | Recover unassigned Reopened task | Allowed |
| LLD-COR-003-TC-04 | Directly recover unassigned Under Review task | Rejected |
| LLD-COR-003-TC-05 | Recover Completed task | Rejected |
| LLD-COR-003-TC-06 | Recover already assigned task | Rejected |
| LLD-COR-003-TC-07 | Accept unassigned Under Review submission | Task becomes Completed |
| LLD-COR-003-TC-08 | Accept submission associated with deleted employee | Task hidden from all roles |
| LLD-COR-003-TC-09 | Retrieve hidden Completed task through direct API request | Access rejected |
| LLD-COR-003-TC-10 | Include hidden Completed task in Dashboard statistics | Test fails |
| LLD-COR-003-TC-11 | Include hidden Completed task in Task Log | Test fails |
| LLD-COR-003-TC-12 | Reject unassigned Under Review submission | Task becomes Reopened and remains unassigned |
| LLD-COR-003-TC-13 | Reject without correction instructions | Rejected |
| LLD-COR-003-TC-14 | Recover task after rejection | Task becomes Assigned |
| LLD-COR-003-TC-15 | Recover task containing active pending submission | Rejected |
| LLD-COR-003-TC-16 | Attempt to verify previously rejected submission again | Rejected |
| LLD-COR-003-TC-17 | Replacement employee attempts to use previous submission | Rejected |
| LLD-COR-003-TC-18 | Replacement employee attempts to access previous private queries | Rejected |
| LLD-COR-003-TC-19 | Admin attempts recovery without Current Assigner authority | Rejected |
| LLD-COR-003-TC-20 | Member attempts ordinary recovery | Rejected |
| LLD-COR-003-TC-21 | Original Creator attempts verification after responsibility transfer | Rejected |
| LLD-COR-003-TC-22 | Select deleted replacement employee | Rejected |
| LLD-COR-003-TC-23 | Select pending registration applicant | Rejected |
| LLD-COR-003-TC-24 | Select replacement outside assignment hierarchy | Rejected |
| LLD-COR-003-TC-25 | Replacement employee becomes ineligible before commit | Recovery rejected |
| LLD-COR-003-TC-26 | Concurrent recovery requests | Only one valid recovery commits |
| LLD-COR-003-TC-27 | Concurrent acceptance and rejection | Only one valid decision commits |
| LLD-COR-003-TC-28 | Recovery attempted during uncommitted rejection | Recovery does not bypass verification |
| LLD-COR-003-TC-29 | Recovery attempted after acceptance | Rejected |
| LLD-COR-003-TC-30 | Recovery request contains stale task version | Rejected |
| LLD-COR-003-TC-31 | Current Assigner changes before commit | Authority revalidated |
| LLD-COR-003-TC-32 | Required notification persistence fails | Entire recovery rolled back |
| LLD-COR-003-TC-33 | Notification retrieval fails after commit | Successful recovery preserved |
| LLD-COR-003-TC-34 | Authorized employee deletion transfers Under Review task | Approved exceptional transfer allowed |
| LLD-COR-003-TC-35 | Ordinary recovery attempts to use deletion exception | Rejected |
| LLD-COR-003-TC-36 | Task successfully recovered | Original Creator and Task ID preserved |
| LLD-COR-003-TC-37 | Task recovered after previous private queries | Query counter preserved |
| LLD-COR-003-TC-38 | Same recovery request repeated | No duplicate assignment or notification |
| LLD-COR-003-TC-39 | Employee deleted without transferring Under Review task | Active submission preserved |
| LLD-COR-003-TC-40 | Completion verified after original employee deletion | Verification allowed for Current Assigner |
| LLD-COR-003-TC-41 | Completion verification attempts notification to deleted account | No unauthorized notification created |
| LLD-COR-003-TC-42 | Recovered task deliberately opened by new assignee | Status changes to In Progress |
| LLD-COR-003-TC-43 | Recovered task appears in task list | Status remains Assigned |
| LLD-COR-003-TC-44 | Previously assigned employee becomes assigned again | Historical private conversations remain read-only |
| LLD-COR-003-TC-45 | Under Review recovery endpoint called directly | Backend rejects operation |
| LLD-COR-003-TC-46 | Acceptance causes task visibility restriction | Inaccessible frontend data removed |
| LLD-COR-003-TC-47 | Successful rejection | Relevant authorized caches refreshed |
| LLD-COR-003-TC-48 | Successful recovery | Dashboard, Task Log and workload data refreshed |
| LLD-COR-003-TC-49 | Unauthorized actor requests restricted task recovery | Restricted task state not disclosed |
| LLD-COR-003-TC-50 | Idempotency replay after actor loses authority | Protected response data not returned |

These acceptance tests shall be incorporated into the approved automated testing strategy.

---

### 34. Testing Strategy

#### 34.1 Unit Testing — Jest

Unit tests shall cover:

- TaskRecoveryPolicy.
- TaskLifecyclePolicy.
- TaskAuthorizationPolicy.
- AssignmentEligibilityPolicy.
- CompletionVerificationPolicy.
- Historical submission restrictions.
- Domain error generation.
- Notification recipient eligibility.

#### 34.2 Integration Testing — Testcontainers and Supertest

Integration tests shall use PostgreSQL to validate:

- Recovery transaction boundaries.
- Completion verification transaction boundaries.
- Concurrent recovery requests.
- Concurrent verification decisions.
- Integer version conflicts.
- Assignment relationship consistency.
- Active completion submission consistency.
- Notification persistence rollback.
- Idempotency behaviour.
- Hidden Completed task filtering.
- Record-level authorization.

#### 34.3 Frontend Testing — Vitest

Frontend tests shall validate:

- Recovery action availability.
- Under Review action restrictions.
- Replacement employee selection.
- Validation message presentation.
- Mutation error handling.
- Applicable TanStack Query cache invalidation.
- Removal of inaccessible task information.

#### 34.4 End-to-End Testing — Playwright

End-to-end tests shall validate:

1. Employee submits task completion.
2. Employee is permanently deleted without task transfer.
3. Task remains unassigned and Under Review.
4. Ordinary recovery is unavailable.
5. Current Assigner accepts or rejects completion.
6. Acceptance applies hidden Completed task restrictions.
7. Rejection results in an unassigned Reopened task.
8. Current Assigner selects a replacement employee.
9. Recovery succeeds.
10. Replacement employee receives the assignment notification.
11. Replacement employee deliberately opens the task.
12. Task becomes In Progress.
13. Replacement employee submits a new completion submission.

Acceptance and rejection branches shall be tested independently.

#### 34.5 Performance Testing — k6

Performance testing shall include applicable recovery and completion verification requests under the approved concurrency targets.

Performance testing shall not bypass authorization, transaction consistency or notification persistence requirements.

---

### 35. Required Document Synchronization

| Document or specification | Required modification |
|---|---|
| LLD §14.6 | Explicitly define ordinary recovery status preconditions |
| Functional Requirements | Clarify Under Review recovery restriction |
| Unassigned Task Recovery Workflow | Require completion verification before recovery |
| Task Lifecycle Policy | Prohibit ordinary Under Review recovery |
| Task Assignment Policy | Enforce Current Assigner authority |
| Completion Verification Workflow | Define acceptance and rejection outcomes |
| Employee Deletion Workflow | Preserve exceptional task transfer distinction |
| Historical Completion Policy | Preserve previous submissions |
| Private Query Policy | Preserve historical relationship restrictions |
| Frontend Action Matrix | Disable prohibited recovery actions |
| Frontend Cache Invalidation Matrix | Include verification and recovery effects |
| Notification Workflow | Apply approved recipient and transaction rules |
| Database Design | Support unassigned Under Review consistency |
| API Design | Define recovery and verification contracts |
| Security Architecture | Enforce record-level authority |
| Acceptance Test Specifications | Include recovery and verification test cases |
| Codex Implementation Instructions | Prohibit bypassing completion verification |

Conflicting recovery descriptions shall be superseded by this correction.

---

### 36. Implementation Rules for Codex

Codex shall:

1. Treat Unassigned as an assignment condition rather than a task status.
2. Permit ordinary recovery only for Assigned, In Progress and Reopened tasks.
3. Explicitly prohibit ordinary Under Review recovery.
4. Explicitly prohibit Completed task recovery.
5. Require Current Assigner authority.
6. Validate replacement employee eligibility.
7. Enforce the approved assignment hierarchy.
8. Preserve active submissions during employee deletion without transfer.
9. Permit authorized completion verification for unassigned Under Review tasks.
10. Require correction instructions during rejection.
11. Change accepted tasks to Completed.
12. Apply deleted-employee Completed task visibility restrictions.
13. Change rejected tasks to Reopened.
14. Preserve the unassigned condition after rejection.
15. Require explicit replacement employee selection.
16. Create a new immutable assignment relationship during recovery.
17. Reset successfully recovered tasks to Assigned.
18. Preserve internal and readable task identifiers.
19. Preserve Original Creator information.
20. Preserve Current Assigner responsibility.
21. Preserve historical completion submissions.
22. Preserve historical verification decisions.
23. Preserve historical private query restrictions.
24. Preserve the task-specific query counter.
25. Prevent replacement employees from inheriting private conversations.
26. Implement separate ordinary recovery and employee deletion transfer coordinators.
27. Prevent ordinary recovery from invoking deletion-specific exceptions.
28. Use explicit transaction context passing.
29. Enforce integer version concurrency validation.
30. Revalidate authorization before transaction commitment.
31. Create required notifications transactionally.
32. Apply finalized notification failure handling.
33. Prevent duplicate recovery effects through idempotency.
34. Refresh affected authorized frontend caches.
35. Prevent restricted information from appearing in API errors.
36. Implement applicable automated acceptance tests.
37. Report inconsistent task and submission states.
38. Avoid introducing additional task statuses.
39. Avoid introducing automatic reassignment.
40. Avoid introducing additional user-facing recovery modules.

---

### 37. Pending Technical Specifications

The following implementation details shall be finalized during subsequent technical design stages.

#### Database Design

- Task table structure.
- Assignment relationship table structure.
- Completion submission table structure.
- Verification decision representation.
- Active submission uniqueness constraints.
- Nullable assignee relationships.
- Historical employee identity references.
- Reassignment record structure.
- Hidden Completed task visibility representation.
- Database locking order.
- Transaction isolation strategy.
- Conditional update implementation.
- Required database indexes.

#### API Design

- Ordinary recovery endpoint.
- Completion acceptance endpoint.
- Completion rejection endpoint.
- Request validation schemas.
- Expected record version contracts.
- Active submission identifier contracts.
- Idempotency header requirements.
- Domain error response structures.
- Authorization-safe response behaviour.

#### Frontend Architecture

- Exact TanStack Query key organization.
- Complete mutation invalidation matrix.
- Cross-session data refresh behaviour.
- Recovery confirmation interface integration.
- Restricted record cache removal.

#### Security Architecture

- Transactional authorization revalidation.
- Deleted employee identity protection.
- Historical submission access restrictions.
- Notification preview privacy.
- Sensitive technical monitoring redaction.

These pending technical specifications shall not independently change the approved recovery eligibility or completion verification rules.

---

### 38. Finalization Statement

Ordinary unassigned task recovery shall be permitted only for tasks in Assigned, In Progress or Reopened status.

An unassigned Under Review task shall retain its active completion submission until the authorized Current Assigner accepts or rejects it.

Acceptance shall change the task status to Completed and apply the approved deleted-employee completed-task visibility restrictions.

Rejection shall change the task status to Reopened while preserving the unassigned condition.

A Reopened unassigned task shall become eligible for ordinary recovery through explicit selection of an eligible replacement employee.

Successful recovery shall create a new immutable assignment relationship and reset the task status to Assigned while preserving the original task identifiers, Original Creator, Current Assigner, historical completion submissions, historical private queries and task-specific query counter.

The employee deletion transfer exception shall remain separate from ordinary task recovery and shall not be used to bypass mandatory completion verification.

All recovery and verification operations shall enforce approved authorization, transactional consistency, concurrency management, notification persistence, idempotency and privacy requirements.

This correction supersedes incomplete or conflicting ordinary recovery descriptions in the Low-Level Design.

LLD Correction 3 is approved and finalized.

**End of Correction Document**



## 15. Module 08 — Completion Verification


### 15.1 Purpose

Manage completion submissions, acceptance, rejection and historical submission information.

### 15.2 Internal Components

Component

Responsibility

CompletionController

Completion endpoints

CompletionReadService

Submission retrieval

CompletionWriteService

Submission and verification operations

CompletionPolicy

Completion eligibility

CompletionRepository

Submission persistence

CompletionSubmissionCoordinator

Submission transaction

CompletionVerificationCoordinator

Verification transaction

### 15.3 Method Responsibilities

submitCompletion()

getActiveSubmission()

getSubmissionHistory()

acceptCompletion()

rejectCompletion()

validateActiveSubmission()

### 15.4 Completion Submission Workflow

Validate assigned employee authority.

Validate In Progress status.

Validate required completion remarks.

Validate expected task version.

Begin the transaction.

Revalidate current assignment and task state.

Create a new completion submission.

Record the submission timestamp.

Associate the submission with the applicable assignment relationship.

Set the submission as active.

Change task status to Under Review.

Increment the task version.

Notify the Current Assigner.

Commit the transaction.

Only one active pending completion submission shall exist for a task.

### 15.5 Completion Acceptance Workflow

The coordinator shall:

Validate Current Assigner authority.

Validate Under Review status.

Validate the active submission.

Validate expected concurrency information.

Record the acceptance decision.

Record verifier information.

Record the verification timestamp.

Change task status to Completed.

Update applicable completion information.

Create applicable notifications.

Commit the transaction.

### 15.6 Completion Rejection Workflow

The coordinator shall:

Validate Current Assigner authority.

Validate Under Review status.

Validate the active submission.

Validate required correction instructions.

Record the rejection decision.

Preserve the rejected submission.

Change task status to Reopened.

Create applicable notifications.

Commit the transaction.

A subsequent submission shall create a new completion record.

Previously rejected submissions shall not become active again.

### 15.7 Unassigned Under Review Tasks

An unassigned Under Review task may retain its active completion submission following employee deletion without transfer.

The Current Assigner may:

Accept the submission.

Reject the submission.

Acceptance shall result in Completed status and the applicable deleted-employee visibility restriction.

Rejection shall result in Reopened status while the task remains unassigned.

### 15.8 Critical Tests

Unauthorized submission.

Missing completion remarks.

Duplicate submission.

Stale task requirements.

Unauthorized verification.

Concurrent acceptance and rejection.

Historical submission preservation.

Reassignment during completion submission.

Unassigned Under Review acceptance.

Unassigned Under Review rejection.


The detailed unassigned Under Review acceptance/rejection, locking and recovery contract is COR-003 in §14; ordinary reassignment restrictions are COR-006 in §12.



## 16. Module 09 — Private Queries


### 16.1 Purpose

Manage task-specific private conversations with strict individual participant authorization.

### 16.2 Internal Components

Component

Responsibility

QueryController

Private query endpoints

QueryReadService

Authorized conversation retrieval

QueryWriteService

Conversation operations

QueryAccessPolicy

Individual participant authorization

QueryRelationshipPolicy

Assignment relationship validation

QueryNumberService

Task-specific numbering

QueryRepository

Query persistence

QueryReplyRepository

Reply persistence

### 16.3 Method Responsibilities

createQuery()

allocateQueryNumber()

listAuthorizedQueries()

getQueryDetails()

replyToQuery()

getHistoricalQueries()

validateRelationship()

Where supported by the approved functional workflow:

resolveQuery()

reopenQuery()

These methods shall not introduce unapproved query functionality.


<a id="cor-004"></a>

## LLD CORRECTION 4 — PRIVATE QUERY MANAGEMENT

**Correction ID:** LLD-COR-004  
**Status:** Approved and Finalized  
**Priority:** Medium  
**Category:** Private Communication, Authorization, Query Lifecycle and Data Privacy  
**Applicable LLD Sections:** §16.3–§16.11 and associated authorization, notification, Dashboard, assignment relationship and frontend architecture specifications.

---

### 1. Purpose

This correction establishes the complete implementation requirements for private query management within the software.

The correction shall ensure consistency between:

- Private query creation.
- Private query replies.
- Query resolution.
- Query reopening.
- Participant authorization.
- Task lifecycle restrictions.
- Immutable assignment relationships.
- Historical conversation access.
- Employee deletion workflows.
- Current Assigner responsibility transfer.
- Notification generation.
- Dashboard query statistics.
- Frontend cache invalidation.
- Transactional consistency.
- Concurrent operation management.

This correction removes conditional wording from the original Low-Level Design concerning query resolution and reopening.

Both operations shall become mandatory implementation requirements.

---

### 2. Approved Implementation Decisions

| Decision | Finalized requirement |
|---|---|
| Query statuses | Open and Resolved |
| Query creation authority | Currently assigned employee only |
| Reply authority | Either authorized participant |
| Resolution authority | Either authorized participant |
| Reopening authority | Either authorized participant |
| Replies to Resolved queries | Prohibited until reopening |
| Under Review communication | Permitted |
| Resolution notification | Notify the other participant |
| Reopening notification | Notify the other participant |
| Awaiting-reply calculation | Automatically calculated using latest message author |
| Resolution metadata | Latest resolution actor and timestamp |
| Reopening metadata | Latest reopening actor and timestamp |
| Complete query status transition history | Not required |
| Historical conversation modification | Permanently prohibited |
| Completed task communication | Read-only |
| Additional requirements | None |

These decisions shall supersede incomplete or conditional private query descriptions in the original LLD.

---

### 3. Private Query Module Scope

The Private Query Module shall provide the following functionality:

1. Create private query.
2. View authorized private queries.
3. View individual query details.
4. Reply to Open query.
5. Resolve Open query.
6. Reopen Resolved query.
7. View authorized historical conversations.
8. Generate sequential task-specific query numbers.
9. Preserve chronological conversation messages.
10. Preserve original participant identities.
11. Calculate Open and Resolved query statistics.
12. Calculate awaiting-reply statistics.
13. Generate query creation notifications.
14. Generate query reply notifications.
15. Generate query resolution notifications.
16. Generate query reopening notifications.
17. Enforce assignment relationship restrictions.
18. Enforce task lifecycle restrictions.
19. Enforce historical conversation privacy.
20. Maintain transactional and concurrency consistency.

The software shall not introduce a separate Query Management page.

All private query functionality shall remain accessible through the existing authorized task details interface.

---

### 4. Query Status Definitions

The software shall support exactly two query statuses.

#### 4.1 Open

An Open query represents a conversation that has not currently been marked Resolved.

Subject to authorization and task lifecycle restrictions, an Open query shall permit:

- Viewing the conversation.
- Adding replies.
- Resolving the conversation.

An Open query shall not automatically indicate that communication is permitted.

Historical relationship restrictions and task lifecycle restrictions shall override its Open status.

#### 4.2 Resolved

A Resolved query represents a conversation that an authorized participant has marked resolved.

Subject to authorization and task lifecycle restrictions, a Resolved query shall permit:

- Viewing the conversation.
- Reopening the conversation.

Additional replies shall not be permitted while the query remains Resolved.

#### 4.3 Historical and Read-Only Conditions

Historical and read-only shall represent access and communication conditions rather than additional query statuses.

A historical query may retain either Open or Resolved status.

A Completed-task query may retain either Open or Resolved status.

Neither condition shall independently modify the stored query status.

The software shall not introduce additional statuses such as:

- Closed.
- Pending.
- Awaiting Reply.
- Archived.
- Frozen.
- Deleted.

Awaiting Reply shall be a calculated condition, not a stored query lifecycle status.

---

### 5. Query Lifecycle Transitions

| Operation | Previous query status | Resulting query status |
|---|---|---|
| Create query | Not applicable | Open |
| Reply to query | Open | Open |
| Resolve query | Open | Resolved |
| Reopen query | Resolved | Open |
| View query | Open | Open |
| View query | Resolved | Resolved |
| Assignment relationship termination | Open or Resolved | Unchanged |
| Task completion | Open or Resolved | Unchanged |
| Permanent task deletion | Open or Resolved | Record permanently removed |

The software shall prohibit:

- Resolving an already Resolved query through a new mutation.
- Reopening an already Open query through a new mutation.
- Replying to a Resolved query.
- Direct arbitrary query status modification.
- Modifying historical conversations.
- Modifying Completed-task conversations.

Valid idempotency replays shall not be treated as additional lifecycle transitions.

---

### 6. Task Status and Query Operation Matrix

| Task status or condition | Create query | Reply | Resolve | Reopen |
|---|---|---|---|---|
| Assigned | No | No | No | No |
| In Progress | Yes | Yes | Yes | Yes |
| Under Review | Yes | Yes | Yes | Yes |
| Reopened | Yes | Yes | Yes | Yes |
| Completed | No | No | No | No |
| Unassigned — any task status | No | No | No | No |
| Permanently deleted task | No | No | No | No |

All permitted operations shall additionally require:

- Active authenticated account.
- Current task visibility.
- Valid participant identity.
- Current active assignment relationship.
- Valid query status.
- Successful backend authorization.
- Successful transactional validation.

Reply and resolution shall require Open status.

Reopening shall require Resolved status.

Read-only access shall be evaluated separately from mutation eligibility.

---

### 7. Communication During Under Review

Private communication shall remain available while an assigned task is Under Review.

The Under Review restrictions on task editing, ordinary reassignment and permanent deletion shall not prohibit authorized private communication.

During Under Review:

- The assigned employee may create a new query.
- Either participant may reply to an Open query.
- Either participant may resolve an Open query.
- Either participant may reopen a Resolved query.
- The Current Assigner may request clarification through an existing Open conversation.

Private query operations shall not:

- Modify task requirements.
- Modify task priority.
- Modify the assigned employee.
- Modify Current Assigner responsibility.
- Modify the active completion submission.
- Accept or reject completion.
- Change task status.
- Automatically reopen the task.

Unresolved private queries shall not prevent completion acceptance or rejection.

If the Current Assigner requires clarification but no eligible conversation exists, the Current Assigner shall not independently create a query. Query creation authority shall remain with the assigned employee.

---

### 8. Private Query Participants

Every private query shall have exactly two original participants.

#### 8.1 Assigned Employee

The employee assigned to the task under the applicable assignment relationship.

This participant shall have authority to create a new private query when all applicable conditions are satisfied.

#### 8.2 Assigner

The Current Assigner recorded when the applicable assignment relationship was established.

This participant shall receive and respond to queries created by the assigned employee.

#### 8.3 Participant Identity Preservation

The original participant identities shall remain permanently associated with the conversation.

Participant identities shall not be overwritten following:

- Task reassignment.
- Employee deletion.
- Employee role modification.
- Current Assigner responsibility transfer.
- Task completion.
- Query resolution.
- Query reopening.

A new assignment relationship shall establish a new communication context without modifying previous participant identities.

---

### 9. Participant Permission Matrix

| Operation | Assigned employee | Current Assigner | Unrelated employee |
|---|---|---|---|
| Create new query | Allowed | Prohibited | Prohibited |
| View authorized active query | Allowed | Allowed | Prohibited |
| Reply to Open query | Allowed | Allowed | Prohibited |
| Resolve Open query | Allowed | Allowed | Prohibited |
| Reopen Resolved query | Allowed | Allowed | Prohibited |
| View authorized historical query | Read-only | Read-only | Prohibited |
| Reply to historical query | Prohibited | Prohibited | Prohibited |
| Resolve historical query | Prohibited | Prohibited | Prohibited |
| Reopen historical query | Prohibited | Prohibited | Prohibited |
| Edit initial query message | Prohibited | Prohibited | Prohibited |
| Edit existing reply | Prohibited | Prohibited | Prohibited |
| Delete individual query | Prohibited | Prohibited | Prohibited |
| Delete individual reply | Prohibited | Prohibited | Prohibited |

Permissions shall be evaluated using actual participant identities and relationship conditions rather than role names alone.

---

### 10. Role-Based Private Query Authorization

| Role | Private query access |
|---|---|
| Admin | Authorized conversations in which Admin is an original participant |
| HOD (Head) | Authorized conversations in which HOD (Head) is an original participant |
| HOD | Authorized conversations in which that HOD is an original participant |
| Member | Authorized conversations in which that Member is an original participant |

Admin shall not receive a private query visibility override.

HOD (Head) shall not receive private query access solely through employee management or monitoring authority.

HOD shall not receive private query access solely because the task is assigned to a Member.

Task visibility shall not independently grant private query visibility.

Original Creator identity shall not independently grant private query visibility.

Current Assigner responsibility shall not grant access to conversations belonging to previous assignment relationships in which the Current Assigner was not an original participant.

---

### 11. Query Creation Requirements

#### 11.1 Preconditions

Query creation shall require:

1. Authenticated employee.
2. Active approved account.
3. Current task visibility.
4. Currently assigned employee identity.
5. Eligible task status.
6. Active assignment relationship.
7. Valid Current Assigner.
8. Non-empty query message.
9. Applicable concurrency validation.
10. Applicable idempotency validation.

#### 11.2 Query Creation Fields

| Field | Behaviour |
|---|---|
| Internal query identifier | Automatically generated UUID v7 |
| Query number | Automatically generated task-specific sequence |
| Task reference | Automatically associated |
| Assignment relationship | Automatically associated |
| Query message | Mandatory employee input |
| Created By | Automatically recorded |
| Recipient | Derived from assignment relationship |
| Query status | Open by default |
| Creation timestamp | Automatically recorded |
| Record version | Automatically initialized |

The employee shall not manually modify:

- Query number.
- Task association.
- Participant identities.
- Creation timestamp.
- Initial query status.
- Assignment relationship.

#### 11.3 Excluded Fields

The query creation interface shall not introduce:

- Attachments.
- Query priority.
- Query deadline.
- Query categories.
- Additional recipients.
- Group conversations.
- CC or BCC recipients.
- Manual query numbering.

---

### 12. Query Creation Workflow

1. Assigned employee opens the authorized task details.
2. Software evaluates query creation availability.
3. Employee selects Raise Query.
4. Employee enters the query message.
5. Employee submits the query.
6. Backend validates the request structure.
7. Backend validates authentication and account eligibility.
8. Backend establishes the transaction context.
9. Backend revalidates task visibility.
10. Backend confirms the actor is the currently assigned employee.
11. Backend validates the task status.
12. Backend validates the active assignment relationship.
13. Backend validates the applicable task version.
14. Backend atomically increments the task-specific query counter.
15. Backend generates the internal query identifier.
16. Backend creates the query record.
17. Backend initializes the query status as Open.
18. Backend records the initial message author.
19. Backend records the initial message timestamp.
20. Backend creates the required notification for the Current Assigner.
21. Backend persists the applicable idempotency result.
22. Transaction commits.
23. Frontend refreshes the authorized query list.
24. Frontend refreshes applicable query statistics.
25. Current Assigner receives the notification through the approved notification retrieval mechanism.

If any required persistence operation fails before commit, the complete query creation transaction shall roll back.

---

### 13. Task-Specific Query Numbering

Every task shall maintain its own sequential query numbering mechanism.

#### 13.1 Numbering Example

Task TASK-000125:

- Query #1.
- Query #2.
- Query #3.
- Query #4.

Task TASK-000126:

- Query #1.
- Query #2.

Query numbers shall be unique within their associated task rather than globally unique across the software.

#### 13.2 Numbering Rules

The query counter shall:

- Start from the initial approved counter value.
- Generate Query #1 for the first successfully created query.
- Increment once for every successfully created query.
- Remain independent of other tasks.
- Remain preserved throughout the task lifecycle.
- Remain preserved following assignment relationship changes.
- Remain protected against concurrent increments.

The counter shall not reset following:

- Ordinary reassignment.
- Employee deletion.
- Employee deletion with transfer.
- Current Assigner responsibility transfer.
- Task reopening.
- Completion rejection.
- Query resolution.
- Query reopening.
- Employee role modification.

#### 13.3 Database Consistency

The database shall enforce uniqueness of:

**Internal Task ID + Query Number**

The counter increment and query record creation shall execute within the same transaction.

A failed query creation transaction shall not consume a committed query number.

Replies shall not increment the task-specific query counter.

---

### 14. Query Reply Requirements

#### 14.1 Preconditions

A reply shall be permitted only when:

- The actor is authenticated.
- The actor has an active approved account.
- The actor has current task visibility.
- The actor is an original query participant.
- The query belongs to the current active assignment relationship.
- The task status permits private communication.
- The task has an active assigned employee.
- The query status is Open.
- The conversation is not historical.
- The reply message is valid and non-empty.
- Applicable concurrency validation succeeds.

#### 14.2 Reply Fields

| Field | Behaviour |
|---|---|
| Internal reply identifier | Automatically generated UUID v7 |
| Query reference | Automatically associated |
| Reply message | Mandatory participant input |
| Author identity | Automatically recorded |
| Creation timestamp | Automatically recorded |

The software shall preserve every successfully committed reply.

Multiple consecutive replies by the same participant shall be permitted.

Replies shall not require alternating participant turns.

---

### 15. Query Reply Workflow

1. Authorized participant opens the private conversation.
2. Software displays the existing chronological messages.
3. Participant enters a reply.
4. Participant submits the reply.
5. Backend validates the request structure.
6. Backend establishes the transaction context.
7. Backend revalidates actor account eligibility.
8. Backend revalidates task visibility.
9. Backend validates original participant identity.
10. Backend validates the current assignment relationship.
11. Backend validates task communication eligibility.
12. Backend confirms Open query status.
13. Backend validates the applicable query version.
14. Backend creates the reply record.
15. Backend records the author identity.
16. Backend records the reply timestamp.
17. Backend updates the latest message author.
18. Backend updates the latest message timestamp.
19. Backend increments the applicable query version.
20. Backend creates the required counterpart notification.
21. Backend persists the applicable idempotency result.
22. Transaction commits.
23. Frontend refreshes the conversation.
24. Frontend refreshes applicable query statistics.
25. Frontend refreshes awaiting-reply statistics.

The reply shall not:

- Generate a new Query ID.
- Change query status.
- Change task status.
- Modify the original query message.
- Modify previous replies.
- Modify assignment relationship identities.
- Modify completion submission records.

---

### 16. Query Resolution Requirements

Either authorized participant shall be permitted to resolve an Open query.

#### 16.1 Preconditions

Query resolution shall require:

- Active authenticated participant.
- Current task visibility.
- Original participant identity.
- Current active assignment relationship.
- Eligible task status.
- Assigned task condition.
- Open query status.
- Valid query version.
- Applicable transactional authorization.

#### 16.2 Resolution Rules

| Requirement | Behaviour |
|---|---|
| Resolution by assigned employee | Allowed |
| Resolution by Current Assigner | Allowed |
| Counterpart approval | Not required |
| Mandatory resolution remarks | Not required |
| Existing conversation messages | Preserved |
| Query status | Changes to Resolved |
| Additional replies | Prohibited until reopening |
| Task status | Unchanged |
| Active completion submission | Unchanged |
| Query number | Unchanged |
| Resolution actor | Recorded |
| Resolution timestamp | Recorded |
| Counterpart notification | Required |
| Awaiting-reply eligibility | Removed |

Query resolution shall be an explicit participant action.

The software shall not automatically resolve queries because:

- A reply was submitted.
- The task was reopened.
- The task was completed.
- The assigned employee changed.
- Current Assigner responsibility changed.
- An employee account was deleted.

---

### 17. Query Resolution Workflow

1. Authorized participant opens an Open query.
2. Participant selects Resolve Query.
3. Backend validates the request.
4. Backend establishes the transaction context.
5. Backend revalidates actor account eligibility.
6. Backend revalidates task visibility.
7. Backend validates original participant identity.
8. Backend validates the current assignment relationship.
9. Backend validates the task communication condition.
10. Backend confirms the query is Open.
11. Backend validates the query version.
12. Backend changes query status to Resolved.
13. Backend records the latest resolution actor.
14. Backend records the latest resolution timestamp.
15. Backend preserves existing messages.
16. Backend preserves existing reopening metadata.
17. Backend increments the query version.
18. Backend creates the required notification for the other participant.
19. Backend persists the applicable idempotency result.
20. Transaction commits.
21. Frontend refreshes the query details.
22. Frontend disables reply functionality.
23. Frontend enables reopening where authorized.
24. Frontend refreshes Open and Resolved query statistics.
25. Frontend refreshes awaiting-reply statistics.

If required notification persistence fails before commit, the resolution transaction shall roll back.

The query shall remain Open if the resolution transaction does not commit.

---

### 18. Query Reopening Requirements

Either authorized participant shall be permitted to reopen a Resolved query when the conversation remains eligible for active communication.

#### 18.1 Preconditions

Query reopening shall require:

- Active authenticated participant.
- Current task visibility.
- Original participant identity.
- Current active assignment relationship.
- Eligible task status.
- Assigned task condition.
- Resolved query status.
- Valid query version.
- Applicable transactional authorization.

#### 18.2 Reopening Rules

| Requirement | Behaviour |
|---|---|
| Reopening by assigned employee | Allowed |
| Reopening by Current Assigner | Allowed |
| Counterpart approval | Not required |
| Mandatory reopening reason | Not required |
| Existing conversation messages | Preserved |
| Query status | Changes to Open |
| New Query ID | Not generated |
| New assignment relationship | Not created |
| Task status | Unchanged |
| Completion submission | Unchanged |
| Reopening actor | Recorded |
| Reopening timestamp | Recorded |
| Counterpart notification | Required |
| Awaiting-reply eligibility | Recalculated |
| Historical query reopening | Prohibited |
| Completed-task query reopening | Prohibited |

Reopening a query shall not be treated as creating a new conversation.

Query reopening and task reopening shall remain separate business operations.

---

### 19. Query Reopening Workflow

1. Authorized participant opens a Resolved query.
2. Participant selects Reopen Query.
3. Backend validates the request.
4. Backend establishes the transaction context.
5. Backend revalidates actor account eligibility.
6. Backend revalidates task visibility.
7. Backend validates original participant identity.
8. Backend validates the current assignment relationship.
9. Backend validates task communication eligibility.
10. Backend confirms the query is Resolved.
11. Backend validates the query version.
12. Backend changes query status to Open.
13. Backend records the latest reopening actor.
14. Backend records the latest reopening timestamp.
15. Backend preserves previous conversation messages.
16. Backend preserves existing resolution metadata.
17. Backend preserves the original Query ID.
18. Backend preserves the latest message author and timestamp.
19. Backend increments the query version.
20. Backend creates the required notification for the other participant.
21. Backend persists the applicable idempotency result.
22. Transaction commits.
23. Frontend refreshes query details.
24. Frontend enables reply functionality.
25. Frontend enables resolution where authorized.
26. Frontend refreshes query statistics.
27. Frontend recalculates awaiting-reply presentation using authoritative backend data.

If required notification persistence fails before commit, the reopening transaction shall roll back.

The query shall remain Resolved if the reopening transaction does not commit.

---

### 20. Resolution and Reopening Metadata

The software shall preserve the latest resolution and reopening metadata.

#### 20.1 Resolution Metadata

- Latest resolution actor identifier.
- Latest resolution timestamp.

#### 20.2 Reopening Metadata

- Latest reopening actor identifier.
- Latest reopening timestamp.

#### 20.3 Metadata Preservation Rules

When a query is resolved again:

- Previous latest resolution metadata shall be replaced with the new resolution metadata.
- Latest reopening metadata shall remain preserved.

When a query is reopened again:

- Previous latest reopening metadata shall be replaced with the new reopening metadata.
- Latest resolution metadata shall remain preserved.

Query resolution and reopening shall not modify:

- Original query creation timestamp.
- Original query author.
- Original query number.
- Existing reply records.
- Latest message author.
- Latest message timestamp.
- Original assignment relationship.

#### 20.4 Metadata Example

| Operation | Current status | Latest resolution actor | Latest reopening actor |
|---|---|---|---|
| Employee creates query | Open | None | None |
| Assigner resolves query | Resolved | Assigner | None |
| Employee reopens query | Open | Assigner | Employee |
| Employee resolves query | Resolved | Employee | Employee |
| Assigner reopens query | Open | Employee | Assigner |

The corresponding latest timestamps shall be updated only by their respective operations.

#### 20.5 Excluded History

The software shall not introduce:

- Complete query status transition history.
- Separate query lifecycle audit table solely for recording every transition.
- User-facing query audit history.
- Query resolution reasons.
- Query reopening reasons.

Existing technical security and operational logging requirements shall remain applicable.

---

### 21. Immutable Assignment Relationship Architecture

Every private query shall reference a specific immutable assignment relationship.

#### 21.1 Logical Relationship Information

| Data | Purpose |
|---|---|
| Relationship ID | Unique internal relationship identifier |
| Task ID | Associated task |
| Assigner ID | Original assigner for the relationship |
| Assignee ID | Original assigned employee |
| Creation timestamp | Beginning of the relationship |
| Termination timestamp | End of the relationship |
| Relationship condition | Current or historical |

Participant identities shall remain immutable.

Relationship termination metadata may be recorded when the relationship ends.

#### 21.2 Active Relationship Requirements

A task with an assigned employee shall have one current assignment relationship.

An unassigned task shall not have a current employee-assignment relationship.

Historical relationships shall remain preserved for applicable completion and query history.

A terminated relationship shall never become current again.

#### 21.3 Relationship Replacement

A new relationship shall be created whenever an applicable assignment change establishes a new participant context.

Existing relationships shall not be reused by changing their participant identities.

---

### 22. Repeated Reassignment Behaviour

Consider the following sequence:

#### Initial Assignment

- Task: TASK-000125.
- Relationship: R1.
- Assigner: Admin.
- Assignee: Member A.
- Private queries: Query #1 and Query #2.

#### First Reassignment

- Relationship R1 becomes historical.
- Relationship R2 is created.
- Assigner: Admin.
- Assignee: Member B.
- New private query: Query #3.

#### Second Reassignment

- Relationship R2 becomes historical.
- Relationship R3 is created.
- Assigner: Admin.
- Assignee: Member A.
- New private query: Query #4.

Although R1 and R3 contain identical participant identities, they shall remain separate relationships.

Query #1 and Query #2 shall never regain active communication rights.

Member A may regain historical read-only access to Query #1 and Query #2 if all current access conditions are satisfied.

Member A shall not gain access to Query #3.

The task-specific query counter shall continue from its existing value.

---

### 23. Historical Conversation Conditions

A private conversation shall become permanently historical when its associated assignment relationship terminates.

| Event | Relationship termination |
|---|---|
| Ordinary task reassignment | Required |
| Employee deletion with task transfer | Required |
| Employee deletion without task transfer | Required |
| Current Assigner responsibility transfer | Required when an active relationship exists |
| Task becomes unassigned | Required when an active relationship exists |
| Task editing | Not required |
| Task priority modification | Not required |
| Completion submission | Not required |
| Completion rejection | Not required |
| Task reopening | Not required |
| Query resolution | Not required |
| Query reopening | Not required |

Task completion shall impose a read-only condition without independently requiring relationship termination.

Relationship termination and task completion shall not automatically modify query statuses.

---

### 24. Historical Conversation Access Policy

Historical conversation access shall require all three conditions simultaneously.

#### Condition 1 — Original Participant

The authenticated employee shall be an original participant of the historical assignment relationship.

#### Condition 2 — Current Task Visibility

The authenticated employee shall currently have permission to view the associated task.

#### Condition 3 — Active Account

The authenticated employee shall have an active eligible account.

If any condition fails, historical conversation access shall be prohibited.

#### 24.1 Permitted Historical Operations

- View authorized initial query message.
- View authorized chronological replies.
- View applicable query status.
- View applicable permitted conversation metadata.

#### 24.2 Prohibited Historical Operations

- Reply.
- Resolve.
- Reopen.
- Edit initial query.
- Edit replies.
- Delete individual query.
- Delete individual replies.
- Replace participants.
- Reactivate the assignment relationship.

Historical read-only restrictions shall be permanent.

---

### 25. Current Assigner Responsibility Transfer

When unfinished task management responsibility transfers from an HOD to HOD (Head), existing private conversations shall not transfer their participant identities.

#### 25.1 Example Before Transfer

| Property | Value |
|---|---|
| Original Creator | HOD A |
| Current Assigner | HOD A |
| Assigned employee | Member B |
| Task status | In Progress |
| Current relationship | R1 |
| Query participants | HOD A and Member B |

#### 25.2 Example After Transfer

| Property | Value |
|---|---|
| Original Creator | HOD A |
| Current Assigner | HOD (Head) |
| Assigned employee | Member B |
| Task status | In Progress |
| Previous relationship | Historical R1 |
| New relationship | R2 |
| Historical query participants | HOD A and Member B |
| Future query participants | HOD (Head) and Member B |

#### 25.3 Required Behaviour

The software shall:

1. Preserve the Original Creator.
2. Transfer Current Assigner responsibility.
3. Preserve the assigned employee.
4. Preserve task status.
5. Preserve task requirements.
6. Terminate the previous assignment relationship.
7. Preserve previous private conversations.
8. Create a new relationship when the task remains assigned.
9. Prevent the new Current Assigner from inheriting unrelated historical conversations.
10. Permit future queries under the new relationship when task communication is eligible.

If the task is unassigned, no new employee-assignment relationship shall be created until an eligible employee is assigned.

---

### 26. Employee Deletion and Private Query Behaviour

Permanent employee deletion shall revoke the deleted employee's access to all private conversations.

The software shall preserve historical participant references internally according to approved data integrity requirements.

#### 26.1 Deletion With Task Transfer

The software shall:

- Terminate the previous assignment relationship.
- Preserve previous queries as historical.
- Create a new assignment relationship.
- Prevent the replacement employee from accessing previous private conversations.
- Reset transferred tasks to Assigned according to approved employee deletion rules.
- Permit new private queries only when the task reaches an eligible communication state.

#### 26.2 Deletion Without Task Transfer

The software shall:

- Terminate the previous assignment relationship.
- Preserve previous private conversations as historical.
- Preserve the task's applicable status.
- Preserve the unassigned condition.
- Prohibit all active query communication.
- Preserve authorized historical read-only access where applicable.

#### 26.3 Re-registration After Deletion

If a previously deleted employee registers again:

- A new employee identity shall be established.
- Previous private conversation access shall not be restored.
- Previous assignment relationship membership shall not be restored.
- Matching email addresses or employee names shall not grant historical access.

Authorization shall use immutable internal employee identities rather than email addresses or display names.

---

### 27. Query Behaviour After Task Completion

When a task becomes Completed:

1. Existing query messages shall remain preserved.
2. Existing replies shall remain preserved.
3. Open queries shall retain Open status.
4. Resolved queries shall retain Resolved status.
5. All associated conversations shall become read-only.
6. New query creation shall be prohibited.
7. Additional replies shall be prohibited.
8. Query resolution shall be prohibited.
9. Query reopening shall be prohibited.
10. Actionable awaiting-reply eligibility shall be removed.
11. Existing conversation access shall remain subject to participant authorization and task visibility.

Unresolved queries shall not prevent task completion.

The software shall not automatically resolve Open queries during task completion.

#### 27.1 Hidden Completed Tasks

If the Completed task becomes hidden under approved deleted-employee visibility restrictions:

- All associated private conversations shall become inaccessible through user-facing interfaces.
- Query content shall not appear in search results.
- Query statistics shall exclude the hidden task.
- Notification-linked previews shall not disclose the conversation.
- Protected frontend query caches shall be removed or invalidated.

---

### 28. Permanent Task Deletion and Query Records

Permanent task deletion shall remove associated:

- Query records.
- Query reply records.
- Query lifecycle metadata.
- Task-specific query counter.
- Applicable assignment relationship records according to approved deletion and retention rules.

The task deletion accountability record shall not preserve:

- Initial private query messages.
- Private query replies.
- Private conversation content.
- Unnecessary query lifecycle metadata.

Existing notifications shall follow the approved notification retention and destination availability rules.

Notification records shall not become an alternative mechanism for retrieving deleted private conversation content.

The software shall not provide independent query deletion, query restoration or conversation recovery functionality.

---

### 29. Awaiting-Reply Calculation

Awaiting-reply statistics shall be calculated automatically using the latest message author.

Awaiting Reply shall not be a manually assigned status.

#### 29.1 Eligibility Conditions

A query shall count as awaiting the current user's reply only when:

1. The query status is Open.
2. The query belongs to the current active assignment relationship.
3. The task permits private communication.
4. The task has an active assigned employee.
5. The current user is an original participant.
6. The current user has current task visibility.
7. The current user has an active eligible account.
8. The latest query message or reply was authored by the other participant.

All conditions shall be satisfied simultaneously.

#### 29.2 Calculation Matrix

| Latest message condition | Awaiting reply from |
|---|---|
| Initial query created by assigned employee | Current Assigner |
| Latest reply written by assigned employee | Current Assigner |
| Latest reply written by Current Assigner | Assigned employee |
| Multiple consecutive employee replies | Current Assigner |
| Multiple consecutive assigner replies | Assigned employee |
| Query Resolved | Nobody |
| Historical conversation | Nobody |
| Task Completed | Nobody |
| Task unassigned | Nobody |
| Task permanently deleted | Nobody |

#### 29.3 Calculation Formula

Awaiting My Reply Count = Number of distinct authorized eligible Open queries whose latest message author is the other participant.

Each query shall contribute a maximum of one to the count.

The number of unread notifications shall not determine the awaiting-reply count.

Viewing a query shall not remove it from the awaiting-reply count.

---

### 30. Awaiting-Reply Calculation Example

Consider the following conversations for an authorized participant.

| Query | Query status | Relationship | Latest author | Awaiting reply from |
|---|---|---|---|---|
| Query #1 | Open | Current | Assigned employee | Current Assigner |
| Query #2 | Open | Current | Current Assigner | Assigned employee |
| Query #3 | Resolved | Current | Assigned employee | Nobody |
| Query #4 | Open | Historical | Assigned employee | Nobody |
| Query #5 | Open | Current | Assigned employee | Current Assigner |

For the Current Assigner:

Awaiting My Reply = 2.

For the assigned employee:

Awaiting My Reply = 1.

Query #3 shall be excluded because it is Resolved.

Query #4 shall be excluded because its assignment relationship is historical.

---

### 31. Awaiting-Reply Behaviour During Query Mutations

| Operation | Awaiting-reply behaviour |
|---|---|
| Create query | Current Assigner becomes responsible for the next reply |
| Employee replies | Current Assigner becomes responsible for the next reply |
| Assigner replies | Assigned employee becomes responsible for the next reply |
| Resolve query | Query excluded from awaiting-reply calculation |
| Reopen query | Recalculate using existing latest message author |
| View query | No change |
| Mark notification read | No change |
| Task reassignment | Previous conversation excluded |
| Current Assigner transfer | Previous conversation excluded |
| Task completion | Conversation excluded |
| Employee deletion | Recalculate access and communication eligibility |
| Task deletion | Conversation removed |

Resolution and reopening shall not be treated as conversation messages.

Neither operation shall modify the latest message author or latest message timestamp.

Reopening shall restore awaiting-reply eligibility based on the actual latest message.

---

### 32. Dashboard Query Statistics

The Dashboard shall retrieve query statistics through authorized backend read services.

Applicable statistics shall include:

- Queries raised by the current employee.
- Queries received by the current employee.
- Open query statistics.
- Resolved query statistics.
- Queries awaiting the current employee's reply.

Open and Resolved statistics shall be calculated within the authorized Dashboard scope.

Historical and Completed-task conversations shall not contribute to actionable communication statistics.

If historical conversations are included in an authorized non-actionable total, their read-only condition shall remain distinguishable from active communication eligibility.

The Dashboard shall not disclose:

- Other employees' private query counts.
- Unauthorized query existence.
- Unauthorized query statuses.
- Unauthorized query authors.
- Unauthorized query messages.
- Unauthorized awaiting-reply statistics.

Admin shall not receive organization-wide private query statistics solely because of the Admin role.

Dashboard query statistics shall use the same authorization policies as individual query retrieval.

---

### 33. Query Notification Event Matrix

The following notification events are approved and mandatory when an eligible recipient exists.

| Event | Actor | Recipient | Channel |
|---|---|---|---|
| Query created | Assigned employee | Current Assigner | In-app |
| Query reply submitted | Assigned employee | Current Assigner | In-app |
| Query reply submitted | Current Assigner | Assigned employee | In-app |
| Query resolved | Assigned employee | Current Assigner | In-app |
| Query resolved | Current Assigner | Assigned employee | In-app |
| Query reopened | Assigned employee | Current Assigner | In-app |
| Query reopened | Current Assigner | Assigned employee | In-app |
| Query viewed | Either participant | Nobody | None |
| Query becomes historical | System | Nobody | None |
| Query becomes read-only | System | Nobody | None |

The software shall not send a notification to the participant who performed the query operation.

Resolution and reopening notifications shall be included in the complete notification matrix during LLD Correction 10.

---

### 34. Query Notification Content

Query notifications shall provide sufficient information for the authorized recipient to identify the event without unnecessarily exposing private conversation content.

#### 34.1 Recommended Notification Information

- Notification event type.
- Associated Task ID.
- Associated Query ID.
- Authorized actor display name.
- Event timestamp.
- Authorized destination reference.

#### 34.2 Recommended Notification Messages

**Query creation:**

"A new private query has been raised for Task TASK-000125, Query #1."

**Query reply:**

"A new reply has been added to Query #1 of Task TASK-000125."

**Query resolution:**

"Query #1 of Task TASK-000125 has been marked Resolved."

**Query reopening:**

"Query #1 of Task TASK-000125 has been reopened."

#### 34.3 Privacy Restrictions

The notification shall not contain unnecessary full query messages or reply content.

Notification retrieval and destination navigation shall revalidate current authorization.

If access to the task or conversation has been lost, the notification shall not disclose restricted task or query information.

The notification shall not grant access independently of current authorization.

---

### 35. Query Notification Transaction Boundaries

Query notification creation shall follow finalized LLD Correction 2.

#### 35.1 Before Business Transaction Commit

The following shall execute within the same PostgreSQL transaction where applicable:

- Query creation.
- Reply creation.
- Query resolution.
- Query reopening.
- Required notification persistence.
- Applicable idempotency persistence.

If required notification creation fails before commit, the complete query mutation shall roll back.

The software shall not report the query mutation as successfully committed.

#### 35.2 After Business Transaction Commit

If notification retrieval or presentation fails after commit:

- The successfully committed query mutation shall remain preserved.
- The notification record shall remain persisted.
- Notification retrieval shall follow the approved retry or polling mechanism.
- The query mutation shall not be executed again merely to recreate its notification.

#### 35.3 Notification Deduplication

Repeated requests shall not create duplicate notifications for the same successfully committed query operation.

Separate legitimate replies or lifecycle transitions shall generate their own applicable notification events.

---

### 36. Backend Component Responsibilities

| Component | Responsibility |
|---|---|
| QueryController | Receive private query requests |
| QueryReadService | Retrieve authorized query records |
| QueryWriteService | Execute query mutations |
| QueryAccessPolicy | Validate original participant access |
| QueryRelationshipPolicy | Validate current and historical relationships |
| QueryLifecyclePolicy | Enforce Open and Resolved transitions |
| QueryMutationPolicy | Validate communication eligibility |
| QueryNumberService | Generate atomic task-specific query numbers |
| QueryRepository | Retrieve and persist query records |
| QueryReplyRepository | Retrieve and persist reply records |
| QueryStatisticsService | Calculate authorized query statistics |
| AssignmentRelationshipService | Maintain assignment relationship conditions |
| HistoricalAccessPolicy | Enforce historical read-only access |
| TaskVisibilityPolicy | Validate current task visibility |
| NotificationService | Create required notifications |
| NotificationRecipientPolicy | Validate recipient eligibility |
| TransactionManager | Coordinate database transactions |
| IdempotencyService | Prevent duplicate mutation effects |
| GlobalExceptionFilter | Return safe error responses |

Component names represent logical implementation responsibilities.

Final naming and source file placement shall follow the approved repository architecture.

---

### 37. Required Backend Method Contracts

| Method | Responsibility |
|---|---|
| createQuery() | Create an authorized Open query |
| getTaskQueries() | Retrieve authorized task conversations |
| getQueryDetails() | Retrieve authorized query details |
| getQueryReplies() | Retrieve authorized chronological replies |
| replyToQuery() | Create a reply within an eligible Open query |
| resolveQuery() | Change an eligible Open query to Resolved |
| reopenQuery() | Change an eligible Resolved query to Open |
| validateQueryAccess() | Validate participant and task visibility |
| validateQueryMutation() | Validate active communication eligibility |
| validateQueryLifecycleTransition() | Validate permitted query state changes |
| generateQueryNumber() | Atomically increment task query counter |
| freezeRelationship() | Terminate the current relationship |
| getAwaitingReplyCount() | Calculate authorized awaiting-reply statistics |
| getQueryStatistics() | Retrieve authorized query statistics |

The methods resolveQuery() and reopenQuery() shall no longer be conditional or optional implementation requirements.

---

### 38. Query Access Policy

The QueryAccessPolicy shall centrally enforce private conversation access.

#### 38.1 Required Validation

1. Validate authenticated actor.
2. Validate active account eligibility.
3. Validate associated task existence.
4. Validate current task visibility.
5. Validate query existence within the associated task.
6. Validate query assignment relationship.
7. Validate original participant identity.
8. Determine current or historical relationship condition.
9. Determine applicable read-only restrictions.

#### 38.2 Access Outcomes

The policy shall determine whether the actor has:

- Authorized active conversation access.
- Authorized read-only conversation access.
- No conversation access.

These outcomes shall represent authorization decisions rather than stored query statuses.

Unauthorized actors shall not receive private conversation metadata through error responses.

---

### 39. Query Mutation Policy

Every query mutation shall satisfy the following conditions:

- Actor account is active.
- Actor has current task visibility.
- Actor belongs to the original participant pair.
- Assignment relationship is current.
- Assignment relationship has not terminated.
- Task has an assigned employee.
- Task status permits private communication.
- Query status permits the requested operation.
- Applicable concurrency validation succeeds.

#### 39.1 Creation-Specific Validation

Query creation shall additionally require that the actor is the currently assigned employee.

#### 39.2 Reply-Specific Validation

Reply creation shall additionally require Open query status.

#### 39.3 Resolution-Specific Validation

Resolution shall additionally require Open query status.

#### 39.4 Reopening-Specific Validation

Reopening shall additionally require Resolved query status.

#### 39.5 Historical Restriction

A terminated assignment relationship shall permanently prohibit query mutations.

Identical participant identities in a newer relationship shall not override this restriction.

---

### 40. Transaction Management

#### 40.1 Query Creation Transaction

The transaction shall include:

1. Account eligibility revalidation.
2. Task visibility revalidation.
3. Assigned employee validation.
4. Task communication eligibility validation.
5. Assignment relationship validation.
6. Atomic query counter increment.
7. Query record creation.
8. Initial message metadata persistence.
9. Required notification creation.
10. Applicable idempotency persistence.
11. Transaction commit.

#### 40.2 Query Reply Transaction

The transaction shall include:

1. Participant authorization revalidation.
2. Task and relationship validation.
3. Open query status validation.
4. Query version validation.
5. Reply record creation.
6. Latest message metadata update.
7. Query version increment.
8. Required notification creation.
9. Applicable idempotency persistence.
10. Transaction commit.

#### 40.3 Query Resolution Transaction

The transaction shall include:

1. Participant authorization revalidation.
2. Task and relationship validation.
3. Open query status validation.
4. Query version validation.
5. Query status modification.
6. Latest resolution metadata update.
7. Query version increment.
8. Required notification creation.
9. Applicable idempotency persistence.
10. Transaction commit.

#### 40.4 Query Reopening Transaction

The transaction shall include:

1. Participant authorization revalidation.
2. Task and relationship validation.
3. Resolved query status validation.
4. Query version validation.
5. Query status modification.
6. Latest reopening metadata update.
7. Query version increment.
8. Required notification creation.
9. Applicable idempotency persistence.
10. Transaction commit.

Participating services and repositories shall use explicit transaction context passing.

No required dependent operation shall commit independently.

---

### 41. Concurrency Management

The software shall use appropriate database transactions, integer record versioning, conditional updates and selective locking.

#### 41.1 Concurrent Query Creation

If multiple query creation requests occur simultaneously:

- Every successfully committed query shall receive a unique task-specific number.
- Duplicate query numbers shall not be created.
- Counter updates shall remain atomic.

#### 41.2 Concurrent Reply and Resolution

If a reply and resolution occur simultaneously:

- Operations shall be serialized or rejected according to current state and version validation.
- A reply shall not commit after resolution unless the query has subsequently been validly reopened.
- Existing committed replies shall remain preserved.

#### 41.3 Concurrent Resolution

If two resolution requests occur simultaneously:

- Only one valid Open-to-Resolved transition shall commit.
- The conflicting request shall be rejected or safely handled as an applicable idempotency replay.
- Duplicate resolution notifications shall not be created.

#### 41.4 Concurrent Reopening

If two reopening requests occur simultaneously:

- Only one valid Resolved-to-Open transition shall commit.
- The conflicting request shall be rejected or safely handled as an applicable idempotency replay.
- Duplicate reopening notifications shall not be created.

#### 41.5 Concurrent Task Reassignment

If a task is reassigned during a query mutation:

- The mutation shall revalidate the applicable assignment relationship.
- A mutation shall not commit against a relationship that has already terminated.
- Historical conversation restrictions shall apply immediately after the reassignment commits.

#### 41.6 Concurrent Task Completion

If task completion commits before a query mutation:

- The query mutation shall be rejected.
- Completed-task read-only restrictions shall apply.

If an eligible query mutation commits first, its committed message or lifecycle metadata shall remain preserved.

#### 41.7 Concurrent Employee Deletion

If an employee is deleted before a query mutation commits:

- Account eligibility and relationship conditions shall be revalidated.
- Unauthorized mutations shall be rejected.
- Deleted accounts shall not receive new notifications.

#### 41.8 Concurrent Task Deletion

If the task is permanently deleted:

- New query mutations shall be rejected.
- Orphan query records shall not be created.
- Associated private query data shall follow approved permanent deletion rules.

Exact database locking order and isolation details shall be finalized during Database Design.

---

### 42. Idempotency Requirements

Applicable query mutations shall use PostgreSQL-backed idempotency records.

The approved idempotency retention period shall remain 24 hours.

Repeated requests with the same valid idempotency key and equivalent request payload shall not create:

- Duplicate queries.
- Duplicate replies.
- Duplicate resolution transitions.
- Duplicate reopening transitions.
- Duplicate notifications.
- Duplicate query counter increments.

The same idempotency key used with a different payload shall be rejected.

Idempotency replay shall revalidate current authentication, account eligibility and authorization.

Previously successful query responses shall not expose protected data after the actor loses access.

Unknown transaction commit outcomes shall follow finalized LLD Correction 2.

---

### 43. Logical Database Entity Requirements

The subsequent Database Design shall support the following logical entities.

| Entity | Purpose |
|---|---|
| Task | Maintains task identity and query counter |
| Employee identity | Maintains immutable participant references |
| AssignmentRelationship | Preserves original participant context |
| Query | Maintains initial query and lifecycle state |
| QueryReply | Maintains chronological replies |
| Notification | Maintains approved recipient notifications |
| IdempotencyRecord | Prevents duplicate mutation effects |

The database shall support historical participant identity references without restoring deleted employee account access.

Exact physical table structures shall be finalized during Database Design.

---

### 44. Logical Query Data Structure

| Field | Logical purpose |
|---|---|
| id | Internal UUID v7 |
| taskId | Associated task identifier |
| relationshipId | Immutable assignment relationship reference |
| queryNumber | Task-specific sequential query number |
| createdById | Original assigned employee identity |
| message | Initial private query message |
| status | OPEN or RESOLVED |
| createdAt | Query creation timestamp |
| updatedAt | Latest query modification timestamp |
| lastMessageAuthorId | Latest conversation message author |
| lastMessageAt | Latest conversation message timestamp |
| lastResolvedById | Latest resolution actor |
| lastResolvedAt | Latest resolution timestamp |
| lastReopenedById | Latest reopening actor |
| lastReopenedAt | Latest reopening timestamp |
| version | Integer concurrency version |

#### 44.1 Initial Metadata

When a query is created:

- Status shall be Open.
- Latest message author shall be the query creator.
- Latest message timestamp shall equal the creation timestamp.
- Latest resolution actor and timestamp shall initially be absent.
- Latest reopening actor and timestamp shall initially be absent.
- Query version shall be initialized.

#### 44.2 Metadata Consistency

Latest resolution actor and timestamp shall be maintained together.

Latest reopening actor and timestamp shall be maintained together.

Resolution and reopening metadata shall reference valid original participant identities.

Latest message author shall correspond to the actual latest committed conversation message.

The exact database representation shall be finalized during Database Design.

---

### 45. Logical Query Reply Data Structure

| Field | Logical purpose |
|---|---|
| id | Internal UUID v7 |
| queryId | Associated query identifier |
| authorId | Original participant identity |
| message | Private reply content |
| createdAt | Reply creation timestamp |

Reply records shall remain immutable after successful creation.

The database and read service shall support deterministic chronological message ordering, including when multiple messages have identical timestamps.

The exact ordering mechanism shall be finalized during Database Design.

---

### 46. Database Integrity Requirements

The database and transactional application policies shall enforce:

1. Unique internal query identifiers.
2. Unique internal reply identifiers.
3. Unique Task ID and query number combinations.
4. Valid task references.
5. Valid assignment relationship references.
6. Query and relationship references belonging to the same task.
7. Valid original participant references.
8. Valid reply author references.
9. Valid Open and Resolved query statuses.
10. Atomic task-specific query numbering.
11. Consistent latest message metadata.
12. Consistent resolution metadata.
13. Consistent reopening metadata.
14. Integer query versioning.
15. Permanent historical relationship restrictions.
16. No orphan query records.
17. No orphan reply records.
18. Applicable notification event uniqueness.
19. Applicable idempotency uniqueness.
20. Approved task deletion behaviour.
21. Historical identity preservation following employee deletion.

Multiple Open queries shall be permitted within the same eligible assignment relationship.

The database shall not incorrectly impose a single Open query limit per task.

Exact foreign keys, unique constraints, check constraints, indexes and transactional enforcement mechanisms shall be finalized during Database Design.

---

### 47. Private Query Data Protection

Private query information shall not be disclosed to unrelated employees.

| Application area | Required protection |
|---|---|
| Task details | Authorized conversations only |
| Task Log | No unauthorized query information |
| Dashboard | Participant-specific query statistics |
| Recent Activities | Authorized private activity only |
| Notifications | Recipient-specific access and destination revalidation |
| Search | Authorized results only |
| Employee Management | No private query monitoring |
| Company analysis | No unauthorized query information |
| API responses | Record-level authorization |
| Technical logs | Private message content redacted |
| Error responses | No unauthorized existence disclosure |
| Idempotency responses | Current authorization revalidation |
| Frontend caches | Account-specific protected data |
| Outbox events | No unnecessary private message content |

Privacy requirements shall apply to query existence, query counts, participant identities, lifecycle metadata and message content.

Backend filtering shall occur before protected query information is returned to the frontend.

Frontend filtering shall not be used as the primary authorization mechanism.

---

### 48. Frontend Query Interface

Private query functionality shall remain within the existing task details interface.

The interface shall support:

- Authorized query list.
- Query number display.
- Query status display.
- Initial query message.
- Chronological replies.
- Authorized participant information.
- Message timestamps.
- Raise Query action.
- Reply input.
- Resolve Query action.
- Reopen Query action.
- Historical read-only presentation.
- Completed-task read-only presentation.
- Loading states.
- Empty states.
- Validation errors.
- Concurrent modification errors.
- Restricted access handling.

The interface shall not introduce a separate Query Management page.

Final visual presentation shall follow the approved UI/UX designs.

---

### 49. Frontend Action Availability

| Conversation condition | View | Reply | Resolve | Reopen |
|---|---|---|---|---|
| Current eligible Open query | Yes | Yes | Yes | No |
| Current eligible Resolved query | Yes | No | No | Yes |
| Historical Open query | Read-only | No | No | No |
| Historical Resolved query | Read-only | No | No | No |
| Completed-task Open query | Read-only | No | No | No |
| Completed-task Resolved query | Read-only | No | No | No |
| Unassigned-task historical query | Subject to access | No | No | No |
| Hidden Completed-task query | No | No | No | No |
| Unauthorized participant | No | No | No | No |
| Permanently deleted query through task deletion | No | No | No | No |

All action availability shall be derived from current backend-authorized information.

The backend shall independently validate every submitted operation.

---

### 50. Frontend Cache Invalidation

Successful query operations shall invalidate and refresh all applicable authorized frontend data.

| Operation | Required affected data |
|---|---|
| Create query | Query list, query details where applicable, task details, Dashboard query statistics, awaiting-reply statistics, notifications |
| Reply | Query details, query list, task details, Dashboard query statistics, awaiting-reply statistics, notifications |
| Resolve | Query details, query list, task details, Open/Resolved statistics, awaiting-reply statistics, Dashboard, notifications |
| Reopen | Query details, query list, task details, Open/Resolved statistics, awaiting-reply statistics, Dashboard, notifications |
| Task reassignment | Task details, query permissions, historical conversations, relationship data, Dashboard query statistics |
| Current Assigner transfer | Task details, query permissions, active relationship, historical conversations, Dashboard query statistics |
| Task completion | Query action availability, task details, actionable query statistics, awaiting-reply statistics |
| Employee deletion | Query access, participant eligibility, relationship conditions, protected query caches |
| Task deletion | Remove associated query caches and refresh applicable statistics |
| Role modification | Revalidate task visibility, participant access and affected protected caches |

The frontend shall not rely solely on a later browser focus refresh to update data affected by the current user's successful mutation.

Relevant active query caches shall be invalidated and refetched after successful mutations.

The complete application-wide invalidation matrix shall be finalized in LLD Correction 5.

---

### 51. Cross-Session Data Refresh

A successful mutation in one employee's browser session shall not be assumed to automatically invalidate another employee's browser cache.

The software shall use the approved polling and refetch mechanisms to synchronize relevant authorized data.

Query notifications shall follow the approved foreground notification polling architecture.

When an authorized recipient receives a relevant notification event, the frontend shall invalidate applicable conversation and Dashboard data.

When a user opens a conversation, the frontend shall retrieve or revalidate its current authorized state.

The software shall revalidate access following:

- Assignment relationship changes.
- Employee deletion.
- Role modification.
- Current Assigner transfer.
- Task completion.
- Task deletion.
- Session expiration.

Previously cached data shall not remain available after the software detects that authorization has been lost.

Exact cross-session invalidation triggers and refresh timing shall be consolidated in LLD Correction 5.

---

### 52. Domain Errors and API Behaviour

The following logical domain errors shall be supported.

| Domain error | Proposed HTTP status |
|---|---|
| QUERY_NOT_FOUND | 404 |
| QUERY_ACCESS_DENIED | 403 |
| HISTORICAL_QUERY_READ_ONLY | 409 |
| QUERY_ALREADY_RESOLVED | 409 |
| QUERY_ALREADY_OPEN | 409 |
| QUERY_REPLY_NOT_ALLOWED | 409 |
| QUERY_COMMUNICATION_UNAVAILABLE | 409 |
| QUERY_VERSION_CONFLICT | 409 |
| ASSIGNMENT_RELATIONSHIP_CHANGED | 409 |
| QUERY_MESSAGE_REQUIRED | 422 |
| QUERY_CREATION_NOT_ALLOWED | 403 |
| TASK_NOT_FOUND | 404 |

Exact error contracts shall be finalized during API Design.

Unauthorized users shall receive a generic unavailable or access-denied response without confirmation of private query existence.

Detailed query state errors shall be returned only after appropriate access validation.

#### 52.1 Recommended User-Facing Messages

**Resolved query reply attempted:**

"This query is resolved. Reopen it before adding a reply."

**Historical conversation mutation attempted:**

"This conversation is historical and is available in read-only mode."

**Completed-task query mutation attempted:**

"This task has been completed. Further private communication is unavailable."

**Concurrent modification:**

"This query has been updated. Refresh the conversation and try again."

**Relationship changed:**

"The task assignment has changed. This conversation is no longer active."

**Successful query creation:**

"Query submitted successfully."

**Successful reply:**

"Reply sent successfully."

**Successful resolution:**

"Query resolved successfully."

**Successful reopening:**

"Query reopened successfully."

Internal database errors and sensitive authorization information shall not be exposed.

---

### 53. Exceptional Scenario Handling

| Scenario | Required behaviour |
|---|---|
| Current Assigner attempts new query creation | Reject |
| Employee creates query during Assigned | Reject |
| Employee creates query during Under Review | Allow if authorized |
| Participant replies to Resolved query | Reject |
| Participant resolves already Resolved query | Reject new mutation |
| Participant reopens already Open query | Reject new mutation |
| Participant resolves historical query | Reject |
| Participant reopens historical query | Reject |
| Participant replies to historical query | Reject |
| Participant creates query for unassigned task | Reject |
| Participant modifies Completed-task conversation | Reject |
| Unrelated Admin requests query details | Deny access |
| Original participant loses task visibility | Deny access |
| Original participant regains task visibility | Historical read-only access where eligible |
| Same participant pair assigned again | Create new relationship; preserve old restrictions |
| Employee permanently deleted | Revoke account access |
| Deleted employee registers again | No previous conversation access |
| Current Assigner responsibility transferred | Do not inherit unrelated conversations |
| Query message is empty | Reject |
| Concurrent query creation | Generate unique sequential numbers |
| Concurrent reply and resolution | Maintain consistent committed state |
| Required notification persistence fails | Roll back mutation |
| Notification retrieval fails after commit | Preserve successful mutation |
| Duplicate request | Apply idempotency protection |
| Task permanently deleted | Remove associated query data |
| Query version is stale | Reject conflicting mutation |
| Actor loses authorization before commit | Reject mutation |

---

### 54. Acceptance Test Cases

#### 54.1 Query Creation

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-01 | Employee creates query during In Progress | Allowed |
| LLD-COR-004-TC-02 | Current Assigner creates new query | Rejected |
| LLD-COR-004-TC-03 | Employee creates query during Assigned | Rejected |
| LLD-COR-004-TC-04 | Employee creates query during Under Review | Allowed |
| LLD-COR-004-TC-05 | Employee creates query during Reopened | Allowed |
| LLD-COR-004-TC-06 | Employee creates query during Completed | Rejected |
| LLD-COR-004-TC-07 | Employee creates query for unassigned task | Rejected |
| LLD-COR-004-TC-08 | Employee submits empty query message | Rejected |
| LLD-COR-004-TC-09 | Employee creates multiple Open queries | Allowed |
| LLD-COR-004-TC-10 | Query successfully created | Initial status Open |

#### 54.2 Query Replies

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-11 | Assigned employee replies to Open query | Allowed |
| LLD-COR-004-TC-12 | Current Assigner replies to Open query | Allowed |
| LLD-COR-004-TC-13 | Participant replies to Resolved query | Rejected |
| LLD-COR-004-TC-14 | Participant submits multiple consecutive replies | Allowed |
| LLD-COR-004-TC-15 | Participant submits empty reply | Rejected |
| LLD-COR-004-TC-16 | Reply submitted during Under Review | Allowed |
| LLD-COR-004-TC-17 | Reply successfully created | Query number unchanged |
| LLD-COR-004-TC-18 | Reply successfully created | Latest message metadata updated |

#### 54.3 Query Resolution

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-19 | Employee resolves Open query | Allowed |
| LLD-COR-004-TC-20 | Current Assigner resolves Open query | Allowed |
| LLD-COR-004-TC-21 | Resolve already Resolved query | New mutation rejected |
| LLD-COR-004-TC-22 | Resolve query during Under Review | Allowed |
| LLD-COR-004-TC-23 | Resolve query | Task status unchanged |
| LLD-COR-004-TC-24 | Resolve query | Latest resolution metadata recorded |
| LLD-COR-004-TC-25 | Resolve query | Latest message metadata unchanged |
| LLD-COR-004-TC-26 | Resolve query | Counterpart notification created |
| LLD-COR-004-TC-27 | Resolve query | Awaiting-reply eligibility removed |

#### 54.4 Query Reopening

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-28 | Employee reopens Resolved query | Allowed |
| LLD-COR-004-TC-29 | Current Assigner reopens Resolved query | Allowed |
| LLD-COR-004-TC-30 | Reopen already Open query | New mutation rejected |
| LLD-COR-004-TC-31 | Reopen query during Under Review | Allowed |
| LLD-COR-004-TC-32 | Reopen query | Original Query ID preserved |
| LLD-COR-004-TC-33 | Reopen query | Previous messages preserved |
| LLD-COR-004-TC-34 | Reopen query | Latest reopening metadata recorded |
| LLD-COR-004-TC-35 | Reopen query | Latest resolution metadata preserved |
| LLD-COR-004-TC-36 | Reopen query | Latest message author unchanged |
| LLD-COR-004-TC-37 | Reopen query | Counterpart notification created |
| LLD-COR-004-TC-38 | Reopen query | Awaiting-reply eligibility recalculated |

#### 54.5 Authorization and Privacy

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-39 | Unrelated Admin views private query | Access denied |
| LLD-COR-004-TC-40 | Monitoring HOD views unrelated query | Access denied |
| LLD-COR-004-TC-41 | HOD (Head) views unrelated query | Access denied |
| LLD-COR-004-TC-42 | Original participant loses task visibility | Access denied |
| LLD-COR-004-TC-43 | Unauthorized user requests query metadata | No private information disclosed |
| LLD-COR-004-TC-44 | Unauthorized query appears in Dashboard | Test fails |
| LLD-COR-004-TC-45 | Unauthorized query appears in search | Test fails |
| LLD-COR-004-TC-46 | Participant attempts to edit initial query | Rejected |
| LLD-COR-004-TC-47 | Participant attempts to edit reply | Rejected |
| LLD-COR-004-TC-48 | Participant attempts individual query deletion | Rejected |

#### 54.6 Historical Relationship Behaviour

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-49 | Task ordinarily reassigned | Previous relationship terminated |
| LLD-COR-004-TC-50 | Previous participant retains task visibility | Historical read-only access |
| LLD-COR-004-TC-51 | Previous participant regains task visibility | Historical read-only access restored |
| LLD-COR-004-TC-52 | Same participant pair assigned again | Previous queries remain historical |
| LLD-COR-004-TC-53 | Reply to historical Open query | Rejected |
| LLD-COR-004-TC-54 | Resolve historical query | Rejected |
| LLD-COR-004-TC-55 | Reopen historical Resolved query | Rejected |
| LLD-COR-004-TC-56 | Current Assigner responsibility transferred | Previous conversations not inherited |
| LLD-COR-004-TC-57 | Employee deletion with task transfer | New relationship created |
| LLD-COR-004-TC-58 | Employee deletion without task transfer | Previous relationship terminated |
| LLD-COR-004-TC-59 | Deleted employee registers again | Previous conversations inaccessible |

#### 54.7 Task Completion and Deletion

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-60 | Accept completion with unresolved queries | Allowed |
| LLD-COR-004-TC-61 | Task completed with Open queries | Queries remain Open but read-only |
| LLD-COR-004-TC-62 | Reply to Completed-task query | Rejected |
| LLD-COR-004-TC-63 | Resolve Completed-task query | Rejected |
| LLD-COR-004-TC-64 | Reopen Completed-task query | Rejected |
| LLD-COR-004-TC-65 | Completed task becomes hidden | Associated query access removed |
| LLD-COR-004-TC-66 | Task permanently deleted | Associated queries and replies removed |
| LLD-COR-004-TC-67 | Task deletion accountability record created | No private conversation content |

#### 54.8 Query Statistics

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-68 | Initial query created | Awaiting Current Assigner reply |
| LLD-COR-004-TC-69 | Current Assigner replies | Awaiting assigned employee reply |
| LLD-COR-004-TC-70 | Assigned employee replies again | Awaiting Current Assigner reply |
| LLD-COR-004-TC-71 | Multiple consecutive replies | Query counted only once |
| LLD-COR-004-TC-72 | Query resolved | Excluded from awaiting-reply count |
| LLD-COR-004-TC-73 | Query reopened | Count recalculated using latest message |
| LLD-COR-004-TC-74 | Query becomes historical | Excluded from actionable statistics |
| LLD-COR-004-TC-75 | Task completed | Excluded from awaiting-reply statistics |
| LLD-COR-004-TC-76 | User views query | Awaiting-reply count unchanged |
| LLD-COR-004-TC-77 | User marks notification read | Awaiting-reply count unchanged |

#### 54.9 Notification and Transaction Consistency

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-78 | Query created | Current Assigner notified |
| LLD-COR-004-TC-79 | Employee replies | Current Assigner notified |
| LLD-COR-004-TC-80 | Assigner replies | Assigned employee notified |
| LLD-COR-004-TC-81 | Employee resolves query | Current Assigner notified |
| LLD-COR-004-TC-82 | Assigner resolves query | Assigned employee notified |
| LLD-COR-004-TC-83 | Employee reopens query | Current Assigner notified |
| LLD-COR-004-TC-84 | Assigner reopens query | Assigned employee notified |
| LLD-COR-004-TC-85 | Query viewed | No notification |
| LLD-COR-004-TC-86 | Required notification persistence fails | Query mutation rolled back |
| LLD-COR-004-TC-87 | Notification retrieval fails after commit | Query mutation preserved |
| LLD-COR-004-TC-88 | Duplicate query request | No duplicate query or notification |
| LLD-COR-004-TC-89 | Notification destination becomes inaccessible | Restricted content not disclosed |

#### 54.10 Concurrency and Data Integrity

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-90 | Concurrent query creation | Unique sequential numbers |
| LLD-COR-004-TC-91 | Query creation transaction fails | Counter increment rolled back |
| LLD-COR-004-TC-92 | Task reassigned | Query counter preserved |
| LLD-COR-004-TC-93 | Concurrent reply and resolution | Consistent committed state |
| LLD-COR-004-TC-94 | Concurrent resolution requests | One valid transition |
| LLD-COR-004-TC-95 | Concurrent reopening requests | One valid transition |
| LLD-COR-004-TC-96 | Relationship terminates before mutation commits | Mutation rejected |
| LLD-COR-004-TC-97 | Task completes before mutation commits | Mutation rejected |
| LLD-COR-004-TC-98 | Employee deleted before mutation commits | Authorization revalidated |
| LLD-COR-004-TC-99 | Task deleted during query mutation | No orphan query records |
| LLD-COR-004-TC-100 | Query version is stale | Conflict rejected |
| LLD-COR-004-TC-101 | Idempotency replay after access loss | Protected response not returned |

#### 54.11 Frontend Cache Behaviour

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-004-TC-102 | Query successfully created | Query list and statistics refreshed |
| LLD-COR-004-TC-103 | Reply successfully committed | Awaiting-reply statistics refreshed |
| LLD-COR-004-TC-104 | Query resolved | Reply action removed |
| LLD-COR-004-TC-105 | Query reopened | Reply action restored where eligible |
| LLD-COR-004-TC-106 | Assignment relationship terminated | Mutation actions removed |
| LLD-COR-004-TC-107 | Task visibility lost | Protected query data removed |
| LLD-COR-004-TC-108 | Task permanently deleted | Associated query caches removed |
| LLD-COR-004-TC-109 | Relevant counterpart notification received | Applicable authorized query data refreshed |
| LLD-COR-004-TC-110 | Account session changes | Previous account's private query cache inaccessible |

All applicable acceptance tests shall be incorporated into the approved automated testing strategy.

---

### 55. Testing Strategy

#### 55.1 Unit Testing — Jest

Unit tests shall cover:

- QueryAccessPolicy.
- QueryRelationshipPolicy.
- QueryLifecyclePolicy.
- QueryMutationPolicy.
- HistoricalAccessPolicy.
- Query numbering rules.
- Participant authorization.
- Awaiting-reply calculation.
- Resolution metadata handling.
- Reopening metadata handling.
- Notification recipient selection.
- Domain error generation.

#### 55.2 Integration Testing — Testcontainers and Supertest

Integration tests shall use PostgreSQL to validate:

- Atomic query counter increments.
- Query number uniqueness.
- Query creation transactions.
- Reply creation transactions.
- Resolution transactions.
- Reopening transactions.
- Notification persistence rollback.
- Concurrent query mutations.
- Assignment relationship termination.
- Historical participant references.
- Task deletion behaviour.
- Idempotency protection.
- Record-level authorization.
- Authorized Dashboard statistics.

#### 55.3 Frontend Testing — Vitest

Frontend tests shall validate:

- Query creation action availability.
- Open query reply functionality.
- Resolved query reply restrictions.
- Resolution action availability.
- Reopening action availability.
- Historical read-only presentation.
- Completed-task read-only presentation.
- Error handling.
- Query cache invalidation.
- Awaiting-reply statistics refresh.
- Removal of inaccessible protected information.

#### 55.4 End-to-End Testing — Playwright

End-to-end tests shall cover:

1. Assigned employee deliberately opens task.
2. Task becomes In Progress.
3. Employee creates private query.
4. Current Assigner receives notification.
5. Current Assigner replies.
6. Employee receives notification.
7. Employee resolves query.
8. Current Assigner receives resolution notification.
9. Reply functionality becomes unavailable.
10. Current Assigner reopens query.
11. Employee receives reopening notification.
12. Reply functionality becomes available.
13. Awaiting-reply statistics are recalculated.
14. Employee submits completion.
15. Private communication remains available during Under Review.
16. Current Assigner accepts completion.
17. Existing queries become read-only.
18. Unrelated employees cannot access the conversations.

Separate end-to-end scenarios shall validate:

- Reassignment.
- Repeated reassignment.
- Employee deletion.
- Current Assigner responsibility transfer.
- Historical read-only access.
- Hidden Completed-task restrictions.
- Permanent task deletion.

#### 55.5 Performance Testing — k6

Performance testing shall include:

- Concurrent query creation.
- Concurrent reply submission.
- Query detail retrieval.
- Authorized query list retrieval.
- Dashboard query statistics.
- Awaiting-reply calculations.
- Notification polling.
- Concurrent resolution and reopening requests.

Performance testing shall follow the approved Non-Functional Requirements and shall not bypass privacy or transactional consistency.

---

### 56. Required Document Synchronization

| Document or specification | Required modification |
|---|---|
| LLD §16.3 | Make resolution and reopening mandatory |
| LLD §16.4–§16.11 | Define query lifecycle, participant authorization and historical restrictions |
| Functional Requirements | Confirm Open and Resolved query behaviour |
| Private Query Workflow | Include complete creation, reply, resolution and reopening workflows |
| Business Correction 13 | Preserve permanent historical conversation restrictions |
| Business Correction 15 | Map approved query management operations |
| Task Lifecycle Policy | Explicitly permit independent Under Review communication |
| Employee Deletion Workflow | Define historical query preservation |
| Current Assigner Transfer Workflow | Prevent inheritance of previous conversations |
| Dashboard Specification | Define latest-message-based awaiting-reply calculation |
| Notification Workflow | Include resolution and reopening notifications |
| Frontend Action Matrix | Define authorized query actions |
| Frontend Cache Invalidation Matrix | Include all query mutations |
| Database Design | Define query and relationship structures |
| API Design | Define query operation contracts |
| Security Architecture | Enforce private conversation authorization |
| Acceptance Test Specifications | Include finalized query acceptance tests |
| Codex Implementation Instructions | Enforce mandatory query lifecycle operations |

Conflicting or conditional descriptions shall be superseded by this correction.

---

### 57. Implementation Rules for Codex

Codex shall:

1. Implement exactly two query statuses: Open and Resolved.
2. Treat Historical and Read-Only as access conditions.
3. Treat Awaiting Reply as a calculated condition.
4. Permit new query creation only by the currently assigned employee.
5. Permit replies only from authorized original participants.
6. Permit replies only to eligible Open queries.
7. Permit either authorized participant to resolve an Open query.
8. Permit either authorized participant to reopen a Resolved query.
9. Prohibit replies to Resolved queries.
10. Preserve existing messages during resolution.
11. Preserve existing messages during reopening.
12. Preserve the original Query ID during reopening.
13. Preserve the latest resolution actor and timestamp.
14. Preserve the latest reopening actor and timestamp.
15. Avoid introducing complete query status transition history.
16. Notify the counterpart when a query is created.
17. Notify the counterpart when a reply is submitted.
18. Notify the counterpart when a query is resolved.
19. Notify the counterpart when a query is reopened.
20. Avoid notifications for query viewing.
21. Avoid notifications solely for historical or read-only conditions.
22. Permit eligible private communication during In Progress.
23. Permit eligible private communication during Under Review.
24. Permit eligible private communication during Reopened.
25. Prohibit private communication during Assigned.
26. Prohibit private communication during Completed.
27. Prohibit private communication for unassigned tasks.
28. Prevent query operations from changing task status.
29. Prevent query operations from modifying completion submissions.
30. Permit completion verification despite unresolved queries.
31. Associate every query with an immutable assignment relationship.
32. Preserve original participant identities.
33. Terminate previous relationships when applicable assignment changes occur.
34. Never reactivate a terminated assignment relationship.
35. Prevent repeated reassignment from reactivating historical conversations.
36. Enforce original participant identity for historical access.
37. Enforce current task visibility for historical access.
38. Enforce active account eligibility for historical access.
39. Permanently prohibit historical conversation mutations.
40. Prevent Admin from overriding private query authorization.
41. Prevent monitoring permissions from granting private conversation access.
42. Prevent new Current Assigners from inheriting unrelated historical conversations.
43. Preserve historical identity references following employee deletion.
44. Prevent re-registered employees from accessing previous deleted identities' conversations.
45. Preserve task-specific query numbering.
46. Generate query numbers atomically.
47. Enforce unique Task ID and query number combinations.
48. Permit multiple Open queries.
49. Prevent replies from incrementing query numbers.
50. Calculate awaiting-reply statistics using latest message author.
51. Exclude Resolved queries from awaiting-reply statistics.
52. Exclude historical conversations from actionable statistics.
53. Exclude Completed-task conversations from actionable statistics.
54. Preserve latest message metadata during resolution and reopening.
55. Create required notifications transactionally.
56. Apply finalized notification failure boundaries.
57. Enforce applicable integer version concurrency validation.
58. Use explicit transaction context passing.
59. Prevent duplicate mutations through idempotency.
60. Revalidate authorization during idempotency replay.
61. Prevent unauthorized private query metadata disclosure.
62. Protect private message content in technical logs.
63. Refresh affected frontend query caches.
64. Refresh applicable Dashboard query statistics.
65. Refresh awaiting-reply statistics after successful mutations.
66. Remove inaccessible protected query data.
67. Prevent individual query editing.
68. Prevent individual reply editing.
69. Prevent independent query or reply deletion.
70. Remove associated private query records during approved permanent task deletion.
71. Prevent private message content from entering task deletion accountability records.
72. Implement applicable automated acceptance tests.
73. Avoid introducing a separate Query Management page.
74. Avoid introducing additional query statuses.
75. Avoid introducing attachments or group conversations.
76. Avoid introducing query-specific email, browser push, SMS or WhatsApp notifications.
77. Follow approved UI/UX designs.
78. Follow the approved repository architecture.

---

### 58. Pending Technical Specifications

The following implementation details shall be finalized during subsequent technical design stages.

#### 58.1 Database Design

- Physical query table structure.
- Physical reply table structure.
- Assignment relationship table structure.
- Historical employee identity references.
- Query status enum.
- Task-specific query counter implementation.
- Query and relationship consistency constraints.
- Query version implementation.
- Latest message metadata consistency.
- Resolution metadata constraints.
- Reopening metadata constraints.
- Deterministic message ordering.
- Database indexes.
- Foreign key deletion behaviour.
- Transaction locking order.
- Isolation strategy.
- Notification event uniqueness.

#### 58.2 API Design

- Query creation endpoint.
- Task query retrieval endpoint.
- Query details endpoint.
- Query reply endpoint.
- Query resolution endpoint.
- Query reopening endpoint.
- Authorized query statistics endpoint or Dashboard contract.
- Request validation schemas.
- Message length limits.
- Pagination contracts.
- Query version contracts.
- Idempotency header requirements.
- Domain error response structures.

#### 58.3 Frontend Architecture

- Exact TanStack Query key organization.
- Complete mutation invalidation matrix.
- Notification-driven cache invalidation.
- Cross-session data refresh behaviour.
- Historical conversation presentation.
- Restricted cache removal.
- Query action availability contracts.

#### 58.4 Security Architecture

- Record-level query authorization implementation.
- Historical identity protection.
- Private message validation and safe rendering.
- Sensitive logging redaction.
- Notification content protection.
- Transactional authorization revalidation.
- Query operation rate limits.

These pending technical specifications shall not independently change the approved query lifecycle, participant permissions, notification requirements or historical privacy rules.

---

### 59. Finalization Statement

The software shall implement complete private query management using Open and Resolved query statuses.

The currently assigned employee shall be permitted to create new private queries during eligible task states.

Both authorized original participants shall be permitted to reply to eligible Open queries, resolve eligible Open queries and reopen eligible Resolved queries.

Replies to Resolved queries shall remain prohibited until valid reopening.

Private communication shall remain available during In Progress, Under Review and Reopened task statuses, subject to current assignment relationship and participant authorization.

Query operations shall not modify task status or completion submission state.

Unresolved private queries shall not prevent completion verification.

Every private conversation shall remain associated with its original immutable assignment relationship.

Historical conversations shall remain permanently read-only, even when identical participant identities are paired again through a new assignment relationship.

Historical access shall require original participant identity, current task visibility and an active eligible account.

Admin shall not receive a private query authorization override.

Completed-task conversations shall become read-only without automatically modifying their stored query statuses.

The software shall preserve the latest resolution actor and timestamp and the latest reopening actor and timestamp.

The software shall notify the authorized counterpart when a query is created, replied to, resolved or reopened.

Awaiting-reply statistics shall be automatically calculated using the latest message author and current communication eligibility.

All query mutations shall enforce approved authorization, transactional consistency, concurrency validation, notification persistence, idempotency and data privacy requirements.

This correction supersedes incomplete and conditional private query management descriptions in the original Low-Level Design.

LLD Correction 4 is approved and finalized.

**End of Correction Document**



## 17. Module 10 — Dashboard


### 17.1 Purpose

Provide authorized operational statistics and action-required information.

### 17.2 Internal Components

Component

Responsibility

DashboardController

Dashboard endpoints

DashboardReadService

Dashboard coordination

TaskStatisticsService

Task statistics

WorkloadReadService

Employee workload

CompanyAnalyticsService

Company-wise analysis

TaskTrendService

Generation and completion trends

TaskAgeService

Unfinished task age

ActionRequiredService

Action-required information

RecentActivityReadService

Approved recent activities

DashboardRepository

Authorized aggregation

### 17.3 Method Responsibilities

getDashboardOverview()

getTaskStatusDistribution()

getPriorityDistribution()

getEmployeeWorkload()

getCompanyAnalysis()

getTaskAgeDistribution()

getTaskTrends()

getMyWork()

getManagedByMe()

getActionRequired()

getRecentTasks()

getRecentActivities()

getRegistrationStatistics()

### 17.4 Aggregation Rules

Dashboard calculations shall apply authorization before aggregation.

The implementation shall not retrieve unrestricted records and remove unauthorized information afterward.

Applicable filters shall be incorporated into authorized database queries.

### 17.5 Task Statistics

The Dashboard shall support approved statistics for:

Total tasks.

Assigned tasks.

In Progress tasks.

Under Review tasks.

Reopened tasks.

Completed tasks.

Unfinished tasks.

Normal priority.

Urgent priority.

Unassigned tasks.

Unassigned tasks shall remain included within their actual task status.

They shall not be counted twice in total task statistics.

### 17.6 Ownership Statistics

Managed by Me shall use the Current Assigner relationship.

My Work shall use the assigned employee relationship.

The Original Creator shall not replace the Current Assigner for operational ownership calculations.

### 17.7 Company Analysis

Company-wise analysis shall use normalized company information.

Company statistics shall include only authorized task records.

### 17.8 Task Age

Task age shall be calculated using the original generation timestamp.

Task age shall not represent an overdue condition or deadline violation.

### 17.9 Hidden Record Restrictions

Completed tasks personally assigned to permanently deleted employees shall be excluded from all user-facing Dashboard statistics.

Restricted HOD information shall not appear through ordinary Dashboard workload calculations.

### 17.10 Critical Tests

Role-specific Dashboard counts.

Task Log and Dashboard consistency.

Workload calculation consistency.

Unassigned task counting.

Company normalization.

Hidden completed task exclusion.

Private query count confidentiality.

Filter authorization.

Drill-down authorization.


## 18. Module 11 — Notifications


### 18.1 Purpose

Manage approved operation-specific in-app notifications.

### 18.2 Internal Components

Component

Responsibility

NotificationController

Notification endpoints

NotificationReadService

Notification retrieval

NotificationWriteService

Read and deletion operations

NotificationFactory

Operation-specific notification creation

NotificationRecipientPolicy

Recipient validation

NotificationRepository

Notification persistence

NotificationDestinationService

Linked record authorization

### 18.3 Method Responsibilities

createNotification()

listNotifications()

pollNotifications()

getUnreadCount()

markAsRead()

markAllAsRead()

deleteNotification()

clearNotifications()

validateNotificationDestination()

Applicable notification operations shall remain subject to the approved functional requirements.


<a id="cor-010"></a>

## LLD CORRECTION 10 — COMPLETE NOTIFICATION EVENTS AND RECIPIENTS MATRIX

**Correction ID:** LLD-COR-010  
**Status:** Approved and Finalized  
**Priority:** Medium  
**Category:** Notification Management, Event Management, Recipient Authorization, Account Security, Email Delivery and Transactional Consistency.

---

### 1. Purpose

This correction establishes the complete implementation requirements governing notification generation, notification recipients, delivery channels, notification categories, bulk notification consolidation, notification privacy, destination authorization, notification management, email delivery and transactional consistency.

This correction shall establish a single authoritative notification specification across:

- Task Generation.
- Task Modification.
- Task Reassignment.
- Task Deletion.
- Unassigned Task Recovery.
- Current Assigner Transfer.
- Completion Submission.
- Completion Verification.
- Private Query Management.
- Employee Registration.
- Registration Reapplication.
- Employee Management.
- Employee Role Modification.
- Employee Deletion.
- Profile Management.
- Account Security.
- Authentication.
- Email Verification.
- Password Recovery.
- Notification Management.
- Frontend Cache Management.
- Cross-Session Synchronization.
- Background Worker Processing.
- Transaction Management.
- Concurrency Management.
- Idempotency.

This correction shall supersede incomplete or conflicting notification requirements in the original Low-Level Design.

---

### 2. Approved Implementation Decisions

| Decision | Finalized requirement |
|---|---|
| Primary notification channel | In-app |
| External communication channel | Email |
| Email provider | Resend |
| OTP delivery | Email |
| Notification categories | Six approved categories |
| Bulk notification strategy | Consolidated by recipient and event type |
| Ordinary task operations | Individual notifications |
| Employee deletion without transfer | Notify current assigners |
| Registration rejection email | Decision only |
| Registration rejection reason | Authenticated registration interface |
| Password change alert | In-app and email |
| Password reset alert | In-app and email |
| Own Full Name modification | No notification |
| Manager-initiated name modification | Notify affected employee |
| Manager-initiated email change | Notify affected employee and send verification email |
| Successful email modification | In-app and security emails to previous and new addresses |
| Private query content | Safe summary only |
| Notification bell preview | Latest five notifications |
| Individual notification deletion confirmation | Not required |
| Clear All confirmation | Required |
| Notification retention | Until manually deleted, subject to account deletion and applicable data protection rules |
| Notification ordering | Newest first |
| Notification polling | Three seconds in foreground |
| Business revision synchronization | Five seconds in foreground |
| Required notification persistence | Same business transaction |
| External email delivery | Asynchronous outbox processing |
| Idempotency retention | 24 hours |
| Additional requirements | None |

---

### 3. Fundamental Notification Principles

The software shall enforce the following principles:

1. Notifications shall be generated only for approved notification events.
2. Notification recipients shall be determined by authoritative backend policies.
3. Notifications shall not independently grant business record access.
4. In-app notifications shall belong to individual recipients.
5. Notification read-state and deletion shall remain personal.
6. Required notifications shall be persisted within the applicable business transaction.
7. Required email outbox events shall be persisted within the applicable business transaction.
8. External email provider calls shall remain outside business transactions.
9. Failed business operations shall not generate successful business notifications.
10. Idempotent replay shall not generate duplicate notifications.
11. Legitimate subsequent business operations may generate independent notifications.
12. Private query notifications shall preserve relationship-based privacy.
13. Permanently deleted accounts shall not receive ordinary notifications.
14. Pending and Rejected applicants shall not receive employee Notifications page access.
15. Employee deletion and role modification bulk effects shall use consolidated notifications.
16. Ordinary individual task operations shall generate individual notifications.
17. Notification retrieval shall revalidate applicable protected information.
18. Notification destinations shall require current backend authorization.
19. Notification polling shall retrieve existing records rather than create notifications.
20. Notification management operations shall not modify linked business records.
21. Notification delivery shall not override role permissions.
22. No additional notification functionality shall be introduced outside the approved scope.

---

### 4. Notification Delivery Channels

| Channel | Supported | Purpose |
|---|---|---|
| In-app | Yes | Employee business and security events |
| Email | Yes | Registration decisions and account security |
| Email OTP | Yes | Verification and recovery |
| Browser push | No | Outside approved scope |
| Mobile push | No | Outside approved scope |
| SMS | No | Outside approved scope |
| WhatsApp | No | Outside approved scope |
| Telegram | No | Outside approved scope |
| Scheduled reminders | No | Outside approved scope |

In-app notifications shall remain the primary operational communication mechanism.

Email shall not be generated for every task-related event.

---

### 5. Notification Categories

The software shall support exactly six notification categories.

| Category | Logical identifier | Purpose |
|---|---|---|
| Task Management | TASK_MANAGEMENT | Assignment, modification, reassignment, deletion, recovery and management responsibility transfer |
| Completion Verification | COMPLETION_VERIFICATION | Submission, acceptance, rejection and resubmission |
| Private Queries | PRIVATE_QUERIES | Query creation, replies, resolution and reopening |
| Registration | REGISTRATION | New registration and reapplication |
| Employee Management | EMPLOYEE_MANAGEMENT | Role changes, manager-initiated profile changes and employee deletion effects |
| Account Security | ACCOUNT_SECURITY | Password changes, password resets and email security events |

The categories shall be available through the existing notification filtering functionality.

Categories shall not establish independent authorization permissions.

OTP communications shall belong logically to account security but shall not appear as ordinary in-app notification records containing OTP values.

---

### 6. Complete Notification Event Registry

The following event registry shall establish the authoritative logical notification event inventory.

#### 6.1 Task Management Events

| Event ID | Logical event | Recipient | Channel |
|---|---|---|---|
| N-001 | TASK_ASSIGNED | Assigned employee | In-app |
| N-002 | TASK_MODIFIED | Current assigned employee | In-app |
| N-003 | TASK_REASSIGNED_FROM | Previous assigned employee | In-app |
| N-004 | TASK_REASSIGNED_TO | Replacement employee | In-app |
| N-005 | TASK_DELETED | Current assigned employee | In-app |
| N-006 | TASK_RECOVERED | Newly assigned employee | In-app |
| N-007 | ASSIGNER_RESPONSIBILITIES_TRANSFERRED | HOD (Head) | In-app |

#### 6.2 Completion Verification Events

| Event ID | Logical event | Recipient | Channel |
|---|---|---|---|
| N-008 | COMPLETION_SUBMITTED | Current Assigner | In-app |
| N-009 | COMPLETION_ACCEPTED | Current assigned employee | In-app |
| N-010 | COMPLETION_REJECTED | Current assigned employee | In-app |
| N-011 | COMPLETION_RESUBMITTED | Current Assigner | In-app |

#### 6.3 Private Query Events

| Event ID | Logical event | Recipient | Channel |
|---|---|---|---|
| N-012 | QUERY_CREATED | Current relationship assigner | In-app |
| N-013 | QUERY_ASSIGNER_REPLIED | Current relationship employee | In-app |
| N-014 | QUERY_EMPLOYEE_REPLIED | Current relationship assigner | In-app |
| N-015 | QUERY_RESOLVED | Other authorized participant | In-app |
| N-016 | QUERY_REOPENED | Other authorized participant | In-app |

#### 6.4 Registration Events

| Event ID | Logical event | Recipient | Channel |
|---|---|---|---|
| N-017 | REGISTRATION_SUBMITTED | Admin and Head | In-app |
| N-018 | REGISTRATION_REAPPLICATION_SUBMITTED | Admin and Head | In-app |
| N-019 | REGISTRATION_APPROVED | Applicant | Email |
| N-020 | REGISTRATION_REJECTED | Applicant | Email |
| N-021 | REGISTRATION_EMAIL_VERIFICATION | Applicant email address | Email OTP |

#### 6.5 Employee Management Events

| Event ID | Logical event | Recipient | Channel |
|---|---|---|---|
| N-022 | EMPLOYEE_ROLE_MODIFIED | Affected employee | In-app |
| N-023 | EMPLOYEE_NAME_MODIFIED | Affected employee | In-app |
| N-024 | EMPLOYEE_EMAIL_CHANGE_INITIATED | Affected employee and proposed email address | In-app and Email OTP |
| N-025 | EMPLOYEE_EMAIL_MODIFIED | Affected employee | In-app |
| N-026 | EMPLOYEE_DELETION_TASKS_TRANSFERRED | Replacement employees | In-app |
| N-027 | EMPLOYEE_DELETION_TASKS_UNASSIGNED | Applicable Current Assigners | In-app |

#### 6.6 Account Security Events

| Event ID | Logical event | Recipient | Channel |
|---|---|---|---|
| N-028 | PASSWORD_CHANGED | Account owner | In-app and Email |
| N-029 | PASSWORD_RESET | Account owner | In-app and Email |
| N-030 | PASSWORD_RECOVERY_REQUESTED | Account email address | Email OTP |
| N-031 | OWN_EMAIL_CHANGE_INITIATED | Proposed email address | Email OTP |
| N-032 | EMAIL_CHANGED_PREVIOUS_ADDRESS | Previous verified email address | Email |
| N-033 | EMAIL_CHANGED_NEW_ADDRESS | New verified email address | Email |

#### 6.7 Explicit Non-Notification Events

| Event ID | Logical event | Notification |
|---|---|---|
| N-034 | OWN_NAME_MODIFIED | None |
| N-035 | ORDINARY_LOGIN | None |
| N-036 | ORDINARY_LOGOUT | None |

The registry contains 33 notification-generating logical events and three explicitly identified non-notification events.

The event identifiers represent logical implementation conventions. Exact database enum values and API representations shall be finalized during Database Design and API Design.

---

### 7. Event Classification Rules

Every notification-generating event shall belong to its applicable approved category.

| Event range | Category |
|---|---|
| N-001 through N-007 | Task Management |
| N-008 through N-011 | Completion Verification |
| N-012 through N-016 | Private Queries |
| N-017 through N-020 | Registration |
| N-021 | Account Security communication |
| N-022 through N-027 | Employee Management |
| N-028 through N-033 | Account Security |

The in-app component of a manager-initiated email change shall belong to Employee Management.

Its verification email shall be treated as an account security communication.

External email-only events shall not create additional in-app notification records unless explicitly required.

---

### 8. Notification Recipient Eligibility

Before persisting a notification, the backend shall determine recipient eligibility.

| Account condition | In-app notifications | Applicable email communications |
|---|---|---|
| Active Admin | Yes | Yes |
| Active Head | Yes | Yes |
| Active HOD | Yes | Yes |
| Active Member | Yes | Yes |
| Pending applicant | No | Registration and security |
| Rejected applicant | No | Registration and security |
| Permanently deleted employee | No | No ordinary communications |
| Logged-out active employee | Yes | Yes |
| Active employee with expired session | Yes | Yes |

An employee shall not need an active browser session to receive a persisted notification.

Recipient eligibility shall be determined independently of frontend presence.

---

### 9. Notification Recipient Resolution

The NotificationRecipientPolicy shall determine recipients using authoritative information, including:

- Current employee account eligibility.
- Current effective role.
- Current Assigner identity.
- Current assigned employee identity.
- Previous assigned employee identity where applicable.
- Immutable assignment relationship identity.
- Private query participant identity.
- Registration reviewer authority.
- Affected employee identity.
- Verified account email.
- Approved proposed email address.
- Previous verified email address.
- New verified email address.
- Applicable business operation identity.

The backend shall not accept arbitrary notification recipients supplied by the frontend.

Recipient resolution shall be performed within the applicable transaction and shall be consistent with the committed business outcome.

---

### 10. Notification Recipient Deduplication

A recipient appearing multiple times during event resolution shall receive only one applicable notification for the same business event and event type.

For example:

- Multiple affected tasks belonging to the same Current Assigner shall produce one consolidated unassignment notification.
- Multiple task responsibilities transferred to Head shall produce one consolidated responsibility-transfer notification.
- Multiple transferred tasks assigned to the same replacement employee shall produce one consolidated assignment notification.

Different legitimate event types may produce separate notifications for the same recipient.

Recipient deduplication shall not suppress independent business events.

---

### 11. Task Generation Notification

**Event:** N-001 — TASK_ASSIGNED.

**Trigger:** Successful task generation.

**Recipient:** Newly assigned employee.

**Channel:** In-app.

**Category:** Task Management.

**Destination:** Authorized Task Details.

The required notification shall be persisted inside the task generation transaction before commit and become available to authorized readers only after successful commit.

Illustrative notification:

**New Task Assigned**

TASK-000125 has been assigned to you.

The notification may display the authorized Current Assigner name and task title.

Task generation notification requirements shall preserve LLD Correction 8.

---

### 12. Task Generation Notification Workflow

1. Authorized assigner submits Generate Task.
2. Backend validates task fields.
3. Backend validates assignment eligibility.
4. Backend begins the applicable business transaction.
5. Backend creates the task.
6. Backend creates the applicable assignment relationship.
7. Backend resolves the assigned employee as the notification recipient.
8. Backend creates the required assignment notification.
9. Backend persists applicable synchronization revisions.
10. Backend persists the idempotency result.
11. Database transaction commits.
12. Assigner receives confirmed generation feedback.
13. Assigned employee retrieves the notification through polling or authorized refresh.
14. Assigned employee selects the notification.
15. Backend revalidates Task Details access.
16. Software opens the authorized task.
17. Applicable deliberate task-opening behaviour executes.

No notification shall be created merely because the Generate Task form is opened or edited.

---

### 13. Task Modification Notification

**Event:** N-002 — TASK_MODIFIED.

**Trigger:** Successful modification of one or more permitted task fields.

**Recipient:** Current assigned employee.

**Channel:** In-app.

**Category:** Task Management.

| Modified field | Notification required |
|---|---|
| Title | Yes |
| For | Yes |
| Date | Yes |
| Description | Yes |
| Priority | Yes |
| Multiple permitted fields in one operation | One notification |
| No actual change | No |

The notification shall not expose a complete historical copy of the task requirements.

Task modification permissions shall remain governed by finalized LLD Correction 6 and the existing task lifecycle rules.

---

### 14. Task Modification Notification Example

An authorized Current Assigner modifies:

- Task Title.
- Task Description.
- Task Priority.

The software shall generate one task modification notification.

It shall not generate three separate notifications.

Illustrative notification:

**Task Updated**

The requirements for TASK-000125 have been updated.

The employee shall open authorized Task Details to retrieve current task requirements.

---

### 15. Unassigned Task Modification

When an eligible unassigned task is successfully modified:

- No current assigned employee notification shall be generated.
- No notification shall be generated for the permanently deleted previous employee.
- No unrelated employee shall be selected as a replacement recipient.
- The applicable task and synchronization updates shall remain valid.

The absence of an eligible notification recipient shall not prevent a valid modification.

---

### 16. Ordinary Task Reassignment Notifications

Ordinary reassignment shall generate two independent notification effects.

| Event | Recipient | Purpose |
|---|---|---|
| N-003 | Previous assigned employee | Inform that the task has been removed |
| N-004 | Replacement employee | Inform that a new task has been assigned |

The previous employee shall receive an informational notification when their account remains eligible.

The replacement employee shall receive an assignment notification.

Ordinary reassignment shall preserve finalized LLD Correction 6.

---

### 17. Previous Employee Reassignment Notification

**Event:** N-003 — TASK_REASSIGNED_FROM.

Illustrative notification:

**Task Reassigned**

TASK-000125 is no longer assigned to you.

The notification shall not restore previous assignment access.

If the previous employee retains independent authorized monitoring access, the destination may remain available according to current permissions.

Otherwise, the notification shall remain informational only.

Private query information shall not be exposed through this notification.

---

### 18. Replacement Employee Reassignment Notification

**Event:** N-004 — TASK_REASSIGNED_TO.

Illustrative notification:

**New Task Assigned**

TASK-000125 has been reassigned to you.

The destination shall open authorized Task Details.

The notification shall not grant access to previous private query conversations or historical completion information beyond existing approved permissions.

---

### 19. Ordinary Reassignment Notification Workflow

1. Current Assigner selects an eligible task.
2. Current Assigner selects an eligible replacement employee.
3. Backend validates reassignment authority.
4. Backend validates task status.
5. Backend validates replacement eligibility.
6. Backend begins the applicable transaction.
7. Backend revalidates current task information.
8. Backend preserves the previous assignment relationship as historical.
9. Backend creates the new assignment relationship.
10. Backend updates the assigned employee.
11. Backend resets the task to Assigned.
12. Backend records applicable reassignment history.
13. Backend resolves the previous employee notification recipient.
14. Backend resolves the replacement employee notification recipient.
15. Backend creates the applicable notification records.
16. Backend persists required synchronization revisions.
17. Backend persists the idempotency result.
18. Database transaction commits.
19. Authorized sessions receive updated information.
20. Previous employee access is restricted according to current permissions.
21. Replacement employee receives the new assignment notification.

Same-employee reassignment shall remain prohibited and shall not generate notifications.

---

### 20. Permanent Task Deletion Notification

**Event:** N-005 — TASK_DELETED.

**Trigger:** Successful permanent deletion of an eligible task.

**Recipient:** Current assigned employee, when eligible.

**Channel:** In-app.

**Destination:** Informational only.

Illustrative notification:

**Task Deleted**

A task previously assigned to you has been permanently deleted.

The notification shall not provide access to the deleted task.

The software shall not preserve task descriptions, completion remarks or private query content inside deletion notifications.

The permanent task deletion requirements established in LLD Correction 6 shall remain authoritative.

---

### 21. Unassigned Task Recovery Notification

**Event:** N-006 — TASK_RECOVERED.

**Trigger:** Successful recovery of an eligible unassigned task.

**Recipient:** Newly assigned employee.

**Channel:** In-app.

**Destination:** Authorized Task Details.

Illustrative notification:

**New Task Assigned**

TASK-000125 has been assigned to you.

Unassigned task recovery shall remain restricted to the Current Assigner and eligible task statuses.

An unassigned Under Review task shall require completion verification before ordinary recovery.

No recovery notification shall be generated when recovery is prohibited or fails.

---

### 22. Automatic Current Assigner Transfer Notification

**Event:** N-007 — ASSIGNER_RESPONSIBILITIES_TRANSFERRED.

**Trigger:** Successful automatic transfer of unfinished task management responsibilities to Head.

Applicable operations include:

- Permanent deletion of an employee holding applicable management responsibilities.
- HOD demotion to Member.

**Recipient:** HOD (Head).

**Channel:** In-app.

**Strategy:** Consolidated notification.

Illustrative notification:

**Task Management Responsibilities Transferred**

Management responsibilities for 12 unfinished tasks have been transferred to you.

The notification shall reference only tasks and counts that Head is authorized to access.

Automatic Current Assigner transfer shall not grant access to previous private query conversations.

---

### 23. Task Lifecycle Notification Matrix

| Task operation or transition | Notification |
|---|---|
| Task generation → Assigned | Required |
| Assigned → In Progress | None |
| In Progress → Under Review | Required |
| Under Review → Completed | Required when eligible recipient exists |
| Under Review → Reopened | Required when eligible recipient exists |
| Reopened → In Progress | None |
| Reopened task resubmission → Under Review | Required |
| Ordinary reassignment → Assigned | Required |
| Eligible recovery → Assigned | Required |
| Employee deletion transfer → Assigned | Consolidated |
| Automatic Current Assigner transfer | Consolidated |
| Task modification without status change | Required when actual changes exist and recipient is eligible |
| Task monitoring view | None |

Notification generation shall not introduce additional task statuses.

---

### 24. Completion Submission Notification

**Event:** N-008 — COMPLETION_SUBMITTED.

**Trigger:** Successful initial completion submission.

**Recipient:** Current Assigner.

**Channel:** In-app.

**Category:** Completion Verification.

**Destination:** Authorized completion verification section within Task Details.

Illustrative notification:

**Task Completion Submitted**

TASK-000125 is awaiting your verification.

The notification shall not expose complete employee completion remarks.

The Current Assigner shall retrieve completion information through authorized Task Details.

---

### 25. Completion Acceptance Notification

**Event:** N-009 — COMPLETION_ACCEPTED.

**Trigger:** Successful completion acceptance.

**Recipient:** Current assigned employee, when eligible.

**Channel:** In-app.

Illustrative notification:

**Task Completion Accepted**

Your completion submission for TASK-000125 has been accepted.

The notification shall reflect the successfully committed completion decision.

The software shall not generate another notification merely because completed-task statistics have changed.

---

### 26. Completion Rejection Notification

**Event:** N-010 — COMPLETION_REJECTED.

**Trigger:** Successful completion rejection.

**Recipient:** Current assigned employee, when eligible.

**Channel:** In-app.

Illustrative notification:

**Task Completion Rejected**

TASK-000125 has been reopened. Review the updated instructions.

Mandatory rejection instructions shall remain accessible through authorized Task Details.

The notification shall not contain the complete rejection instructions.

---

### 27. Completion Resubmission Notification

**Event:** N-011 — COMPLETION_RESUBMITTED.

**Trigger:** Successful new completion submission following a previous rejection.

**Recipient:** Current Assigner.

**Channel:** In-app.

Every legitimate new completion submission shall generate a new notification.

An idempotent replay of an existing completion submission shall not generate another notification.

The event shall reference the applicable current completion submission.

The backend shall determine whether a submission is an initial submission or a resubmission using authoritative completion history.

---

### 28. Unassigned Under Review Notification Behaviour

The software shall preserve finalized LLD Correction 3.

| Operation | Notification behaviour |
|---|---|
| Accept submission belonging to permanently deleted employee | No notification to deleted employee |
| Reject submission belonging to permanently deleted employee | No notification to deleted employee |
| Direct recovery while Under Review | Prohibited; no notification |
| Recover eligible reopened unassigned task | Notify replacement employee |
| Automatic Current Assigner transfer | Notify Head through consolidated event |

The absence of an eligible completion notification recipient shall not prevent an otherwise valid completion verification operation.

---

### 29. Deliberate Task Opening and Notifications

The software shall distinguish notification access from deliberate task opening.

| Operation | Mark notification read | Task status transition |
|---|---|---|
| Notification polling | No | No |
| Notification bell opened | No | No |
| Notification preview rendered | No | No |
| Notification destination prefetched | No | No |
| Notification selected | Yes | Not independently |
| Assigned employee deliberately opens authorized Task Details | As applicable | Yes, when eligible |
| Monitoring employee opens Task Details | As applicable | No |
| Destination is inaccessible | Yes | No |

The notification selection operation shall not independently update task status.

The applicable task lifecycle mutation shall execute separately when the assigned employee deliberately opens authorized Task Details.

---

### 30. Private Query Notification Principles

The software shall preserve finalized LLD Correction 4.

Private query notifications shall:

- Remain restricted to authorized relationship participants.
- Use safe informational summaries.
- Exclude actual query and reply content.
- Preserve immutable assignment relationship boundaries.
- Revalidate current task and query visibility.
- Prevent administrative monitoring from overriding private query restrictions.
- Prevent unauthorized metadata disclosure.
- Prevent conversation inheritance following reassignment.
- Prevent conversation inheritance following automatic Current Assigner transfer.

Notification generation shall not modify query status except where the corresponding approved business operation changes it.

---

### 31. New Query Notification

**Event:** N-012 — QUERY_CREATED.

**Trigger:** Successful creation of an eligible private query.

**Recipient:** Current Assigner participating in the applicable assignment relationship.

**Channel:** In-app.

Illustrative notification:

**New Task Query**

A new query is available for TASK-000125.

The query notification may include the query number when the recipient is authorized to access it.

The notification shall not include the actual query message.

---

### 32. Assigner Reply Notification

**Event:** N-013 — QUERY_ASSIGNER_REPLIED.

**Trigger:** Successful reply by the authorized assigner.

**Recipient:** Assigned employee participating in the applicable relationship.

**Channel:** In-app.

Illustrative notification:

**New Query Reply**

A reply is available for Query #3.

The employee shall open the authorized query section to retrieve the actual reply.

---

### 33. Employee Reply Notification

**Event:** N-014 — QUERY_EMPLOYEE_REPLIED.

**Trigger:** Successful reply by the authorized assigned employee.

**Recipient:** Assigner participating in the applicable relationship.

**Channel:** In-app.

The software shall not notify unrelated managers or administrative users.

The actual reply content shall remain inside the authorized private query interface.

---

### 34. Query Resolution Notification

**Event:** N-015 — QUERY_RESOLVED.

**Trigger:** Successful resolution of an eligible Open query.

**Recipient:** Other authorized participant.

**Channel:** In-app.

Illustrative notification:

**Query Resolved**

Query #3 has been marked as resolved.

Query resolution shall not generate a notification for the employee who performed the resolution operation.

---

### 35. Query Reopening Notification

**Event:** N-016 — QUERY_REOPENED.

**Trigger:** Successful reopening of an eligible Resolved query.

**Recipient:** Other authorized participant.

**Channel:** In-app.

Illustrative notification:

**Query Reopened**

Query #3 has been reopened.

Query reopening shall not generate a new query number.

The notification shall reference the existing authorized query.

---

### 36. Private Query Recipient Matrix

| Operation | Assigned employee | Relationship assigner | Unrelated Admin or Head |
|---|---|---|---|
| Employee creates query | No | Yes | No |
| Employee replies | No | Yes | No |
| Assigner replies | Yes | No | No |
| Employee resolves query | No | Yes | No |
| Assigner resolves query | Yes | No | No |
| Employee reopens query | No | Yes | No |
| Assigner reopens query | Yes | No | No |
| Query viewed | No | No | No |
| Relationship becomes historical | No | No | No |

Admin or Head may receive a query notification only when they are an authorized participant in the applicable relationship.

Administrative role alone shall not establish recipient eligibility.

---

### 37. Private Query Notification Content

| Information | Permitted |
|---|---|
| Safe event title | Yes |
| Authorized Task ID | Yes |
| Authorized query number | Yes |
| Authorized participant name | Yes |
| Actual query message | No |
| Actual reply message | No |
| Partial message preview | No |
| Complete conversation history | No |
| Private resolution discussion | No |
| Unauthorized relationship metadata | No |

Search, notification previews and notification API responses shall follow the same privacy restrictions.

---

### 38. Historical Private Query Notifications

When an assignment relationship becomes historical:

- Existing notifications shall remain personal to their original recipients.
- Notifications shall not be transferred to replacement employees.
- Notifications shall not be transferred to a replacement Current Assigner.
- Authorized historical access shall remain read-only.
- Current task visibility shall remain mandatory.
- Protected preview information shall be redacted when access is lost.
- Inaccessible query identifiers and metadata shall not be exposed.

If the same employee and assigner become associated again through a new assignment relationship, previous query notifications shall remain associated with the original historical relationship.

---

### 39. Registration Submission Notification

**Event:** N-017 — REGISTRATION_SUBMITTED.

**Trigger:** Successful initial registration request submission.

**Recipients:**

- Admin.
- HOD (Head).

**Channel:** In-app.

**Category:** Registration.

Illustrative notification:

**New Registration Request**

A new registration request is awaiting review.

Each eligible reviewer shall receive an independent notification record.

The notification shall open authorized Request Details.

---

### 40. Registration Reapplication Notification

**Event:** N-018 — REGISTRATION_REAPPLICATION_SUBMITTED.

**Trigger:** Successful registration reapplication.

**Recipients:** Admin and Head.

**Channel:** In-app.

The notification shall reference the newly created registration request.

It shall not reference the previous rejected request as the current Pending request.

Every legitimate new reapplication shall generate independent notification effects.

Idempotent replay shall not generate duplicate notifications.

LLD Correction 9 shall remain authoritative.

---

### 41. Registration Approval Email

Required notification records and email outbox events shall be persisted in the same business transaction before commit. Authorized visibility and worker delivery occur only after commit. 

**Event:** N-019 — REGISTRATION_APPROVED.

**Trigger:** Successful registration approval.

**Recipient:** Applicant's applicable verified account email.

**Channel:** Email.

The email shall contain:

- Registration approval confirmation.
- Applicable readable Request ID.
- Approved role.
- Instructions to authenticate again.
- Approved software login destination.

The email shall not contain:

- Passwords.
- Session credentials.
- OTP values unrelated to verification.
- Authentication bypass links.
- Private reviewer information beyond approved disclosure.
- Automatically established employee sessions.

Successful approval shall revoke existing restricted applicant sessions.

The approval email shall not independently grant employee access.

---

### 42. Registration Rejection Email

Required notification records and email outbox events shall be persisted in the same business transaction before commit. Authorized visibility and worker delivery occur only after commit. 

**Event:** N-020 — REGISTRATION_REJECTED.

**Trigger:** Successful registration rejection.

**Recipient:** Applicant's applicable verified account email.

**Channel:** Email.

The email shall contain:

- Registration rejection confirmation.
- Applicable readable Request ID.
- Instructions to authenticate.
- Instructions to review the current registration status.
- Applicable information about reapplication availability.

The email shall not contain the optional rejection reason.

The rejection reason shall remain available only through the authenticated and authorized registration interface.

---

### 43. Registration Email Verification

**Event:** N-021 — REGISTRATION_EMAIL_VERIFICATION.

The software shall deliver applicable registration verification OTPs through email.

OTP generation and delivery shall preserve the approved account security requirements.

A rejected applicant reapplying with existing valid email verification shall not receive another OTP solely because of reapplication.

An OTP shall only be generated when verification is required.

---

### 44. Registration Reviewer Synchronization

When Admin or Head approves or rejects a registration request:

- Request Log shall refresh for applicable authorized reviewers.
- Request Details shall reflect the committed decision.
- Dashboard registration statistics shall refresh.
- Action Required information shall refresh.
- Employee Management shall refresh after approval.
- Assignment candidates shall refresh after approval.

The other reviewer shall not receive an additional notification solely because a registration decision has been made.

Revision synchronization shall provide the applicable updates.

---

### 45. Employee Role Modification Notification

**Event:** N-022 — EMPLOYEE_ROLE_MODIFIED.

**Trigger:** Successful employee role modification.

**Recipient:** Affected employee.

**Channel:** In-app.

**Category:** Employee Management.

Illustrative notification:

**Employee Role Updated**

Your employee role has been changed from HOD to Member.

The notification shall not delay enforcement of the updated role.

If the operation causes automatic Current Assigner transfer, Head shall receive a separate consolidated N-007 notification.

The affected employee shall not receive private information concerning tasks outside their updated permissions.

---

### 46. Employee Full Name Modification Notification

**Event:** N-023 — EMPLOYEE_NAME_MODIFIED.

**Trigger:** Successful Full Name modification performed by an authorized manager.

**Recipient:** Affected employee.

**Channel:** In-app.

Illustrative notification:

**Profile Updated**

Your Full Name has been updated by an authorized manager.

A no-change save shall not generate a notification.

Name-only modification shall not revoke sessions solely because the name changed.

LLD Correction 7 shall remain authoritative.

---

### 47. Own Full Name Modification

**Event:** N-034 — OWN_NAME_MODIFIED.

When Admin or Head successfully modifies their own Full Name:

- No in-app notification shall be generated.
- No email notification shall be generated.
- Applicable profile caches shall refresh.
- Applicable authorized name references shall refresh.
- Existing session behaviour shall follow LLD Correction 7.

The software shall not introduce a notification solely to confirm an employee's own permitted name modification.

---

### 48. Manager-Initiated Email Change Notification

**Event:** N-024 — EMPLOYEE_EMAIL_CHANGE_INITIATED.

**Trigger:** Successful initiation of an authorized employee email change request.

The operation shall generate:

1. An in-app notification for the affected employee.
2. A verification OTP email to the proposed new email address.

Illustrative in-app notification:

**Email Change Requested**

An authorized manager has requested a change to your account email. Verification is required.

The initiating manager shall complete recent reauthentication.

The affected employee shall verify the proposed new email address.

The existing account email shall remain unchanged until successful verification and committed email modification.

---

### 49. Manager-Initiated Email Change Restrictions

The notification shall not:

- Automatically approve the email change.
- Expose the verification OTP.
- Allow the initiating manager to verify on behalf of the affected employee.
- Establish a new authenticated session.
- Modify the employee's effective role.
- Revoke existing sessions before successful email modification.
- Override pending request expiration.
- Override email uniqueness requirements.

The pending email change request shall remain valid for 24 hours.

Individual OTP challenges shall remain valid for five minutes.

---

### 50. Own Email Change Initiation

**Event:** N-031 — OWN_EMAIL_CHANGE_INITIATED.

An eligible Admin or Head initiating their own email change shall receive a verification OTP at the proposed new email address.

Recent reauthentication shall remain mandatory.

No additional ordinary in-app initiation notification shall be required for the employee's own email change request.

The existing account email shall remain authoritative until successful commit.

---

### 51. Successful Email Modification Notification

Required notification records and email outbox events shall be persisted in the same business transaction before commit. Authorized visibility and worker delivery occur only after commit. 

**Event:** N-025 — EMPLOYEE_EMAIL_MODIFIED.

**Trigger:** Successful committed email modification, whether self-initiated or manager-initiated.

**Recipient:** Affected employee.

**Channel:** In-app.

Illustrative notification:

**Account Email Updated**

Your account email has been successfully changed.

The software shall also generate the required security emails to both the previous and new verified email addresses.

Existing target account sessions shall be revoked.

The affected employee shall authenticate again to access the persisted in-app notification.

---

### 52. Previous Email Security Alert

Required notification records and email outbox events shall be persisted in the same business transaction before commit. Authorized visibility and worker delivery occur only after commit. Capture the previous address from authoritative pre-change state inside that transaction. 

**Event:** N-032 — EMAIL_CHANGED_PREVIOUS_ADDRESS.

**Recipient:** Previous verified account email address.

**Channel:** Email.

The email shall inform the recipient that the account email has been changed.

The message shall provide appropriate account security guidance when the change was unexpected.

The email shall not contain:

- Passwords.
- Session secrets.
- OTP secrets.
- Authentication tokens.
- Unnecessary personal information.
- Unauthorized account recovery credentials.

The previous email address shall be captured from the authoritative pre-change account state.

---

### 53. New Email Security Alert

**Event:** N-033 — EMAIL_CHANGED_NEW_ADDRESS.

**Recipient:** Newly verified account email address.

**Channel:** Email.

The email shall confirm that the new email address has been successfully established.

The required email outbox event shall be persisted inside the email modification transaction before commit. External delivery shall occur only after successful commit.

The previous-address and new-address security emails shall represent independent required delivery effects.

---

### 54. Email Change Notification Matrix

| Operation | In-app | Email |
|---|---|---|
| Manager initiates valid email change | Affected employee | OTP to proposed email |
| Employee initiates own valid email change | None | OTP to proposed email |
| OTP verification fails | None | None solely for failed verification |
| OTP resend | None | Replacement verification OTP |
| Pending request expires | None | None |
| Pending request superseded | No separate expiry notification | Applicable new OTP only |
| Email modification successfully commits | Affected employee | Previous and new verified addresses |
| Email modification fails before commit | None | No successful-change alert |
| No-change email operation | None | None |

Applicable OTP resend communications shall follow the same verification event classification rather than introduce new business notification categories.

---

### 55. Password Change Notification

Required notification records and email outbox events shall be persisted in the same business transaction before commit. Authorized visibility and worker delivery occur only after commit. 

**Event:** N-028 — PASSWORD_CHANGED.

**Trigger:** Successful local password modification.

**Recipient:** Account owner.

**Channels:**

- In-app notification for an eligible active employee.
- Email security alert.

Illustrative notification:

**Password Changed**

Your account password has been successfully changed.

The notification shall not contain the previous or new password.

All applicable target account sessions shall be revoked according to the approved security requirements.

LLD Correction 1 shall remain authoritative.

---

### 56. Password Reset Notification

Required notification records and email outbox events shall be persisted in the same business transaction before commit. Authorized visibility and worker delivery occur only after commit. 

**Event:** N-029 — PASSWORD_RESET.

**Trigger:** Successful password reset through the approved recovery workflow.

**Recipient:** Account owner.

**Channels:**

- In-app notification for an eligible active employee.
- Email security alert.

Pending and Rejected applicants shall receive the applicable email security alert but shall not receive employee Notifications page access.

The software shall not create an employee-facing notification for an ineligible restricted applicant.

---

### 57. Password Recovery OTP

**Event:** N-030 — PASSWORD_RECOVERY_REQUESTED.

The software shall deliver the applicable password recovery OTP through email.

The recovery initiation operation shall not generate an ordinary in-app notification.

Public recovery responses shall avoid unnecessary account enumeration.

OTP delivery shall remain subject to:

- Account eligibility.
- Technical rate limiting.
- OTP validity.
- Resend restrictions.
- Attempt limits.
- Secure challenge binding.
- Challenge supersession.
- Single-use requirements.

---

### 58. OTP Communication Security

| Parameter | Approved requirement |
|---|---|
| OTP length | Six digits |
| OTP validity | Five minutes |
| Resend interval | 60 seconds |
| Maximum verification attempts | Five per challenge |
| OTP reuse | Prohibited |
| Expired OTP delivery | Prohibited |
| Superseded OTP delivery | Prohibited |
| Consumed OTP delivery | Prohibited |
| Plaintext OTP logging | Prohibited |

OTP values shall not appear in:

- Notification bell.
- Notifications page.
- Dashboard.
- Ordinary notification records.
- Technical logs.
- API response payloads.
- Idempotency response records.
- Monitoring traces.

Any sensitive OTP delivery payload required by the outbox worker shall be appropriately protected, access-restricted and removed according to the finalized security and retention policies.

---

### 59. Employee Deletion Notification Principles

Employee deletion may produce multiple business effects.

These effects shall be classified independently:

- Tasks transferred to replacement employees.
- Tasks left unassigned.
- Current Assigner responsibilities transferred to Head.
- Existing employee access removed.
- Existing sessions revoked.
- Historical relationships preserved.
- Applicable Completed tasks hidden.

Only the approved notification-generating effects shall produce notifications.

The permanently deleted employee shall not receive an ordinary in-app deletion notification.

---

### 60. Employee Deletion With Task Transfer

**Event:** N-026 — EMPLOYEE_DELETION_TASKS_TRANSFERRED.

**Trigger:** Successful transfer of eligible tasks during employee deletion.

**Recipients:** Applicable replacement employees.

**Channel:** In-app.

**Strategy:** Consolidated by recipient and event type.

Illustrative notification:

**New Tasks Assigned**

Eight tasks have been assigned to you following an employee management operation.

Each replacement employee shall receive only the count and information concerning tasks assigned to that employee.

The notification shall not disclose unrelated employee workloads.

---

### 61. Employee Deletion Without Task Transfer

**Event:** N-027 — EMPLOYEE_DELETION_TASKS_UNASSIGNED.

**Trigger:** Successful employee deletion resulting in newly unassigned unfinished tasks.

**Recipients:** Applicable Current Assigners.

**Channel:** In-app.

**Strategy:** Consolidated by recipient and event type.

Illustrative notification:

**Tasks Require Attention**

Three tasks managed by you are now unassigned.

The notification shall not grant ordinary recovery authority for Under Review tasks.

The Current Assigner shall perform the applicable approved verification or recovery operation.

---

### 62. Unassigned Task Recipient Resolution

For employee deletion without task transfer, the backend shall determine the final Current Assigner of every newly unassigned task.

If an employee deletion operation also transfers management responsibilities to Head:

- The deleted assigner shall not receive a notification.
- Head shall become the applicable recipient for newly inherited unassigned tasks.
- Recipient determination shall reflect the final committed business state.
- Head may receive separate consolidated notifications for responsibility transfer and unassigned task effects.

The software shall not generate notifications for obsolete pre-operation recipients.

---

### 63. Bulk Notification Consolidation

The software shall consolidate applicable notification effects arising from one employee deletion or role modification operation.

The consolidation identity shall logically include:

- Business operation identity.
- Recipient identity.
- Event type.

All eligible task effects belonging to the same operation, recipient and event type shall be grouped.

Different recipients shall receive independent notification records.

Different event types shall receive independent notification records.

Ordinary individual task operations shall not be consolidated across unrelated operations.

---

### 64. Bulk Notification Example

Assume an employee deletion operation produces:

| Effect | Count |
|---|---:|
| Tasks transferred to Member A | 8 |
| Tasks transferred to Member B | 5 |
| Newly unassigned tasks managed by Assigner C | 2 |
| Newly unassigned tasks managed by Assigner D | 1 |
| Management responsibilities transferred to Head | 12 |

The software shall generate:

| Recipient | Event | Notifications |
|---|---|---:|
| Member A | Tasks transferred | 1 |
| Member B | Tasks transferred | 1 |
| Assigner C | Tasks unassigned | 1 |
| Assigner D | Tasks unassigned | 1 |
| Head | Responsibilities transferred | 1 |

Total notifications: five.

The notification count shall be based on distinct eligible recipient and event-type combinations rather than the total number of affected tasks.

---

### 65. Bulk Notification Privacy

Consolidated notifications shall not expose:

- Tasks outside the recipient's authorized visibility.
- Private query information.
- Historical completion remarks.
- Restricted HOD task information.
- Unrelated employee workloads.
- Unauthorized task titles or descriptions.
- Hidden Completed tasks.
- Private employee deletion information beyond the approved operational summary.

Bulk counts shall be calculated using the applicable authorized effects.

Restricted aggregate information available during employee deletion or role modification shall not automatically become generally accessible through notification records.

---

### 66. Bulk Notification Destination

Bulk notifications shall navigate to the applicable existing filtered Task Log.

The destination shall:

- Apply current authorization.
- Restrict results to applicable authorized task effects.
- Avoid exposing unrelated task records.
- Preserve current task lifecycle restrictions.
- Prevent access to hidden Completed tasks.
- Prevent access to unauthorized private query information.

The exact representation of bulk affected-task references and destination filters shall be finalized during Database Design and API Design.

No separate bulk notification details page shall be introduced.

---

### 67. Events That Shall Not Generate Notifications

The following operations shall not generate ordinary business notifications.

| Operation | Notification |
|---|---|
| Ordinary login | None |
| Ordinary logout | None |
| Own Full Name modification | None |
| Task opened by assigned employee | None |
| Assigned → In Progress | None |
| Reopened → In Progress | None |
| Task viewed by monitoring employee | None |
| Dashboard opened | None |
| Task Log opened | None |
| Employee Management opened | None |
| Request Log opened | None |
| Search performed | None |
| Filter applied | None |
| Sorting performed | None |
| Query viewed | None |
| Query relationship becomes historical | None |
| Notification bell opened | None |
| Notification marked as read | None |
| Notification deleted | None |
| All notifications cleared | None |
| Workload recalculated | None |
| Dashboard statistics refreshed | None |
| Cache invalidated | None |
| Synchronization polling | None |
| No-change save | None |
| Failed business operation | None |
| Unauthorized operation | No ordinary business notification |
| Idempotent replay | No additional notification |
| Background worker retry | No additional in-app notification |
| Session expiration | None |

Operational security monitoring and technical logging shall remain independent.

---

### 68. Notification Content Principles

Notification content shall be:

- Concise.
- Informational.
- Event-specific.
- Recipient-specific.
- Safe to render.
- Subject to current authorization.
- Free from credentials and secrets.
- Independent of authoritative business record storage.

Notification messages shall not replace Task Details, Request Details, employee profile information or private query interfaces.

The software shall not use notification records as a substitute for business history.

---

### 69. Notification Preview Authorization

Notification retrieval shall revalidate applicable protected information.

| Scenario | Required behaviour |
|---|---|
| Linked task remains accessible | Display authorized summary |
| Task reassigned away from recipient | Revalidate independent access |
| Task permanently deleted | Display safe informational summary |
| Linked task becomes hidden | Redact protected information |
| Employee role changes | Revalidate current permissions |
| Query becomes historical | Apply historical access policy |
| Query becomes inaccessible | Redact protected query metadata |
| Registration request remains authorized | Display applicable summary |
| Recipient account deleted | Deny notification access |

The same privacy rules shall apply to:

- Notification bell.
- Notifications page.
- Notification search.
- Notification API responses.
- Notification destination responses.

---

### 70. Notification Redaction Behaviour

When a previously accessible linked record becomes inaccessible, the software shall preserve only information permitted under the current authorization and approved historical notification policy.

For example:

Previously authorized notification:

**New Query Reply**

A reply is available for Query #3 of TASK-000125.

After access loss, an applicable safe representation may be:

**Notification Unavailable**

The related information is no longer accessible.

The software shall not expose protected identifiers, message content, participant names or relationship metadata when current authorization prohibits disclosure.

Notification redaction shall not restore access to the original business record.

---

### 71. Notification Destination Matrix

| Event | Destination |
|---|---|
| N-001 Task assigned | Task Details |
| N-002 Task modified | Task Details |
| N-003 Task reassigned away | Authorized Task Details or informational only |
| N-004 Task reassigned to employee | Task Details |
| N-005 Task deleted | Informational only |
| N-006 Task recovered | Task Details |
| N-007 Assigner responsibilities transferred | Authorized filtered Task Log |
| N-008 Completion submitted | Completion verification section |
| N-009 Completion accepted | Task Details |
| N-010 Completion rejected | Task Details |
| N-011 Completion resubmitted | Completion verification section |
| N-012 Query created | Authorized query section |
| N-013 Assigner replied | Authorized query section |
| N-014 Employee replied | Authorized query section |
| N-015 Query resolved | Authorized query section |
| N-016 Query reopened | Authorized query section |
| N-017 Registration submitted | Request Details |
| N-018 Registration reapplied | Request Details |
| N-022 Employee role modified | My Profile |
| N-023 Employee name modified | My Profile |
| N-024 Manager email change initiated | Applicable profile verification interface |
| N-025 Email modified | My Profile |
| N-026 Employee deletion task transfer | Authorized filtered Task Log |
| N-027 Newly unassigned tasks | Authorized filtered Task Log |
| N-028 Password changed | My Profile |
| N-029 Password reset | My Profile |

Email-only communications shall use applicable approved login, registration or security interfaces.

Notification destinations shall never establish independent authorization.

---

### 72. Notification Destination Resolution

When an employee selects a notification:

1. Backend authenticates the employee.
2. Backend validates current account eligibility.
3. Backend validates notification ownership.
4. Backend performs the applicable read-state operation.
5. Backend determines the related entity type.
6. Backend validates current entity visibility.
7. Backend validates applicable relationship permissions.
8. Backend resolves an authorized destination.
9. Software opens the authorized destination when available.
10. Software displays safe unavailable feedback when the destination is inaccessible.

Destination resolution shall not expose arbitrary internal URLs or client-controlled navigation instructions.

---

### 73. Inaccessible Notification Destination

When the recipient selects a notification whose destination is no longer accessible:

- The notification shall be marked as read.
- The protected business record shall not be returned.
- Unauthorized identifiers and metadata shall not be disclosed.
- The software shall display appropriate unavailable feedback.
- The notification shall remain personally deletable.
- No business status transition shall occur.

The software shall not disclose whether an inaccessible record still exists when such disclosure would violate current authorization.

---

### 74. Notification Page Functionality

The existing Notifications page shall support:

- Total notification count.
- Unread notification count.
- All notifications.
- Unread notifications.
- Read notifications.
- Category filtering.
- Notification search.
- Notification timestamps.
- Individual read-state operation.
- Mark All as Read.
- Individual notification deletion.
- Clear All notifications.
- Authorized destination navigation.
- Newest-first ordering.
- Automatic foreground synchronization.

The page shall not introduce notification preferences, export functionality or additional business modules.

---

### 75. Notification Page Role Access

| Role or account condition | Notifications page |
|---|---|
| Admin | Yes |
| HOD (Head) | Yes |
| HOD | Yes |
| Member | Yes |
| Pending applicant | No |
| Rejected applicant | No |
| Permanently deleted account | No |
| Unauthenticated user | No |

Each employee shall only access their own notification records.

Admin shall not receive access to other employees' notification histories solely because of administrative authority.

---

### 76. Notification Bell Functionality

The notification bell shall support:

- Current unread count.
- Latest five notifications.
- Read and unread indicators.
- Safe notification titles.
- Safe notification summaries.
- Notification timestamps.
- Authorized destination navigation.
- Mark as read when selected.
- View All Notifications action.
- Foreground synchronization.

The latest five notifications shall be selected from the recipient's retained notification history, regardless of read state.

The unread count shall represent all applicable unread notifications, not only the latest five.

---

### 77. Notification Bell Example

Assume an employee has:

- Total notifications: 30.
- Unread notifications: 12.
- Latest five notifications: three unread and two read.

The notification bell shall display:

- Unread badge: 12.
- Preview list: latest five notifications.
- Individual unread indicators: three.

Opening the bell shall not automatically mark any notification as read.

---

### 78. Notification Ordering

Notifications shall be ordered newest first.

The backend shall use:

- Server-generated creation timestamp.
- A deterministic secondary ordering value when timestamps are identical.

Read-state changes shall not change the original notification creation timestamp.

Marking a notification as read shall not automatically move it to the top of the notification list.

Exact pagination and ordering contracts shall be finalized during API Design.

---

### 79. Notification Counts

| Metric | Calculation |
|---|---|
| Total notifications | Count retained notification records belonging to the recipient |
| Unread notifications | Count retained records with unread state |
| Read notifications | Count retained records with read state |

The software shall maintain the following logical consistency:

Total Notifications = Read Notifications + Unread Notifications.

Notification counts shall not include records belonging to another recipient.

Deleted notifications shall not contribute to notification counts.

Counts shall remain independent of whether the original linked business record remains accessible.

---

### 80. Notification Search

Notification search shall operate only within the recipient's authorized notification history.

Searchable information may include:

- Safe notification title.
- Safe notification summary.
- Approved category.
- Authorized related identifier.

Search shall not expose:

- Actual private query messages.
- Actual private query replies.
- Protected historical task information.
- Unauthorized identifiers.
- Other employees' notification content.
- OTP values.
- Security credentials.

Search indexing and retrieval shall preserve current redaction requirements.

---

### 81. Notification Filtering

The Notifications page shall support:

| Filter | Values |
|---|---|
| Read state | All, Unread, Read |
| Category | Six approved categories |
| Search | Applicable safe notification information |

Filtering shall not modify notification read state.

Filtering shall not generate new notifications.

Filtering shall not change the recipient's overall unread count.

---

### 82. Individual Notification Read-State Operation

When a recipient selects an unread notification:

1. Backend authenticates the recipient.
2. Backend validates account eligibility.
3. Backend validates notification ownership.
4. Backend determines current read state.
5. Backend records the read timestamp when required.
6. Backend persists applicable notification synchronization revisions.
7. Backend commits the operation.
8. Frontend updates applicable unread indicators and counts.

Repeated marking of an already-read notification shall be safe and shall not generate duplicate business effects.

---

### 83. Mark All as Read

The software shall permit recipients to mark all applicable personal unread notifications as read.

The operation shall:

- Affect only the authenticated recipient's notifications.
- Use a clearly defined server-side operation scope.
- Preserve notification records.
- Update applicable unread counts.
- Update applicable synchronization revisions.
- Avoid modifying linked business records.
- Avoid generating additional notifications.

Mark All as Read shall apply to the recipient's applicable unread notifications, not merely the currently visible filtered page.

---

### 84. Concurrent Mark All as Read

The software shall define a deterministic transaction scope for Mark All as Read.

Notifications created outside that operation's defined scope shall remain unread.

For example:

- An employee has 20 unread notifications.
- The employee selects Mark All as Read.
- A new notification is committed after the operation's applicable cutoff.

The new notification shall remain unread.

The exact database cutoff and concurrency implementation shall be finalized during Database Design.

---

### 85. Individual Notification Deletion

The software shall permit an employee to delete an individual personal notification.

No confirmation dialog shall be required.

The operation shall:

- Validate notification ownership.
- Remove the applicable notification from personal history.
- Update applicable counts.
- Update applicable synchronization revisions.
- Preserve linked business records.
- Preserve other recipients' notifications.

Individual deletion shall not generate another notification.

---

### 86. Clear All Notifications

The software shall permit an employee to clear their personal notification history.

A standard confirmation dialog shall be mandatory.

Illustrative confirmation:

**Clear All Notifications?**

This will remove your notification history. Your tasks, registration records, queries and other business information will not be affected.

The operation shall provide:

- Cancel action.
- Confirm Clear All action.

The operation shall not require password reauthentication, typed confirmation text or a mandatory deletion reason.

---

### 87. Clear All Transaction Scope

Clear All shall affect only the authenticated recipient's applicable notification history.

The operation shall not:

- Delete other recipients' notifications.
- Delete task records.
- Delete registration requests.
- Delete completion submissions.
- Delete private queries.
- Delete employee records.
- Delete account security history required independently of notifications.
- Delete unrelated email outbox records.

Notifications committed outside the operation's defined scope shall remain available.

---

### 88. Notification Retention

Ordinary in-app notifications shall remain available until manually deleted, subject to applicable account deletion and approved data protection requirements.

The software shall not introduce automatic time-based notification expiry.

The retention rule shall not require indefinite retention of:

- OTP secrets.
- Email outbox delivery payloads.
- Expired idempotency records.
- Session credentials.
- Temporary worker processing information.

These records shall follow their respective technical retention policies.

---

### 89. Notification Deletion and Duplicate Prevention

Deleting a notification shall not permit an earlier idempotent business operation to recreate the deleted notification.

The software shall distinguish:

- Personal notification retention.
- Business event deduplication.
- Idempotency retention.

The physical deduplication design shall preserve the approved replay guarantees even when the corresponding personal notification record has been deleted.

Exact deduplication retention and storage mechanisms shall be finalized during Database Design.

---

### 90. Notification Ownership Matrix

| Operation | Notification owner | Other employee | Unrelated Admin |
|---|---|---|---|
| View notification | Yes | No | No |
| Search notification | Yes | No | No |
| Mark as read | Yes | No | No |
| Mark all as read | Yes | No | No |
| Delete notification | Yes | No | No |
| Clear all notifications | Yes | No | No |
| Open authorized destination | Yes | No through another user's notification | No through another user's notification |

Notification ownership shall be enforced by backend authorization.

---

### 91. Logical Notification Data Model

The physical database design shall support the following logical information.

| Field | Purpose |
|---|---|
| Notification ID | Unique internal UUIDv7 |
| Recipient ID | Immutable recipient identity reference |
| Business Event ID | Event correlation and deduplication |
| Event Type | Approved notification event |
| Category | Approved notification category |
| Safe Title | Informational title |
| Safe Summary | Informational summary |
| Related Entity Type | Applicable destination classification |
| Related Entity ID | Applicable internal entity reference |
| Relationship Reference | Private query authorization when applicable |
| Created At | Server-generated creation timestamp |
| Read At | Nullable read timestamp |
| Bulk Effect Count | Applicable consolidated effect count |
| Bulk Effect Reference | Applicable authorized effect association |

Not every event shall require every optional field.

The physical model shall avoid storing unnecessary duplicated personal information.

---

### 92. Logical Business Event Information

Notification generation shall associate required effects with a stable business event identity.

The logical event information shall support:

- Business event identity.
- Event type.
- Applicable business operation identity.
- Actor identity where applicable.
- Affected entity identity.
- Applicable recipient identity.
- Applicable relationship identity.
- Applicable committed event timestamp.
- Applicable bulk effect information.

A stable event identity shall not imply that the software implements full event sourcing.

The approved modular monolith architecture shall remain unchanged.

---

### 93. Notification Deduplication Identity

The logical in-app notification deduplication identity shall consist of:

Business Event ID + Recipient ID + Event Type.

For external email effects, the applicable delivery identity shall additionally distinguish the channel and intended destination where necessary.

This shall ensure that previous-address and new-address security alerts remain separate required effects.

The physical uniqueness constraints shall be finalized during Database Design.

---

### 94. Legitimate Repeated Notification Events

The software shall distinguish legitimate repeated operations from duplicate execution.

| Scenario | Required behaviour |
|---|---|
| Same task modified three times successfully | Three legitimate notifications |
| One modification retried with same idempotency key | No duplicate notification |
| Employee submits completion after rejection | New resubmission notification |
| Same completion submission retried | No duplicate notification |
| Query receives multiple legitimate replies | Independent reply notifications |
| Same reply retried | No duplicate notification |
| Applicant submits new reapplication | New registration notification |
| Same reapplication replayed | No duplicate notification |
| Worker retries email delivery | No new in-app notification |

---

### 95. Transactional Notification Architecture

The software shall follow finalized LLD Correction 2.

The applicable business transaction shall include:

1. Business operation validation.
2. Authoritative permission revalidation.
3. Applicable concurrency protection.
4. Business record modification.
5. Recipient determination.
6. Required in-app notification persistence.
7. Required email outbox persistence.
8. Required synchronization revision persistence.
9. Applicable idempotency result persistence.
10. Database transaction commit.

External email provider communication shall occur only after commit.

---

### 96. Transactional Failure Matrix

| Failure condition | Required behaviour |
|---|---|
| Business validation fails | Reject operation |
| Business persistence fails | Roll back transaction |
| Required in-app notification persistence fails | Roll back transaction |
| Required email outbox persistence fails | Roll back transaction |
| Required synchronization revision persistence fails | Roll back transaction |
| Required idempotency persistence fails | Roll back transaction |
| No eligible recipient exists | Continue otherwise valid operation |
| Database commit outcome uncertain | Reconcile outcome |
| External email delivery fails after commit | Preserve business outcome and retry |
| Notification polling fails | Retry retrieval |
| Frontend refresh fails | Preserve committed business outcome |

No successful business notification shall be exposed before the applicable transaction commits.

---

### 97. No Eligible Recipient Behaviour

Some valid operations may not have an eligible notification recipient.

Examples include:

- Modification of an unassigned task.
- Deletion of an eligible unassigned task.
- Acceptance of completion submitted by a permanently deleted employee.
- Rejection of completion submitted by a permanently deleted employee.

The software shall not:

- Generate a notification for a nonexistent account.
- Generate a notification for a permanently deleted account.
- Substitute an unrelated manager as recipient.
- Roll back an otherwise valid operation solely because no eligible recipient exists.

Recipient absence shall be distinguished from required notification persistence failure.

---

### 98. External Email Outbox Architecture

The approved PostgreSQL outbox and background worker architecture shall remain mandatory.

| Parameter | Approved value |
|---|---|
| Provider | Resend |
| Worker polling interval | One second |
| Processing batch size | 20 |
| Concurrent processing | Five per worker replica |
| Maximum delivery attempts | Five, including initial attempt |
| Processing lease | 60 seconds, renewable |
| Retry strategy | Exponential backoff with jitter |
| Processing model | At-least-once |
| External provider timeout | Approved technical baseline of 10 seconds |
| Terminal delivery failure | Operational alert |

Exact retry intervals, provider configuration and lease renewal intervals shall be finalized during Security Architecture and Infrastructure Design.

---

### 99. Email Outbox Processing Workflow

1. Business transaction creates a required email outbox event.
2. Business transaction commits.
3. Background worker polls for eligible events.
4. Worker atomically claims an eligible event.
5. Worker establishes the processing lease.
6. Worker validates applicable delivery eligibility.
7. Worker validates OTP validity when applicable.
8. Worker validates challenge supersession and consumption when applicable.
9. Worker prepares the approved email template.
10. Worker sends the email through Resend.
11. Worker records provider acceptance or applicable failure.
12. Worker releases or completes the processing lease.
13. Failed retryable events receive a subsequent retry schedule.
14. Terminal failures generate an operational alert.
15. Sensitive payloads are removed according to applicable retention requirements.

The worker shall not independently repeat the original business operation.

---

### 100. Email Delivery Guarantees

The software shall not claim guaranteed exactly-once external email delivery.

The approved architecture shall provide:

- Durable email outbox persistence.
- Stable delivery event identity.
- Controlled retries.
- Processing lease protection.
- Provider idempotency where supported.
- Duplicate-effect minimization.
- Terminal failure monitoring.

Provider acceptance shall not be treated as proof that an email reached the recipient's inbox.

External email failure shall not reverse an already committed registration decision, password change or email modification.

---

### 101. OTP Outbox Delivery Restrictions

Before delivering an OTP email, the worker shall verify that the applicable challenge:

- Exists.
- Remains eligible.
- Has not expired.
- Has not been superseded.
- Has not been consumed.
- Remains associated with the applicable verification purpose.
- Remains associated with the intended recipient.

The worker shall not extend OTP validity because of delivery delay.

The worker shall not send an OTP that is already invalid when delivery eligibility is checked.

The software cannot retract an email already accepted by an external provider. Any OTP invalidated after provider acceptance shall remain unusable at verification time.

---

### 102. Email Payload Security

Email outbox records shall not unnecessarily expose:

- Passwords.
- Password hashes.
- Session secrets.
- Google authentication credentials.
- Private query information.
- Complete task descriptions.
- Completion remarks.
- Registration rejection reasons.
- Unnecessary employee personal information.

Sensitive verification delivery information shall be protected according to the finalized security architecture.

Access to outbox records shall remain restricted to authorized backend and worker responsibilities.

---

### 103. Notification Polling

The approved foreground notification polling interval shall remain three seconds.

The polling mechanism shall retrieve:

- Current unread count.
- Applicable notification revisions or changes.
- Applicable recent notification information.
- Applicable updated notification page information.

Polling shall not generate notifications.

Polling shall not modify notification read state.

Polling shall not trigger task lifecycle transitions.

---

### 104. Notification Polling Lifecycle

| Browser or session condition | Required behaviour |
|---|---|
| Foreground authorized session | Poll every three seconds |
| Background tab | Pause polling |
| Window regains focus | Refresh |
| Network reconnects | Refresh |
| Network unavailable | Pause or apply controlled retry |
| Polling request fails | Controlled backoff |
| Logout | Stop polling and clear protected state |
| Session expires | Stop polling and clear protected state |
| Account changes | Clear previous account notification cache |
| Account permanently deleted | Deny subsequent access |

The frontend shall not continue retrieving protected notifications after session invalidation is detected.

---

### 105. Business Revision Synchronization

The approved five-second business revision synchronization mechanism shall remain applicable.

Notification polling and business revision synchronization shall coordinate without unnecessary duplicate requests.

The software shall distinguish:

- Business record changes.
- Notification creation.
- Notification read-state changes.
- Notification deletion.
- Notification destination authorization changes.
- Account eligibility changes.

Notification synchronization shall not expose unauthorized private query activity or global protected metadata.

---

### 106. Notification Polling Capacity Baseline

Assuming one active foreground browser tab per concurrent employee:

| Concurrent employees | Notification polling requests per second |
|---:|---:|
| 40 | 13.33 |
| 50 | 16.67 |
| 100 | 33.33 |
| 200 | 66.67 |

These values represent theoretical baseline request rates.

They exclude:

- Business revision polling.
- Additional browser tabs.
- Manual refreshes.
- Notification mutations.
- Destination retrieval.
- Retries.
- Other application traffic.

The 200-user scenario shall remain a stress-testing condition rather than a guaranteed supported concurrency level.

---

### 107. Combined Synchronization Capacity Baseline

Combining three-second notification polling and five-second business revision polling:

| Concurrent employees | Notification requests/s | Business revision requests/s | Combined requests/s |
|---:|---:|---:|---:|
| 40 | 13.33 | 8 | 21.33 |
| 50 | 16.67 | 10 | 26.67 |
| 100 | 33.33 | 20 | 53.33 |
| 200 | 66.67 | 40 | 106.67 |

These are theoretical estimates rather than measured performance results.

Actual infrastructure sizing shall be determined through performance testing.

---

### 108. Frontend Notification Cache Management

The software shall follow finalized LLD Correction 5.

Notification data shall be:

- Managed using TanStack Query.
- Scoped to the authenticated account.
- Protected against cross-account cache leakage.
- Stored in approved in-memory protected caches.
- Invalidated following applicable notification operations.
- Refreshed following relevant revision changes.
- Cleared following logout or account change.
- Cleared following session invalidation.
- Protected against obsolete in-flight responses.

Protected notification content shall not be persisted in localStorage, sessionStorage or IndexedDB.

---

### 109. Notification Cache Invalidation Matrix

| Operation | Bell preview | Unread count | Notifications page |
|---|---|---|---|
| New notification | Refresh | Refresh | Refresh |
| Individual mark as read | Update | Update | Update |
| Mark All as Read | Update | Update | Update |
| Individual deletion | Refresh | Update | Refresh |
| Clear All | Refresh | Refresh | Refresh |
| Role modification | Revalidate | Revalidate | Revalidate |
| Task reassignment | Revalidate applicable previews | As applicable | Revalidate |
| Task deletion | Revalidate applicable previews | As applicable | Revalidate |
| Query access loss | Redact or refresh | As applicable | Redact or refresh |
| Logout | Clear | Clear | Clear |
| Account change | Clear | Clear | Clear |
| Session invalidation | Clear | Clear | Clear |

Applicable protected data shall be removed when access is lost.

---

### 110. Optimistic Notification Updates

Optimistic frontend updates shall remain permitted for approved notification read-state operations.

The software shall:

- Preserve the previous applicable cache state.
- Apply the optimistic read-state change.
- Submit the authorized backend mutation.
- Reconcile the confirmed backend result.
- Safely roll back or refresh when the mutation fails.
- Prevent stale rollback from overwriting newer confirmed information.

Notification deletion and Clear All shall use confirmed backend outcomes under the approved cache architecture.

Critical business operations shall not be optimistically committed through notification handling.

---

### 111. Backend Notification Components

| Component | Responsibility |
|---|---|
| NotificationController | Notification API operations |
| NotificationReadService | Authorized notification retrieval |
| NotificationWriteService | Read-state and deletion operations |
| NotificationService | Transactional notification creation |
| NotificationFactory | Safe notification construction |
| NotificationEventRegistry | Approved event definitions |
| NotificationRecipientPolicy | Recipient determination |
| NotificationAccessPolicy | Notification ownership and access |
| NotificationDestinationService | Authorized destination resolution |
| NotificationPreviewPolicy | Preview authorization and redaction |
| NotificationAggregationService | Bulk notification consolidation |
| NotificationRepository | Notification persistence |
| NotificationDeduplicationService | Duplicate effect prevention |
| OutboxService | Transactional email event persistence |
| OutboxRepository | Email event storage |
| OutboxProcessor | Background event processing |
| ProcessingLeaseService | Worker claim and lease protection |
| RetryPolicy | Controlled retry scheduling |
| EmailEventHandler | Applicable email event processing |
| ResendEmailAdapter | External email integration |
| SynchronizationRevisionService | Notification revision persistence |
| TransactionManager | Atomic business transactions |
| IdempotencyService | Duplicate mutation protection |

These components represent logical implementation responsibilities.

They shall remain within the approved modular monolith and background worker architecture.

---

### 112. Logical Backend Operations

The backend shall support logical operations equivalent to:

- createRequiredNotifications(transactionContext, businessEvent).
- resolveNotificationRecipients(transactionContext, businessEvent).
- validateNotificationRecipient(recipient).
- consolidateBulkNotificationEffects(operation).
- createNotification(transactionContext, notification).
- validateNotificationDeduplication(event, recipient).
- getNotifications(context, filters).
- getNotificationSummary(context).
- getRecentNotifications(context, limit).
- getUnreadNotificationCount(context).
- markNotificationAsRead(context, notificationId).
- markAllNotificationsAsRead(context).
- deleteNotification(context, notificationId).
- clearAllNotifications(context).
- resolveNotificationDestination(context, notificationId).
- redactNotificationPreview(context, notification).
- persistNotificationRevision(transactionContext, recipient).
- enqueueRequiredEmail(transactionContext, event).
- processEligibleEmailEvent(event).
- validateEmailDeliveryEligibility(event).
- scheduleEmailRetry(event).
- recordEmailDeliveryOutcome(event).

Exact method signatures and source placement shall follow the approved LLD architecture.

---

### 113. Logical Notification API Inventory

The subsequent API Design shall provide operations equivalent to:

| Operation | Illustrative method and endpoint |
|---|---|
| Retrieve notification list | GET /api/v1/notifications |
| Retrieve notification summary | GET /api/v1/notifications/summary |
| Retrieve latest five notifications | GET /api/v1/notifications/recent |
| Mark individual notification as read | PATCH /api/v1/notifications/:notificationId/read |
| Mark all as read | PATCH /api/v1/notifications/read-all |
| Delete individual notification | DELETE /api/v1/notifications/:notificationId |
| Clear all notifications | DELETE /api/v1/notifications |
| Resolve authorized destination | GET /api/v1/notifications/:notificationId/destination |

These endpoints are illustrative rather than finalized API contracts.

Notification selection shall coordinate the applicable read-state mutation and destination resolution.

GET requests shall not independently modify notification read state or task lifecycle status.

---

### 114. Logical Notification Response

An authorized notification response shall contain sufficient safe information to display the notification.

Illustrative response:

```json
{
  "notificationId": "019b0000-0000-7000-8000-000000000001",
  "eventType": "TASK_ASSIGNED",
  "category": "TASK_MANAGEMENT",
  "title": "New Task Assigned",
  "summary": "TASK-000125 has been assigned to you.",
  "createdAt": "2026-12-08T17:30:00Z",
  "readAt": null,
  "destinationAvailable": true
}
```

The response shall not expose unrestricted database objects.

Protected related entity information shall only be returned when authorized.

Exact response schemas shall be finalized during API Design.

---

### 115. Notification Mass-Assignment Protection

The frontend shall not be permitted to create arbitrary notification records.

The backend shall reject unauthorized client-controlled values for:

- Recipient identity.
- Business event identity.
- Event type.
- Notification category.
- Notification creation timestamp.
- Related entity identity.
- Relationship identity.
- Notification ownership.
- Authorization override.
- Deduplication override.
- Email destination override.
- Email delivery state.
- Worker processing lease.

Notification creation shall originate from authorized backend business workflows.

---

### 116. Notification Concurrency Management

The software shall enforce concurrency protection for:

- Duplicate business mutations.
- Concurrent task reassignment.
- Concurrent completion decisions.
- Concurrent registration decisions.
- Concurrent query replies and lifecycle operations.
- Employee deletion.
- Employee role modification.
- Notification read-state operations.
- Individual notification deletion.
- Mark All as Read.
- Clear All notifications.
- Outbox event claiming.
- Worker lease renewal.
- Worker retry scheduling.

The first valid committed business operation shall determine the corresponding business notification effects.

Exact database lock ordering and transaction isolation shall be finalized during Database Design.

---

### 117. Notification Concurrency Matrix

| Concurrent scenario | Required behaviour |
|---|---|
| Same task generation submitted twice | One committed assignment effect |
| Admin and Head approve same request | One committed decision email |
| Approval and rejection execute concurrently | Notification follows committed decision |
| Query reply races with resolution | Notification follows valid committed operations |
| Task deletion races with modification | Only valid committed effects |
| Recipient deletion races with notification creation | Revalidate recipient eligibility |
| Mark as read races with deletion | Do not recreate deleted notification |
| Clear All races with new notification | Preserve notifications outside defined scope |
| Mark All as Read races with new notification | Preserve unread state outside defined scope |
| Two workers claim same email event | Atomic claim prevents simultaneous valid ownership |
| Expired worker attempts stale completion | Reject stale lease ownership update |

---

### 118. Idempotency Integration

Notification generation shall follow the approved 24-hour idempotency architecture.

The software shall:

- Associate notification effects with stable business event identities.
- Preserve applicable idempotency keys during retries.
- Validate canonical payload fingerprints.
- Prevent duplicate committed notification effects.
- Prevent duplicate committed email outbox effects.
- Revalidate current authorization during replay.
- Prevent deleted notifications from being recreated through valid replay.
- Reconcile uncertain transaction outcomes.
- Avoid blind replay beyond the approved retention period.

A legitimate new business operation shall use a new applicable mutation identity.

---

### 119. Unknown Business Transaction Outcome

When a business operation response is lost or times out:

1. Frontend preserves the applicable idempotency key.
2. Frontend does not assume the operation failed.
3. Backend reconciles the applicable committed outcome.
4. Authorized retries reuse the original key.
5. Existing committed notification effects remain unchanged.
6. Existing committed email outbox effects remain unchanged.
7. Frontend refreshes authoritative business information.
8. Frontend refreshes applicable notification information.

The software shall not create another notification merely because the original response was lost.

---

### 120. Employee Deletion and Notification Data

Permanent employee deletion shall remove the employee's ability to access their notification history.

The software shall:

- Revoke applicable sessions.
- Remove protected notification cache access.
- Prevent new ordinary notifications for the deleted account.
- Prevent previous notification access through a newly registered identity.
- Preserve other recipients' authorized notifications.
- Preserve applicable business event deduplication guarantees.
- Apply approved personal information protection requirements.

Exact physical deletion, anonymization and technical retention mechanisms shall be finalized during Database Design and Security Architecture.

---

### 121. Permanent Task Deletion and Existing Notifications

Permanent task deletion shall not leave accessible private task information inside retained notification records.

The software shall:

- Remove the linked task destination.
- Redact protected task information.
- Remove unauthorized private query metadata.
- Prevent retrieval of deleted task descriptions.
- Prevent retrieval of deleted completion remarks.
- Prevent retrieval of deleted private query content.
- Preserve only approved safe informational notification content.

Notification records shall not prevent required cascading deletion of task business records.

---

### 122. Notification Security Requirements

| Security risk | Required protection |
|---|---|
| Accessing another employee's notifications | Ownership authorization |
| Unauthorized task access through notification | Current task visibility validation |
| Private query metadata leakage | Relationship-based preview policy |
| Deleted task access | Destination invalidation |
| Hidden Completed task disclosure | Historical visibility policy |
| Recipient manipulation | Backend recipient determination |
| Duplicate notification generation | Transactional deduplication |
| Cross-account cache leakage | Account-scoped protected cache |
| OTP exposure | Separate protected security communication |
| Email credential exposure | Secure configuration and redaction |
| Stale worker updates | Processing lease fencing |
| Unauthorized bulk information | Recipient-scoped aggregation |
| Unsafe notification content | Controlled templates and safe rendering |
| Stale session access | Backend session validation |
| Unauthorized applicant access | Restricted applicant policy |

---

### 123. Technical Logging and Monitoring

The software shall monitor applicable notification and email delivery operations.

Technical monitoring may include:

- Notification persistence failure count.
- Email outbox backlog.
- Oldest eligible pending outbox event age.
- Email retry count.
- Terminal email delivery failures.
- Worker processing lease failures.
- Notification polling error rate.
- Notification API latency.
- Notification deduplication conflicts.
- Applicable transaction rollback counts.
- Synchronization revision persistence failures.

Technical logs shall exclude passwords, OTP values, session secrets and private query message content.

Operational alerts shall remain separate from ordinary employee notifications.

No employee-facing audit module shall be introduced.

---

### 124. Proposed Notification API Error Handling

| Error condition | Proposed code | HTTP status |
|---|---|---:|
| Authentication required | AUTHENTICATION_REQUIRED | 401 |
| Session invalid | SESSION_INVALID | 401 |
| Account ineligible | ACCOUNT_INELIGIBLE | 403 |
| Notification unavailable | NOTIFICATION_NOT_FOUND | 404 |
| Invalid notification filter | VALIDATION_ERROR | 400 |
| Destination unavailable | DESTINATION_UNAVAILABLE | 404 |
| Invalid mutation scope | INVALID_NOTIFICATION_OPERATION | 422 |
| Idempotency conflict | IDEMPOTENCY_CONFLICT | 409 |
| Rate limit exceeded | RATE_LIMIT_EXCEEDED | 429 |
| Temporary service failure | SERVICE_UNAVAILABLE | 503 |
| Unexpected failure | INTERNAL_ERROR | 500 |

Exact machine-readable error codes and response structures shall be finalized during API Design.

Error responses shall not disclose another employee's notification existence or protected business record information.

---

### 125. Acceptance Tests — Task Management Notifications

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-001 | Task successfully generated | Assigned employee notified |
| LLD-COR-010-TC-002 | Task generation fails | No notification |
| LLD-COR-010-TC-003 | Task title modified | Current employee notified |
| LLD-COR-010-TC-004 | Multiple task fields modified | One notification |
| LLD-COR-010-TC-005 | No-change task save | No notification |
| LLD-COR-010-TC-006 | Eligible unassigned task modified | No assignee notification |
| LLD-COR-010-TC-007 | Ordinary reassignment succeeds | Previous employee notified |
| LLD-COR-010-TC-008 | Ordinary reassignment succeeds | Replacement employee notified |
| LLD-COR-010-TC-009 | Same-employee reassignment attempted | No notification |
| LLD-COR-010-TC-010 | Reassignment prohibited by status | No notification |
| LLD-COR-010-TC-011 | Eligible assigned task deleted | Current employee notified |
| LLD-COR-010-TC-012 | Eligible unassigned task deleted | No assignee notification |
| LLD-COR-010-TC-013 | Eligible unassigned task recovered | Replacement employee notified |
| LLD-COR-010-TC-014 | Under Review task recovery attempted | No notification |
| LLD-COR-010-TC-015 | Automatic Current Assigner transfer | Head receives consolidated notification |
| LLD-COR-010-TC-016 | Assigned employee opens task | No notification |

---

### 126. Acceptance Tests — Completion Notifications

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-017 | Completion submitted | Current Assigner notified |
| LLD-COR-010-TC-018 | Completion accepted | Eligible assigned employee notified |
| LLD-COR-010-TC-019 | Completion rejected | Eligible assigned employee notified |
| LLD-COR-010-TC-020 | Completion resubmitted | Current Assigner notified |
| LLD-COR-010-TC-021 | Completion submission replayed | No duplicate notification |
| LLD-COR-010-TC-022 | Deleted employee's completion accepted | No deleted employee notification |
| LLD-COR-010-TC-023 | Deleted employee's completion rejected | No deleted employee notification |
| LLD-COR-010-TC-024 | Reopened task deliberately opened | No notification |
| LLD-COR-010-TC-025 | Unauthorized completion decision | No notification |
| LLD-COR-010-TC-026 | Conflicting completion decisions | Notification follows committed outcome |

---

### 127. Acceptance Tests — Private Query Notifications

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-027 | Employee creates query | Relationship assigner notified |
| LLD-COR-010-TC-028 | Assigner replies | Relationship employee notified |
| LLD-COR-010-TC-029 | Employee replies | Relationship assigner notified |
| LLD-COR-010-TC-030 | Employee resolves query | Other participant notified |
| LLD-COR-010-TC-031 | Assigner resolves query | Other participant notified |
| LLD-COR-010-TC-032 | Employee reopens query | Other participant notified |
| LLD-COR-010-TC-033 | Assigner reopens query | Other participant notified |
| LLD-COR-010-TC-034 | Unrelated Admin monitors task | No private query notification |
| LLD-COR-010-TC-035 | Unrelated Head monitors task | No private query notification |
| LLD-COR-010-TC-036 | Query notification displayed | No actual message content |
| LLD-COR-010-TC-037 | Reply notification displayed | No actual reply content |
| LLD-COR-010-TC-038 | Query viewed | No notification |
| LLD-COR-010-TC-039 | Assignment relationship becomes historical | No notification |
| LLD-COR-010-TC-040 | Replacement employee receives task | No previous query notifications inherited |
| LLD-COR-010-TC-041 | Head inherits Current Assigner responsibility | No previous query notifications inherited |
| LLD-COR-010-TC-042 | Query access lost | Protected preview redacted |

---

### 128. Acceptance Tests — Registration Notifications

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-043 | Initial registration submitted | Admin notified |
| LLD-COR-010-TC-044 | Initial registration submitted | Head notified |
| LLD-COR-010-TC-045 | Reapplication submitted | Admin notified |
| LLD-COR-010-TC-046 | Reapplication submitted | Head notified |
| LLD-COR-010-TC-047 | Reapplication notification created | New Request ID referenced |
| LLD-COR-010-TC-048 | Registration approved | Applicant approval email created |
| LLD-COR-010-TC-049 | Registration rejected | Applicant rejection email created |
| LLD-COR-010-TC-050 | Optional rejection reason provided | Excluded from email |
| LLD-COR-010-TC-051 | Applicant authenticates after rejection | Authorized reason available |
| LLD-COR-010-TC-052 | Reviewer approves request | Other reviewer receives revision update |
| LLD-COR-010-TC-053 | Reviewer rejects request | No additional reviewer notification |
| LLD-COR-010-TC-054 | Reapplication reuses valid verification | No unnecessary OTP |
| LLD-COR-010-TC-055 | Restricted applicant opens Notifications page | Access denied |
| LLD-COR-010-TC-056 | Concurrent conflicting registration decisions | Email follows committed decision |

---

### 129. Acceptance Tests — Employee Management and Bulk Notifications

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-057 | Employee role modified | Affected employee notified |
| LLD-COR-010-TC-058 | Manager modifies employee name | Affected employee notified |
| LLD-COR-010-TC-059 | Manager submits unchanged name | No notification |
| LLD-COR-010-TC-060 | Admin modifies own name | No notification |
| LLD-COR-010-TC-061 | Head modifies own name | No notification |
| LLD-COR-010-TC-062 | Employee deletion transfers eight tasks to one employee | One consolidated notification |
| LLD-COR-010-TC-063 | Tasks transferred to two employees | One applicable notification per recipient |
| LLD-COR-010-TC-064 | Three tasks become unassigned under one assigner | One consolidated notification |
| LLD-COR-010-TC-065 | Unassigned tasks belong to two assigners | Separate consolidated notifications |
| LLD-COR-010-TC-066 | Current Assigner responsibilities transferred to Head | Consolidated notification |
| LLD-COR-010-TC-067 | Same recipient has two different bulk event types | Separate event notifications |
| LLD-COR-010-TC-068 | Employee permanently deleted | No ordinary notification to deleted employee |
| LLD-COR-010-TC-069 | Bulk notification retrieved | Only authorized task effects exposed |
| LLD-COR-010-TC-070 | Bulk destination opened | Authorized filtered Task Log |
| LLD-COR-010-TC-071 | Deleted assigner would otherwise be recipient | Resolve final eligible Current Assigner |
| LLD-COR-010-TC-072 | Newly unassigned task remains Under Review | Notification does not grant recovery authority |

---

### 130. Acceptance Tests — Account Security Notifications

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-073 | Manager initiates email change | Affected employee notified |
| LLD-COR-010-TC-074 | Manager initiates email change | OTP sent to proposed address |
| LLD-COR-010-TC-075 | Employee initiates own email change | OTP sent to proposed address |
| LLD-COR-010-TC-076 | Email change successfully commits | Affected employee receives in-app notification |
| LLD-COR-010-TC-077 | Email change successfully commits | Previous address receives security email |
| LLD-COR-010-TC-078 | Email change successfully commits | New address receives security email |
| LLD-COR-010-TC-079 | Email verification fails | No successful-change alert |
| LLD-COR-010-TC-080 | Email change transaction rolls back | No successful-change notification |
| LLD-COR-010-TC-081 | Password changed successfully | In-app security notification |
| LLD-COR-010-TC-082 | Password changed successfully | Email security alert |
| LLD-COR-010-TC-083 | Password reset successfully | In-app security notification |
| LLD-COR-010-TC-084 | Password reset successfully | Email security alert |
| LLD-COR-010-TC-085 | Restricted applicant resets password | Email alert without employee notification access |
| LLD-COR-010-TC-086 | Password recovery requested | Applicable OTP email |
| LLD-COR-010-TC-087 | Ordinary login | No notification |
| LLD-COR-010-TC-088 | Ordinary logout | No notification |
| LLD-COR-010-TC-089 | OTP communication generated | OTP absent from ordinary notification records |
| LLD-COR-010-TC-090 | Security notification retrieved | No passwords or session secrets |

---

### 131. Acceptance Tests — Notification Interface

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-091 | Notification bell opened | Latest five notifications displayed |
| LLD-COR-010-TC-092 | Recipient has 12 unread notifications | Badge displays 12 |
| LLD-COR-010-TC-093 | Bell opened without selection | Read state unchanged |
| LLD-COR-010-TC-094 | Notification selected | Marked as read |
| LLD-COR-010-TC-095 | Already-read notification selected | No duplicate read effect |
| LLD-COR-010-TC-096 | Mark All as Read selected | Applicable unread records updated |
| LLD-COR-010-TC-097 | Unread filter selected | Only applicable unread records displayed |
| LLD-COR-010-TC-098 | Read filter selected | Only applicable read records displayed |
| LLD-COR-010-TC-099 | Category filter selected | Applicable category displayed |
| LLD-COR-010-TC-100 | Notification search performed | Authorized safe results |
| LLD-COR-010-TC-101 | Notification list loaded | Newest-first ordering |
| LLD-COR-010-TC-102 | Individual notification deleted | No confirmation required |
| LLD-COR-010-TC-103 | Clear All selected | Confirmation displayed |
| LLD-COR-010-TC-104 | Clear All cancelled | No deletion |
| LLD-COR-010-TC-105 | Clear All confirmed | Applicable personal notifications removed |
| LLD-COR-010-TC-106 | Notification deleted | Linked business record preserved |

---

### 132. Acceptance Tests — Ownership and Privacy

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-107 | Employee requests another employee's notification | Access denied |
| LLD-COR-010-TC-108 | Admin requests unrelated employee notification | Access denied |
| LLD-COR-010-TC-109 | Employee marks another recipient's notification read | Rejected |
| LLD-COR-010-TC-110 | Employee deletes another recipient's notification | Rejected |
| LLD-COR-010-TC-111 | Admin clears own registration notifications | Head's notifications preserved |
| LLD-COR-010-TC-112 | Task notification destination remains authorized | Navigation permitted |
| LLD-COR-010-TC-113 | Task permanently deleted | Destination unavailable |
| LLD-COR-010-TC-114 | Task reassigned and previous access lost | Protected preview restricted |
| LLD-COR-010-TC-115 | Linked Completed task becomes hidden | Protected information redacted |
| LLD-COR-010-TC-116 | Historical query remains authorized | Read-only destination available |
| LLD-COR-010-TC-117 | Historical query access lost | Protected metadata redacted |
| LLD-COR-010-TC-118 | Inaccessible notification selected | Mark read without unauthorized disclosure |
| LLD-COR-010-TC-119 | Deleted employee registers under new identity | Previous notifications inaccessible |
| LLD-COR-010-TC-120 | Notification search includes inaccessible query identifier | No unauthorized disclosure |

---

### 133. Acceptance Tests — Transactions and Idempotency

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-121 | Required notification persistence fails | Business transaction rolled back |
| LLD-COR-010-TC-122 | Required outbox persistence fails | Business transaction rolled back |
| LLD-COR-010-TC-123 | Required revision persistence fails | Business transaction rolled back |
| LLD-COR-010-TC-124 | Required idempotency persistence fails | Business transaction rolled back |
| LLD-COR-010-TC-125 | No eligible recipient exists | Otherwise valid operation commits |
| LLD-COR-010-TC-126 | Same business event replayed | No duplicate notification |
| LLD-COR-010-TC-127 | Same task legitimately modified again | New notification |
| LLD-COR-010-TC-128 | Notification deleted before original operation replay | Deleted notification not recreated |
| LLD-COR-010-TC-129 | Business response lost after commit | Existing outcome reconciled |
| LLD-COR-010-TC-130 | External email fails after commit | Business outcome preserved |
| LLD-COR-010-TC-131 | Duplicate recipient resolution | One applicable notification |
| LLD-COR-010-TC-132 | Same idempotency key with different payload | Conflict |
| LLD-COR-010-TC-133 | Authorization revoked before replay | Protected information not disclosed |
| LLD-COR-010-TC-134 | Frontend refresh fails after commit | Committed business outcome preserved |

---

### 134. Acceptance Tests — Outbox and Email Delivery

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-135 | Worker polls eligible event | Event processed |
| LLD-COR-010-TC-136 | Two workers attempt same claim | One valid processing owner |
| LLD-COR-010-TC-137 | Retryable provider failure | Retry scheduled |
| LLD-COR-010-TC-138 | Maximum five attempts exhausted | Terminal failure recorded |
| LLD-COR-010-TC-139 | Terminal email failure | Operational alert |
| LLD-COR-010-TC-140 | OTP expired before delivery check | Not delivered |
| LLD-COR-010-TC-141 | OTP superseded before delivery check | Not delivered |
| LLD-COR-010-TC-142 | OTP consumed before delivery check | Not delivered |
| LLD-COR-010-TC-143 | Worker lease expires | Eligible event may be reclaimed |
| LLD-COR-010-TC-144 | Previous worker attempts stale update | Rejected |
| LLD-COR-010-TC-145 | Provider accepts email | Provider acceptance recorded |
| LLD-COR-010-TC-146 | Provider accepts email | No unsupported inbox delivery guarantee |
| LLD-COR-010-TC-147 | Email delivery retry | No duplicate in-app notification |
| LLD-COR-010-TC-148 | Technical logs inspected | No OTP or credential exposure |

---

### 135. Acceptance Tests — Synchronization and Cache Management

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-010-TC-149 | Authorized foreground session | Three-second notification polling |
| LLD-COR-010-TC-150 | Business revision synchronization | Five-second interval |
| LLD-COR-010-TC-151 | Browser tab becomes hidden | Polling paused |
| LLD-COR-010-TC-152 | Window regains focus | Notification refresh |
| LLD-COR-010-TC-153 | Network reconnects | Notification refresh |
| LLD-COR-010-TC-154 | Employee logs out | Polling stopped and cache cleared |
| LLD-COR-010-TC-155 | Session expires | Polling stopped and protected cache cleared |
| LLD-COR-010-TC-156 | Account changes | Previous account data cleared |
| LLD-COR-010-TC-157 | Obsolete response arrives after logout | Protected cache not repopulated |
| LLD-COR-010-TC-158 | Notification marked read in another session | Applicable state synchronized |
| LLD-COR-010-TC-159 | Notification deleted in another session | Applicable cache synchronized |
| LLD-COR-010-TC-160 | Mark All as Read races with new notification | Out-of-scope new notification remains unread |
| LLD-COR-010-TC-161 | Clear All races with new notification | Out-of-scope new notification preserved |
| LLD-COR-010-TC-162 | Optimistic read-state mutation fails | Safe rollback or reconciliation |
| LLD-COR-010-TC-163 | Polling request fails | Controlled retry |
| LLD-COR-010-TC-164 | Notification polling executes | No notification generated |

The finalized correction contains 164 unique numbered acceptance test cases.

---

### 136. Backend Unit Testing

Jest unit tests shall cover:

- NotificationEventRegistry.
- NotificationRecipientPolicy.
- NotificationAccessPolicy.
- NotificationPreviewPolicy.
- NotificationDestinationService.
- NotificationFactory.
- NotificationAggregationService.
- NotificationDeduplicationService.
- Recipient eligibility.
- Event classification.
- Bulk grouping.
- Safe content generation.
- Private query privacy.
- Notification ownership.
- OTP delivery eligibility.
- Email retry policy.
- Worker lease validation.
- Applicable synchronization scope determination.

---

### 137. Backend Integration Testing

Testcontainers and Supertest integration tests shall cover:

- PostgreSQL notification persistence.
- Business transaction integration.
- Required notification rollback.
- Required email outbox rollback.
- Recipient eligibility revalidation.
- Notification deduplication.
- Concurrent business mutations.
- Notification ownership enforcement.
- Notification read-state operations.
- Individual deletion.
- Clear All.
- Bulk notification consolidation.
- Private query preview redaction.
- Employee deletion.
- Task deletion.
- Registration decision emails.
- Session invalidation.
- Email outbox claiming.
- Worker lease fencing.
- Retry scheduling.
- Synchronization revision persistence.

---

### 138. Frontend Unit Testing

Vitest and React Testing Library tests shall cover:

- Notification bell.
- Latest five notification previews.
- Unread count.
- Notification category filters.
- Read-state filters.
- Search.
- Notification ordering.
- Individual mark as read.
- Mark All as Read.
- Individual deletion.
- Clear All confirmation.
- Cancelled Clear All.
- Safe unavailable destination feedback.
- Notification preview redaction.
- Account-scoped cache behaviour.
- Optimistic read-state rollback.
- Session invalidation.
- Polling lifecycle.

---

### 139. End-to-End Testing

Playwright end-to-end tests shall cover:

- Task generation notification.
- Task modification notification.
- Task reassignment notifications.
- Task deletion notification.
- Task recovery notification.
- Completion submission.
- Completion acceptance.
- Completion rejection.
- Completion resubmission.
- Private query creation.
- Private query replies.
- Query resolution and reopening.
- Registration submission.
- Registration reapplication.
- Registration approval.
- Registration rejection.
- Employee role modification.
- Manager-initiated profile modification.
- Employee deletion with transfer.
- Employee deletion without transfer.
- Consolidated notification effects.
- Password change.
- Password recovery.
- Email modification.
- Notification navigation.
- Notification read-state management.
- Notification deletion.
- Cross-session synchronization.
- Permission changes.
- Deleted identity isolation.

---

### 140. Performance Testing

k6 performance testing shall evaluate:

- Notification summary retrieval latency.
- Unread count retrieval latency.
- Latest five notification retrieval latency.
- Notification list pagination.
- Notification search.
- Notification category filtering.
- Concurrent notification polling.
- Concurrent business revision polling.
- Notification creation overhead.
- Bulk notification aggregation overhead.
- Notification read-state mutations.
- Clear All operations.
- Outbox processing throughput.
- Worker claim contention.
- Notification revision persistence overhead.

Testing shall follow the approved NFR targets.

The software shall validate the normal 100-concurrent-user target and the separate 200-user stress scenario.

The notification availability target shall remain within five seconds under applicable normal foreground operating conditions.

---

### 141. Features Explicitly Excluded

This correction shall not introduce:

- Browser push notifications.
- Native mobile push notifications.
- SMS notifications.
- WhatsApp notifications.
- Telegram notifications.
- Scheduled reminders.
- Task deadline reminders.
- Overdue notifications.
- Employee notification preferences.
- Category muting.
- Notification subscription management.
- Notification broadcasting.
- Organization-wide announcements.
- Notification forwarding.
- Notification export.
- Notification attachments.
- Notification comments.
- Notification editing.
- Administrative access to personal notification histories.
- Separate notification audit pages.
- Separate bulk notification details pages.
- Actual private query message previews.
- Automatic notification expiration.
- Notification-generated task status changes.
- WebSocket infrastructure solely for notifications.
- Independent notification microservices.
- External email delivery for ordinary task-related operations.
- Additional notification categories outside the approved six categories.

---

### 142. Cross-Correction Dependencies

LLD Correction 10 shall remain consistent with all previously approved LLD corrections.

| Correction  | Dependency                                                                      |
| ----------- | ------------------------------------------------------------------------------- |
| LLD-COR-001 | Password policy and password security alerts                                    |
| LLD-COR-002 | Transactional notification persistence and email outbox processing              |
| LLD-COR-003 | Unassigned Under Review task verification and recovery                          |
| LLD-COR-004 | Private query communication, relationship privacy and counterpart notifications |
| LLD-COR-005 | Frontend cache invalidation, polling and revision synchronization               |
| LLD-COR-006 | Task deletion and reassignment restrictions                                     |
| LLD-COR-007 | Profile modification, email verification and account security                   |
| LLD-COR-008 | Task generation validation and assignment notifications                         |
| LLD-COR-009 | Registration reapplication and reviewer notifications                           |

Notification functionality shall not override any previously approved business permission, task lifecycle restriction, account eligibility rule or private query access policy.

---

### 143. Email OTP Timing Reconciliation

The following requirements shall be authoritative across LLD Corrections 7 and 10:

- Pending email change request validity: 24 hours.
- Individual OTP challenge validity: five minutes from server-side issuance.
- OTP length: six digits.
- Minimum resend interval: 60 seconds.
- Maximum failed verification attempts: five per challenge.
- OTP resend shall invalidate the previous challenge.
- OTP resend shall not extend the pending email change request.
- OTP delivery delay shall not extend challenge validity.
- Expired, superseded or consumed challenges shall not be accepted.
- Expired pending email change requests shall require new authorized initiation.
- Recent reauthentication of the initiating employee shall remain mandatory.
- The affected employee shall verify manager-initiated email changes.

The effective expiration of an email change OTP shall be the earlier of its individual challenge expiration and the pending email change request expiration.

The background worker shall validate both expiration boundaries before initiating OTP delivery.

The backend shall independently revalidate both expiration boundaries during verification and before successful email modification commits.

---

### 144. Transactional Persistence Clarification

All required in-app notifications and email outbox events shall be persisted before the corresponding business transaction commits.

Applicable business records, notification records, email outbox events, synchronization revisions and idempotency results shall participate in the same PostgreSQL transaction.

Notification records shall become available to authorized readers only after successful transaction commit.

Email outbox events shall become available to eligible background workers only after successful transaction commit.

External email provider communication shall occur outside the business transaction.

Required notification persistence failure before commit shall cause the entire applicable transaction to roll back.

External email delivery failure after commit shall not reverse the committed business operation.

This section shall supersede any wording in Correction 10 suggesting that required notification records are first created after transaction commit.

---

### 145. Additional Reconciliation Acceptance Tests

The following 12 tests supplement the 164 cases specified in this correction, for a total of 176.

| Test ID            | Scenario                                                 | Expected result                                                             |
| ------------------ | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| LLD-COR-010-TC-165 | OTP issued during valid pending email change request     | OTP expires after five minutes or at request expiry, whichever occurs first |
| LLD-COR-010-TC-166 | OTP resent before pending request expires                | Previous OTP invalidated; request expiry unchanged                          |
| LLD-COR-010-TC-167 | Pending request expires before OTP expires               | OTP verification rejected                                                   |
| LLD-COR-010-TC-168 | Worker encounters expired pending email change request   | OTP delivery not initiated                                                  |
| LLD-COR-010-TC-169 | OTP email delivery delayed                               | Challenge validity not extended                                             |
| LLD-COR-010-TC-170 | Email change request expires                             | New authorized initiation required                                          |
| LLD-COR-010-TC-171 | Notification persisted inside uncommitted transaction    | Notification unavailable to independent authorized readers                  |
| LLD-COR-010-TC-172 | Business transaction successfully commits                | Notification becomes available                                              |
| LLD-COR-010-TC-173 | Email outbox event exists inside uncommitted transaction | Worker cannot claim uncommitted event                                       |
| LLD-COR-010-TC-174 | Required notification persistence fails before commit    | Business changes rolled back                                                |
| LLD-COR-010-TC-175 | Transaction rolls back after notification persistence    | Notification and business changes both absent                               |
| LLD-COR-010-TC-176 | Email delivery fails after successful commit             | Business outcome preserved and retry policy applied                         |

The revised Correction 10 contains 176 specified acceptance test cases.

These are implementation acceptance requirements, not executed test results.

---

### 146. Pending Database Design Decisions

The following technical decisions shall be finalized during Database Design:

- Physical notification table structure.
- Notification category and event enum definitions.
- Business event identity representation.
- Notification recipient foreign keys.
- Related entity reference representation.
- Private query relationship references.
- Bulk notification affected-task associations.
- Notification deduplication constraints.
- Deduplication retention following notification deletion.
- Notification ordering indexes.
- Unread notification indexes.
- Notification search strategy.
- Notification revision storage.
- Notification synchronization cursor strategy.
- Mark All as Read transaction cutoff.
- Clear All transaction cutoff.
- Notification deletion concurrency handling.
- Employee deletion notification retention.
- Task deletion notification redaction.
- Email outbox table structure.
- Email outbox processing indexes.
- Worker claim and lease fencing.
- Email delivery attempt representation.
- Sensitive OTP delivery payload protection.
- Pending email change and OTP expiration constraints.
- Transaction isolation and lock ordering.
- Applicable database migration requirements.

These pending decisions shall not modify approved business behaviour.

---

### 147. Pending API Design Decisions

The following shall be finalized during API Design:

- Exact notification endpoint paths.
- Request and response schemas.
- Notification pagination.
- Notification search parameters.
- Category filter contracts.
- Read-state filter contracts.
- Notification summary response.
- Notification revision synchronization response.
- Mark All as Read request scope.
- Clear All request scope.
- Authorized destination response.
- Bulk destination filter representation.
- Notification unavailable response.
- Idempotency request headers.
- Concurrency conflict responses.
- Machine-readable error codes.
- Rate-limiting responses.
- OpenAPI documentation.

---

### 148. Pending Security Architecture Decisions

The following shall be finalized during Security Architecture:

- Recent reauthentication freshness duration.
- Email change challenge protection.
- OTP secure storage and verification.
- OTP delivery payload encryption.
- Sensitive outbox payload retention.
- Account security email templates.
- Public password recovery enumeration protection.
- Email and OTP technical rate limits.
- Notification preview redaction enforcement.
- Notification search privacy enforcement.
- Worker credential access.
- Resend API credential management.
- Session revocation enforcement.
- Protected logging and monitoring.
- Employee deletion personal information handling.

---

### 149. Pending Infrastructure Decisions

The following shall be finalized during Infrastructure and Deployment Design:

- Resend service configuration.
- Email sending domain.
- SPF, DKIM and DMARC configuration.
- Worker replica count.
- Worker lease renewal interval.
- Exact exponential retry intervals.
- Outbox monitoring thresholds.
- Terminal delivery failure alert destination.
- Notification polling infrastructure capacity.
- Database connection pool sizing.
- Performance monitoring.
- Database failover behaviour.
- Outbox recovery following database restoration.
- Operational incident response procedures.

---

### 150. Master LLD Integration Requirements

The master LLD shall be updated to incorporate:

1. The complete approved notification event registry.
2. The six approved notification categories.
3. Exact notification recipient rules.
4. Consolidated bulk notification behaviour.
5. Unassigned task notification requirements.
6. Private query notification privacy.
7. Registration approval and rejection email requirements.
8. Registration reapplication notification requirements.
9. Employee profile modification notifications.
10. Password change and reset security alerts.
11. Email change request and OTP timing reconciliation.
12. Notification persistence before transaction commit.
13. Notification availability after transaction commit.
14. Email outbox delivery after transaction commit.
15. Notification ownership and destination authorization.
16. Notification retention and deletion.
17. Notification deduplication.
18. Notification polling and cache synchronization.
19. Notification concurrency requirements.
20. Complete acceptance testing requirements.

Conflicting statements in the original master LLD shall be replaced rather than retained as competing requirements.

---

### 151. Architecture Diagram Integration Requirements

The following architecture and workflow diagrams shall be updated where applicable:

- High-level system architecture.
- Low-level component architecture.
- Business transaction architecture.
- Notification generation architecture.
- Email outbox architecture.
- Background worker architecture.
- Task generation workflow.
- Task reassignment workflow.
- Task deletion workflow.
- Unassigned task recovery workflow.
- Completion verification workflow.
- Private query lifecycle.
- Registration approval workflow.
- Registration reapplication workflow.
- Employee deletion workflow.
- Employee role modification workflow.
- Profile modification workflow.
- Email change verification workflow.
- Password recovery workflow.
- Frontend cache synchronization architecture.
- Notification destination authorization workflow.

The diagrams shall preserve the approved modular monolith architecture.

No additional business modules or deployment services shall be introduced solely to represent these corrections.

---

### 152. Design-Level Definition of Done

Correction 10 shall be considered fully integrated at the design level only when:

- All approved notification decisions are documented.
- The complete event and recipient registry is documented.
- All six categories are documented.
- Bulk notification consolidation is documented.
- Private query privacy rules are consistent.
- Notification destination authorization is consistent.
- Email OTP timing is reconciled with Correction 7.
- Transactional persistence timing is reconciled with Correction 2.
- The previously missing ending is completed.
- All ten corrections are incorporated into the master LLD.
- Applicable architecture diagrams are updated.
- Conflicting legacy requirements are removed.
- Remaining technical decisions are explicitly deferred to their appropriate development stages.
- A final cross-correction consistency review is completed.
- The revised master LLD receives final design approval.

---

### 153. Implementation-Level Definition of Done

Notification implementation shall be considered complete only when:

- Required backend components are implemented.
- Required database structures and constraints are implemented.
- Approved notification API contracts are implemented.
- Notification recipient policies are enforced.
- Notification ownership is enforced.
- Private query notification privacy is enforced.
- Required notifications are transactionally persisted.
- Required email outbox events are transactionally persisted.
- Email worker processing is implemented.
- Retry and processing lease protection are implemented.
- Notification polling is implemented.
- Cache synchronization is implemented.
- Notification bell displays the latest five notifications.
- Notification page functionality is implemented.
- Individual deletion requires no confirmation.
- Clear All requires confirmation.
- All applicable acceptance tests pass.
- Security testing passes.
- Concurrency testing passes.
- Performance testing satisfies approved NFR targets.
- Critical implementation defects are resolved.

---

### 154. Production Approval Requirements

Design approval shall not constitute production approval.

Production approval shall remain pending until:

- Implementation is complete.
- Database migrations are validated.
- Backend unit tests pass.
- Backend integration tests pass.
- Frontend unit tests pass.
- End-to-end tests pass.
- Authorization tests pass.
- Private query privacy tests pass.
- Transaction rollback tests pass.
- Notification deduplication tests pass.
- OTP security tests pass.
- Email outbox retry tests pass.
- Worker concurrency tests pass.
- Performance tests pass.
- Backup and recovery tests pass.
- Security assessment is completed.
- Critical and high-risk unresolved defects are addressed.
- User acceptance testing is completed.
- Production infrastructure is validated.
- Deployment readiness is approved.
- Final production authorization is provided.

---

### 155. Final Approval Status

| Approval category                   | Status                                 |
| ----------------------------------- | -------------------------------------- |
| Notification business decisions     | Approved                               |
| Notification event registry         | Approved at specification level        |
| Notification recipient rules        | Approved at specification level        |
| Bulk notification strategy          | Approved                               |
| Notification categories             | Approved                               |
| Notification interface behaviour    | Approved                               |
| Private query notification content  | Approved                               |
| Email OTP reconciliation            | Documented; master integration pending |
| Transactional timing reconciliation | Documented; master integration pending |
| Correction 10 missing ending        | Completed                              |
| Master LLD integration              | Pending                                |
| Architecture diagram integration    | Pending                                |
| Final design approval               | Conditional                            |
| Implementation                      | Pending                                |
| Acceptance testing                  | Pending                                |
| Production approval                 | Pending                                |

---

### 156. Final Authoritative Statement

LLD Correction 10 establishes the approved notification business rules, recipient policies, delivery channels, privacy requirements, notification management functionality, transactional persistence requirements and background email processing architecture.

All ten LLD correction decisions have been accepted at the specification level.

Final LLD approval shall remain conditional until the master LLD and applicable architecture diagrams are updated and the complete revised design is reviewed.

Production approval shall remain pending implementation, successful testing, security validation, performance validation and final production authorization.

No design specification, acceptance test definition or theoretical performance calculation shall be represented as evidence of successful implementation.

**Correction ID:** LLD-COR-010

**Final status:** Conditionally Approved at Design Level — Consolidated Master and Replacement Diagrams Prepared; Final Integrated Review Pending.

**END OF LLD CORRECTION 10.**



## 19. Module 12 — Profile


### 19.1 Purpose

Manage authorized current-account information and profile operations.

### 19.2 Internal Components

Component

Responsibility

ProfileController

Profile endpoints

ProfileReadService

Current profile retrieval

ProfileWriteService

Authorized profile changes

ProfileModificationPolicy

Profile restrictions

ProfileRepository

Profile persistence

### 19.3 Method Responsibilities

getMyProfile()

updateMyProfile()

requestEmailChange()

verifyEmailChange()

getAccountInformation()


<a id="cor-007"></a>

## LLD CORRECTION 7 — PROFILE MODIFICATION PERMISSIONS

**Correction ID:** LLD-COR-007  
**Status:** Approved and Finalized  
**Priority:** Medium  
**Category:** Profile Management, Role-Based Authorization, Account Security, Data Integrity and Session Management.

---

### 1. Purpose

This correction establishes the complete implementation requirements governing employee profile modification, self-profile permissions, authorized administrative profile modification, email verification, password modification and associated account security operations.

The correction shall ensure consistent enforcement across:

- My Profile.
- Employee Management.
- Authentication.
- Authorization.
- Account Security.
- Email Verification.
- Google Authentication.
- Password Management.
- Session Management.
- Notification Management.
- Frontend Architecture.
- Backend Architecture.
- Database Transactions.
- Concurrency Management.
- Idempotency.
- Frontend Cache Invalidation.
- Cross-Session Synchronization.

This correction shall supersede incomplete or conflicting profile modification descriptions in the original Low-Level Design.

---

### 2. Approved Implementation Decisions

| Decision | Finalized requirement |
|---|---|
| Admin self-profile modification | Full Name and Email Address |
| HOD (Head) self-profile modification | Full Name and Email Address |
| HOD self-profile modification | Full Name and Email Address read-only |
| Member self-profile modification | Full Name and Email Address read-only |
| Administrative profile modification | Admin and HOD (Head) may modify eligible HOD and Member profiles |
| Administrator-initiated email verification | Affected employee verifies proposed new email |
| Email change reauthentication | Required for initiating employee in all email change operations |
| Pending email change validity | 24 hours |
| OTP validity | 5 minutes |
| Full Name minimum length | 1 character after trimming |
| Full Name maximum length | 100 characters |
| Duplicate employee names | Permitted |
| Email uniqueness | Mandatory |
| Email security alerts | Previous and new verified email addresses |
| Email change session revocation | All target employee sessions |
| Full Name change session revocation | Not required |
| Prohibited frontend actions | Hidden |
| Business mutation strategy | Confirmed updates |
| Transactional notifications | Mandatory where applicable |
| Transactional synchronization revisions | Mandatory where applicable |
| Additional requirements | None |

---

### 3. Fundamental Business Principles

The software shall enforce the following principles:

1. Every active employee shall be permitted to view their own profile.
2. Profile viewing authority shall not automatically grant profile modification authority.
3. Self-profile modification permissions shall depend on the employee's current role.
4. Admin and HOD (Head) shall be permitted to modify their own Full Name and Email Address.
5. HOD and Member shall not be permitted to modify their own Full Name or Email Address.
6. Admin and HOD (Head) shall retain approved authority to modify eligible HOD and Member profiles.
7. Protected default accounts shall not modify each other's profiles.
8. Employee identity shall remain immutable.
9. Email modification shall require ownership verification.
10. Every email change initiation shall require recent reauthentication of the initiating employee.
11. Administrative email modification shall require verification by the affected employee.
12. Email modification shall not automatically modify external authentication identities.
13. Password modification shall remain separate from ordinary profile modification.
14. Employees shall not modify their own roles.
15. Administrators shall not directly modify another employee's password.
16. Profile modification shall not alter existing task ownership or assignment relationships.
17. Historical registration records shall remain preserved.
18. Backend authorization shall remain mandatory.
19. Frontend restrictions shall not replace backend authorization.
20. Critical account modifications shall remain transactionally consistent.

---

### 4. Approved Employee Roles

The software shall retain the following four roles:

- Admin.
- HOD (Head).
- HOD.
- Member.

No additional employee role shall be introduced.

Profile modification permissions shall be determined using the employee's authoritative current role rather than an outdated session claim or frontend role value.

---

### 5. Self-Profile Permission Matrix

| Operation | Admin | HOD (Head) | HOD | Member |
|---|---|---|---|---|
| View own profile | Yes | Yes | Yes | Yes |
| Modify own Full Name | Yes | Yes | No | No |
| Initiate own email change | Yes | Yes | No | No |
| Verify authorized pending email change | Yes | Yes | Yes | Yes |
| Change own established local password | Yes | Yes | Yes | Yes |
| Recover own local password | Yes | Yes | Yes | Yes |
| Modify own role | No | No | No | No |
| Modify own Employee ID | No | No | No | No |
| Modify own Registration Date | No | No | No | No |
| Modify own Approval Date | No | No | No | No |
| Modify own Account Status | No | No | No | No |
| Delete own account | No | No | No | No |
| Logout | Yes | Yes | Yes | Yes |

Verification of an administrator-initiated email change shall not constitute independent email modification authority for HOD or Member.

HOD and Member shall only verify the specific proposed email address selected by an authorized Admin or HOD (Head).

---

### 6. Administrative Profile Modification Matrix

| Target employee | Admin | HOD (Head) | HOD | Member |
|---|---|---|---|---|
| Admin | Own profile only | Prohibited | Prohibited | Prohibited |
| HOD (Head) | Prohibited | Own profile only | Prohibited | Prohibited |
| HOD | Permitted | Permitted | Prohibited | Prohibited |
| Member | Permitted | Permitted | Prohibited | Prohibited |

Administrative profile modification shall occur through the approved Employee Management functionality.

Self-profile modification shall occur through My Profile.

Pending applicants, rejected applicants and permanently deleted employees shall not be eligible targets of ordinary Employee Management profile modification.

---

### 7. Administrative Field Modification Permissions

| Employee field | Admin or Head managing eligible HOD or Member |
|---|---|
| Full Name | Permitted |
| Email Address | Permitted through verified email change workflow |
| Role | Permitted through separate role modification workflow |
| Employee ID | Prohibited |
| Registration Date | Prohibited |
| Approval Date | Prohibited |
| Approved By | Prohibited |
| Password | Prohibited |
| Password Hash | Prohibited |
| Google Authentication Identity | Prohibited through ordinary profile modification |
| Session Secrets | Prohibited |
| Account Status | No direct modification |

Permanent employee deletion shall remain a separate authorized workflow.

Role modification shall continue to follow all previously approved eligibility, workload and automatic Current Assigner transfer requirements.

---

### 8. Protected Default Account Restrictions

Admin and HOD (Head) shall remain protected default accounts.

Neither account shall be permitted to modify the other account's:

- Full Name.
- Email Address.
- Password.
- Role.
- Employee ID.
- Authentication credentials.
- Account Status.
- Google authentication identity.

Neither account shall be permitted to permanently delete the other protected default account.

Both accounts shall retain approved authority to modify their own permitted profile information.

Protected account restrictions shall be enforced at both the backend authorization layer and the transaction-level validation layer.

---

### 9. My Profile Information

The My Profile page shall display applicable employee information according to the approved interface specification.

Information may include:

- Employee ID.
- Full Name.
- Email Address.
- Employee Role.
- Registration Date.
- Account Status.
- Authentication Method.

The software shall not expose:

- Password hashes.
- OTP verification representations.
- Session secrets.
- Google authentication tokens.
- Internal security credentials.
- Private authorization metadata.

No additional profile fields shall be introduced through this correction.

---

### 10. Frontend Profile Action Availability

#### 10.1 Admin

The Admin My Profile interface shall provide:

- View Profile.
- Edit Full Name.
- Change Email.
- Change Password, where applicable.
- Logout.

#### 10.2 HOD (Head)

The HOD (Head) My Profile interface shall provide:

- View Profile.
- Edit Full Name.
- Change Email.
- Change Password, where applicable.
- Logout.

#### 10.3 HOD

The HOD My Profile interface shall provide:

- View Profile.
- Change Password, where applicable.
- Verify an authorized pending email change, where applicable.
- Logout.

Full Name and Email Address shall remain read-only.

Independent Edit Profile and Change Email actions shall remain hidden.

#### 10.4 Member

The Member My Profile interface shall provide:

- View Profile.
- Change Password, where applicable.
- Verify an authorized pending email change, where applicable.
- Logout.

Full Name and Email Address shall remain read-only.

Independent Edit Profile and Change Email actions shall remain hidden.

#### 10.5 Authentication Method Restrictions

Google-only accounts without established local password credentials shall not receive an ordinary local Change Password action.

The frontend shall follow authoritative backend action availability.

---

### 11. Profile Information Classification

| Information | Classification | Modification mechanism |
|---|---|---|
| Full Name | Profile information | Authorized profile modification |
| Email Address | Identity and security information | Verified email change |
| Password | Authentication credential | Account Security |
| Role | Authorization information | Employee role modification |
| Employee ID | System-managed identity | Immutable |
| Registration Date | Historical metadata | Immutable |
| Approval Date | Historical metadata | Immutable |
| Approved By | Historical metadata | Immutable |
| Account Status | System-managed information | Approved account lifecycle |
| Google Identity | External authentication identity | Secure identity linking |
| Session Information | Security information | Session Management |

A generic profile modification request shall not be capable of modifying security credentials, employee roles or system-managed information.

---

### 12. Full Name Validation

The approved Full Name validation requirements shall be:

| Validation parameter | Finalized requirement |
|---|---|
| Required | Yes |
| Minimum length | 1 character after trimming |
| Maximum length | 100 characters |
| Leading whitespace | Trimmed |
| Trailing whitespace | Trimmed |
| Internal spaces | Permitted |
| Unicode characters | Permitted |
| Apostrophes | Permitted |
| Hyphens | Permitted |
| Control characters | Prohibited |
| Duplicate employee names | Permitted |
| Empty value | Rejected |
| Whitespace-only value | Rejected |

Frontend and backend validation shall use consistent shared validation requirements.

The backend shall remain authoritative.

The software shall not require employee names to be unique.

Exact Unicode length-counting and normalization implementation shall be finalized consistently across shared validation schemas during API Design.

---

### 13. Self-Initiated Full Name Modification

Only Admin and HOD (Head) shall be permitted to independently modify their own Full Name.

#### 13.1 Workflow

1. Employee opens My Profile.
2. Employee selects the authorized Full Name modification action.
3. Employee enters the updated Full Name.
4. Frontend validates the submitted value.
5. Employee submits the modification.
6. Backend authenticates the requesting employee.
7. Backend validates current account eligibility.
8. Backend validates self-modification authority.
9. Backend begins the applicable transaction.
10. Backend retrieves the authoritative employee record.
11. Backend revalidates employee role and account eligibility.
12. Backend validates the expected employee version.
13. Backend validates and normalizes the submitted Full Name.
14. Backend detects whether an actual modification exists.
15. Backend updates the Full Name where applicable.
16. Backend increments the applicable employee version.
17. Backend persists required synchronization revisions.
18. Backend persists applicable idempotency information.
19. Database transaction commits.
20. Frontend refreshes affected profile and identity information.
21. Success feedback is displayed.

#### 13.2 Restrictions

The operation shall not modify:

- Email Address.
- Employee Role.
- Employee ID.
- Password.
- Registration history.
- Account Status.
- Task relationships.

Full Name modification shall not require session revocation solely because the name has changed.

---

### 14. Administrative Full Name Modification

Admin and HOD (Head) shall be permitted to modify the Full Name of eligible HOD and Member accounts.

#### 14.1 Workflow

1. Authorized employee opens Employee Management.
2. Authorized employee selects an eligible HOD or Member.
3. Software displays permitted modification actions.
4. Authorized employee selects Full Name modification.
5. Authorized employee enters the updated Full Name.
6. Frontend validates the submitted information.
7. Authorized employee submits the modification.
8. Backend authenticates the initiating employee.
9. Backend validates Employee Management authority.
10. Backend validates target employee eligibility.
11. Backend begins the applicable transaction.
12. Backend retrieves required employee records.
13. Backend revalidates initiating employee authority.
14. Backend revalidates target employee eligibility.
15. Backend validates the expected employee version.
16. Backend validates and normalizes the Full Name.
17. Backend detects whether an actual modification exists.
18. Backend updates the target employee's Full Name.
19. Backend increments the applicable employee version.
20. Backend persists the required affected-employee notification.
21. Backend persists required synchronization revisions.
22. Backend persists applicable idempotency information.
23. Database transaction commits.
24. Frontend refreshes applicable employee information.
25. Affected authorized sessions detect the profile modification.
26. Success feedback is displayed.

#### 14.2 Restrictions

Administrative Full Name modification shall not require approval from the affected employee.

Administrative Full Name modification shall not revoke the affected employee's sessions solely because their name has changed.

The affected employee shall receive the applicable in-app notification.

---

### 15. No-Change Full Name Modification

If the submitted normalized Full Name is identical to the authoritative current Full Name:

- No business modification shall occur.
- No employee version increment shall occur.
- No profile modification notification shall be generated.
- No business synchronization revision shall be incremented.
- No session shall be revoked.
- No task relationship shall be modified.
- No historical information shall be modified.

The software may return a successful no-change result.

Applicable request-level idempotency information may still be maintained without creating a business modification.

---

### 16. Email Modification Principles

Email modification shall be treated as a security-sensitive account operation.

The software shall require:

1. Valid authenticated session.
2. Active eligible employee account.
3. Applicable email modification authority.
4. Recent reauthentication of the initiating employee.
5. Valid proposed email address.
6. Preliminary email availability validation.
7. Pending email change request.
8. Verification of the proposed email address.
9. Current target employee eligibility.
10. Current initiating employee authority.
11. Transaction-level email uniqueness validation.
12. Single-use verification challenge consumption.
13. Successful transaction commit.
14. Target employee session revocation.
15. Required security notifications.
16. Required synchronization revisions.

The existing verified email address shall remain authoritative until successful verification and transaction commit.

---

### 17. Email Modification Authority

| Initiating employee | Target employee | Permitted |
|---|---|---|
| Admin | Own account | Yes |
| HOD (Head) | Own account | Yes |
| Admin | Eligible HOD | Yes |
| Admin | Eligible Member | Yes |
| HOD (Head) | Eligible HOD | Yes |
| HOD (Head) | Eligible Member | Yes |
| HOD | Own account | No |
| Member | Own account | No |
| Admin | HOD (Head) | No |
| HOD (Head) | Admin | No |
| HOD | Another employee | No |
| Member | Another employee | No |

HOD and Member shall retain authority to complete verification of an authorized administrator-initiated email change without receiving independent authority to select or modify the proposed address.

---

### 18. Mandatory Recent Reauthentication

Every email change initiation shall require recent reauthentication of the initiating employee.

This requirement shall apply to:

- Admin changing their own email.
- HOD (Head) changing their own email.
- Admin initiating an eligible employee email change.
- HOD (Head) initiating an eligible employee email change.

#### 18.1 Local Authentication Accounts

Employees with established local credentials may complete reauthentication using their existing password.

The backend shall verify the credential against the protected stored password hash.

#### 18.2 Google Authentication Accounts

Google-only accounts shall complete recent Google reauthentication using the verified linked Google identity.

The software shall not require a nonexistent local password.

#### 18.3 Reauthentication Restrictions

The software shall not accept:

- Client-controlled reauthentication flags.
- Unverified Google identity information.
- Another employee's credentials.
- Expired reauthentication proof.
- Reauthentication proof issued for an unrelated employee.
- Reauthentication proof that has been invalidated by an applicable security event.

The exact reauthentication freshness period and proof implementation shall be finalized during Security Architecture.

---

### 19. Self-Initiated Email Change Workflow

This workflow shall apply only to Admin and HOD (Head).

1. Employee opens My Profile.
2. Employee selects Change Email.
3. Employee enters the proposed new email address.
4. Frontend validates email format.
5. Backend authenticates the employee.
6. Backend validates email modification authority.
7. Employee completes recent reauthentication.
8. Backend validates proposed email availability.
9. Backend creates the pending email change request.
10. Backend creates the applicable verification challenge.
11. Required email outbox event is persisted.
12. Applicable transaction commits.
13. OTP is delivered to the proposed new email address.
14. Employee enters the verification OTP.
15. Backend authenticates the employee.
16. Backend validates the pending request.
17. Backend validates OTP purpose and eligibility.
18. Backend begins the applicable verification transaction.
19. Backend revalidates current employee eligibility, pending request eligibility and expiry, and OTP challenge eligibility, expiry and single-use state within the transaction.
20. Backend revalidates current modification authority.
21. Backend revalidates proposed email uniqueness.
22. Backend consumes the valid verification challenge.
23. Backend updates the verified application email address.
24. Backend completes the pending email change request.
25. Backend invalidates conflicting pending challenges.
26. Backend revokes all target employee sessions.
27. Backend increments applicable employee version.
28. Backend persists required in-app notifications.
29. Backend persists security alerts for the previous and new email addresses.
30. Backend persists required synchronization revisions.
31. Backend persists applicable idempotency information.
32. Database transaction commits.
33. Frontend clears revoked session and protected cache information.
34. Employee is redirected to Login.
35. Employee authenticates using the applicable updated account identity.

The previous email address shall not be replaced before successful verification.

---

### 20. Administrator-Initiated Email Change Workflow

The approved verification mechanism shall require the affected employee to verify the proposed new email address.

The initiating Admin or HOD (Head) shall not complete verification on behalf of the affected employee.

#### 20.1 Initiation

1. Admin or HOD (Head) selects an eligible HOD or Member in Employee Management and supplies the proposed email address.
2. Authenticate the initiator and require recent reauthentication. Validate authority, target eligibility and proposed email availability.
3. Begin the database transaction and revalidate authoritative conditions under concurrency protection.
4. Supersede conflicting pending requests and challenges. Create the pending request with initiator, target, proposed address and a fixed 24-hour expiry.
5. Create the six-digit OTP challenge immediately, with five-minute validity from server issuance. Effective expiry is the earlier of challenge and pending-request expiry.
6. Persist the affected-employee notification, proposed-address OTP outbox event, applicable synchronization revisions and idempotency result in the same transaction.
7. Commit. Only afterward may the worker claim the event, revalidate challenge/request eligibility and deliver the OTP.
8. Confirm verification is pending. The existing verified address remains authoritative.

#### 20.2 Affected Employee Verification

1. The affected employee opens the authorized verification interface and reviews the fixed proposed email address.
2. The initial OTP has already been issued during initiation. The affected employee retrieves it from the proposed address and submits it; no separate initial OTP request is required.
3. Authenticate the affected employee. Begin the verification transaction and protect the request, challenge, account and applicable uniqueness/authority checks against concurrent changes.
4. Revalidate request ownership, purpose, status and expiry; challenge eligibility, attempts, expiry and single-use state; initiating employee's current authority; target eligibility; and proposed email uniqueness.
5. Atomically consume the valid challenge, update the verified application email, complete the request, invalidate conflicting challenges, revoke all target sessions, increment the applicable version, and persist required notifications, old/new-address security email outbox events, revisions and idempotency result.
6. Commit. Clear the target's protected frontend state and require fresh authentication. Refresh the initiator's authorized Employee Management data through synchronization.
7. After commit, the worker delivers old/new-address alerts. Delivery failure cannot reverse the committed change.
8. Controlled resend requires target ownership, current request eligibility and at least 60 seconds since issuance. Atomically invalidate the previous challenge and persist a replacement challenge/outbox event. Resend never extends the 24-hour request; delivery delay never extends either expiry. An expired request requires new authorized initiation.

Failed OTP attempts shall be durably counted according to the security workflow even when the requested business mutation does not commit. Five failed attempts per challenge is the limit; cross-challenge/account limits also apply.

#### 20.3 Verification Restrictions

The affected employee shall not be permitted to:

- Change the proposed email address.
- Substitute another email address.
- Create an independent email change request if their role prohibits it.
- Verify a request belonging to another employee.
- Reuse a completed verification challenge.
- Complete an expired pending request.
- Complete a superseded pending request.

The initiating employee shall not be permitted to complete the affected employee's verification through administrative authority alone.

---

### 21. Pending Email Change Request Validity

The approved pending email change request validity shall be 24 hours.

The validity period shall begin when the authorized pending request is successfully created.

#### 21.1 Request Validity

| Parameter | Requirement |
|---|---|
| Pending request validity | 24 hours |
| Individual OTP validity | 5 minutes |
| OTP resend interval | 60 seconds |
| Maximum OTP attempts | 5 per challenge |
| Automatic pending request extension | Prohibited |
| Automatic OTP validity extension | Prohibited |
| Expired request completion | Prohibited |
| Superseded request completion | Prohibited |

Generating or resending an OTP shall not extend the original pending request expiration.

An OTP challenge shall not remain usable after its associated pending request expires.

#### 21.2 Expired Request Behaviour

When a pending email change request expires:

- The proposed email shall not replace the existing email.
- Associated verification challenges shall become unusable.
- The existing account identity shall remain unchanged.
- Existing sessions shall remain valid unless independently revoked.
- The expired request shall not be completed.
- A new authorized initiation shall be required.

---

### 22. Pending Email Change Request Lifecycle

The software shall logically distinguish the following request conditions:

| Condition | Description |
|---|---|
| Pending | Authorized request awaiting verification |
| Completed | Verified email modification successfully committed |
| Expired | Approved request validity period exceeded |
| Superseded | Replaced by a newer authorized request |
| Invalidated | No longer eligible because of applicable account or security changes |

These conditions shall apply only to email change requests.

They shall not introduce additional employee account statuses or task lifecycle statuses.

The exact database representation shall be finalized during Database Design.

---

### 23. Pending Request Management

The software shall prevent multiple conflicting active email change requests for the same employee.

| Scenario | Required behaviour |
|---|---|
| First authorized request | Create pending request |
| New authorized request | Supersede previous conflicting request |
| Previous OTP submitted | Reject |
| OTP expires | Permit controlled resend within request validity |
| Pending request expires | Require new authorized initiation |
| Target employee permanently deleted | Invalidate request |
| Initiating employee permanently deleted | Invalidate applicable administrative request |
| Initiating employee loses authority | Prevent pending change from committing |
| Target employee becomes ineligible | Prevent pending change from committing |
| Proposed email becomes unavailable | Reject final modification |
| Successful verification | Complete request |
| Successful email modification | Invalidate conflicting challenges |

The backend shall remain authoritative when determining pending request eligibility.

No separate permanent email change navigation page shall be introduced.

Pending verification shall be integrated into the existing account-security interface or an appropriate authorized dialog.

---

### 24. Email Verification OTP Requirements

The approved OTP configuration shall remain:

| Parameter | Requirement |
|---|---|
| OTP length | 6 digits |
| OTP validity | 5 minutes |
| Resend interval | 60 seconds |
| Maximum verification attempts | 5 per challenge |
| Generation method | Cryptographically secure |
| Storage | Protected verification representation |
| Single-use consumption | Mandatory |
| Expired OTP acceptance | Prohibited |
| Superseded OTP acceptance | Prohibited |
| Plaintext OTP logging | Prohibited |
| Rate limiting | Mandatory |

The software shall enforce additional applicable account-level and request-level rate limits.

Repeated challenge generation shall not provide an unrestricted mechanism to bypass verification attempt protections.

Exact rate-limit thresholds beyond the approved challenge parameters shall be finalized during Security Architecture.

---

### 25. OTP Challenge Binding

Each email change verification challenge shall be bound to:

- Verification challenge identity.
- Pending email change request identity.
- Target employee identity.
- Initiating employee identity.
- Proposed email address.
- Verification purpose.
- Creation timestamp.
- Expiration timestamp.
- Verification attempt information.
- Consumption state.
- Supersession state.
- Applicable security context.

An OTP issued for one purpose shall not be accepted for another purpose.

The following challenges shall remain logically separated:

- Registration email verification.
- Password recovery.
- Email change verification.
- Other independently approved account security verification purposes.

A password recovery OTP shall not authorize email modification.

---

### 26. Failed OTP Verification Behaviour

If an invalid OTP is submitted:

- The verification attempt shall be recorded.
- The email address shall remain unchanged.
- The pending request shall remain subject to its original expiration.
- The software shall return safe verification feedback.
- Applicable attempt restrictions shall remain enforced.

When the maximum permitted attempts are reached:

- The challenge shall become unusable.
- Further verification using that challenge shall be rejected.
- Any subsequent challenge shall remain subject to applicable resend and rate-limit policies.

Failed verification attempt counters shall be persisted through an appropriate committed security update.

The rollback of an unsuccessful business transaction shall not reset security attempt counters.

---

### 27. Email Uniqueness Requirements

Email uniqueness shall be enforced through authoritative backend validation and database constraints.

| Scenario | Required behaviour |
|---|---|
| Email belongs to another active account | Reject |
| Email belongs to another pending applicant | Reject |
| Email belongs to another rejected account retaining that address | Reject |
| Email matches target employee's current verified email | No modification |
| Email belongs only to a permanently deleted account | Eligible for reuse, subject to verification |
| Email becomes unavailable during verification | Reject final modification |
| Two accounts concurrently claim the same email | First valid committed modification succeeds |

Historical registration and employee identity records shall not incorrectly prevent legitimate reuse of an email address following permanent employee deletion.

Email uniqueness shall be revalidated at final transaction execution time.

A preliminary availability check shall not constitute a guarantee that the proposed email remains available.

Exact email normalization, canonical comparison and database uniqueness implementation shall be finalized during Database Design and Security Architecture.

---

### 28. No-Change Email Modification

If the proposed normalized email address is identical to the target employee's current authoritative verified email address:

- No email replacement shall occur.
- No email modification notification shall be generated.
- No successful email change security alert shall be generated.
- No employee version increment shall occur.
- No business synchronization revision shall be incremented.
- No session shall be revoked solely because of the no-change request.
- No unnecessary verification challenge shall be created.

Existing independently authorized pending requests shall not be silently altered by an ordinary no-change submission.

The software shall return an appropriate no-change result.

---

### 29. Existing Email Authority During Verification

Until successful email verification and transaction commit:

- The previous verified email shall remain the authoritative application email.
- The previous email shall remain associated with the existing employee identity.
- Existing login eligibility shall remain unchanged.
- Existing password recovery behaviour shall remain associated with the authoritative verified identity.
- Existing Google identity associations shall remain unchanged.
- Existing task relationships shall remain unchanged.
- Existing sessions shall remain valid unless independently revoked.

The proposed email shall not be treated as an established login identity merely because an OTP has been generated.

---

### 30. Google Authentication Identity Management

The software shall distinguish between the following identity attributes:

| Attribute | Purpose |
|---|---|
| Internal Employee ID | Permanent application identity |
| Application Email Address | Verified application contact and applicable login identifier |
| Google Issuer | External identity provider identifier |
| Google Subject | Stable verified external account identifier |
| Google-provided Email | External provider email attribute |

Google authentication identity shall remain associated with the verified issuer and subject.

Email address matching alone shall not be sufficient to replace or establish a Google identity association.

#### 30.1 Email Change Effects

Changing the application email shall not automatically:

- Link a different Google account.
- Unlink an existing Google account.
- Establish local password credentials.
- Merge employee accounts.
- Create a new employee identity.
- Transfer historical employee information.
- Transfer task ownership.
- Transfer private query permissions.

#### 30.2 Google-Only Accounts

Google-only accounts shall continue to authenticate through their authorized linked Google identity.

An application email modification shall not automatically change the Google account used for authentication.

Any future Google identity linking or unlinking operation shall require its independently approved secure identity workflow.

---

### 31. Password Modification Permissions

All four employee roles shall retain the approved authority to change their own established local password.

| Operation | Admin | HOD (Head) | HOD | Member |
|---|---|---|---|---|
| Change own established local password | Yes | Yes | Yes | Yes |
| Recover own local password | Yes | Yes | Yes | Yes |
| Modify another employee's password | No | No | No | No |
| View existing password | No | No | No | No |
| View password hash | No | No | No | No |

Admin and HOD (Head) shall not directly establish, retrieve or replace another employee's password through Employee Management.

Password recovery shall remain a separate approved account security workflow.

---

### 32. Password Policy Integration

All local password modification and recovery operations shall follow finalized LLD Correction 1.

The approved password policy shall include:

- Minimum password length of 15 characters.
- No mandatory character composition requirements.
- Supported maximum length of at least 64 characters.
- Support for spaces and passphrases.
- Support for applicable Unicode characters.
- Compromised and commonly used password checking.
- Secure password hashing using Argon2id.
- No silent password truncation.
- No unauthorized password logging.
- No forced periodic password modification solely because of password age.
- Support for password managers and password pasting.
- Backend-authoritative validation.

Google-only accounts shall not be required to establish local password credentials solely to access their profile.

---

### 33. Session Management Requirements

| Operation | Required session behaviour |
|---|---|
| Own Full Name modification | Preserve sessions |
| Administrative Full Name modification | Preserve sessions |
| Email change initiation | Preserve sessions |
| OTP generation | Preserve sessions |
| Failed email verification | Preserve sessions unless independent security policy requires otherwise |
| Pending email request expiration | Preserve sessions |
| Successful email modification | Revoke all target employee sessions |
| Successful password modification | Revoke all target employee sessions |
| Successful password recovery | Revoke all target employee sessions |
| Employee role modification | Follow approved authorization and session policy |
| Permanent employee deletion | Revoke all employee sessions |

Session revocation associated with successful email modification shall occur within the applicable business transaction.

Backend session validation shall enforce revocation immediately after commit.

The frontend shall not be the authoritative mechanism for session invalidation.

---

### 34. Administrative Email Change Session Effects

When Admin or HOD (Head) initiates an email change for another employee:

- The initiating employee's session shall remain valid.
- The affected employee's existing sessions shall remain valid while verification is pending.
- The affected employee shall complete verification through their own authorized session.
- All affected employee sessions shall be revoked following successful email modification.
- The initiating employee's session shall not be revoked solely because the target employee's email has changed.
- The affected employee shall authenticate again using the applicable updated identity.

---

### 35. Employee Identity Preservation

Profile modification shall not create a new employee identity.

The internal Employee ID shall remain unchanged following:

- Full Name modification.
- Email modification.
- Password modification.
- Password recovery.
- Approved role modification.

Profile changes shall not cause existing records to become associated with a different employee.

Employee identity references shall remain stable throughout the approved account lifecycle.

---

### 36. Existing Business Record Preservation

| Business information | Effect of Full Name or Email modification |
|---|---|
| Employee ID | Preserved |
| Task IDs | Preserved |
| Assigned tasks | Preserved |
| Managed tasks | Preserved |
| Original Creator references | Preserved |
| Current Assigner references | Preserved |
| Assignment relationships | Preserved |
| Completion submissions | Preserved |
| Completion verification records | Preserved |
| Private query relationships | Preserved |
| Private query numbering | Preserved |
| Reassignment history | Preserved |
| Employee workload | Unchanged |
| Task lifecycle statuses | Unchanged |
| Task priorities | Unchanged |
| Employee role | Unchanged |
| Registration history | Preserved |

Profile modification shall not create a new task assignment relationship.

Profile modification shall not reset task status.

Profile modification shall not grant access to another employee's private conversations.

---

### 37. Historical Information Preservation

Operational interfaces shall display the employee's current Full Name where an existing employee identity is referenced.

Historical snapshots explicitly required by approved business rules shall remain preserved.

These may include:

- Original registration request information.
- Registration decision information.
- Employee deletion accountability.
- Task deletion accountability.
- Other explicitly approved immutable historical snapshots.

Subsequent profile modifications shall not rewrite historical registration submissions.

The software shall distinguish between current employee information and immutable historical information.

No separate profile modification history page shall be introduced.

---

### 38. Profile Modification Notifications

| Event | Recipient | Channel |
|---|---|---|
| Own Full Name changed | None required | None |
| Full Name changed by Admin or Head | Affected employee | In-app |
| Administrative email change initiated | Affected employee | In-app |
| Email verification OTP generated | Proposed new email address | Email |
| Email modification successfully committed | Affected employee | In-app |
| Email change security alert | Previous verified email address | Email |
| Email change confirmation | New verified email address | Email |
| Password modification | Account owner | Approved security channels |
| Failed ordinary profile modification | None required | None |

The final consolidated notification event identifiers and recipient policies shall be documented in LLD Correction 10.

---

### 39. Email Security Alerts

Following successful email modification, the software shall send security alerts to both:

1. The previous verified email address.
2. The newly verified email address.

#### 39.1 Previous Email Alert

The previous verified email address shall receive an alert indicating that the application account email has been changed.

The alert shall provide appropriate account security guidance.

It shall not contain:

- Passwords.
- OTPs.
- Session secrets.
- Authentication tokens.
- Private task information.
- Private query content.

#### 39.2 New Email Confirmation

The newly verified email address shall receive confirmation that the application account email modification has been completed.

#### 39.3 Transactional Requirements

Required email alert outbox records shall be persisted within the successful email modification transaction.

External email delivery shall occur outside the database transaction.

Post-commit email delivery failure shall not reverse the committed email modification.

Delivery retries and terminal failure handling shall follow finalized LLD Correction 2.

---

### 40. Backend Architecture Responsibilities

| Component | Responsibility |
|---|---|
| ProfileController | Handle own-profile requests |
| ProfileReadService | Retrieve authorized profile information |
| ProfileWriteService | Execute authorized self-profile modifications |
| ProfileModificationPolicy | Enforce self-modification permissions |
| EmployeeController | Handle Employee Management requests |
| EmployeeWriteService | Coordinate administrative employee modification |
| EmployeeManagementPolicy | Validate administrative modification authority |
| AccountSecurityController | Handle security-sensitive account operations |
| EmailChangeCoordinator | Coordinate verified email modification |
| EmailVerificationService | Manage email verification |
| ReauthenticationService | Validate recent identity reauthentication |
| OtpService | Generate and validate verification challenges |
| OtpRepository | Persist protected verification information |
| EmailChangeRequestRepository | Persist pending email change information |
| EmployeeRepository | Retrieve and persist employee records |
| CredentialRepository | Manage protected authentication credentials |
| GoogleIdentityRepository | Maintain verified external identity associations |
| SessionService | Revoke and revalidate sessions |
| NotificationService | Coordinate required notifications |
| OutboxService | Persist applicable external email events |
| SynchronizationRevisionService | Persist required synchronization revisions |
| TransactionManager | Maintain transaction boundaries |
| ConcurrencyService | Maintain concurrent operation consistency |
| IdempotencyService | Prevent duplicate committed mutation effects |

These names represent logical implementation responsibilities.

Exact source placement and class signatures shall follow the finalized repository architecture.

---

### 41. Centralized Profile Modification Policies

The backend shall maintain reusable profile authorization policies.

Logical policy methods shall include:

- canViewOwnProfile(context)
- canModifyOwnFullName(context)
- canInitiateOwnEmailChange(context)
- canModifyEmployeeFullName(context, targetEmployee)
- canInitiateEmployeeEmailChange(context, targetEmployee)
- canVerifyPendingEmailChange(context, pendingRequest)
- canChangeOwnPassword(context)
- canModifyEmployeeRole(context, targetEmployee)

Policies shall evaluate applicable:

- Authenticated employee identity.
- Current employee role.
- Active account eligibility.
- Target employee identity.
- Target employee role.
- Protected default account restrictions.
- Pending request ownership.
- Current administrative authority.
- Authentication method.
- Recent reauthentication requirements.
- Applicable security context.

Profile modification policies shall remain separate from employee deletion, role modification and credential management policies.

---

### 42. Backend Request Validation

The backend shall use explicit request field allowlists.

#### 42.1 Own Full Name Modification

Logical request fields:

- fullName.
- expectedVersion.

#### 42.2 Administrative Full Name Modification

Logical request fields:

- fullName.
- expectedVersion.

The target employee identity shall be obtained from the applicable authorized request context or resource identifier.

#### 42.3 Email Change Initiation

Logical request fields:

- newEmail.
- expectedVersion.
- Applicable server-verifiable reauthentication proof.

#### 42.4 Email Verification

Logical request fields:

- requestId.
- otp.

#### 42.5 OTP Resend

Logical request fields:

- requestId.

Exact request contracts, endpoints, headers and validation schemas shall be finalized during API Design.

---

### 43. Mass-Assignment Protection

The backend shall reject unauthorized or unexpected modification fields.

Ordinary profile modification requests shall not accept:

- role.
- employeeId.
- accountStatus.
- passwordHash.
- registrationDate.
- approvalDate.
- approvedBy.
- googleSubject.
- googleIssuer.
- sessionSecret.
- isAdmin.
- authorizationOverride.
- verificationOverride.
- originalRegistrationInformation.

The software shall not directly persist unrestricted client-submitted employee objects.

Controllers shall validate request contracts before invoking application services.

Application services shall enforce applicable business and authorization policies independently.

---

### 44. Logical Pending Email Change Data Model

The Database Design shall support a logical pending email change entity containing applicable information.

| Field | Purpose |
|---|---|
| Internal request ID | Unique request identity |
| Target employee ID | Employee whose email may change |
| Initiating employee ID | Employee authorizing the change |
| Previous verified email | Bind request to existing account identity |
| Proposed email | Address awaiting verification |
| Initiation type | Self-initiated or administrator-initiated |
| Request state | Current request condition |
| Created At | Request creation timestamp |
| Expires At | Approved 24-hour expiration |
| Completed At | Successful completion timestamp |
| Invalidated At | Applicable invalidation timestamp |
| Version | Concurrent request protection |
| Security context reference | Applicable initiation and reauthentication context |

The exact physical fields, data types, constraints, retention and sensitive information protection shall be finalized during Database Design and Security Architecture.

Pending request information shall not be exposed to unauthorized employees.

---

### 45. Full Name Modification Transaction Boundary

Authorized Full Name modification shall execute within a single applicable PostgreSQL transaction.

The logical transaction shall include:

1. Revalidate requesting employee.
2. Retrieve and protect applicable employee records.
3. Validate current modification authority.
4. Validate target employee eligibility.
5. Validate expected employee version.
6. Validate and normalize submitted Full Name.
7. Detect no-change modification.
8. Update Full Name where applicable.
9. Increment applicable employee version.
10. Persist required notifications.
11. Persist required synchronization revisions.
12. Persist applicable idempotency result.
13. Commit transaction.

If any mandatory pre-commit operation fails, the applicable business transaction shall roll back.

---

### 46. Email Change Initiation Transaction Boundary

The logical initiation transaction shall include:

1. Revalidate initiating employee.
2. Retrieve and protect applicable employee records.
3. Validate current modification authority.
4. Validate target employee eligibility.
5. Validate expected employee version.
6. Validate proposed email format.
7. Validate applicable recent reauthentication.
8. Validate preliminary email availability.
9. Detect no-change request.
10. Supersede conflicting pending requests where applicable.
11. Invalidate superseded verification challenges.
12. Create pending email change request.
13. Establish approved request expiration.
14. Create applicable verification challenge where required.
15. Persist required in-app notifications.
16. Persist applicable email outbox events.
17. Persist required synchronization revisions.
18. Persist applicable idempotency result.
19. Commit transaction.

The authoritative employee email shall not be modified during initiation.

External email provider network requests shall not execute inside the database transaction.

---

### 47. OTP Generation and Resend Transaction Boundary

The applicable verification challenge operation shall include:

1. Authenticate the requesting employee.
2. Validate pending request ownership.
3. Validate pending request eligibility.
4. Validate pending request expiration.
5. Validate applicable resend restrictions.
6. Validate applicable rate limits.
7. Generate a cryptographically secure OTP.
8. Invalidate the superseded challenge where applicable.
9. Persist the protected verification representation.
10. Persist applicable expiration and attempt information.
11. Persist the required email outbox event.
12. Persist applicable idempotency information.
13. Commit transaction.

OTP generation or resend shall not extend the original pending request expiration.

OTP delivery shall follow the approved transactional outbox architecture.

---

### 48. Successful Email Modification Transaction Boundary

Successful email modification shall execute within a single applicable PostgreSQL transaction.

The logical transaction shall include:

1. Retrieve and protect applicable employee records.
2. Retrieve and protect the pending email change request.
3. Retrieve and protect the applicable verification challenge.
4. Revalidate the verifying employee's identity.
5. Revalidate target employee eligibility.
6. Revalidate initiating employee authority.
7. Validate pending request ownership.
8. Validate pending request expiration.
9. Validate applicable security context.
10. Validate verification challenge purpose.
11. Validate OTP correctness.
12. Validate verification challenge expiration.
13. Validate verification challenge consumption state.
14. Revalidate current authoritative email information.
15. Revalidate proposed email uniqueness.
16. Update the verified application email address.
17. Consume the verification challenge.
18. Complete the pending email change request.
19. Invalidate conflicting pending challenges.
20. Revoke all target employee sessions.
21. Increment applicable employee version.
22. Persist required in-app notifications.
23. Persist previous-email security alert outbox event.
24. Persist new-email confirmation outbox event.
25. Persist required synchronization revisions.
26. Persist applicable idempotency result.
27. Commit transaction.

The transaction shall not leave a partially modified account identity.

---

### 49. Transaction Failure Behaviour

| Failure condition | Required result |
|---|---|
| Authentication fails | Reject operation |
| Modification authority fails | Reject operation |
| Recent reauthentication fails | Reject initiation |
| Target employee becomes ineligible | Reject operation |
| Employee version is stale | Reject operation |
| Proposed email is invalid | Reject operation |
| Proposed email is unavailable | Reject operation |
| Pending request expires | Reject verification |
| OTP is invalid | Reject verification and record failed attempt |
| OTP is consumed | Reject verification |
| Email update fails | Roll back business transaction |
| Required session revocation fails | Roll back business transaction |
| Required notification persistence fails | Roll back business transaction |
| Required outbox persistence fails | Roll back business transaction |
| Required synchronization revision persistence fails | Roll back business transaction |
| Required idempotency persistence fails | Roll back business transaction |
| External email delivery fails after commit | Preserve committed business outcome |
| Frontend refresh fails after commit | Preserve committed business outcome |

Failed OTP attempt persistence shall remain effective independently of unsuccessful business mutation rollback.

---

### 50. Concurrency Management

The software shall enforce the first valid committed operation principle.

Applicable concurrency protection shall include:

- Employee version validation.
- Pending request version validation.
- Transaction-level authorization revalidation.
- Database uniqueness constraints.
- Selective database locking.
- Atomic OTP consumption.
- Transactional session revocation.
- Idempotency protection.

The backend shall not rely exclusively on employee information retrieved when a profile dialog was initially opened.

Exact database locking order and transaction isolation requirements shall be finalized during Database Design.

---

### 51. Concurrent Operation Matrix

| Concurrent scenario | Required behaviour |
|---|---|
| Admin and Head modify the same employee Full Name | First valid committed version succeeds |
| Employee is deleted during profile modification | Prevent modification of deleted employee |
| Initiating employee loses authority | Pending email change cannot commit |
| Target employee becomes ineligible | Pending email change cannot commit |
| Two accounts claim the same email | Database uniqueness prevents duplicate ownership |
| Two requests consume the same OTP | Only one successful consumption |
| New email request supersedes previous request | Previous request cannot commit |
| Password changes during pending verification | Revalidate applicable security context |
| Employee role changes during modification | Revalidate current authorization |
| Email changes through another valid operation | Reject obsolete pending request |
| Duplicate Full Name modification request | Prevent duplicate committed effects |
| Duplicate email initiation request | Prevent duplicate pending requests and notifications |
| Duplicate verification request | Prevent duplicate email modification effects |
| Notification persistence fails | Roll back business transaction |
| Synchronization revision persistence fails | Roll back business transaction |
| External email delivery fails after commit | Preserve committed outcome |

---

### 52. Idempotency Requirements

Applicable profile modification and email change mutations shall follow the approved idempotency architecture.

The software shall:

- Associate applicable mutations with an idempotency key.
- Scope the key to the authenticated actor and operation.
- Validate the applicable request fingerprint.
- Prevent duplicate committed profile modifications.
- Prevent duplicate pending email change requests.
- Prevent duplicate verification challenge generation caused by request replay.
- Prevent duplicate email modification effects.
- Prevent duplicate notifications.
- Prevent duplicate email outbox events.
- Prevent duplicate synchronization revision increments.
- Revalidate current authorization during replay.

The approved idempotency retention period shall remain 24 hours.

Sensitive values such as passwords, OTPs, session secrets and reauthentication credentials shall not be retained in plaintext within idempotency records.

Successful email verification shall revoke the target employee's sessions. Subsequent outcome reconciliation shall require an authorized security-safe mechanism rather than allowing a revoked session to replay protected information.

Exact reconciliation contracts shall be finalized during API Design and Security Architecture.

---

### 53. Frontend Mutation Behaviour

Profile modification operations shall use confirmed business updates.

The frontend shall not optimistically:

- Replace an employee's authoritative Full Name.
- Replace an employee's authoritative email address.
- Mark a pending email request as completed.
- Change authentication identity.
- Change employee role.
- Display successful verification before backend confirmation.

#### 53.1 Pending State

While an applicable mutation is pending:

- Display appropriate loading feedback.
- Prevent unnecessary duplicate submissions.
- Preserve applicable idempotency information.
- Do not display committed success.

#### 53.2 Successful State

Following confirmed success:

- Refresh affected authoritative data.
- Apply approved cache invalidation.
- Apply applicable session cleanup.
- Display safe success feedback.
- Redirect to Login where session revocation requires it.

#### 53.3 Failure State

Following a rejected operation:

- Preserve authoritative existing profile information.
- Display safe error feedback.
- Refresh stale employee information where applicable.
- Revalidate action availability.
- Preserve pending request state only when still eligible.

---

### 54. Frontend Cache Invalidation Matrix

| Operation | Required cache effects |
|---|---|
| Own Full Name modification | Invalidate My Profile, account identity, application header and affected authorized identity labels |
| Administrative Full Name modification | Invalidate Employee Management, employee details, task lists, task details, assignment candidates and applicable workload labels |
| Email change initiation | Invalidate pending verification state, applicable profile security state and notifications |
| OTP generation or resend | Refresh applicable verification challenge state |
| Email change completion | Invalidate profile, employee details, applicable identity references and authentication state |
| Password modification | Clear revoked session and protected account caches |
| Password recovery | Clear revoked session and protected account caches |
| Employee role modification | Refresh authorization scope, navigation, employee details and protected data |
| Employee deletion | Remove inaccessible protected employee and account information |

All cache invalidation shall follow finalized LLD Correction 5.

The frontend shall not unnecessarily invalidate unrelated business data.

Authorization-sensitive data shall be removed when access is no longer permitted.

---

### 55. Cross-Session Synchronization

The approved synchronization intervals shall remain:

| Synchronization mechanism | Foreground interval |
|---|---|
| Business revision synchronization | 5 seconds |
| Notification polling | 3 seconds |

Profile modifications shall persist applicable synchronization revisions within the business transaction.

Affected authorized sessions shall refresh relevant employee information when the revision change is detected.

Full Name modification may affect:

- My Profile.
- Application header.
- Employee Management.
- Employee dropdowns.
- Task Log.
- Task Details.
- My Tasks.
- Managed by Me.
- Dashboard employee labels.
- Workload information.
- Authorized notification previews.

Email modification shall additionally trigger applicable account security and session cleanup behaviour.

Backend session revocation shall take effect immediately after successful commit.

Other frontend sessions shall clear protected data when revocation is detected.

Synchronization metadata shall not expose unauthorized employee or account security information.

---

### 56. Notification and Outbox Integration

All required notification and email outbox persistence shall follow finalized LLD Correction 2.

The software shall ensure:

- Required in-app notifications are persisted transactionally.
- Required email outbox records are persisted transactionally.
- External email provider requests occur outside business transactions.
- Duplicate request replay does not create duplicate committed notification effects.
- Superseded or expired verification challenges are not delivered when their invalidity is detected before delivery.
- Sensitive verification payloads remain protected.
- Notification previews remain subject to current authorization.
- Post-commit delivery failure does not reverse committed profile changes.

Applicable worker processing, retry limits, lease management and terminal failure handling shall remain governed by the approved outbox architecture.

---

### 57. Security Requirements

| Security risk | Required protection |
|---|---|
| Broken object-level authorization | Validate target employee authority |
| Unauthorized self-profile modification | Enforce current role-specific policies |
| Mass assignment | Explicit request field allowlists |
| Unauthorized email change | Recent initiating employee reauthentication |
| Administrative email takeover | Affected employee verification |
| OTP brute force | Attempt limits and rate limiting |
| OTP replay | Atomic single-use consumption |
| OTP purpose substitution | Purpose-specific challenge binding |
| Expired request completion | Authoritative expiration validation |
| Session persistence after email change | Transactional session revocation |
| Google account substitution | Verified issuer and subject binding |
| Duplicate email ownership | Database uniqueness constraints |
| Stale profile mutation | Employee version validation |
| Unauthorized pending request completion | Transaction-level authority revalidation |
| Sensitive data leakage | Redacted logs and safe response contracts |
| Unauthorized cache access | Protected cache isolation and removal |
| Duplicate committed mutations | Idempotency protection |

The software shall not expose authentication secrets through ordinary profile responses.

---

### 58. Sensitive Information Protection

Technical logs, API responses, notification previews and ordinary frontend state shall not expose:

- Plaintext passwords.
- Password hashes.
- Plaintext OTPs.
- OTP verification secrets.
- Session secrets.
- Google access tokens.
- Google refresh tokens.
- Reauthentication secrets.
- Unauthorized pending email change information.

Sensitive email change information shall remain accessible only to authorized participants and applicable trusted backend services.

The software shall minimize retention of sensitive verification information.

Exact retention periods, encryption requirements and secret management shall be finalized during Security Architecture and Database Design.

---

### 59. API Error Handling Requirements

| Error condition | Proposed HTTP status |
|---|---|
| Missing or invalid authentication | 401 |
| Unauthorized self-profile modification | 403 |
| Unauthorized administrative modification | 403 |
| Missing or inaccessible employee | 404 |
| Missing or inaccessible pending request | 404 |
| Invalid request structure | 400 |
| Invalid Full Name | 422 |
| Invalid email format | 422 |
| Email already unavailable | 409 |
| Stale employee version | 409 |
| Superseded pending request | 409 |
| Expired verification request | 422 |
| Invalid OTP | 422 |
| Required recent reauthentication missing | 403 |
| Idempotency payload conflict | 409 |
| Rate limit exceeded | 429 |
| Temporary service unavailability | 503 |
| Unexpected internal failure | 500 |

Exact error classifications and machine-readable error codes shall be finalized during API Design.

Public and protected error responses shall follow appropriate account enumeration protection.

Error responses shall not disclose unauthorized account existence, credentials or internal database details.

---

### 60. Database Design Requirements

The subsequent Database Design shall support:

- Immutable employee identity.
- Current employee Full Name.
- Verified application email.
- Applicable employee version.
- Active account eligibility.
- Protected default account identification.
- Local credential association.
- Google issuer and subject association.
- Pending email change requests.
- Pending request ownership.
- Pending request expiration.
- Verification challenge purpose.
- OTP attempt counters.
- OTP consumption state.
- OTP supersession state.
- Session revocation.
- Email uniqueness.
- Historical registration information.
- Historical employee identity references.
- Notification persistence.
- Transactional email outbox persistence.
- Synchronization revision persistence.
- Idempotency persistence.

#### 60.1 Required Integrity Properties

The database and transactional application policies shall prevent:

- Duplicate authoritative email ownership.
- Unauthorized identity replacement.
- Multiple conflicting active email change requests for one employee.
- Duplicate successful OTP consumption.
- Completion of expired requests.
- Completion of superseded requests.
- Partial email modification.
- Missing mandatory session revocation.
- Duplicate committed security notifications.
- Invalid historical employee references.

Exact tables, primary keys, foreign keys, indexes, uniqueness constraints and check constraints shall be finalized during Database Design.

---

### 61. Exceptional Scenario Handling

| Scenario | Required behaviour |
|---|---|
| HOD attempts to modify own Full Name | Reject |
| Member attempts to modify own Email Address | Reject |
| Admin attempts to modify Head profile | Reject |
| Head attempts to modify Admin profile | Reject |
| Administrator attempts to change another employee's password | Reject |
| Administrative email change initiated without reauthentication | Reject |
| Affected employee attempts to change proposed email | Reject |
| Initiating employee attempts to verify on behalf of affected employee | Reject |
| Another employee attempts to verify pending request | Reject |
| Pending request expires before OTP submission | Reject |
| OTP expires while pending request remains valid | Permit controlled resend |
| OTP resend occurs near pending request expiration | Challenge cannot remain usable beyond request expiration |
| Proposed email becomes unavailable | Reject final modification |
| Target employee is permanently deleted | Invalidate pending request |
| Initiating employee loses authority | Prevent pending request completion |
| Previous request is superseded | Reject previous verification |
| Google-only account attempts ordinary local password change | Reject |
| Email modification succeeds | Revoke target employee sessions |
| Full Name modification succeeds | Preserve employee identity and sessions |
| Notification persistence fails | Roll back applicable business mutation |
| Synchronization revision persistence fails | Roll back applicable business mutation |
| Email provider fails after commit | Preserve committed outcome |
| Frontend refresh fails after commit | Preserve committed outcome |
| Duplicate mutation request arrives | Prevent duplicate committed effects |

---

### 62. Acceptance Tests — Profile Authorization

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-007-TC-01 | Admin views own profile | Permitted |
| LLD-COR-007-TC-02 | Head views own profile | Permitted |
| LLD-COR-007-TC-03 | HOD views own profile | Permitted |
| LLD-COR-007-TC-04 | Member views own profile | Permitted |
| LLD-COR-007-TC-05 | Admin modifies own Full Name | Permitted |
| LLD-COR-007-TC-06 | Head modifies own Full Name | Permitted |
| LLD-COR-007-TC-07 | HOD modifies own Full Name | Rejected |
| LLD-COR-007-TC-08 | Member modifies own Full Name | Rejected |
| LLD-COR-007-TC-09 | Admin initiates own email change | Permitted |
| LLD-COR-007-TC-10 | Head initiates own email change | Permitted |
| LLD-COR-007-TC-11 | HOD initiates own email change | Rejected |
| LLD-COR-007-TC-12 | Member initiates own email change | Rejected |
| LLD-COR-007-TC-13 | Admin modifies HOD Full Name | Permitted |
| LLD-COR-007-TC-14 | Admin modifies Member Full Name | Permitted |
| LLD-COR-007-TC-15 | Head modifies HOD Full Name | Permitted |
| LLD-COR-007-TC-16 | Head modifies Member Full Name | Permitted |
| LLD-COR-007-TC-17 | Admin modifies Head profile | Rejected |
| LLD-COR-007-TC-18 | Head modifies Admin profile | Rejected |
| LLD-COR-007-TC-19 | HOD modifies another employee | Rejected |
| LLD-COR-007-TC-20 | Member modifies another employee | Rejected |
| LLD-COR-007-TC-21 | Employee modifies own role through profile API | Rejected |
| LLD-COR-007-TC-22 | Admin attempts to set another employee's password | Rejected |
| LLD-COR-007-TC-23 | Employee submits unauthorized profile fields | Rejected |

---

### 63. Acceptance Tests — Full Name Validation

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-007-TC-24 | Empty Full Name submitted | Rejected |
| LLD-COR-007-TC-25 | Duplicate employee Full Names | Permitted |
| LLD-COR-007-TC-26 | Full Name submitted without changes | No business modification |
| LLD-COR-007-TC-55 | Full Name contains 1 valid character | Accepted |
| LLD-COR-007-TC-56 | Full Name contains 100 valid characters | Accepted |
| LLD-COR-007-TC-57 | Full Name exceeds 100 characters | Rejected |
| LLD-COR-007-TC-58 | Full Name contains only whitespace | Rejected |
| LLD-COR-007-TC-59 | Full Name contains supported Unicode characters | Accepted |
| LLD-COR-007-TC-60 | Full Name contains control characters | Rejected |
| LLD-COR-007-TC-61 | Full Name contains leading and trailing whitespace | Trimmed before validation |

---

### 64. Acceptance Tests — Email Verification and Security

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-007-TC-27 | Email change initiated | Existing email remains authoritative |
| LLD-COR-007-TC-28 | Correct eligible OTP submitted | Email change succeeds |
| LLD-COR-007-TC-29 | Incorrect OTP submitted | Rejected and attempt recorded |
| LLD-COR-007-TC-30 | Expired OTP submitted | Rejected |
| LLD-COR-007-TC-31 | Consumed OTP submitted | Rejected |
| LLD-COR-007-TC-32 | Superseded OTP submitted | Rejected |
| LLD-COR-007-TC-33 | Password recovery OTP used for email change | Rejected |
| LLD-COR-007-TC-34 | Another account's existing email selected | Rejected |
| LLD-COR-007-TC-35 | Concurrent requests claim identical email | Only one succeeds |
| LLD-COR-007-TC-36 | Initiating employee loses authority | Pending change cannot commit |
| LLD-COR-007-TC-37 | Target employee deleted before verification | Pending change cannot commit |
| LLD-COR-007-TC-62 | Administrator initiates email change without recent reauthentication | Rejected |
| LLD-COR-007-TC-63 | Self-initiated email change without recent reauthentication | Rejected |
| LLD-COR-007-TC-64 | Affected employee verifies authorized proposed email | Permitted |
| LLD-COR-007-TC-65 | Managing employee attempts to verify target employee request | Rejected |
| LLD-COR-007-TC-66 | Affected employee substitutes proposed email | Rejected |
| LLD-COR-007-TC-67 | Another employee attempts pending request verification | Rejected |
| LLD-COR-007-TC-68 | Pending request reaches 24-hour expiration | Verification rejected |
| LLD-COR-007-TC-69 | OTP resend requested | Original pending expiration preserved |
| LLD-COR-007-TC-70 | New authorized request supersedes existing request | Previous request unusable |
| LLD-COR-007-TC-71 | Maximum OTP attempts reached | Challenge becomes unusable |
| LLD-COR-007-TC-72 | Email modification succeeds | Previous email security alert persisted |
| LLD-COR-007-TC-73 | Email modification succeeds | New email confirmation persisted |
| LLD-COR-007-TC-74 | OTP validity exceeds remaining pending request validity | Verification rejected after pending request expires |

---

### 65. Acceptance Tests — Sessions and Identity Preservation

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-007-TC-38 | Successful email modification | All target employee sessions revoked |
| LLD-COR-007-TC-39 | Successful Full Name modification | Sessions preserved |
| LLD-COR-007-TC-40 | Application email modified | Google identity preserved |
| LLD-COR-007-TC-41 | Employee profile modified | Employee ID preserved |
| LLD-COR-007-TC-42 | Employee profile modified | Task relationships preserved |
| LLD-COR-007-TC-43 | Employee profile modified | Registration history preserved |
| LLD-COR-007-TC-50 | HOD changes established local password | Permitted |
| LLD-COR-007-TC-51 | Member changes established local password | Permitted |
| LLD-COR-007-TC-52 | Google-only account attempts ordinary local password change | Rejected |
| LLD-COR-007-TC-54 | Revoked session attempts protected API access | Rejected |
| LLD-COR-007-TC-75 | Administrative email change completes | Initiating employee session preserved |
| LLD-COR-007-TC-76 | Pending email change expires | Existing authoritative email preserved |
| LLD-COR-007-TC-77 | Employee Full Name changes | Private query relationships preserved |
| LLD-COR-007-TC-78 | Employee Email Address changes | Employee role and task statuses preserved |

---

### 66. Acceptance Tests — Concurrency and Transaction Integrity

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-007-TC-44 | Stale employee version submitted | Rejected |
| LLD-COR-007-TC-45 | Duplicate profile modification request | No duplicate committed effects |
| LLD-COR-007-TC-46 | Required notification persistence fails | Transaction rolled back |
| LLD-COR-007-TC-47 | Required revision persistence fails | Transaction rolled back |
| LLD-COR-007-TC-79 | Two requests consume same OTP concurrently | Only one succeeds |
| LLD-COR-007-TC-80 | Required session revocation fails | Email modification rolled back |
| LLD-COR-007-TC-81 | Required security alert outbox persistence fails | Email modification rolled back |
| LLD-COR-007-TC-82 | Email delivery fails after successful commit | Committed outcome preserved |
| LLD-COR-007-TC-83 | Failed OTP business verification rolls back | Failed attempt counter remains persisted |
| LLD-COR-007-TC-84 | Duplicate email change initiation request | No duplicate pending request or notification |

---

### 67. Acceptance Tests — Frontend and Synchronization

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-007-TC-48 | HOD opens My Profile | Independent Edit Profile action hidden |
| LLD-COR-007-TC-49 | Member opens My Profile | Independent Edit Profile action hidden |
| LLD-COR-007-TC-53 | Another session detects employee name modification | Authorized information refreshed |
| LLD-COR-007-TC-85 | HOD receives authorized pending email request | Verification action available |
| LLD-COR-007-TC-86 | Member receives authorized pending email request | Verification action available |
| LLD-COR-007-TC-87 | Email modification commits | Revoked frontend session cleared and Login displayed |
| LLD-COR-007-TC-88 | Administrative Full Name modification commits | Applicable employee labels refreshed |
| LLD-COR-007-TC-89 | Google-only account opens My Profile | Inapplicable local Change Password action hidden |
| LLD-COR-007-TC-90 | Obsolete protected response arrives after session revocation | Response discarded |

The complete correction shall contain 90 unique numbered acceptance test cases.

---

### 68. Testing Strategy

#### 68.1 Backend Unit Testing — Jest

Unit tests shall cover:

- ProfileModificationPolicy.
- EmployeeManagementPolicy.
- Protected default account restrictions.
- Full Name validation.
- No-change detection.
- Email change authorization.
- Recent reauthentication validation.
- Pending request ownership.
- Pending request expiration.
- OTP purpose binding.
- OTP consumption eligibility.
- Notification recipient determination.
- Session revocation requirements.
- Synchronization scope determination.

#### 68.2 Backend Integration Testing — Testcontainers and Supertest

Integration tests shall validate:

- Authorized profile modification.
- Unauthorized profile modification.
- Administrative employee modification.
- Email uniqueness constraints.
- Pending email request creation.
- Pending request supersession.
- OTP challenge persistence.
- Atomic OTP consumption.
- Concurrent email claims.
- Failed OTP attempt persistence.
- Email modification transaction.
- Session revocation.
- Notification transaction consistency.
- Outbox transaction consistency.
- Synchronization revision consistency.
- Idempotency replay.
- Historical identity preservation.

#### 68.3 Frontend Unit Testing — Vitest

Frontend tests shall validate:

- Role-specific profile actions.
- Read-only HOD and Member profile information.
- Full Name validation.
- Pending email verification interface.
- Proposed email read-only restrictions.
- OTP submission states.
- Expiration handling.
- Confirmed mutation behaviour.
- Cache invalidation.
- Session cleanup.
- Late response protection.

#### 68.4 End-to-End Testing — Playwright

End-to-end tests shall validate:

- Admin self-profile modification.
- Head self-profile modification.
- HOD self-modification restrictions.
- Member self-modification restrictions.
- Administrative Full Name modification.
- Administrative email change initiation.
- Affected employee email verification.
- Mandatory initiating employee reauthentication.
- Expired pending email request rejection.
- Successful email modification.
- Session revocation.
- Protected account restrictions.
- Google-only account behaviour.
- Cross-session profile synchronization.

#### 68.5 Performance Testing — k6

Performance testing shall evaluate:

- Profile retrieval latency.
- Profile modification latency.
- Concurrent employee modification.
- Email uniqueness contention.
- OTP verification concurrency.
- Session revocation overhead.
- Notification persistence overhead.
- Synchronization revision overhead.

All applicable tests shall follow the approved overall testing architecture.

---

### 69. Features Explicitly Excluded

This correction shall not introduce:

- HOD independent Full Name modification.
- Member independent Full Name modification.
- HOD independent email modification.
- Member independent email modification.
- Administrator verification on behalf of affected employees.
- Administrator-controlled employee passwords.
- Employee impersonation.
- Self-role modification.
- Self-account deletion.
- Profile photographs.
- Phone number fields.
- Employee address fields.
- Additional profile information fields.
- Separate profile approval hierarchy.
- Separate profile modification request page.
- Separate profile history page.
- Account merging.
- Automatic Google account replacement.
- Additional employee roles.
- Additional employee account statuses.
- Separate audit log module.

---

### 70. Required Document Synchronization

| Document or specification | Required modification |
|---|---|
| Functional Requirements Document | Explicit self-profile and administrative modification permissions |
| Business Rules | Full Name validation and verified email modification |
| Role Permission Matrix | Consolidated profile modification authority |
| My Profile Specification | HOD and Member read-only profile information |
| Employee Management Specification | Authorized administrative profile modification |
| Account Security Specification | Recent reauthentication and affected employee verification |
| Authentication Specification | Google identity preservation |
| Password Management Specification | Approved password policy integration |
| Session Management Specification | Email modification session revocation |
| Notification Specification | Profile modification and dual-address security alerts |
| Frontend Architecture | Hidden prohibited actions and confirmed mutations |
| HLD | Account security workflow coordination |
| LLD | Profile policies, email verification and transaction boundaries |
| Database Design | Pending email changes, identity constraints and historical preservation |
| API Design | Explicit authorized modification contracts |
| Security Architecture | Reauthentication, OTP protection and mass-assignment prevention |
| Testing Specification | Profile authorization and account security tests |
| Codex Implementation Instructions | Mandatory implementation restrictions |

Conflicting or incomplete profile modification descriptions shall be superseded by this correction.

---

### 71. Implementation Rules for Codex

Codex shall:

1. Preserve the four approved employee roles.
2. Permit every active employee to view their own profile.
3. Permit Admin to modify their own Full Name.
4. Permit HOD (Head) to modify their own Full Name.
5. Prevent HOD from modifying their own Full Name.
6. Prevent Member from modifying their own Full Name.
7. Permit Admin to initiate their own email change.
8. Permit HOD (Head) to initiate their own email change.
9. Prevent HOD from independently initiating their own email change.
10. Prevent Member from independently initiating their own email change.
11. Permit authorized Admin and Head modification of eligible HOD and Member profiles.
12. Prevent Admin from modifying the protected Head account.
13. Prevent Head from modifying the protected Admin account.
14. Prevent ordinary profile modification of employee roles.
15. Prevent ordinary profile modification of Employee IDs.
16. Prevent ordinary profile modification of registration information.
17. Prevent ordinary profile modification of authentication credentials.
18. Prevent administrator-controlled employee passwords.
19. Enforce explicit request field allowlists.
20. Enforce backend authorization independently of frontend restrictions.
21. Hide prohibited frontend profile actions.
22. Keep HOD and Member Full Name and Email Address read-only.
23. Permit applicable local password modification for all four roles.
24. Hide inapplicable local password actions for Google-only accounts.
25. Follow finalized LLD Correction 1 for password policy.
26. Require Full Name to contain at least one character after trimming.
27. Enforce the approved maximum Full Name length of 100 characters.
28. Trim leading and trailing Full Name whitespace.
29. Permit supported Unicode names.
30. Permit internal spaces, apostrophes and hyphens.
31. Reject control characters.
32. Permit duplicate employee names.
33. Detect no-change Full Name modifications.
34. Prevent unnecessary business effects from no-change modifications.
35. Treat email modification as a security-sensitive operation.
36. Require recent initiating employee reauthentication for every email change.
37. Support applicable local credential reauthentication.
38. Support applicable Google identity reauthentication.
39. Prevent client-controlled reauthentication bypass.
40. Create pending email change requests.
41. Enforce the approved 24-hour pending request validity.
42. Preserve the existing authoritative email until successful verification.
43. Require affected employee verification for administrator-initiated email changes.
44. Prevent managing employees from verifying on behalf of affected employees.
45. Prevent affected employees from substituting proposed email addresses.
46. Bind verification requests to the correct employee identity.
47. Prevent unauthorized pending request access.
48. Enforce email format validation.
49. Enforce authoritative email uniqueness.
50. Revalidate email uniqueness during final transaction execution.
51. Preserve legitimate email reuse following permanent employee deletion.
52. Prevent multiple conflicting active email change requests.
53. Supersede previous conflicting requests.
54. Invalidate superseded verification challenges.
55. Enforce six-digit OTP generation.
56. Enforce five-minute OTP validity.
57. Enforce the 60-second resend interval.
58. Enforce five verification attempts per challenge.
59. Enforce applicable additional rate limits.
60. Generate OTPs using cryptographically secure randomness.
61. Store protected OTP verification representations.
62. Prevent OTP reuse.
63. Prevent expired OTP acceptance.
64. Prevent superseded OTP acceptance.
65. Prevent OTP purpose substitution.
66. Prevent pending request expiration extension through OTP resend.
67. Persist failed verification attempts independently of failed business mutations.
68. Revalidate initiating employee authority before final email modification.
69. Revalidate target employee eligibility.
70. Preserve immutable internal employee identity.
71. Preserve verified Google issuer and subject associations.
72. Prevent automatic Google identity replacement following email modification.
73. Preserve existing task assignments.
74. Preserve Current Assigner references.
75. Preserve Original Creator references.
76. Preserve historical completion submissions.
77. Preserve private query relationships.
78. Preserve reassignment history.
79. Preserve historical registration records.
80. Preserve employee workload during profile modification.
81. Preserve task lifecycle statuses.
82. Preserve sessions during ordinary Full Name modification.
83. Revoke all target employee sessions after successful email modification.
84. Preserve initiating employee sessions during administrative email modification.
85. Enforce session revocation at the backend.
86. Persist required affected-employee notifications.
87. Persist security alerts for the previous verified email.
88. Persist confirmation for the new verified email.
89. Persist required notification records transactionally.
90. Persist required email outbox events transactionally.
91. Perform external email delivery outside database transactions.
92. Follow finalized LLD Correction 2 for notification failure handling.
93. Preserve committed business outcomes after external delivery failures.
94. Maintain employee version protection.
95. Maintain applicable pending request concurrency protection.
96. Enforce the first valid committed operation principle.
97. Consume verification challenges atomically.
98. Maintain idempotency protection.
99. Preserve the approved 24-hour idempotency retention period.
100. Prevent duplicate committed profile modification effects.
101. Prevent duplicate committed email modification effects.
102. Prevent duplicate security notification effects.
103. Protect sensitive information in technical logs.
104. Prevent plaintext password and OTP retention in idempotency records.
105. Use confirmed frontend business mutations.
106. Apply finalized frontend cache invalidation requirements.
107. Persist required synchronization revisions transactionally.
108. Preserve five-second business revision synchronization.
109. Preserve three-second notification polling.
110. Remove protected frontend data following session revocation.
111. Prevent obsolete protected responses from restoring inaccessible information.
112. Return safe authorization and validation errors.
113. Implement all applicable acceptance tests.
114. Follow the approved Stitch interface designs.
115. Avoid introducing additional functionality outside the approved scope.

---

### 72. Pending Technical Specifications

The following details shall be finalized during subsequent technical design stages.

#### 72.1 Database Design

- Employee table structure.
- Employee version representation.
- Current verified email representation.
- Historical employee identity structure.
- Pending email change request table.
- Verification challenge table.
- Pending request state representation.
- Email normalization storage strategy.
- Email uniqueness constraints.
- Active pending request uniqueness constraints.
- OTP attempt counter representation.
- Verification challenge consumption constraints.
- Session revocation representation.
- Database indexes.
- Foreign-key relationships.
- Pending request retention and cleanup.
- Historical email information retention.
- Exact database locking order.
- Transaction isolation requirements.

#### 72.2 API Design

- Own-profile retrieval endpoint.
- Own Full Name modification endpoint.
- Administrative Full Name modification endpoint.
- Self-initiated email change endpoint.
- Administrator-initiated email change endpoint.
- Pending email change retrieval endpoint.
- OTP generation endpoint.
- OTP resend endpoint.
- Email verification endpoint.
- Request and response schemas.
- Expected employee version contract.
- Reauthentication proof contract.
- Exact machine-readable error codes.
- Idempotency request contracts.
- Safe post-revocation outcome reconciliation.
- Unicode length-counting consistency.

#### 72.3 Security Architecture

- Recent reauthentication freshness period.
- Local credential reauthentication implementation.
- Google reauthentication implementation.
- Reauthentication proof binding.
- Email normalization and canonical comparison.
- OTP protected storage mechanism.
- Account-level rate limits.
- Request-level rate limits.
- Security challenge invalidation rules.
- Sensitive outbox payload protection.
- Pending email request retention.
- Historical email information protection.
- Session revocation implementation.
- Account enumeration protection.
- Security event logging and redaction.

#### 72.4 Frontend Implementation

- Final My Profile layout integration.
- Role-specific profile action rendering.
- Full Name modification dialog.
- Email change initiation dialog.
- Recent reauthentication interface.
- Pending email verification interface.
- OTP generation and resend interface.
- Expiration feedback.
- Confirmed mutation handling.
- Cache invalidation integration.
- Session cleanup and Login redirection.
- Approved Stitch design integration.

These pending technical specifications shall not independently change the approved business rules.

---

### 73. Definition of Done

Implementation of this correction shall be considered complete only when:

- All four employee roles can view their own authorized profile information.
- Admin and Head self-profile modification permissions are correctly enforced.
- HOD and Member Full Name and Email Address remain read-only.
- Administrative modification permissions are correctly enforced.
- Protected default account restrictions are enforced.
- Full Name validation follows the approved 1–100 character requirements.
- Duplicate employee names remain permitted.
- No-change modifications produce no unnecessary business effects.
- Every email change initiation requires recent reauthentication.
- Administrator-initiated email changes require affected employee verification.
- Affected employees cannot substitute proposed email addresses.
- Pending email requests expire after 24 hours.
- OTP validity and attempt restrictions are enforced.
- Email uniqueness is enforced transactionally.
- Existing authoritative email information remains unchanged until successful verification.
- Successful email modification revokes all target employee sessions.
- Previous and new verified email security alerts are persisted.
- Google authentication identity remains protected.
- Historical registration information remains preserved.
- Existing task and private query relationships remain unchanged.
- Required notifications remain transactionally consistent.
- Required synchronization revisions remain transactionally consistent.
- Idempotency prevents duplicate committed effects.
- Prohibited frontend actions remain hidden.
- Backend authorization remains mandatory.
- Protected frontend caches are correctly removed when required.
- All applicable automated tests pass.
- Required security tests pass.
- Applicable performance requirements are validated.
- Conflicting documentation is reconciled.
- Implementation follows the approved UI/UX designs.

Approval of this correction establishes the specification.

It does not independently establish implementation or testing completion.

---

### 74. Finalization Statement

The software shall permit Admin and HOD (Head) to modify their own Full Name and Email Address through authorized profile and account security workflows.

HOD and Member shall not be permitted to independently modify their own Full Name or Email Address.

Admin and HOD (Head) shall retain approved authority to modify eligible HOD and Member profiles through Employee Management.

Protected default Admin and HOD (Head) accounts shall not be permitted to modify each other's profiles.

Full Name validation shall require between 1 and 100 characters after trimming, permit supported Unicode characters and duplicate employee names, and reject empty values and control characters.

Every email change initiation shall require recent reauthentication of the initiating employee.

Administrator-initiated email changes shall require verification by the affected employee.

The affected employee shall verify only the authorized proposed email address and shall not receive independent authority to select another address.

Pending email change requests shall remain valid for 24 hours.

Individual OTP challenges shall remain valid for five minutes, subject to the approved resend interval, verification attempt limits and applicable security restrictions.

The existing verified email address shall remain authoritative until successful verification and transaction commit.

Email uniqueness shall be enforced through backend validation and database integrity constraints.

Successful email modification shall revoke all target employee sessions.

Security alerts shall be generated for both the previous verified email address and the newly verified email address.

Application email modification shall not automatically replace or unlink an existing verified Google authentication identity.

All four roles shall retain approved authority to modify their own established local passwords.

Profile modification shall preserve immutable employee identity, existing task relationships, historical registration information, completion submissions and private query relationships.

Required notifications, email outbox events, synchronization revisions, session revocation and applicable idempotency information shall remain transactionally consistent.

Prohibited frontend actions shall remain hidden.

Backend authorization, transaction-level revalidation and concurrency protection shall remain mandatory.

The software shall preserve finalized LLD Corrections 1 through 6 and all previously approved business requirements.

No additional employee roles, profile fields, independent HOD or Member profile modification permissions, administrator-controlled passwords or separate profile audit modules shall be introduced.

This correction supersedes incomplete or conflicting profile modification requirements in the original Low-Level Design.

LLD Correction 7 is approved and finalized.

**End of Correction Document**



## 20. Module 13 — Background Processing


### 20.1 Purpose

Provide durable asynchronous processing through the PostgreSQL transactional outbox.

### 20.2 Internal Components

Component

Responsibility

OutboxService

Durable event creation

OutboxRepository

Event persistence and claiming

OutboxProcessor

Event processing

EventHandlerRegistry

Event handler selection

RetryPolicy

Retry scheduling

ProcessingLeaseService

Worker ownership

EmailEventHandler

Email event processing

ResendEmailAdapter

External email delivery

SessionCleanupJob

Expired session cleanup

OtpCleanupJob

Expired OTP cleanup

IdempotencyCleanupJob

Expired idempotency record cleanup

### 20.3 Method Responsibilities

createOutboxEvent()

claimAvailableEvents()

processEvent()

markEventCompleted()

scheduleRetry()

markPermanentFailure()

recoverExpiredLeases()

sendEmail()

cleanupExpiredSessions()

cleanupExpiredOtps()

cleanupExpiredIdempotencyRecords()

### 20.4 Finalized Worker Configuration

Parameter

Configuration

Worker polling interval

1 second

Maximum batch size

20 events

Concurrent processing per replica

5 events

Maximum email delivery attempts

5 attempts

Delivery semantics

At least once

Retry strategy

Exponential backoff with jitter

External email provider

Resend

The maximum delivery attempts shall include the initial attempt.

### 20.5 Supporting Initial Configuration

Parameter

Initial implementation value

Processing lease

60 seconds, renewable

External email request timeout

10 seconds

Expired OTP handling

Discard

Permanent failure handling

Technical monitoring alert

These supporting values shall remain configurable and subject to implementation testing.

### 20.6 Outbox Event Lifecycle

The outbox shall support logical processing states representing:

Pending.

Processing.

Retry scheduled.

Completed.

Permanently failed.

Discarded where applicable.

These states are technical processing states and shall not become user-facing task statuses.

### 20.7 Worker Processing Workflow

Poll for eligible events.

Determine available processing capacity.

Atomically claim an eligible batch.

Establish processing ownership.

Commit the claim transaction.

Validate the event.

Revalidate applicable recipient eligibility.

Validate event expiry and supersession.

Invoke the appropriate event handler.

Execute the external operation.

Record successful completion or failure.

Schedule eligible retries.

Recover expired leases when required.

### 20.8 Event Claiming

Event claiming shall use PostgreSQL concurrency mechanisms.

FOR UPDATE SKIP LOCKED or an equivalent atomic claiming mechanism shall prevent multiple workers from simultaneously claiming the same available event.

The worker shall not claim more events than it can safely process within the applicable lease policy.

The maximum batch size of 20 shall not override the concurrency limit of five.

### 20.9 Processing Leases

Each claimed event shall maintain appropriate processing ownership.

The implementation shall support:

Lease expiration.

Lease renewal.

Ownership verification.

Recovery after worker failure.

Rejection of stale completion updates.

A worker whose lease has expired shall not overwrite the processing result of a newer valid owner.

### 20.10 Retry Management

Recoverable failures shall be retried using exponential backoff with jitter.

Permanent failures shall not be repeatedly retried.

Expired OTP events shall not be delivered.

Superseded OTP events shall not be delivered.

The retry schedule shall respect event-specific expiry requirements.

### 20.11 External Delivery Idempotency

External delivery shall use stable event-specific idempotency identifiers where supported.

The implementation shall account for external delivery succeeding before the worker records completion.

Exactly-once external delivery shall not be assumed.

### 20.12 Sensitive Payload Protection

Outbox payloads shall contain only necessary information.

Sensitive verification payloads shall receive appropriate protection.

OTP values and authentication secrets shall not appear in technical logs.

Sensitive payloads shall be removed or minimized after processing according to the applicable retention policy.

### 20.13 Critical Tests

Concurrent worker claiming.

Worker interruption.

Expired processing lease recovery.

Stale worker ownership.

Recoverable email failure.

Permanent email failure.

Maximum attempt enforcement.

Duplicate event processing.

Expired OTP event.

Superseded OTP event.

Cleanup job concurrency.


Before OTP delivery, validate both pending-request and challenge expiry, supersession and consumption. Worker delivery occurs only after the issuing transaction commits. Apply COR-002 (§26) and COR-010 (§18) for event eligibility, deduplication and failure handling.



## 21. Module 14 — Database


### 21.1 Purpose

Provide controlled Prisma access, transaction management and database infrastructure.

### 21.2 Internal Components

Component

Responsibility

PrismaService

Prisma client lifecycle

TransactionManager

Transaction execution

TransactionContext

Explicit transaction client

DatabaseHealthService

Database health checks

DatabaseErrorMapper

Database error translation

ConcurrencyService

Version and conflict validation

### 21.3 Prisma Service

PrismaService shall:

Initialize database connectivity.

Manage the application-level Prisma client.

Support controlled connection lifecycle.

Provide transaction execution capabilities.

Support graceful shutdown.

The implementation shall avoid creating a new Prisma client for every request.

### 21.4 Transaction Manager

TransactionManager shall provide a controlled transaction execution interface.

The conceptual interface shall support:

execute(operation, transactionOptions)

The operation shall receive an explicit transaction context.

All participating repositories shall use the supplied transaction context.

### 21.5 Database Error Mapping

DatabaseErrorMapper shall translate applicable database errors into safe application errors.

Examples include:

Unique constraint violation.

Foreign key violation.

Transaction conflict.

Deadlock.

Connection failure.

Record unavailable.

Transaction timeout.

Raw database error information shall not be exposed to application users.

### 21.6 Critical Tests

Transaction commit.

Transaction rollback.

Unique constraint enforcement.

Foreign key enforcement.

Concurrent modification.

Database connection interruption.

Database error translation.


## 22. Module 15 — Infrastructure


### 22.1 Purpose

Provide common technical services required by application modules.

### 22.2 Internal Components

Component

Responsibility

ConfigurationService

Environment configuration

LoggerService

Structured logging

RequestContextService

Request correlation

HealthController

Health endpoints

GlobalExceptionFilter

Safe error responses

RateLimitService

Request restrictions

IdempotencyService

Duplicate operation protection

MetricsService

Technical monitoring

### 22.3 Configuration Management

Configuration shall be:

Environment-specific.

Validated during startup.

Restricted according to application responsibility.

Free from hardcoded production credentials.

Invalid required configuration shall prevent unsafe application startup.

### 22.4 Logging

Structured logging shall use Pino or the approved equivalent integration.

Technical logs shall support:

Request identifiers.

Error investigation.

Performance monitoring.

Database failures.

Worker failures.

Security incident investigation.

Logs shall exclude:

Plaintext passwords.

Session credentials.

OTP values.

Private query content.

Sensitive completion remarks.

Production secrets.

Unnecessary employee information.

### 22.5 Health Checks

The infrastructure shall provide applicable:

Liveness checks.

Readiness checks.

Database connectivity checks.

Worker health information.

Public health responses shall not expose sensitive infrastructure details.

### 22.6 Rate Limiting

Rate limiting shall support applicable:

Login attempts.

Registration requests.

OTP requests.

OTP verification.

Password recovery.

Security-sensitive operations.

General API traffic.

Production rate limiting shall remain effective across redundant API replicas.

Exact rate limits and shared coordination mechanisms shall be finalized during Security Architecture and Infrastructure Design.


## 23. Repository Design


### 23.1 Selected Approach

The software shall use a repository per major business entity.

A single unrestricted generic repository shall not serve as the primary business persistence architecture.

### 23.2 Repository Inventory

Repository

Primary responsibility

EmployeeRepository

Employee records

CredentialRepository

Authentication credentials

GoogleIdentityRepository

External identities

SessionRepository

Session records

OtpRepository

Verification challenges

RegistrationRepository

Registration requests

TaskRepository

Task records

AssignmentRepository

Assignment relationships and history

CompletionRepository

Completion submissions

QueryRepository

Private queries

QueryReplyRepository

Query replies

NotificationRepository

Notification records

OutboxRepository

Durable events

IdempotencyRepository

Idempotency records

AccountabilityRepository

Approved accountability records

DashboardRepository

Authorized aggregation queries

The exact repository inventory may be refined during Database Design without changing approved business responsibilities.

### 23.3 Repository Interface Principles

Repositories shall expose explicitly defined operations.

Applicable operations may include:

findById()

findAuthorized()

listAuthorized()

create()

update()

updateWithVersion()

delete()

lockById()

countAuthorized()

aggregateAuthorized()

Repositories shall expose only operations required by their business responsibilities.

### 23.4 Transaction Compatibility

Repository methods participating in a transaction shall receive the explicit transaction context.

Repositories shall not silently fall back to a global database client during transactional operations.

### 23.5 Query Safety

All database queries shall use Prisma or reviewed parameterized SQL.

Unsafe string concatenation for SQL queries shall be prohibited.

### 23.6 Authorization Boundaries

Repositories shall receive authorization-sensitive query conditions from approved application services and policies.

Unrestricted repository operations shall not be exposed directly to controllers.


## 24. Logical Read and Write Services


### 24.1 Read Services

Read services shall handle:

Record retrieval.

Authorized searching.

Authorized filtering.

Sorting.

Pagination.

Aggregation.

Dashboard statistics.

Authorized historical query/submission/reapplication retrieval only; no historical interface for hidden Completed tasks of deleted employees.

Ordinary read services shall not modify business state.

### 24.2 Write Services

Write services shall handle:

Record creation.

Record modification.

State transitions.

Deletion.

Business transactions.

Concurrency validation.

Notification creation.

Outbox event creation.

### 24.3 Shared Database

Read and write services shall operate on the same authoritative PostgreSQL database.

The initial implementation shall not introduce:

Separate physical read databases.

Full event sourcing.

Distributed CQRS infrastructure.

### 24.4 Consistency

Read services shall reuse approved authorization scopes and business definitions.

Different application interfaces shall not independently implement conflicting definitions of task ownership, workload or visibility.


## 25. Workflow Coordinator Design


### 25.1 Directory Organization

Cross-module workflow coordinators shall reside in:

apps/api/src/workflows/

### 25.2 Coordinator Inventory

Coordinator

Responsibility

RegistrationApprovalCoordinator

Approval and employee activation

RegistrationRejectionCoordinator

Registration rejection

TaskGenerationCoordinator

Task generation

TaskReassignmentCoordinator

Assignment replacement

TaskDeletionCoordinator

Permanent task deletion

EmployeeDeletionCoordinator

Employee deletion and task transfer

RoleModificationCoordinator

Employee role modification

CompletionSubmissionCoordinator

Completion submission

CompletionVerificationCoordinator

Acceptance and rejection

PasswordChangeCoordinator

Password modification and revocation

EmailChangeCoordinator

Verified email modification

Automatic Current Assigner transfer shall use a reusable transactional service.

### 25.3 Coordinator Execution Contract

Each coordinator shall:

Receive authenticated actor context.

Receive validated operation input.

Validate preliminary authorization.

Establish the transaction boundary.

Acquire required concurrency protection.

Revalidate authoritative conditions.

Invoke participating services and repositories.

Create applicable notifications.

Create applicable outbox events.

Commit the transaction.

Return an authorized result.

### 25.4 Coordinator Restrictions

Workflow coordinators shall not:

Contain HTTP-specific response handling.

Duplicate domain policy implementations.

Create uncontrolled independent transactions.

Execute external email delivery within a business transaction.

Bypass repository interfaces.

Independently modify approved business rules.


## 26. Transaction Management



<a id="cor-002"></a>

## LLD CORRECTION 2 — NOTIFICATION FAILURE AND TRANSACTION BOUNDARIES

**Correction ID:** LLD-COR-002  
**Status:** Approved and Finalized  
**Priority:** High  
**Category:** Requirements Reconciliation and Transaction Management  
**Selected Option:** Option 2 — Transactional Notification Creation  
**Applicable LLD Sections:** §18.4, §26.4, §26.5, §29 and §40

---

### 1. Purpose

This correction resolves the inconsistency between the original Exceptional Workflow and the Low-Level Design regarding notification failures and their impact on business operations.

The software shall explicitly distinguish between:

- Business operation execution.
- Notification record creation.
- Notification record persistence.
- Database transaction commitment.
- In-app notification retrieval.
- External notification delivery.
- Notification delivery failure recovery.

The finalized architecture shall ensure transactional consistency without allowing post-commit notification delivery failures to reverse successful business operations.

---

### 2. Superseded Requirements

The original Exceptional Workflow states that a successfully generated task shall remain preserved when notification generation fails and that notification generation shall be retried independently.

This requirement shall be replaced with the following distinction:

- If required notification persistence fails before the business transaction commits, the entire transaction shall roll back.
- If notification retrieval, processing or delivery fails after the business transaction commits, the successful business operation shall remain preserved.

A business record inserted into PostgreSQL but not yet committed shall not be considered a successfully completed business operation.

This correction supersedes any conflicting interpretation in previously approved workflow documents.

---

### 3. Finalized Architecture

| Component | Finalized decision |
|---|---|
| Business database | PostgreSQL |
| Database access | Prisma ORM |
| Transaction management | Explicit transaction context passing |
| In-app notification creation | Within business transaction |
| Notification persistence | PostgreSQL |
| In-app notification retrieval | REST API polling |
| Foreground polling interval | 3 seconds |
| External email processing | Transactional outbox |
| Background processing | Separate worker application |
| Email provider | Resend |
| Worker polling interval | 1 second |
| Worker batch size | 20 events |
| Worker concurrency | 5 events per replica |
| Maximum email attempts | 5, including initial attempt |
| Idempotency storage | PostgreSQL |
| Idempotency retention | 24 hours |
| Pre-commit failure | Transaction rollback |
| Post-commit delivery failure | Preserve business operation |

---

### 4. Notification Processing Stages

#### 4.1 Stage 1 — Business Operation Execution

The software shall execute the requested business operation after completing applicable:

- Authentication.
- Account eligibility validation.
- Role authorization.
- Record-level authorization.
- Business state validation.
- Request validation.
- Concurrency validation.
- Idempotency validation.

The operation shall create or modify the required business records within an authorized database transaction.

#### 4.2 Stage 2 — Notification Persistence

All required in-app notification records shall be created within the same database transaction as the associated business operation.

Applicable external email outbox events shall also be created within this transaction.

Notification persistence shall use the transaction context supplied by the responsible workflow coordinator.

#### 4.3 Stage 3 — Database Transaction Commit

The transaction shall commit only after all required database operations succeed.

The business operation shall be considered successful only after a successful database commit.

#### 4.4 Stage 4 — Notification Retrieval and Delivery

After the transaction commits:

- In-app notifications shall become available through the authorized notification API.
- The frontend shall retrieve notifications through polling.
- Applicable external email events shall become available to the background worker.
- The worker shall process external email delivery independently.

Failures occurring during this stage shall not reverse the committed business operation.

---

### 5. Transactional Consistency Requirements

The following operations shall be included in the same transaction wherever applicable:

1. Business record creation or modification.
2. Assignment relationship creation or modification.
3. Business status modification.
4. Completion submission or verification changes.
5. Required accountability record creation.
6. Required in-app notification creation.
7. Required external notification outbox event creation.
8. Applicable concurrency version updates.
9. Applicable idempotency result persistence.
10. Other mandatory dependent database changes.

All required operations shall succeed together or fail together.

External network requests shall not be performed inside the business database transaction.

---

### 6. Task Generation Transaction Workflow

The following sequence shall apply to task generation:

1. Receive the task generation request.
2. Authenticate the requesting employee.
3. Validate account eligibility.
4. Validate task generation permissions.
5. Validate the submitted task fields.
6. Validate the selected assignee.
7. Validate the idempotency key.
8. Begin the database transaction.
9. Revalidate applicable business conditions.
10. Generate the internal task identifier.
11. Generate the readable Task ID.
12. Create the task record.
13. Create the initial assignment relationship.
14. Establish the Assigned status.
15. Create the required assignment notification.
16. Create applicable outbox events, if required.
17. Persist the applicable idempotency result.
18. Commit the transaction.
19. Return the successful task generation response.
20. Make the notification available through frontend polling.
21. Process applicable external email events independently.

If any required transactional operation fails before commit, the task generation transaction shall roll back.

No partially generated task shall remain accessible.

---

### 7. Pre-Commit Failure Handling

#### 7.1 General Rule

Any failure affecting a required database operation before successful commit shall prevent the business operation from completing.

The entire transaction shall roll back.

#### 7.2 Business Record Failure

If a required business record cannot be created or modified:

- The business operation shall fail.
- Dependent database changes shall roll back.
- Required notifications shall not remain persisted.
- Applicable outbox events shall not remain persisted.

#### 7.3 Notification Persistence Failure

If a required in-app notification cannot be created:

- The entire business transaction shall roll back.
- The associated business operation shall not be considered successful.
- No partially committed business record shall remain.
- An appropriate error response shall be returned.

For example, if a task record is inserted successfully but its required assignment notification cannot be inserted, the task insertion shall roll back.

#### 7.4 Outbox Persistence Failure

If an applicable required external email outbox event cannot be persisted:

- The business transaction shall roll back.
- The business operation shall not be considered successful.
- Previously executed transactional changes shall not remain committed.

This rule applies only when an outbox event is required by the approved notification policy.

#### 7.5 Idempotency Persistence Failure

If a required idempotency result cannot be persisted:

- The transaction shall roll back.
- The business operation shall not be reported as successful.
- The operation may be retried according to the approved retry policy.

---

### 8. Post-Commit Failure Handling

Once the business transaction has successfully committed, subsequent notification retrieval, processing or delivery failures shall not reverse the business operation.

The software shall not perform compensating business changes solely because a notification could not be delivered.

The software shall not:

- Delete a successfully generated task.
- Reverse a successful task edit.
- Reverse a successful reassignment.
- Restore a permanently deleted task.
- Reverse a completion submission.
- Reverse a completion acceptance.
- Reverse a completion rejection.
- Reverse a registration approval.
- Reverse a registration rejection.
- Reverse an employee role modification.
- Restore a permanently deleted employee.
- Reverse an automatic Current Assigner transfer.
- Reverse a successful password modification.

Post-commit notification failures shall be handled through the appropriate notification retrieval or delivery recovery mechanism.

---

### 9. Business Operation Failure Matrix

| Failure scenario | Business operation result | Recovery mechanism |
|---|---|---|
| Authentication failure | Rejected | Authenticate again |
| Authorization failure | Rejected | No unauthorized retry |
| Request validation failure | Rejected | Correct submitted input |
| Business state validation failure | Rejected | Refresh and revalidate |
| Business record insertion failure | Rolled back | Retry where appropriate |
| Assignment relationship creation failure | Rolled back | Retry where appropriate |
| Required notification insertion failure | Rolled back | Retry where appropriate |
| Required outbox insertion failure | Rolled back | Retry where appropriate |
| Required idempotency persistence failure | Rolled back | Retry where appropriate |
| Definitive transaction commit failure | Unsuccessful | Retry where safe |
| Unknown transaction commit outcome | Requires verification | Idempotency-based recovery |
| Frontend success response lost | Committed operation preserved | Idempotency replay |
| Notification polling failure | Committed operation preserved | Polling retry |
| Employee offline | Committed operation preserved | Retrieve after reconnection |
| Email provider failure | Committed operation preserved | Worker retry |
| Worker interruption | Committed operation preserved | Processing lease recovery |
| Maximum email attempts exhausted | Committed operation preserved | Technical monitoring |
| Notification destination restricted | Committed operation preserved | Authorization enforcement |

---

### 10. In-App Notification Persistence

#### 10.1 Notification Creation

The Notification Module shall create required notification records during the associated business transaction.

The notification creation service shall receive the existing transaction context.

The notification creation service shall not independently commit its own database transaction when participating in a business workflow.

#### 10.2 Recipient Validation

Before notification creation, the software shall determine the applicable recipients according to:

- Approved notification event rules.
- Current employee account eligibility.
- Applicable role permissions.
- Record-level authorization.
- Private query participant restrictions.
- Current business relationships.

An ineligible or unauthorized recipient shall not receive a notification.

The absence of an eligible recipient shall not be treated as a persistence failure when the approved notification policy does not require a notification for that recipient.

#### 10.3 Notification Record Independence

Once committed, an in-app notification shall remain independently available according to the approved notification retention and deletion rules.

Notification records shall not depend on the recipient being online at the time of creation.

#### 10.4 Notification Availability

A committed notification shall become available through the notification retrieval API immediately after commit, subject to authorization and normal database availability.

Frontend visibility shall depend on the approved polling and refetch behaviour.

---

### 11. In-App Notification Retrieval

The frontend shall retrieve committed notification records using the REST API.

The frontend shall not generate notification records through polling.

#### 11.1 Polling Configuration

| Parameter | Requirement |
|---|---|
| Normal foreground polling | Every 3 seconds |
| Polling implementation | TanStack Query |
| Background browser tab | Reduce or suspend polling |
| Browser focus restored | Immediate refetch |
| Network connection restored | Immediate refetch |
| Network failure | Controlled retry with backoff |
| Session expiration | Stop protected polling |
| Employee logout | Stop polling and clear protected cache |
| Notification changes | Update relevant notification views |
| Unread count | Refresh using authorized data |

#### 11.2 Polling Failure

If a notification retrieval request fails:

- Existing committed notifications shall remain stored.
- Associated business records shall remain unchanged.
- The frontend shall retain previously authorized notification data where safe.
- The frontend shall retry according to the approved polling recovery strategy.
- Authentication or authorization failures shall trigger the appropriate security handling rather than unrestricted retries.

#### 11.3 Offline Employee

If an employee is offline when a notification is created:

- The notification shall remain persisted.
- The associated business operation shall remain successful.
- The employee shall retrieve the notification after reconnecting and establishing an authorized session.

No additional notification record shall be created solely because the employee was offline.

---

### 12. External Email Outbox Architecture

External email notifications shall use the transactional outbox pattern.

#### 12.1 Outbox Event Creation

When an approved business operation requires an external email:

1. Determine the eligible recipient.
2. Determine the approved email event type.
3. Create the required outbox event.
4. Persist the event within the existing business transaction.
5. Commit the business transaction.
6. Make the event available to the background worker.

The external email provider shall not be called before the business transaction commits.

#### 12.2 Outbox Event Responsibilities

An outbox event shall contain the minimum information required to process the approved external notification.

The event shall support:

- Unique event identification.
- Event type.
- Recipient identification or approved destination.
- Processing state.
- Attempt tracking.
- Next eligible processing time.
- Processing lease information.
- Applicable expiration information.
- Creation timestamp.
- Completion or failure information.

Exact database fields and constraints shall be finalized during Database Design.

Sensitive event payloads shall receive appropriate protection and shall not be exposed through ordinary application APIs.

---

### 13. Background Worker Configuration

| Parameter | Configuration |
|---|---|
| Worker application | Separate background processing application |
| Event storage | PostgreSQL outbox |
| Polling interval | 1 second |
| Maximum batch size | 20 events |
| Maximum concurrent processing | 5 events per replica |
| Maximum email delivery attempts | 5 |
| Retry strategy | Exponential backoff with jitter |
| Processing lease | Initial 60-second renewable lease |
| Failed event handling | Technical monitoring alert |
| Email provider | Resend |

The maximum number of delivery attempts shall include the initial delivery attempt.

The processing lease shall prevent multiple workers from simultaneously claiming the same event under normal operation.

The worker shall support safe lease expiration and recovery.

Exact retry intervals, provider timeout values and lease renewal parameters shall be finalized during the relevant infrastructure and implementation specifications.

---

### 14. External Email Processing Workflow

1. Worker polls PostgreSQL for eligible outbox events.
2. Worker atomically claims eligible events.
3. Worker establishes processing ownership and lease information.
4. Worker validates the event's processing eligibility.
5. Worker validates applicable recipient eligibility.
6. Worker validates applicable expiration conditions.
7. Worker prepares the approved email content.
8. Worker submits the email to Resend.
9. Worker evaluates the provider response.
10. Worker records successful provider acceptance where applicable.
11. Worker schedules retry for eligible transient failures.
12. Worker records terminal failure when retry is inappropriate or attempts are exhausted.
13. Worker generates applicable technical monitoring information.
14. Worker releases or completes the processing lease.

Database transactions shall not remain open while waiting for the external email provider.

Successful provider acceptance shall not automatically be interpreted as confirmed delivery to the recipient's inbox.

Provider acceptance and confirmed delivery shall remain distinguishable where delivery-status information is available.

---

### 15. Email Delivery Failure Handling

#### 15.1 Temporary Failure

Temporary failures may include:

- Email provider unavailability.
- Temporary network interruption.
- Provider rate limiting.
- Temporary provider server errors.
- Other retryable provider failures.

The worker shall retry eligible events using exponential backoff with jitter.

The original business operation shall remain unchanged.

#### 15.2 Permanent Failure

Permanent failures may include:

- Invalid email destination.
- Non-retryable provider rejection.
- Expired notification authorization.
- Invalid or superseded verification event.
- Exhausted delivery attempts.

The worker shall not repeatedly retry events that are no longer eligible for delivery.

Terminal delivery failures shall be recorded for technical monitoring where applicable.

#### 15.3 Maximum Attempts

An eligible email event shall receive a maximum of five delivery attempts.

After the fifth unsuccessful attempt:

- The event shall enter an appropriate terminal failure state.
- Applicable technical monitoring shall be generated.
- Automatic delivery retries shall stop.
- The associated business operation shall remain committed.

No separate user-facing audit or failed-notification management module shall be introduced by this correction.

---

### 16. Security Email and OTP Handling

Security-related notification events shall follow additional eligibility requirements.

Before sending an OTP or verification email, the worker shall verify that:

- The associated verification challenge remains valid.
- The challenge has not expired.
- The challenge has not been consumed.
- The challenge has not been superseded.
- The destination remains valid for the intended verification operation.
- The event remains eligible for delivery.

An expired or superseded OTP event shall not be delivered merely because unused retry attempts remain.

The worker shall discard or terminate such events according to the approved event lifecycle.

The software shall not extend OTP validity automatically because email delivery failed.

Employees shall use the approved resend functionality to request another OTP where applicable.

OTP values and sensitive verification information shall not appear in technical logs.

Sensitive outbox payloads shall be protected and removed or minimized when no longer required.

---

### 17. Worker Interruption and Recovery

If the worker crashes or becomes unavailable while processing an outbox event:

- The associated business operation shall remain committed.
- The event shall remain recoverable through its processing state and lease.
- Another eligible worker shall be able to recover the event after the lease expires.
- Event processing shall resume according to applicable retry and eligibility rules.

The worker shall use atomic event claiming and appropriate database locking to prevent concurrent processing conflicts.

A recovered worker shall not execute the original business operation again.

#### 17.1 Uncertain Provider Outcome

If the worker submits an email but crashes before recording the provider response, the email delivery outcome may be uncertain.

The worker shall use a stable event identity and provider-supported idempotency or reconciliation mechanisms where available.

The software shall minimize duplicate external email delivery.

Exactly-once external email delivery shall not be guaranteed unless the selected provider and processing architecture explicitly support that guarantee.

---

### 18. Idempotency and Duplicate Prevention

#### 18.1 Business Operation Idempotency

Applicable business operations shall use PostgreSQL-backed idempotency records.

The approved retention period shall remain 24 hours.

When a request is retried using the same valid idempotency key and equivalent request payload:

- The original business operation shall not execute again if it has already committed.
- Duplicate business records shall not be created.
- Duplicate required notification records shall not be created.
- Duplicate outbox events shall not be created.
- The original operation result shall be returned where currently authorized.

#### 18.2 Request Payload Conflict

If the same idempotency key is reused with a different request payload, the software shall reject the conflicting request.

#### 18.3 Notification Deduplication

Required notification records shall support stable notification event identities.

Applicable database uniqueness constraints shall prevent duplicate notifications for the same business event and recipient.

Deduplication shall distinguish separate legitimate business events.

For example, two separate task edits may legitimately generate two notifications.

Repeated processing of the same task edit event shall not generate duplicate notifications.

#### 18.4 Outbox Deduplication

Applicable outbox events shall use stable event identifiers and database uniqueness constraints.

Worker retries shall process the existing outbox event rather than create another event for the same delivery attempt.

#### 18.5 Authorization During Replay

Idempotency replay shall not bypass current authentication, account eligibility or record-level authorization.

Previously authorized response data shall not be returned if the requesting employee no longer has permission to access that data.

---

### 19. Unknown Transaction Commit Outcome

A database connection or network failure may occur while a transaction is committing.

In such cases, the application may not immediately know whether the transaction committed successfully.

The software shall not automatically assume that the transaction failed.

The recovery mechanism shall:

1. Preserve the original idempotency key.
2. Prevent uncontrolled duplicate submission.
3. Verify the operation outcome using the persisted idempotency record when database access is restored.
4. Return the original committed result if the operation succeeded and access remains authorized.
5. Retry the operation safely if the previous transaction is confirmed not to have committed.
6. Prevent duplicate business records, notifications and outbox events.

Automatic replay protection shall apply within the approved idempotency retention period.

Requests outside that period shall not be blindly replayed when their previous outcome remains uncertain.

---

### 20. Applicable Business Operations

Transactional notification creation shall apply to every approved notification-producing business operation.

| Business operation | Notification persistence requirement |
|---|---|
| Task generation | Required |
| Task editing | Required |
| Task reassignment | Required |
| Task deletion | Required where applicable |
| Completion submission | Required |
| Completion acceptance | Required where applicable |
| Completion rejection | Required where applicable |
| Private query creation | Required |
| Private query reply | Required |
| Query resolution | According to approved notification rules |
| Query reopening | According to approved notification rules |
| Registration request | Required for eligible recipients |
| Registration approval | Required where applicable |
| Registration rejection | Required where applicable |
| Employee role modification | Required |
| Employee information modification | Required where applicable |
| Employee deletion-related task transfer | Required where applicable |
| Automatic Current Assigner transfer | Required |
| Password modification | Required where applicable |
| Email modification | Required where applicable |

This correction shall not independently introduce new notification events, recipients or notification channels.

The exact notification event and recipient matrix shall be consolidated in LLD Correction 10.

---

### 21. Notification Privacy and Authorization

Notification creation, retrieval and external processing shall comply with all approved privacy requirements.

The software shall enforce:

- Employee account eligibility.
- Current role permissions.
- Current record-level visibility.
- Current assignment relationships.
- Private query participant restrictions.
- Historical query access restrictions.
- Deleted employee restrictions.
- Hidden completed-task restrictions.

A notification shall not independently grant access to its linked business record.

#### 21.1 Restricted Notification Destinations

If a previously accessible record becomes restricted:

- Notification previews shall not expose newly restricted information.
- Notification navigation shall revalidate current authorization.
- Restricted notification metadata shall be appropriately filtered or redacted.
- The employee shall not regain access through a previously received notification.

#### 21.2 Private Query Notifications

Private query notifications shall remain subject to the approved immutable assignment relationship rules.

The Admin role shall not receive unauthorized access to private query content through notification records, previews, counts, outbox payloads or monitoring information.

#### 21.3 External Email Eligibility

Before processing an external email event, the worker shall revalidate applicable recipient and event eligibility.

This validation shall respect the purpose of the email.

For example, an approved registration decision email may legitimately be sent to an applicant who does not yet possess active application access.

---

### 22. Backend Component Responsibilities

| Component | Responsibility |
|---|---|
| Business Workflow Coordinator | Coordinate the complete transactional business operation |
| Transaction Manager | Establish and manage transaction context |
| Business Application Service | Execute authorized business logic |
| Domain Policy Classes | Validate business conditions and permissions |
| Business Repository | Persist business records |
| Notification Service | Determine and create approved notifications |
| Notification Repository | Persist and retrieve notification records |
| Notification Recipient Policy | Validate recipient eligibility |
| Notification Visibility Policy | Enforce notification privacy |
| Outbox Service | Create required external notification events |
| Outbox Repository | Persist, claim and update outbox events |
| Outbox Worker | Process eligible external events |
| Email Delivery Service | Integrate with Resend |
| Retry Policy | Determine retry eligibility and timing |
| Idempotency Service | Prevent duplicate business effects |
| Global Exception Filter | Return safe application error responses |
| Technical Monitoring Service | Record applicable operational failures |

The component names are logical implementation identifiers and shall follow the finalized project naming conventions.

---

### 23. Transaction Context Requirements

The workflow coordinator shall establish the database transaction and pass its transaction context to participating application services and repositories.

The following rules shall apply:

- Participating repositories shall use the supplied transaction context.
- Required notification persistence shall use the same transaction context.
- Required outbox persistence shall use the same transaction context.
- Required idempotency persistence shall use the same transaction context.
- Participating services shall not independently commit required dependent changes.
- Transactional errors shall propagate to the responsible workflow coordinator.
- Required persistence failures shall not be silently ignored.
- External provider calls shall occur outside the business transaction.
- Frontend polling shall occur independently of business transaction execution.

These requirements shall preserve the approved explicit transaction context passing architecture.

---

### 24. User-Facing Error Handling

| Scenario | Required behaviour |
|---|---|
| Business validation fails | Display appropriate validation information |
| Authorization fails | Reject the operation without exposing restricted information |
| Business transaction fails | Display operation failure |
| Required notification persistence fails | Display business operation failure |
| Business transaction commits | Display successful operation confirmation |
| Commit outcome is uncertain | Indicate that the operation outcome requires verification |
| Notification polling fails | Retry without reversing the successful business operation |
| Employee is offline | Retrieve notifications after reconnection |
| External email delivery fails | Preserve the successful business operation |
| Notification destination is deleted | Display record unavailable |
| Notification destination is restricted | Display record unavailable without restricted details |
| Session expires | Stop protected requests and follow authentication workflow |

The software shall not expose internal database exceptions, outbox payloads, worker stack traces or sensitive provider responses to employees.

Security email interfaces shall distinguish between a verification request being accepted for processing and an email being confirmed as delivered.

---

### 25. Frontend Implementation Requirements

The frontend shall:

1. Submit business mutations through the approved REST API.
2. Include applicable idempotency keys.
3. Prevent accidental duplicate submissions.
4. Preserve the original idempotency key during uncertain-outcome recovery.
5. Display success only when the business operation is confirmed successful.
6. Display appropriate failure messages when the business transaction fails.
7. Retrieve committed notifications using TanStack Query.
8. Poll notifications every three seconds during normal foreground operation.
9. Apply controlled retry behaviour during temporary retrieval failures.
10. Refetch applicable notifications when network connectivity returns.
11. Refetch applicable notifications when the browser regains focus.
12. Stop protected polling when the session expires.
13. Clear protected cached information when the employee logs out.
14. Revalidate notification destination access.
15. Avoid creating notification records through frontend polling.
16. Avoid reversing successful business mutations because notification retrieval fails.

The complete frontend cache invalidation matrix shall be finalized separately in LLD Correction 5.

---

### 26. Technical Monitoring Requirements

The software shall support internal technical monitoring for:

- Notification persistence failures.
- Outbox persistence failures.
- Business transaction failures.
- Unknown transaction commit outcomes.
- Notification retrieval API failures.
- Worker processing failures.
- Worker lease recovery.
- Email provider failures.
- Exhausted email delivery attempts.
- Duplicate event conflicts.
- Expired verification events.
- Outbox processing backlog.
- Unexpected notification processing delays.

Technical monitoring shall not introduce a separate user-facing Activity Log or Audit Log module.

Sensitive notification content, private query information, OTP values, passwords and session identifiers shall not be exposed through technical monitoring.

---

### 27. Acceptance Test Cases

| Test ID | Test scenario | Expected result |
|---|---|---|
| LLD-COR-002-TC-01 | Task and required notification creation succeed | Both records committed |
| LLD-COR-002-TC-02 | Task insertion fails | Entire transaction rolled back |
| LLD-COR-002-TC-03 | Assignment relationship creation fails | Entire transaction rolled back |
| LLD-COR-002-TC-04 | Required notification insertion fails | Entire transaction rolled back |
| LLD-COR-002-TC-05 | Required outbox insertion fails | Entire transaction rolled back |
| LLD-COR-002-TC-06 | Required idempotency persistence fails | Entire transaction rolled back |
| LLD-COR-002-TC-07 | Transaction commit definitively fails | Business operation unsuccessful |
| LLD-COR-002-TC-08 | Notification polling fails after commit | Business operation preserved |
| LLD-COR-002-TC-09 | Employee is offline | Notification remains persisted |
| LLD-COR-002-TC-10 | Employee reconnects | Authorized notifications retrieved |
| LLD-COR-002-TC-11 | External email provider unavailable | Business operation preserved |
| LLD-COR-002-TC-12 | Temporary email delivery failure | Eligible event retried |
| LLD-COR-002-TC-13 | Permanent provider failure | Event enters terminal failure state |
| LLD-COR-002-TC-14 | Five email attempts exhausted | Automatic retries stop and technical monitoring generated |
| LLD-COR-002-TC-15 | Worker crashes before processing completes | Event recoverable through lease mechanism |
| LLD-COR-002-TC-16 | Multiple workers attempt to claim the same event | Atomic claiming prevents simultaneous valid ownership |
| LLD-COR-002-TC-17 | Worker crashes after provider submission | Stable event identity and reconciliation used where supported |
| LLD-COR-002-TC-18 | OTP expires before delivery | Expired event not delivered |
| LLD-COR-002-TC-19 | OTP is superseded before delivery | Superseded event not delivered |
| LLD-COR-002-TC-20 | OTP is consumed before delayed processing | Event not delivered |
| LLD-COR-002-TC-21 | Server crashes immediately after business commit | Committed records preserved |
| LLD-COR-002-TC-22 | Same request repeated with same idempotency key | No duplicate business records or notifications |
| LLD-COR-002-TC-23 | Same idempotency key used with different payload | Request rejected |
| LLD-COR-002-TC-24 | Commit outcome is unknown | Verify outcome before safe retry |
| LLD-COR-002-TC-25 | Notification destination becomes restricted | Current authorization enforced |
| LLD-COR-002-TC-26 | Unauthorized notification retrieval attempted | Access rejected |
| LLD-COR-002-TC-27 | Historical query becomes inaccessible | Notification does not expose restricted information |
| LLD-COR-002-TC-28 | Employee deletion fails during required notification creation | Entire deletion transaction rolled back |
| LLD-COR-002-TC-29 | Email delivery fails after registration approval | Registration remains approved |
| LLD-COR-002-TC-30 | Notification retrieval fails after completion acceptance | Task remains Completed |
| LLD-COR-002-TC-31 | Notification polling request is repeated | No additional notification records created |
| LLD-COR-002-TC-32 | Employee session expires | Protected polling stops |
| LLD-COR-002-TC-33 | Employee loses access before idempotency replay | Restricted response data not returned |
| LLD-COR-002-TC-34 | Separate legitimate business events occur | Separate applicable notifications created |
| LLD-COR-002-TC-35 | No eligible recipient exists under approved policy | Operation proceeds without unauthorized notification |
| LLD-COR-002-TC-36 | Email provider is slow | No business transaction remains open waiting for provider |
| LLD-COR-002-TC-37 | Employee logs out | Protected notification cache cleared |
| LLD-COR-002-TC-38 | Previous outcome remains uncertain after idempotency expiration | No uncontrolled duplicate execution |

---

### 28. Revised Existing LLD Test Expectations

#### 28.1 LLD-TC-018 — Notification Persistence Failure

**Scenario:** A business operation successfully performs its initial database writes, but creation of a required in-app notification fails before the transaction commits.

**Expected result:**

- Entire business transaction rolls back.
- Business operation is not considered successful.
- No partial business record remains committed.
- No partial notification remains committed.
- No dependent outbox event remains committed.
- Appropriate error response is returned.

#### 28.2 LLD-TC-019 — Post-Commit Notification Delivery Failure

**Scenario:** A business operation and its required notification records commit successfully, but notification retrieval or external delivery subsequently fails.

**Expected result:**

- Business operation remains successful.
- Committed business records remain unchanged.
- Committed in-app notification records remain available according to approved retention rules.
- Applicable retrieval or delivery recovery mechanism is executed.
- Original business operation is not executed again.
- Duplicate business records and notification events are prevented.

---

### 29. Required Document Synchronization

| Document | Required modification |
|---|---|
| Functional Requirements Document | Clarify successful business operation commitment |
| Exceptional Workflow | Replace conflicting notification failure requirements |
| Notification Workflow | Separate persistence, retrieval and delivery |
| Task Generation Workflow | Include required transactional notification creation |
| Task Modification Workflows | Include applicable transactional notifications |
| Completion Verification Workflow | Preserve committed operations after delivery failure |
| Registration Workflow | Separate registration decisions from email delivery |
| Employee Management Workflow | Include applicable notification persistence in transaction |
| Non-Functional Requirements | Clarify normal foreground notification availability |
| High-Level System Architecture | Retain transactional notification creation |
| LLD §18.4 | Define notification persistence boundaries |
| LLD §26.4 | Define rollback and post-commit preservation |
| LLD §26.5 | Include required notification and outbox persistence |
| LLD §29 | Clarify idempotency and duplicate prevention |
| LLD §40 | Revise affected acceptance test expectations |
| Database Design | Define notification, outbox and idempotency constraints |
| API Design | Define operation outcome and retry responses |
| Security Architecture | Define notification privacy and sensitive payload protection |
| Infrastructure Architecture | Define worker reliability and monitoring |
| Acceptance Test Specifications | Include pre-commit and post-commit failure tests |

Conflicting requirements shall remain identifiable as superseded decisions but shall not remain active implementation requirements.

---

### 30. Implementation Rules for Codex

Codex shall:

1. Implement transactional in-app notification creation.
2. Create required notification records within the business transaction.
3. Create required external email outbox events within the business transaction.
4. Use explicit transaction context passing.
5. Roll back business transactions when required persistence fails.
6. Return success only after confirmed transaction commitment.
7. Preserve committed business operations during post-commit notification failures.
8. Implement three-second foreground notification polling.
9. Prevent polling from creating notification records.
10. Implement PostgreSQL-backed transactional outbox processing.
11. Implement one-second worker polling.
12. Claim a maximum of 20 events per batch.
13. Limit concurrent processing to five events per worker replica.
14. Enforce a maximum of five eligible email delivery attempts.
15. Implement controlled retry backoff with jitter.
16. Implement atomic event claiming.
17. Implement processing lease recovery.
18. Prevent duplicate business effects.
19. Prevent duplicate notification persistence.
20. Implement stable outbox event identities.
21. Use provider-supported email deduplication where available.
22. Preserve the approved 24-hour idempotency retention period.
23. Handle uncertain transaction commit outcomes.
24. Revalidate authorization during idempotency replay.
25. Prevent delivery of expired or superseded OTP events.
26. Protect notification and outbox payloads.
27. Enforce private query privacy requirements.
28. Revalidate notification destination access.
29. Avoid external provider calls inside business transactions.
30. Implement applicable technical monitoring.
31. Implement the approved automated acceptance tests.
32. Report conflicting requirements before implementation.
33. Avoid introducing additional notification channels or events.
34. Avoid introducing a separate user-facing audit module.

---

### 31. Pending Technical Specifications

The following implementation details shall be finalized during subsequent technical design stages:

#### Database Design

- Notification table schema.
- Outbox table schema.
- Idempotency table schema.
- Event identity constraints.
- Notification deduplication constraints.
- Outbox processing indexes.
- Atomic event claiming implementation.
- Processing state constraints.
- Event cleanup requirements.

#### API Design

- Notification retrieval endpoints.
- Incremental polling contracts.
- Unread count response structure.
- Idempotency header requirements.
- Unknown transaction outcome responses.
- Error response codes.
- Notification authorization behaviour.

#### Security Architecture

- Sensitive outbox payload protection.
- OTP payload cleanup.
- Recipient eligibility revalidation.
- Notification preview redaction.
- Provider credential protection.

#### Infrastructure Architecture

- Exact retry intervals.
- Provider request timeouts.
- Processing lease renewal parameters.
- Worker replica configuration.
- Outbox backlog alert thresholds.
- Failed event retention.
- Operational recovery procedures.
- Email provider idempotency capabilities.

These pending specifications shall not independently change the approved transactional notification architecture.

---

### 32. Finalization Statement

The software shall implement transactional notification creation.

All required in-app notification records and applicable external email outbox events shall be persisted within the same PostgreSQL transaction as their associated business operation.

If any required transactional database operation fails before successful commit, the entire business transaction shall roll back.

Once the business transaction commits successfully, notification retrieval, processing or external delivery failures shall not reverse the completed business operation.

In-app notifications shall be retrieved through three-second foreground polling.

External email notifications shall be processed through the PostgreSQL transactional outbox and separate background worker using the approved worker configuration.

The software shall enforce idempotency, duplicate prevention, controlled retries, processing lease recovery, recipient eligibility and notification privacy.

This correction supersedes conflicting notification failure requirements in the original Exceptional Workflow and associated technical specifications.

LLD Correction 2 is approved and finalized.

**End of Correction Document**



## 27. Record Identifier Strategy


### 27.1 Internal Identifiers

UUID version 7 shall be used for internal identifiers of major persistent business entities.

Applicable entities include:

Employee accounts.

Registration requests.

Tasks.

Assignment relationships.

Completion submissions.

Private queries.

Query replies.

Notifications.

Outbox events.

Accountability records.

### 27.2 UUID v7 Generation

UUID v7 values shall be generated using a reviewed standards-compliant implementation.

The generation mechanism shall support:

Uniqueness.

Concurrent record creation.

Multiple application replicas.

Appropriate database indexing.

UUID v7 shall not be treated as a secret credential.

Session credentials, OTPs and recovery authorization secrets shall use separate cryptographically secure generation mechanisms.

### 27.3 User-Facing Task ID

Each task shall receive a separate readable sequential Task ID.

The identifier shall:

Be unique.

Be searchable.

Remain unchanged after editing.

Remain unchanged after reassignment.

Remain unchanged after Current Assigner transfer.

Not be reused after permanent deletion.

### 27.4 Sequential Allocation

PostgreSQL shall provide concurrency-safe sequential identifier allocation.

The implementation shall permit sequence gaps resulting from rolled-back transactions or other valid database behaviour.

The sequence shall not be treated as a gapless business numbering system.

The exact display format shall be finalized during Database Design.

Illustrative formats include TASK-000001 or T-000001.

These examples do not constitute a finalized display format.

### 27.5 Identifier Security

Knowledge of an internal UUID or readable Task ID shall not grant access to the corresponding record.

Every record access shall independently enforce authorization.


## 28. Concurrency Control


### 28.1 Selected Approach

Concurrency shall combine:

Integer record versions.

Optimistic concurrency.

Database transactions.

Selective row-level locking.

Conditional updates.

Unique database constraints.

Idempotency.

### 28.2 Integer Version Field

Applicable mutable business records shall contain an integer version field.

The initial version shall be consistently initialized.

Successful concurrency-sensitive modifications shall increment the version.

The exact field names and initial value shall be finalized during Database Design.

### 28.3 Optimistic Concurrency Workflow

Retrieve the current record and version.

Return the version through the authorized API.

Receive the expected version with a modification request.

Validate authorization and business state.

Conditionally update the record using the expected version.

Increment the version on success.

Reject incompatible stale modifications.

### 28.4 Conflict Handling

A stale operation shall receive an appropriate conflict response.

The frontend shall:

Inform the employee that the record has changed.

Retrieve the latest authorized record.

Preserve unsaved information where appropriate.

Require renewed confirmation when necessary.

The frontend shall not automatically overwrite newer business changes.

### 28.5 Selective Locking

Operation

Protection

Task editing

Optimistic concurrency

Registration review

Conditional update and transaction

Completion verification

Transaction and selective locking

Task reassignment

Transaction and selective locking

Employee deletion

Employee and affected record locking

Employee role modification

Employee eligibility locking

Query number allocation

Atomic counter update

Outbox claiming

Atomic claim with selective locking

Task generation

Idempotency and employee eligibility protection

### 28.6 Cross-Operation Concurrency

Employee assignment, employee deletion and employee role modification shall follow compatible locking and revalidation protocols.

The implementation shall prevent:

Assignment to an employee being deleted.

Assignment during an incompatible role modification.

Completion submission by a previous assigned employee.

Verification of an inactive completion submission.

Private query creation under a closed relationship.

Unauthorized writes following account revocation.

### 28.7 Lock Ordering

The implementation shall define a consistent lock acquisition order.

Operations affecting multiple records of the same type shall acquire locks in a deterministic order.

The exact cross-module lock ordering shall be finalized against the database schema and verified through concurrency testing.

### 28.8 First Valid Committed Operation

When incompatible concurrent operations occur, the first valid committed operation shall establish the authoritative state.

Later incompatible operations shall be rejected.


## 29. Idempotency Implementation


### 29.1 Selected Configuration

Parameter

Configuration

Storage

PostgreSQL

Retention

24 hours

Key format

UUID

Scope

Actor, operation and key

Payload comparison

Canonical request fingerprint

Identical repeated request

Return applicable previous authorized result

Same key with different payload

Conflict

### 29.2 Applicable Operations

Idempotency shall protect operations where accidental repetition may create duplicate business effects.

Applicable operations include:

Task generation.

Registration submission.

Completion submission.

Private query creation.

Query reply creation.

Applicable security operations.

Other approved non-idempotent writes.

### 29.3 Frontend Behaviour

The frontend shall generate one idempotency key per intended logical submission.

Network retries of the same intended submission shall reuse the same key.

A deliberately new submission shall receive a new key.

### 29.4 Backend Behaviour

The backend shall:

Validate the key.

Determine the actor and operation scope.

Generate a canonical request fingerprint.

Check existing idempotency information.

Reject incompatible key reuse.

Prevent concurrent duplicate execution.

Execute the business transaction.

Persist the applicable operation result.

Return the authorized response.

### 29.5 Atomic Persistence

The successful business operation and corresponding idempotency result shall commit consistently.

A failed business transaction shall not be recorded as a successfully completed operation.

### 29.6 Authorization During Replay

Authorization shall be revalidated before returning a previous operation result.

An idempotency record shall not restore access to:

Deleted tasks.

Deleted employee accounts.

Restricted historical records.

Private queries.

Records no longer visible to the actor.

Sensitive response bodies shall not be unnecessarily retained.

### 29.7 Expiration

Idempotency records shall expire after 24 hours.

The background worker shall remove expired records through an approved cleanup operation.

The implementation shall not claim duplicate protection beyond the configured retention period.


## 30. Shared API Contract Design


### 30.1 Selected Approach

Shared Zod schemas and TypeScript types shall define common frontend and backend API contracts.

### 30.2 Package Responsibilities

packages/validation shall contain applicable:

Request schemas.

Response schemas.

Field validation rules.

Pagination schemas.

Filter schemas.

Shared contract validation.

packages/shared shall contain applicable:

TypeScript types.

Enumerations.

Shared constants.

Non-sensitive utility definitions.

### 30.3 Contract Principles

The implementation shall:

Avoid duplicate request validation definitions.

Derive TypeScript types from schemas where practical.

Maintain explicit public API response shapes.

Prevent accidental exposure of internal database fields.

Maintain consistent frontend and backend validation.

### 30.4 Backend Validation

The backend shall validate every incoming request independently.

Frontend validation shall improve user experience but shall not be authoritative.

NestJS shall use an approved Zod-compatible validation integration.

### 30.5 Business Validation Separation

Zod schemas shall validate structural and field-level requirements.

Domain policies shall validate:

Authorization.

Task state.

Employee eligibility.

Assignment relationships.

Historical access.

Concurrency-sensitive business conditions.

Shared validation schemas shall not replace backend business policies.

### 30.6 Response Mapping

Prisma entities shall not be directly returned as unrestricted API responses.

Application services shall map records to approved response contracts.

### 30.7 API Documentation

OpenAPI documentation shall remain synchronized with the approved API contracts.

The exact integration approach shall be finalized during API Design.


## 31. Error Handling Design


### 31.1 Selected Approach

Custom domain errors and a global NestJS exception filter shall provide consistent error handling.

### 31.2 Error Inventory

Error

HTTP status

AuthenticationRequiredError

401

AccountIneligibleError

403

PermissionDeniedError

403

ResourceUnavailableError

404

ValidationError

400

BusinessRuleViolationError

422

InvalidTaskTransitionError

409

ConcurrencyConflictError

409

DuplicateRequestConflictError

409

RateLimitExceededError

429

TemporaryServiceError

503

InternalApplicationError

500

### 31.3 Domain Error Responsibilities

Custom domain errors shall contain appropriate:

Stable machine-readable error code.

Safe business message.

Applicable validation information.

Internal diagnostic context where required.

Internal diagnostic information shall remain separate from public API responses.

### 31.4 Global Exception Filter

The global exception filter shall:

Identify known application errors.

Map errors to appropriate HTTP status codes.

Generate consistent response structures.

Include a request correlation identifier.

Record applicable redacted technical information.

Convert unexpected errors into safe generic responses.

### 31.5 Standard Error Structure

Illustrative response:

{

"success": false,

"error": {

"code": "TASK_VERSION_CONFLICT",

"message": "The task has been modified. Refresh and try again."

},

"requestId": "req_123456"

}

The final response contract shall be defined during API Design.

### 31.6 Privacy-Sensitive Errors

Unauthorized record access shall not unnecessarily reveal whether the record exists.

Private query errors shall not reveal participant information or conversation existence to unauthorized employees.

### 31.7 Frontend Error Handling

The frontend shall support:

Field validation errors.

Authentication expiry.

Permission restrictions.

Unavailable records.

Concurrency conflicts.

Network failures.

Temporary service failures.

Unexpected application errors.

Error messages shall follow the approved UI/UX designs.


## 32. Frontend Low-Level Architecture


### 32.1 Selected Architecture

The frontend shall use a feature-based architecture.

### 32.2 Primary Structure

apps/web/src/

app/

features/

components/

providers/

hooks/

lib/

styles/

### 32.3 Feature Inventory

Feature

Responsibility

authentication

Login and session interaction

registration

Registration and applicant status

account-security

Password recovery and security forms

dashboard

Dashboard components

tasks

Task generation, lists and details

assignment

Employee selection and reassignment

completion

Submission and verification

queries

Private conversation interface

employees

Employee management

notifications

Notification interface

profile

Current account information

### 32.4 Feature-Level Organization

A major feature may contain:

components/

hooks/

api/

schemas/

types/

utils/

tests/

Small features shall not require unnecessary empty directories.

### 32.5 Application Routing

Next.js App Router shall provide application routing.

Public and protected route groups shall organize applicable layouts.

The approved eight internal logical pages and three authentication-related logical pages shall remain the functional page baseline.

### 32.6 Shared Components

Shared components shall support:

Buttons.

Form controls.

Dialogs.

Drawers.

Tables.

Cards.

Status indicators.

Priority indicators.

Loading states.

Empty states.

Error states.

Confirmation interfaces.

Responsive navigation.

Approved Stitch designs shall remain the visual source of truth.

### 32.7 Frontend Responsibility Separation

Component

Responsibility

Page

Page composition

Feature component

Business-specific presentation

Shared component

Reusable interface

Custom hook

Interaction and data coordination

API client

REST communication

Zod schema

Input and contract validation

TanStack Query

Server-state management

React Hook Form

Form state

React Context

Limited shared interface state

### 32.8 Frontend Security

The frontend shall not:

Store application session credentials in localStorage.

Independently authorize business operations.

Import production secrets.

Directly access PostgreSQL.

Expose unauthorized data through hidden components.

Depend on frontend role checks as the only security mechanism.


## 33. Frontend Server-State Management


### 33.1 Selected Technology

TanStack Query shall manage server-derived application data.

### 33.2 Query Key Organization

Query keys shall be organized by feature and operation.

Illustrative query groups:

session

dashboard

tasks

task-details

my-tasks

task-log

employee-workload

employees

registrations

private-queries

notifications

profile

Applicable filters, identifiers and account context shall be included where required.

### 33.3 Query Behaviour

Queries shall support appropriate:

Loading states.

Error states.

Controlled retries.

Cache invalidation.

Refetch on focus.

Request cancellation.

Pagination.

Authorized data retrieval.

### 33.4 Mutation Behaviour

Mutations shall:

Validate client-side input.

Prevent accidental duplicate submission.

Include applicable expected record versions.

Include applicable idempotency keys.

Handle backend business errors.

Invalidate affected query data.

Display appropriate operation feedback.

### 33.5 Optimistic Interface Updates

Only approved reversible notification read-state interactions may use controlled optimistic updates with per-operation rollback. Business mutations require backend confirmation.

Critical business operations shall not be presented as successfully completed before backend confirmation.

Applicable critical operations include:

Employee deletion.

Role modification.

Task reassignment.

Task deletion.

Completion verification.

Registration approval.

### 33.6 Authentication Cache Protection

Authenticated cache data shall be isolated by account context.

Logout, account replacement and applicable authorization changes shall clear or invalidate sensitive cached data.

Late responses from a previous account session shall not populate the current account's cache.

Protected server data, including private conversations, shall not persist in localStorage, sessionStorage, IndexedDB, service-worker caches or shared caches. Protected server-rendered responses use no-store. See §34 for the complete cache contract.


## 34. Frontend Cache Invalidation Matrix



<a id="cor-005"></a>

## LLD CORRECTION 5 — COMPLETE FRONTEND CACHE INVALIDATION MATRIX

**Correction ID:** LLD-COR-005  
**Status:** Approved and Finalized  
**Priority:** Medium  
**Category:** Frontend Architecture, Server State Management, Cross-Session Synchronization, Data Consistency and Authorization  
**Applicable LLD Sections:** §32, §33, §34 and associated frontend, backend, notification, authorization and transaction management specifications.

---

### 1. Purpose

This correction establishes the complete frontend cache management, invalidation and cross-session synchronization architecture for the software.

The correction shall ensure consistency between:

- Task generation.
- Task lifecycle transitions.
- Task editing.
- Task reassignment.
- Unassigned task recovery.
- Permanent task deletion.
- Completion submission.
- Completion verification.
- Private query management.
- Employee Management.
- Registration Request Management.
- Current Assigner responsibility transfer.
- Dashboard statistics.
- Employee workload.
- Notifications.
- Profile management.
- Account security.
- Session management.
- Role-based authorization.
- Record-level authorization.
- Concurrent business operations.
- Cross-session data synchronization.

The software shall prevent stale frontend data from incorrectly representing committed backend state or granting unauthorized access.

---

### 2. Approved Implementation Decisions

| Decision | Finalized requirement |
|---|---|
| Server state management | TanStack Query |
| Client state management | React State and React Context where necessary |
| Form management | React Hook Form |
| Validation | Shared Zod schemas |
| Cross-session synchronization | Change-aware revision synchronization |
| Business synchronization interval | 5 seconds |
| Notification polling interval | 3 seconds |
| Critical business mutation strategy | Confirmed updates |
| Notification read-state mutation strategy | Optimistic updates with rollback |
| Cache timing configuration | Approved initial settings |
| Performance optimization | Tune after performance testing |
| Persistent protected frontend cache | Prohibited |
| Background polling | Paused when browser tab is hidden |
| Authorization-sensitive cache removal | Mandatory |
| Additional requirements | None |

These decisions shall supersede incomplete cache invalidation and synchronization descriptions in the original LLD.

---

### 3. Frontend State Management Architecture

The frontend shall maintain a clear separation between client state and server state.

#### 3.1 Client State

Client state shall include:

- Dialog visibility.
- Sidebar visibility.
- Mobile navigation state.
- Selected interface tabs.
- Temporary UI selections.
- Form input values.
- Confirmation dialog state.
- Unsaved changes.
- Temporary presentation preferences.

React State and React Context shall manage client state where appropriate.

#### 3.2 Server State

Server state shall include:

- Authenticated session information.
- Employee profile information.
- Dashboard statistics.
- Task lists.
- Task details.
- Assignment eligibility.
- Employee workload.
- Completion submissions.
- Private queries.
- Query replies.
- Query statistics.
- Employee records.
- Registration requests.
- Notifications.
- Authorization-dependent information.

TanStack Query shall manage server state.

#### 3.3 URL State

URL search parameters shall manage applicable:

- Search terms.
- Filters.
- Sorting.
- Pagination.
- Selected date ranges.
- Task ownership filters.
- Employee filters.
- Company filters.

Sensitive information shall not be included in URL parameters.

#### 3.4 Authoritative Data Source

PostgreSQL shall remain the permanent authoritative source of business data.

NestJS shall remain responsible for:

- Business rules.
- Authentication.
- Authorization.
- Validation.
- Transaction management.
- Data retrieval.
- Business mutations.

Frontend state shall not independently determine authoritative business outcomes.

---

### 4. Fundamental Cache Management Principles

The software shall enforce the following principles:

1. PostgreSQL remains the authoritative source of truth.
2. Frontend cache shall not grant business permissions.
3. Backend authorization shall remain mandatory for every protected request.
4. Successful mutations shall invalidate all affected cache domains.
5. Active affected queries shall be refetched.
6. Inactive affected queries may remain stale until subsequently accessed.
7. Unauthorized protected information shall be removed.
8. Cache entries shall remain isolated between employee accounts.
9. Private conversations shall not be persisted in browser storage.
10. Failed transactions shall not appear as committed business changes.
11. Cache refresh failure shall not reverse committed backend operations.
12. Dashboard statistics shall originate from authorized backend calculations.
13. Employee workload shall originate from authoritative backend calculations.
14. Background refresh shall preserve unsaved form inputs where access remains authorized.
15. Unnecessary unrelated cache invalidation shall be avoided.
16. Filtered and paginated data shall remain consistent.
17. Cross-session synchronization shall use authorized revision indicators.
18. Private activity shall not be disclosed through synchronization metadata.
19. Obsolete requests shall not repopulate cleared protected caches.
20. Frontend cache management shall remain centralized and maintainable.

---

### 5. Cache Operation Definitions

| Operation | Purpose |
|---|---|
| Invalidate | Mark matching cached data as stale |
| Refetch | Retrieve current authorized backend data |
| Remove | Delete selected cache entries |
| Cancel | Cancel applicable ongoing requests |
| Update | Apply authoritative response data to an existing cache |
| Clear | Remove all applicable account-specific cached data |
| Reset | Restore temporary frontend state to its applicable initial condition |

#### 5.1 Ordinary Data Changes

Ordinary business data changes shall generally require invalidation and refetching.

Examples:

- Task title modification.
- Task priority modification.
- Completion submission.
- Query reply.
- Registration approval.

#### 5.2 Authorization-Sensitive Changes

Authorization-sensitive changes shall require protected data removal or controlled replacement.

Examples:

- Employee deletion.
- Session revocation.
- Role modification.
- Task reassignment resulting in access loss.
- Current Assigner responsibility transfer.
- Hidden Completed-task conditions.
- Permanent task deletion.

Invalidation alone shall not be considered sufficient when protected data becomes inaccessible.

---

### 6. Centralized Query Key Architecture

The software shall maintain a centralized typed query key factory.

All feature modules shall use the approved query key organization.

Independent hardcoded query key structures shall be avoided.

#### 6.1 Logical Query Keys

| Data domain | Logical query key |
|---|---|
| Current session | ['session'] |
| My Profile | ['profile', scope] |
| Dashboard | ['dashboard', scope, filters] |
| My Tasks | ['tasks', scope, 'my', filters] |
| Task Log | ['tasks', scope, 'log', filters] |
| Task Details | ['tasks', scope, 'detail', taskId] |
| Managed by Me | ['tasks', scope, 'managed', filters] |
| Unassigned Tasks | ['tasks', scope, 'unassigned', filters] |
| Assignment candidates | ['assignment', scope, 'eligible', context] |
| Employee workload | ['workload', scope, filters] |
| Completion submissions | ['completions', scope, taskId] |
| Verification statistics | ['verification', scope, filters] |
| Task queries | ['queries', scope, taskId] |
| Query Details | ['queries', scope, taskId, queryId] |
| Query statistics | ['query-statistics', scope, filters] |
| Employee Management | ['employees', scope, filters] |
| Employee Details | ['employees', scope, 'detail', employeeId] |
| Registration requests | ['registrations', scope, filters] |
| Registration Details | ['registrations', scope, 'detail', requestId] |
| Notifications | ['notifications', scope, filters] |
| Unread notification count | ['notifications', scope, 'unread-count'] |
| Synchronization revisions | ['synchronization', scope] |

These keys represent logical organization rather than finalized TypeScript signatures.

#### 6.2 Query Key Requirements

Query keys shall:

- Be deterministic.
- Be centrally maintained.
- Include applicable account scope.
- Include relevant resource identifiers.
- Include normalized filter values.
- Support domain-level invalidation.
- Support resource-specific invalidation.
- Support filtered list invalidation.
- Support account-specific removal.
- Avoid sensitive authentication information.

Passwords, OTPs, session secrets and reset credentials shall never appear in query keys.

---

### 7. Account-Specific Cache Scope

Every protected cache entry shall belong to an authenticated account context.

The account scope shall logically identify:

- Internal account identity.
- Current authorization context.
- Applicable session or client cache generation.

The scope shall not contain authentication secrets.

#### 7.1 Account Isolation

Cached information belonging to one employee shall not be accessible to another employee using the same browser.

#### 7.2 Account Switching

When an account changes:

1. Stop previous account polling.
2. Cancel applicable previous account requests.
3. Remove previous account protected caches.
4. Remove previous account sensitive component state.
5. Reset synchronization baselines.
6. Establish the new authenticated account context.
7. Initialize the new cache scope.
8. Retrieve authorized session information.
9. Retrieve applicable authorized business data.

#### 7.3 Authorization Scope Changes

When role or authorization scope changes:

- Previous scope data shall not be reused without authorization revalidation.
- Protected interface navigation shall be rebuilt.
- Inaccessible data shall be removed.
- Affected authorized data shall be retrieved again.
- Obsolete responses shall be discarded.

---

### 8. Centralized Cache Dependency Management

The software shall maintain a centralized dependency mapping between business mutations and affected frontend data domains.

Every successful business operation shall identify its applicable invalidation requirements.

Feature modules shall not independently maintain conflicting invalidation rules.

The dependency mapping shall support:

- Resource-specific invalidation.
- Domain-level invalidation.
- Filtered list invalidation.
- Dashboard invalidation.
- Workload invalidation.
- Notification invalidation.
- Authorization-sensitive cache removal.
- Cross-session synchronization.
- Account-specific cache clearing.

---

### 9. Task Generation Cache Invalidation

Following successful task generation, the frontend shall invalidate applicable:

- Dashboard task statistics.
- Dashboard recent tasks.
- Dashboard recent activities.
- Task Log.
- My Tasks where relevant.
- Managed by Me.
- Employee workload.
- Assignment candidate workload information.
- Company analysis.
- Task generation trends.
- Notifications.

The newly generated task shall appear only within authorized data scopes.

The frontend shall not insert the task into unrelated employee caches.

The generated task shall initially remain Assigned.

Task generation shall not automatically mark the task In Progress.

---

### 10. Deliberate Task Opening Cache Invalidation

When the currently assigned employee deliberately opens an eligible task:

- Assigned shall transition to In Progress.
- Reopened shall transition to In Progress.

The frontend shall invalidate applicable:

- Task Details.
- My Tasks.
- Task Log.
- Managed by Me.
- Dashboard status distribution.
- Dashboard Action Required statistics.
- Employee workload status breakdown.
- Assignment candidate workload information.
- Query communication eligibility.

#### 10.1 Workload Behaviour

The total unfinished workload shall remain unchanged.

Only the status-wise workload distribution shall change.

#### 10.2 Excluded Opening Operations

The following shall not trigger a task lifecycle mutation:

- Task list retrieval.
- Ordinary GET requests.
- Dashboard retrieval.
- Monitoring task details.
- Notification previews.
- Notification retrieval.
- Background synchronization.
- Frontend prefetching.
- Cache refetching.

A cache refresh shall never independently trigger a deliberate task-opening mutation.

#### 10.3 Notification Behaviour

Automatic task status transitions caused by deliberate opening shall not generate business notifications.

Cross-session revision synchronization shall refresh authorized monitoring employees' affected data.

---

### 11. Task Editing Cache Invalidation Matrix

| Modified information | Required affected data |
|---|---|
| Task Title | Task Details, task lists, search results, recent tasks |
| For — Company | Task Details, task lists, company analysis, company filter options |
| Task Date | Task Details, task lists, date-filtered Dashboard statistics |
| Task Description | Task Details and applicable authorized summaries |
| Priority | Task Details, task lists, priority statistics, urgent workload |
| Latest modification timestamp | Task Details and applicable sorting or activity information |

Following a successful task edit, applicable notifications shall also be refreshed.

The software shall invalidate all relevant filtered and paginated list variants.

The software shall not assume that an edited task continues to match its previous filters.

#### 11.1 No-Change Save

If the submitted task values are identical to the current authoritative values:

- No business modification shall be recorded.
- No latest modification timestamp shall be changed.
- No edit notification shall be generated.
- No business revision increment shall be required solely for the no-change operation.

The frontend may refresh authoritative data when necessary.

---

### 12. Ordinary Task Reassignment Cache Invalidation

Following successful ordinary reassignment, the frontend shall invalidate applicable:

- Task Details.
- My Tasks.
- Task Log.
- Managed by Me.
- Dashboard task statistics.
- Dashboard Action Required statistics.
- Employee workload.
- Previous employee workload.
- Replacement employee workload.
- Assignment candidate workload information.
- Completion submission history.
- Assignment relationship information.
- Private query lists.
- Private query details.
- Historical conversation permissions.
- Query statistics.
- Awaiting-reply statistics.
- Notifications.
- Recent activities.

#### 12.1 Previous Employee

The previous employee's access shall be revalidated.

Where access is lost, associated protected task and private query caches shall be removed.

#### 12.2 Replacement Employee

The replacement employee shall receive newly authorized task information.

Previous private conversations shall not be inherited.

#### 12.3 Current Assigner

The Current Assigner's applicable task details, workload information and operational permissions shall be refreshed.

#### 12.4 Workload Consistency

Ordinary reassignment shall:

- Reduce the previous employee's unfinished workload by one.
- Increase the replacement employee's unfinished workload by one.
- Reset the task status to Assigned.
- Preserve the task's organization-wide unfinished contribution.

Role-scoped statistics may change when task visibility changes.

---

### 13. Unassigned Task Recovery Cache Invalidation

Following successful recovery of an eligible unassigned task, the frontend shall invalidate applicable:

- Task Details.
- Unassigned task lists.
- Unassigned task statistics.
- Task Log.
- My Tasks for the replacement employee.
- Managed by Me.
- Dashboard.
- Employee workload.
- Assignment candidates.
- Completion history.
- Assignment relationship information.
- Private query permissions.
- Query statistics.
- Notifications.

The task shall return to Assigned according to the approved recovery workflow.

Unassigned Under Review tasks shall remain ineligible for ordinary recovery until the active submission is rejected.

Cache invalidation shall not override finalized LLD Correction 3.

---

### 14. Permanent Task Deletion Cache Management

Following successful permanent task deletion, the software shall remove associated:

- Task Details caches.
- Task-specific completion caches.
- Task-specific query caches.
- Query reply caches.
- Assignment relationship caches.
- Task-specific operational permissions.
- Inaccessible notification previews.

The frontend shall invalidate applicable:

- Task Log.
- My Tasks.
- Managed by Me.
- Dashboard.
- Employee workload.
- Assignment candidate workload information.
- Company analysis.
- Task age statistics.
- Task generation and completion trends.
- Completion statistics.
- Query statistics.
- Awaiting-reply statistics.
- Unassigned task statistics.
- Notifications.

The software shall not retain deleted task content as an accessible historical cache entry.

The task deletion accountability record shall not create a user-facing task restoration mechanism.

---

### 15. Complete Task Management Invalidation Matrix

| Successful operation | Required affected data |
|---|---|
| Generate task | Dashboard, task lists, workload, assignment candidates, company analysis, notifications |
| Deliberately open Assigned task | Task Details, My Tasks, Task Log, Dashboard, workload breakdown, query eligibility |
| Deliberately open Reopened task | Task Details, task lists, Dashboard, workload breakdown, query eligibility |
| Edit task | Task Details, task lists, relevant statistics, notifications |
| Modify priority | Task Details, task lists, priority statistics, urgent workload |
| Ordinary reassignment | Task lists, Task Details, Dashboard, workload, completion history, private queries, notifications |
| Recover unassigned task | Unassigned tasks, task lists, Dashboard, workload, relationship data, notifications |
| Permanently delete task | Remove task-specific caches; refresh affected lists and statistics |
| Automatic Current Assigner transfer | Managed by Me, Task Details, Task Log, Dashboard, verification authority, query permissions, notifications |

All operations shall remain subject to approved business rules and authorization policies.

---

### 16. Completion Submission Cache Invalidation

Following successful completion submission, the frontend shall invalidate applicable:

- Task Details.
- My Tasks.
- Task Log.
- Managed by Me.
- Dashboard.
- Employee workload status breakdown.
- Assignment candidate workload information.
- Completion submission records.
- Completion verification statistics.
- Dashboard Action Required statistics.
- Recent activities.
- Notifications.

#### 16.1 Status Transition

The task shall transition to Under Review.

#### 16.2 Workload Behaviour

The total unfinished workload shall remain unchanged.

The task shall move from its previous unfinished status category to Under Review.

#### 16.3 Query Behaviour

Eligible private communication shall remain available during Under Review.

Completion submission shall not automatically resolve private queries.

---

### 17. Completion Acceptance Cache Invalidation

Following successful completion acceptance, the frontend shall invalidate applicable:

- Task Details.
- My Tasks.
- Task Log.
- Managed by Me.
- Dashboard task statistics.
- Employee workload.
- Assignment candidate workload information.
- Completion submission records.
- Verification statistics.
- Company analysis.
- Completion percentage.
- Completion trends.
- Task age statistics.
- Private query action availability.
- Query statistics.
- Awaiting-reply statistics.
- Notifications.
- Recent activities.

#### 17.1 Status Transition

The task shall transition from Under Review to Completed.

#### 17.2 Workload Behaviour

For a normally assigned task:

- Unfinished workload shall decrease by one.
- Completed task statistics shall increase within applicable authorized scopes.
- The task shall no longer contribute to unfinished task age statistics.

#### 17.3 Private Query Behaviour

Associated private conversations shall become read-only.

Open queries shall not automatically become Resolved.

Actionable awaiting-reply statistics shall exclude the completed task.

---

### 18. Completion Rejection Cache Invalidation

Following successful completion rejection, the frontend shall invalidate applicable:

- Task Details.
- My Tasks.
- Task Log.
- Managed by Me.
- Dashboard status statistics.
- Dashboard Action Required statistics.
- Employee workload status breakdown.
- Completion submission history.
- Completion verification statistics.
- Correction instructions.
- Notifications.
- Recent activities.

#### 18.1 Status Transition

The task shall transition from Under Review to Reopened.

#### 18.2 Workload Behaviour

Total unfinished workload shall remain unchanged.

The Under Review count shall decrease.

The Reopened count shall increase.

#### 18.3 Completion History

The rejected submission shall remain preserved as historical information.

The frontend shall not overwrite or remove previously rejected completion submissions.

---

### 19. Unassigned Under Review Verification Cache Management

#### 19.1 Acceptance

When the Current Assigner accepts the active completion submission of an unassigned Under Review task:

- The task shall become Completed.
- The approved hidden Completed-task restriction shall apply.
- Associated user-facing task caches shall be removed.
- Associated completion caches shall be removed.
- Associated private query caches shall be removed.
- Unassigned task statistics shall be refreshed.
- Dashboard statistics shall be refreshed.
- Task Log shall be refreshed.
- Completion statistics shall be recalculated using the approved visibility policy.

The newly hidden Completed task shall not incorrectly increase visible Completed-task statistics.

#### 19.2 Rejection

When the Current Assigner rejects the active submission:

- The task shall become Reopened.
- The task shall remain unassigned.
- The rejected submission shall become historical.
- Task Details shall be refreshed.
- Unassigned task statistics shall be refreshed.
- Dashboard status statistics shall be refreshed.
- Completion history shall be refreshed.
- Recovery action availability shall be refreshed.

No employee-specific unfinished workload shall be created until a valid replacement employee is assigned.

---

### 20. Complete Completion Management Invalidation Matrix

| Successful operation | Required affected data |
|---|---|
| Submit completion | Task lists, Task Details, Dashboard, workload breakdown, verification statistics, notifications |
| Accept completion | Task lists, Dashboard, workload, completion statistics, trends, company analysis, query permissions |
| Reject completion | Task lists, Dashboard, workload breakdown, completion history, notifications |
| Resubmit completion | Task lists, Dashboard, verification statistics, completion history, notifications |
| Accept unassigned Under Review task | Remove newly hidden task caches; refresh authorized statistics |
| Reject unassigned Under Review task | Task Details, unassigned statistics, completion history, recovery eligibility |

---

### 21. Private Query Cache Invalidation

Private query cache management shall follow finalized LLD Correction 4.

#### 21.1 Query Creation

Invalidate applicable:

- Task query list.
- Task Details.
- Query statistics.
- Dashboard query overview.
- Awaiting-reply statistics.
- Recent authorized activities.
- Notifications.

#### 21.2 Query Reply

Invalidate applicable:

- Query Details.
- Query reply list.
- Task query list.
- Task Details.
- Query statistics.
- Awaiting-reply statistics.
- Dashboard query overview.
- Notifications.

#### 21.3 Query Resolution

Invalidate applicable:

- Query Details.
- Task query list.
- Open query statistics.
- Resolved query statistics.
- Awaiting-reply statistics.
- Dashboard.
- Query action availability.
- Notifications.

#### 21.4 Query Reopening

Invalidate applicable:

- Query Details.
- Task query list.
- Open query statistics.
- Resolved query statistics.
- Awaiting-reply statistics.
- Dashboard.
- Query action availability.
- Notifications.

#### 21.5 Query Isolation

Private query mutations shall not invalidate unrelated employees' private query caches.

Private query mutations shall not independently modify:

- Task status.
- Task priority.
- Employee workload.
- Completion verification state.
- Task generation statistics.

---

### 22. Historical Query Cache Management

When an assignment relationship terminates, the software shall:

1. Invalidate applicable relationship information.
2. Revalidate original participant identities.
3. Revalidate current task visibility.
4. Revalidate account eligibility.
5. Remove inaccessible private conversations.
6. Refresh authorized historical conversations.
7. Disable historical conversation mutation actions.
8. Refresh actionable query statistics.
9. Refresh awaiting-reply statistics.

If a previous participant later regains authorized task visibility, historical conversations may be retrieved again in read-only mode.

A terminated assignment relationship shall never regain active communication rights through cache restoration.

---

### 23. Complete Private Query Invalidation Matrix

| Successful operation or condition | Required cache action |
|---|---|
| Create query | Refresh query list, Dashboard statistics and notifications |
| Submit reply | Refresh conversation and awaiting-reply statistics |
| Resolve query | Refresh status, action availability and statistics |
| Reopen query | Refresh status, action availability and statistics |
| Assignment relationship termination | Revalidate historical access and remove mutation availability |
| Current Assigner transfer | Refresh relationship information and private query permissions |
| Task completion | Remove communication actions and refresh actionable statistics |
| Task becomes hidden | Remove protected task and query caches |
| Task permanently deleted | Remove associated query and reply caches |
| Participant loses task visibility | Remove inaccessible private data |
| Participant regains task visibility | Retrieve authorized historical read-only data |

---

### 24. Employee Approval Cache Invalidation

Following successful registration approval and employee activation, the frontend shall invalidate applicable:

- Employee Management.
- Employee Details.
- Employee counts.
- HOD counts.
- Member counts.
- Assignment candidates.
- Employee workload lists.
- Registration Request Log.
- Registration Details.
- Dashboard registration statistics.
- Dashboard employee statistics.
- Notifications.

Newly approved employees shall appear only in assignment candidate lists for which they satisfy the approved role hierarchy.

New employees shall initially have zero assigned unfinished tasks unless a separate valid task generation or assignment operation occurs.

---

### 25. Employee Profile Modification Cache Invalidation

#### 25.1 Full Name Modification

Following successful full name modification, invalidate applicable:

- Employee Details.
- Employee Management.
- Assignment candidates.
- Employee workload labels.
- Authorized task summaries containing the employee name.
- Authorized completion participant displays.
- Authorized private conversation participant displays.
- My Profile for the affected employee.
- Session display information.
- Relevant Dashboard information.

Historical immutable identity references shall remain unchanged.

Historical snapshot fields shall follow their approved retention rules.

#### 25.2 Email Modification

Following successful verified email modification:

- Employee Details shall be refreshed.
- Employee Management shall be refreshed.
- The affected account profile shall be refreshed where permitted.
- Applicable session revocation requirements shall be enforced.
- Previous account credentials shall not be retained in frontend caches.
- Protected data shall be cleared when the affected session becomes invalid.

---

### 26. Employee Role Modification Cache Management

Role modification shall be treated as an authorization-sensitive operation.

#### 26.1 Promotion — Member to HOD

Invalidate applicable:

- Employee Details.
- Employee Management.
- Employee role counts.
- Assignment candidates.
- Employee workload.
- Task Log.
- Dashboard.
- Task visibility.
- Private query permissions.
- Navigation permissions.
- Session authorization information.

#### 26.2 Demotion — HOD to Member

Invalidate applicable:

- Employee Details.
- Employee Management.
- Employee role counts.
- Assignment candidates.
- Employee workload.
- Task Log.
- Dashboard.
- Managed by Me.
- Current Assigner responsibility transfers.
- Completion verification authority.
- Assignment relationship information.
- Historical query permissions.
- Navigation permissions.
- Session authorization information.

#### 26.3 Previous Authorization Scope

The affected employee's previous authorization scope shall be removed when the role change is detected.

Previously authorized information shall not remain accessible solely because it exists in frontend memory.

#### 26.4 Backend Enforcement

Role modification restrictions shall remain enforced by the backend.

Frontend cache refresh shall not bypass restrictions concerning unfinished personally assigned tasks.

---

### 27. Employee Deletion With Task Transfer

Following successful permanent employee deletion with task transfer, invalidate applicable:

- Employee Management.
- Employee Details.
- Employee counts.
- Employee workload.
- Assignment candidates.
- Task Log.
- My Tasks for affected replacement employees.
- Managed by Me.
- Task Details.
- Dashboard.
- Completion submission history.
- Assignment relationship information.
- Private query permissions.
- Query statistics.
- Awaiting-reply statistics.
- Unassigned task statistics where applicable.
- Notifications.
- Current Assigner responsibility information.

The software shall remove:

- Deleted employee records from active employee lists.
- Deleted employee assignment eligibility.
- Deleted employee active workload entries.
- Newly inaccessible protected task information.
- Newly hidden Completed-task information.
- Inaccessible private conversation information.

The deleted employee's sessions shall be revoked according to the approved employee deletion workflow.

---

### 28. Employee Deletion Without Task Transfer

Following successful permanent employee deletion without task transfer, invalidate applicable:

- Employee Management.
- Employee counts.
- Employee workload.
- Assignment candidates.
- Task Log.
- Task Details.
- Dashboard.
- Unassigned task lists.
- Unassigned task statistics.
- Managed by Me.
- Completion verification authority.
- Assignment relationship information.
- Historical query permissions.
- Query statistics.
- Awaiting-reply statistics.
- Notifications.

Completed tasks hidden under the approved deleted-employee restriction shall be removed from applicable protected caches.

Unfinished tasks becoming unassigned shall retain their approved lifecycle statuses.

Unassigned Under Review tasks shall preserve their active completion submissions.

---

### 29. Automatic Current Assigner Responsibility Transfer

Following automatic Current Assigner responsibility transfer, invalidate applicable:

- Task Details.
- Task Log.
- Managed by Me.
- Dashboard management statistics.
- Dashboard Action Required statistics.
- Completion verification authority.
- Unassigned task recovery authority.
- Assignment relationship information.
- Historical query permissions.
- Query statistics.
- Awaiting-reply statistics.
- Notifications.

The previous Current Assigner's operational permissions shall be revalidated.

The new Current Assigner shall receive only newly authorized task management information.

Previous private conversations shall not become accessible solely because management responsibility has transferred.

---

### 30. Complete Employee Management Invalidation Matrix

| Successful operation | Required affected data |
|---|---|
| Employee approved | Employee lists, counts, assignment candidates, workload, registration statistics |
| Employee name modified | Employee Details, name references, workload labels, participant displays |
| Employee email modified | Employee Details, profile, account security and session state |
| Member promoted to HOD | Employee lists, authorization scope, task visibility, Dashboard, workload |
| HOD demoted to Member | Employee lists, authorization scope, task visibility, responsibility transfers, query permissions |
| Employee deleted with transfer | Employee lists, tasks, workload, relationships, completion history, notifications |
| Employee deleted without transfer | Employee lists, workload, unassigned tasks, hidden Completed-task caches |
| Current Assigner transferred | Managed by Me, Task Details, verification authority, query permissions |

---

### 31. Registration Request Cache Invalidation

| Successful operation | Required affected data |
|---|---|
| Submit registration | Request Log, registration statistics, applicant status, notifications |
| Approve registration | Request Details, Request Log, employee lists, employee counts, assignment candidates |
| Reject registration | Request Details, Request Log, registration statistics, applicant status |
| Reapply after rejection | Registration history, new pending request, applicant status, notifications |
| Complete applicable email verification | Applicant registration state and applicable request data |
| Concurrent registration decision conflict | Refresh authoritative Request Details, Request Log and statistics |

Registration reapplication shall generate a new Request ID.

Previous rejected request records shall remain preserved.

Cache updates shall not replace historical rejected requests with newly submitted requests.

---

### 32. Profile and Account Security Cache Matrix

| Successful operation | Required cache action |
|---|---|
| Modify own full name | Refresh My Profile and relevant authorized name references |
| Initiate email change | Refresh temporary account-security workflow state |
| Complete verified email change | Refresh account information and enforce session revocation |
| Change password | Clear protected caches and return to Login |
| Reset password | Clear applicable local session state and return to Login |
| Logout | Cancel requests, stop polling and clear protected caches |
| Session expiration | Remove protected data and return to authentication state |
| Remote session revocation | Clear protected data when revocation is detected |
| Login with another account | Initialize a new isolated cache scope |

Passwords, OTPs and reset credentials shall not be stored in TanStack Query caches.

Sensitive form values shall be cleared when the corresponding workflow ends or authorization is lost.

---

### 33. Notification Cache Invalidation

| Successful operation | Required cache action |
|---|---|
| Retrieve new notification | Refresh notification list, bell dropdown, total count and unread count |
| Mark individual notification read | Update applicable lists, dropdown and unread count |
| Mark all notifications read | Update all applicable notification filter variants and unread count |
| Open notification | Update read state and revalidate destination authorization |
| Delete individual notification | Remove notification and refresh totals |
| Clear notifications | Refresh notification lists and counters |
| Notification destination becomes inaccessible | Remove restricted preview information |
| Relevant business event retrieved | Invalidate associated authorized business data |

Notification read-state operations shall not modify:

- Task status.
- Query status.
- Completion submission status.
- Verification decisions.
- Awaiting-reply statistics.
- Employee workload.

Opening a notification shall not independently trigger a task lifecycle mutation.

---

### 34. Notification-Driven Cache Invalidation

Notification polling shall remain configured at three seconds during normal foreground operation.

When a relevant authorized business notification is retrieved, the frontend shall identify the affected data domains.

#### 34.1 Event-to-Cache Mapping

| Notification event | Affected recipient data |
|---|---|
| Task assigned | My Tasks, Task Log, Dashboard, workload |
| Task edited | Task Details, task lists, relevant statistics |
| Task reassigned | Task lists, Dashboard, workload, query permissions |
| Task deleted | Remove applicable task caches; refresh lists and statistics |
| Completion submitted | Task Details, Dashboard, verification statistics |
| Completion accepted | Task lists, Dashboard, workload, query permissions |
| Completion rejected | My Tasks, Task Details, Dashboard, completion history |
| Query created | Query list, Dashboard query statistics |
| Query reply | Query Details, awaiting-reply statistics |
| Query resolved | Query Details, Open/Resolved statistics |
| Query reopened | Query Details, awaiting-reply statistics |
| Registration submitted | Request Log, registration statistics |
| Registration decision | Applicant registration state |
| Employee profile modified | Relevant account and profile information |
| Employee role changed | Session, authorization scope, navigation and protected data |
| Current Assigner transferred | Managed by Me, Dashboard, verification authority |
| Password changed | Applicable session and account-security state |

The complete approved notification event and recipient matrix shall be consolidated in LLD Correction 10.

#### 34.2 Event Processing

Notification-driven invalidation shall:

- Process newly observed relevant events.
- Support already-read notifications where applicable.
- Avoid repeated invalidation for the same event.
- Respect current authorization.
- Avoid retrieving inaccessible destination data.
- Avoid disclosing private notification metadata.
- Coordinate with revision-based synchronization.

Notification-driven invalidation shall be an additional refresh mechanism rather than the sole synchronization mechanism.

---

### 35. Cross-Session Synchronization Architecture

The software shall implement change-aware revision synchronization.

This architecture shall retain:

- REST APIs.
- PostgreSQL.
- NestJS.
- TanStack Query.
- Foreground polling.
- Existing notification architecture.

The software shall not introduce WebSocket, Server-Sent Events, Redis Pub/Sub or an external message broker solely for initial frontend synchronization.

#### 35.1 Purpose

Cross-session synchronization shall allow authorized employee interfaces to detect relevant business changes performed by other employees.

#### 35.2 Required Coverage

Synchronization shall cover both:

- Employees who receive business notifications.
- Authorized employees who monitor affected information without receiving notifications.

#### 35.3 Example

A Member deliberately opens an Assigned task.

The task becomes In Progress.

No business notification is generated.

Admin, HOD (Head) and eligible HOD monitoring interfaces shall nevertheless detect relevant authorized task revisions and refresh affected data.

---

### 36. Synchronization Revision Definition

A synchronization revision shall represent a lightweight indicator that an authorized data domain has changed.

A revision shall not represent a complete copy of business data.

A revision shall not independently grant access to any resource.

#### 36.1 Logical Synchronization Domains

| Domain | Example changes |
|---|---|
| Tasks | Generation, editing, reassignment, lifecycle transitions, deletion |
| Workload | Assignment changes, status distribution changes, completion |
| Completions | Submission, acceptance, rejection |
| Employees | Approval, profile modification, role modification, deletion |
| Registrations | New request, approval, rejection, reapplication |
| Private queries | Creation, reply, resolution, reopening, relationship changes |
| Authorization | Role changes, access changes, session eligibility |
| Profile | Authorized account profile changes |
| Notifications | Notification changes where applicable |

Dashboard data shall be refreshed according to its dependencies on these domains.

The exact physical revision model shall be finalized during Database Design.

---

### 37. Authorization-Scoped Revision Requirements

Synchronization revisions shall be scoped according to current authorized data access.

The software shall not expose unrestricted organization-wide revision information to all employees.

#### 37.1 Task Revision Scope

Task revision indicators shall account for applicable task visibility rules.

#### 37.2 Employee Revision Scope

Employee revision indicators shall account for Employee Management authorization and permitted employee information.

#### 37.3 Registration Revision Scope

Registration revision indicators shall remain restricted to:

- Authorized Admin and HOD (Head) request-management contexts.
- The applicant's own registration context where applicable.

#### 37.4 Private Query Revision Scope

Private query revision indicators shall remain restricted to authorized participants.

An unrelated employee shall not receive a private query revision change merely because another employee created, replied to, resolved or reopened a private query.

#### 37.5 Authorization Revision Scope

Authorization revision information shall identify relevant changes affecting the authenticated employee without exposing unrelated protected activity.

#### 37.6 Privacy Requirements

Synchronization responses shall not disclose:

- Unauthorized task identifiers.
- Unauthorized employee identifiers.
- Private query existence.
- Private query message counts.
- Private query participants.
- Private query activity timestamps.
- Unauthorized registration activity.
- Unauthorized workload information.

The software shall not use a global private query counter as a synchronization indicator visible to unrelated employees.

---

### 38. Transactional Revision Persistence

Required synchronization revision updates shall execute within the same PostgreSQL transaction as the relevant business operation.

#### 38.1 Transaction Contents

Where applicable, a successful business transaction shall include:

1. Business record modifications.
2. Related dependent record modifications.
3. Required in-app notification persistence.
4. Required external email outbox persistence.
5. Required synchronization revision updates.
6. Applicable idempotency result persistence.
7. Transaction commit.

#### 38.2 Failure Behaviour

If a required revision update fails before commit:

- The complete business transaction shall roll back.
- Required notifications shall not commit independently.
- Idempotency success shall not be recorded.
- The software shall not report successful business completion.

#### 38.3 Post-Commit Behaviour

If frontend synchronization fails after a successful transaction commit:

- The committed business operation shall remain preserved.
- Committed revision information shall remain preserved.
- The frontend shall retry synchronization according to the approved retry strategy.
- The business mutation shall not be repeated solely to recreate its revision update.

#### 38.4 Revision Updates and Idempotency

A valid replay of an already committed idempotent mutation shall not independently generate duplicate business revision increments.

Separate legitimate committed mutations shall generate applicable revision changes.

---

### 39. Revision Recipient and Scope Calculation

The backend shall determine affected synchronization scopes using approved authorization and business dependency rules.

#### 39.1 Required Scope Coverage

For applicable business operations, affected scopes shall include:

- The employee performing the operation.
- Employees receiving newly authorized access.
- Employees retaining relevant authorized access.
- Employees losing previously authorized access.
- Authorized monitoring employees.
- Applicable management employees.

#### 39.2 Previous and New Visibility

For operations that change visibility, the backend shall account for both previous and resulting authorization scopes.

For example, ordinary task reassignment shall notify the synchronization architecture that:

- The previous employee may lose task access.
- The replacement employee gains task access.
- Authorized monitoring employees may receive changed task statistics.
- The Current Assigner retains applicable operational access.
- Previous private query communication becomes historical.

#### 39.3 Scope Loss

An employee losing access shall receive only the minimum authorized synchronization information necessary to trigger protected cache removal or revalidation.

The synchronization response shall not reveal subsequent activity within the inaccessible resource.

#### 39.4 Private Query Changes

Private query revision changes shall affect only currently authorized participants and applicable previously authorized scopes requiring access removal.

General task monitoring authority shall not grant private query revision visibility.

#### 39.5 Database Design Requirement

The Database Design shall establish an efficient, transactionally consistent method for calculating and persisting affected scopes.

The implementation shall avoid uncontrolled revision fan-out, unnecessary locking and unauthorized metadata disclosure.

---

### 40. Revision Synchronization Endpoint

The backend shall provide a lightweight authenticated synchronization endpoint.

A proposed logical endpoint is:

GET /api/v1/synchronization

The exact route shall be finalized during API Design.

#### 40.1 Endpoint Responsibilities

The endpoint shall:

1. Authenticate the current session.
2. Validate account eligibility.
3. Determine the current authorization scope.
4. Retrieve applicable authorized revision indicators.
5. Return the current synchronization context.
6. Identify when a full authorized refresh is required.
7. Avoid returning full business records.
8. Avoid exposing unrelated protected metadata.

#### 40.2 Logical Response Example

{
  "scope": "authorized-scope-reference",
  "revisions": {
    "tasks": "126",
    "workload": "88",
    "completions": "34",
    "employees": "32",
    "registrations": "19",
    "queries": "56",
    "authorization": "4",
    "profile": "8"
  },
  "fullRefreshRequired": false
}

This response represents a logical example only.

Production responses shall include only domains and indicators the authenticated account is authorized to receive.

Revision indicators may be represented as opaque values or appropriately scoped version values.

The client shall not rely on numeric differences to infer the number of underlying business operations.

---

### 41. Business Synchronization Polling Configuration

The approved foreground business synchronization interval shall be five seconds.

#### 41.1 Polling Requirements

The software shall:

- Poll while an eligible authenticated browser tab is visible.
- Pause periodic polling while the tab is hidden.
- Stop polling when the session expires.
- Stop polling after logout.
- Suspend unnecessary polling while disconnected.
- Resume synchronization after network recovery.
- Revalidate authorization when the browser regains focus.
- Avoid overlapping synchronization requests.
- Apply controlled retry backoff following failures.
- Apply appropriate request jitter where necessary.

#### 41.2 Notification Polling Independence

Notification polling shall remain configured at three seconds.

Business synchronization polling shall remain configured at five seconds.

The two mechanisms shall remain logically distinct.

Shared request coordination may be used to prevent unnecessary duplicate business refetches.

#### 41.3 Timing Interpretation

Five seconds represents the normal foreground polling interval.

It shall not be interpreted as an unconditional guarantee that every remote business change becomes visible within exactly five seconds.

Actual presentation timing depends on:

- Polling alignment.
- Network latency.
- Backend processing.
- Refetch duration.
- Browser visibility.
- Retry conditions.
- Current system load.

---

### 42. Initial Synchronization Workflow

When an authenticated application session is established:

1. Establish the authenticated account cache scope.
2. Retrieve authoritative session information.
3. Retrieve the current authorized revision baseline.
4. Initialize the synchronization coordinator.
5. Retrieve applicable authorized page data.
6. Start foreground business synchronization polling.
7. Start foreground notification polling.
8. Compare subsequent revisions with the established baseline.
9. Invalidate affected domains when relevant revisions change.
10. Revalidate authorization when required.

The initial baseline and page retrieval sequence shall prevent changes occurring during initialization from being silently missed.

The implementation may use a follow-up revision comparison or equivalent consistent initialization mechanism.

---

### 43. Cross-Session Synchronization Workflow

1. An employee performs an authorized business operation.
2. Backend validates the request.
3. Backend executes the applicable transaction.
4. Required business records are modified.
5. Required notification records are created.
6. Required synchronization revisions are updated.
7. The transaction commits.
8. The initiating frontend receives the confirmed result.
9. The initiating frontend immediately invalidates affected local caches.
10. Other authorized foreground sessions perform their next synchronization poll.
11. The backend returns their current authorized revision indicators.
12. Each frontend compares received indicators with its previous baseline.
13. Changed data domains are identified.
14. Authorization-sensitive changes are processed first.
15. Inaccessible protected data is removed where necessary.
16. Relevant active queries are invalidated.
17. Relevant active queries are refetched.
18. Inactive affected queries are marked stale.
19. The frontend updates its synchronization tracking state.
20. Authorized interface data reflects the latest successfully retrieved backend state.

The synchronization process shall not create additional business mutations.

---

### 44. Revision-to-Cache Dependency Matrix

| Changed revision domain | Required affected cache domains |
|---|---|
| Tasks | Task lists, Task Details, Dashboard task statistics, task filters, company analysis |
| Workload | Employee workload, assignment candidate workload, Dashboard workload |
| Completions | Completion history, verification statistics, Task Details, Dashboard completion information |
| Employees | Employee Management, Employee Details, employee counts, assignment candidates, relevant display references |
| Registrations | Request Log, Request Details, registration statistics, applicable applicant status |
| Private queries | Authorized query lists, Query Details, query statistics, awaiting-reply statistics |
| Authorization | Session, navigation, protected cache scope, affected resource permissions |
| Profile | My Profile, authorized account display information |
| Notifications | Notification list, dropdown, total count and unread count |

A business operation may affect multiple revision domains.

The backend shall update all required applicable domains.

The frontend shall combine affected invalidation requirements before issuing refetches.

---

### 45. Revision Baseline and Refetch Consistency

The synchronization coordinator shall maintain a distinction between:

- The latest observed revision.
- The revision changes requiring cache refresh.
- The refresh work successfully completed.

#### 45.1 Failed Refetch

If a revision change is detected but an affected refetch fails:

- The affected data shall remain marked stale.
- Required refresh work shall remain pending.
- The frontend shall retry according to approved policies.
- The observed revision shall not cause pending refresh work to be silently discarded.

#### 45.2 Changes During Refetch

If another revision change occurs while a refetch is in progress:

- The additional change shall remain detectable.
- The frontend shall schedule any necessary subsequent refresh.
- An older response shall not overwrite newer authoritative information.

#### 45.3 Revision Discontinuity

If the revision baseline becomes invalid or cannot be safely compared:

- The frontend shall initiate a full authorized refresh.
- Applicable protected data shall be revalidated.
- A new valid synchronization baseline shall be established.

The software shall not assume revision indicators remain valid across account changes, database recovery or synchronization context replacement.

---

### 46. Synchronization Deduplication

The frontend shall avoid repeated unnecessary refetching when the same business operation is detected through:

- A confirmed mutation response.
- Notification polling.
- Revision synchronization.
- Browser focus refresh.
- Network reconnection.

#### 46.1 Required Behaviour

The synchronization coordinator shall:

- Combine overlapping invalidation requests.
- Deduplicate compatible in-flight requests.
- Avoid repeatedly processing the same notification event.
- Avoid unnecessary refresh when revisions remain unchanged.
- Preserve pending refresh work when requests fail.
- Prioritize authorization-sensitive invalidation.

Deduplication shall not suppress a legitimate later business change.

---

### 47. Full Authorized Refresh

A full authorized refresh shall be required when:

- A new authenticated session is established.
- The authenticated account changes.
- The authorization scope changes substantially.
- The synchronization baseline becomes invalid.
- A revision discontinuity is detected.
- The backend explicitly requires a full refresh.
- The frontend cannot safely determine affected cache domains.
- Recovery or reconnect conditions require reinitialization.

A full refresh shall retrieve only information permitted under the current authorization scope.

It shall not restore previous inaccessible cache entries.

---

### 48. Approved Initial Cache Timing Configuration

The following initial cache timing configuration is approved.

| Data domain | Stale time | Inactive cache retention |
|---|---:|---:|
| Dashboard | 10 seconds | 5 minutes |
| My Tasks | 10 seconds | 5 minutes |
| Task Log | 10 seconds | 5 minutes |
| Task Details | 0 seconds | 2 minutes |
| Private queries | 0 seconds | 1 minute |
| Completion verification | 0 seconds | 2 minutes |
| Employee Management | 30 seconds | 5 minutes |
| Registration Requests | 10 seconds | 5 minutes |
| Assignment candidates | 0 seconds | 2 minutes |
| Employee workload | 5 seconds | 2 minutes |
| My Profile | 60 seconds | 5 minutes |
| Notifications | 0 seconds | 2 minutes |
| Authorization-sensitive session data | 0 seconds | Session-scoped |

These settings shall serve as the initial implementation baseline.

The settings may be tuned after performance testing without weakening approved authorization, privacy or consistency requirements.

---

### 49. TanStack Query Timing Semantics

#### 49.1 staleTime

staleTime shall determine how long retrieved data is considered fresh under ordinary query behaviour.

It shall not prevent explicit invalidation following a business mutation or revision change.

#### 49.2 gcTime

gcTime shall determine how long an inactive cache entry may remain in memory.

It shall not define how long unauthorized data may remain accessible.

Authorization-sensitive cache removal shall override gcTime.

#### 49.3 refetchInterval

refetchInterval or an equivalent coordinated polling mechanism shall determine periodic retrieval behaviour.

The software shall avoid unnecessary independent polling for every business data domain when revision synchronization can identify relevant changes.

#### 49.4 refetchOnWindowFocus

Applicable active data shall be revalidated when the browser regains focus.

Authorization shall be revalidated before protected information is made available under a potentially obsolete scope.

#### 49.5 refetchOnReconnect

Applicable data shall be refreshed when network connectivity is restored.

Pending refresh work shall remain recoverable.

---

### 50. Foreground and Background Synchronization

| Browser or session condition | Required behaviour |
|---|---|
| Visible authenticated tab | Continue approved polling |
| Hidden tab | Pause periodic polling |
| Browser regains focus | Revalidate session and applicable data |
| Network disconnected | Suspend unnecessary polling and retries |
| Network restored | Revalidate session and resume synchronization |
| Session expired | Stop protected polling and clear protected data |
| Session revoked | Clear protected data when detected |
| Logout | Cancel requests and clear account-specific caches |
| Account switch | Initialize new cache scope and revision baseline |

The software shall not claim immediate remote browser cache removal while a device is offline or unable to communicate with the backend.

Backend access revocation shall remain authoritative.

---

### 51. Confirmed Business Mutation Strategy

All critical business mutations shall use confirmed updates.

The frontend shall display authoritative business success only after the backend confirms successful commit.

#### 51.1 Confirmed Operations

| Operation | Strategy |
|---|---|
| Generate task | Confirmed |
| Deliberate task opening | Confirmed |
| Edit task | Confirmed |
| Reassign task | Confirmed |
| Recover unassigned task | Confirmed |
| Delete task | Confirmed |
| Submit completion | Confirmed |
| Accept completion | Confirmed |
| Reject completion | Confirmed |
| Create query | Confirmed |
| Submit reply | Confirmed |
| Resolve query | Confirmed |
| Reopen query | Confirmed |
| Approve registration | Confirmed |
| Reject registration | Confirmed |
| Modify employee profile | Confirmed |
| Modify employee role | Confirmed |
| Delete employee | Confirmed |
| Modify own profile | Confirmed |
| Change email | Confirmed |
| Change password | Confirmed |
| Delete notification | Confirmed |
| Clear notifications | Confirmed |

The frontend may display temporary loading indicators while operations are pending.

Loading indicators shall not represent committed business state.

---

### 52. Confirmed Mutation Workflow

1. Employee initiates an authorized operation.
2. Frontend validates applicable form data.
3. Frontend enters a pending operation state.
4. Frontend submits the mutation request.
5. Backend authenticates and authorizes the request.
6. Backend validates current business state.
7. Backend executes the required transaction.
8. Backend commits or rejects the operation.
9. Frontend receives the authoritative result.
10. If successful, frontend applies the approved cache invalidation rules.
11. Active affected data is refetched.
12. Inactive affected data is marked stale.
13. Inaccessible protected data is removed.
14. Success feedback is displayed.
15. The interface reflects the committed business result.

If the transaction fails, the frontend shall not display the intended mutation as successfully committed.

---

### 53. Optimistic Notification Read-State Strategy

Optimistic updates shall be permitted only for approved notification read-state operations.

#### 53.1 Eligible Operations

- Mark individual notification as read.
- Mark all notifications as read.
- Mark notification as read as part of notification opening.

#### 53.2 Optimistic Update Workflow

1. Employee initiates the read-state operation.
2. Frontend cancels or coordinates conflicting notification refetches.
3. Frontend captures the applicable previous read-state information.
4. Frontend applies the temporary optimistic read-state change.
5. Frontend updates the applicable temporary unread count.
6. Frontend submits the mutation to the backend.
7. Backend validates notification ownership and account eligibility.
8. Backend commits or rejects the read-state mutation.
9. If successful, frontend reconciles with the authoritative result.
10. If unsuccessful, frontend removes the failed optimistic change.
11. Frontend refetches authoritative notification information where required.

#### 53.3 Rollback Requirements

Rollback shall not overwrite unrelated notification changes that occurred after the optimistic operation began.

The implementation shall coordinate overlapping optimistic mutations using operation-specific rollback, ordered reconciliation or an equivalent safe mechanism.

#### 53.4 Restrictions

Optimistic notification updates shall not:

- Grant destination access.
- Change task status.
- Change query status.
- Change completion state.
- Modify employee workload.
- Bypass backend ownership validation.

---

### 54. Failed Mutation Handling

| Failure scenario | Required behaviour |
|---|---|
| Client validation fails | Preserve valid form inputs and display errors |
| Backend validation fails | Preserve authorized form inputs and display safe errors |
| Authorization fails | Revalidate permissions and remove inaccessible data |
| Version conflict occurs | Refresh authoritative data and display conflict feedback |
| Business transaction rolls back | Do not display committed business changes |
| Required notification persistence fails | Treat business mutation as unsuccessful |
| Required revision persistence fails | Treat business mutation as unsuccessful |
| Mutation succeeds but refetch fails | Preserve committed outcome and retry retrieval |
| Response lost after possible commit | Resolve outcome through approved idempotency mechanism |
| Optimistic read-state update fails | Roll back applicable temporary change |
| Session expires during operation | Stop protected access and reauthenticate |
| Resource permanently deleted | Remove corresponding protected cache entries |

A frontend cache refresh failure shall not reverse a confirmed backend transaction.

---

### 55. Unknown Mutation Commit Outcome

When the frontend does not receive a definitive mutation result, it shall not automatically assume the business operation failed.

Applicable mutations shall use the approved idempotency mechanism.

#### 55.1 Required Behaviour

The frontend shall:

- Preserve the original operation's idempotency key.
- Avoid generating a new key merely because the response was lost.
- Revalidate the authenticated session.
- Resolve the original operation's outcome through approved API behaviour.
- Avoid duplicate business effects.
- Refresh authoritative data after the outcome is established.

#### 55.2 Idempotency Retention

The approved idempotency retention period shall remain 24 hours.

After the applicable retention period, an unresolved operation shall not be blindly repeated.

The software shall first reconcile authoritative business state where possible.

---

### 56. Filtered and Paginated Cache Invalidation

Business mutations shall invalidate all relevant cached filter variants.

The software shall not invalidate only the currently displayed page when other cached pages may be affected.

#### 56.1 Example — Priority Modification

When a task changes from Normal to Urgent:

- The All Tasks list shall reflect the new priority.
- The Normal filtered list shall no longer contain the task.
- The Urgent filtered list shall include the task where authorized.
- Employee-specific lists shall reflect the new priority.
- Company-specific lists shall reflect the new priority.
- Dashboard urgent task counts shall be recalculated.
- Urgent workload breakdown shall be recalculated.

#### 56.2 Pagination Requirements

The frontend shall refresh applicable:

- Total record count.
- Current page contents.
- Page count.
- Filtered record count.
- Sorting order.

If the current page becomes invalid after deletion or filtering, the frontend shall navigate to an appropriate valid page.

#### 56.3 Active and Inactive Lists

Active affected lists shall be refetched.

Inactive affected lists may remain stale until opened again.

Authorization-sensitive data shall be removed regardless of whether the corresponding list is active.

---

### 57. Dashboard Cache Consistency

Dashboard statistics shall originate from authorized backend aggregation services.

The frontend shall not independently calculate authoritative organization-wide statistics using incomplete paginated task lists.

#### 57.1 Affected Dashboard Components

Cache invalidation shall account for applicable:

- Task Overview.
- Action Required.
- Status distribution.
- Priority distribution.
- Employee-wise task distribution.
- Company-wise analysis.
- My Work.
- Managed by Me.
- Task age.
- Completion verification.
- Private query overview.
- Registration overview.
- Employee overview.
- Recent tasks.
- Recent activities.
- Task generation trends.
- Completion trends.
- Unassigned task statistics.

#### 57.2 Scope Requirements

Dashboard refresh shall preserve:

- Current role permissions.
- Current task visibility.
- Current Assigner authority.
- Private query participant restrictions.
- Hidden Completed-task restrictions.
- Restricted HOD workload information.
- Authorized filter scope.

Dashboard cache shall not become an alternative mechanism for retrieving inaccessible records.

---

### 58. Employee Workload Cache Consistency

Employee unfinished workload shall continue to include:

- Assigned.
- In Progress.
- Under Review.
- Reopened.

Completed tasks shall not contribute to unfinished workload.

#### 58.1 Workload Change Matrix

| Operation | Unfinished workload effect |
|---|---|
| Generate task | Assigned employee increases by one |
| Assigned task deliberately opened | Total unchanged; status breakdown changes |
| Reopened task deliberately opened | Total unchanged; status breakdown changes |
| Submit completion | Total unchanged; status breakdown changes |
| Reject completion | Total unchanged; status breakdown changes |
| Accept completion | Assigned employee decreases by one |
| Ordinary reassignment | Previous employee decreases; replacement increases |
| Recover unassigned task | Replacement employee increases by one |
| Delete assigned unfinished task | Assigned employee decreases by one |
| Employee deletion without transfer | Applicable tasks become unassigned; removed from individual workload |
| Employee deletion with transfer | Replacement employee workload increases for transferred tasks |
| Current Assigner transfer | Personal assigned workload unchanged unless another assignment operation occurs |

The frontend shall retrieve authoritative workload values after affected operations.

Assignment candidate dropdowns shall not continue displaying outdated workload information after relevant successful mutations.

---

### 59. Cache Invalidation and Unsaved Forms

Background synchronization shall not automatically overwrite unsaved form inputs while the user remains authorized to view them.

#### 59.1 Ordinary Data Refresh

If underlying data changes while a form contains unsaved inputs:

- Preserve applicable unsaved inputs.
- Refresh authoritative record information separately.
- Identify applicable version conflicts.
- Inform the employee when the record has changed.
- Prevent stale submission from silently overwriting newer data.

#### 59.2 Business State Restriction

If a task becomes Under Review while its Current Assigner is editing it:

- Refresh authoritative task status.
- Disable further task editing.
- Preserve unsaved inputs temporarily only while authorized.
- Inform the Current Assigner that editing is no longer permitted.
- Reject stale edit submission through backend validation.

#### 59.3 Authorization Loss

If the employee loses authorization to the resource:

- Close or disable the protected form.
- Remove inaccessible cached record information.
- Remove protected form data derived from the inaccessible resource.
- Prevent submission.
- Redirect to an authorized interface where necessary.

Unsaved form preservation shall not override data privacy or authorization restrictions.

---

### 60. Security-Sensitive Cache Removal

| Security event | Required cache action |
|---|---|
| Logout | Clear all protected account data |
| Account switch | Remove previous account data |
| Session expiration | Remove protected data |
| Session revocation | Remove protected data when detected |
| Employee deletion | Revoke session and remove protected data when detected |
| Role modification | Remove previous authorization-scope data |
| Task reassignment | Remove task and query data where access is lost |
| Current Assigner transfer | Remove inaccessible operational and query data |
| Permanent task deletion | Remove associated task-specific caches |
| Hidden Completed-task condition | Remove task, completion and query caches |
| Historical query access revoked | Remove inaccessible private conversations |

Protected cache removal shall include applicable:

- TanStack Query entries.
- Component state.
- Open dialogs.
- Form state.
- Derived local state.
- Notification previews.
- Prefetched protected data.
- Previously rendered protected information.

The software shall not rely exclusively on hiding navigation links.

---

### 61. In-Flight Request and Late Response Protection

The software shall prevent obsolete network responses from restoring previously removed protected information.

#### 61.1 Required Mechanisms

The frontend shall:

- Cancel applicable ongoing requests.
- Use request cancellation support where available.
- Associate requests with the current account cache scope.
- Associate protected requests with an applicable client cache generation.
- Reject responses belonging to obsolete scopes.
- Prevent stale mutation callbacks from updating a new account's cache.
- Prevent obsolete synchronization responses from restoring previous baselines.
- Prevent outdated notification responses from restoring restricted previews.

#### 61.2 Logout Example

If Admin logs out while a Dashboard request is pending:

- Admin's protected cache shall be cleared.
- The pending request shall be cancelled where possible.
- Any late response shall be ignored.
- A subsequent Member login shall establish a separate cache scope.

Cancellation alone shall not be considered sufficient because a request may already have completed or may not support effective cancellation.

Scope validation shall remain mandatory.

---

### 62. Browser Storage Restrictions

| Storage mechanism | Protected business data |
|---|---|
| TanStack Query in-memory cache | Allowed |
| React component state | Allowed temporarily |
| React Context | Allowed temporarily |
| localStorage | Prohibited |
| sessionStorage | Prohibited |
| IndexedDB persistence | Prohibited initially |
| Persistent TanStack Query cache | Prohibited |
| Service Worker offline cache | Prohibited |
| Shared CDN cache | Prohibited |

Public static assets may use standard browser and CDN caching.

Authentication cookies shall follow the approved backend-managed session architecture.

Session identifiers shall not be stored in frontend-accessible browser storage.

---

### 63. HTTP and Next.js Cache Protection

Authenticated API responses and protected server-rendered data shall use appropriate private and no-store caching controls.

The software shall prevent:

- Shared CDN caching of protected responses.
- Cross-account server-side data reuse.
- Public caching of private query information.
- Persistent browser caching of protected API responses.
- Unauthorized reuse of server-rendered employee information.

Next.js server-side data retrieval shall preserve the authenticated account context.

Protected server-rendered responses shall not be reused across unrelated employees.

Public JavaScript, stylesheets, fonts and static assets may use standard caching policies.

---

### 64. Frontend Component Responsibilities

| Component | Responsibility |
|---|---|
| QueryClientProvider | Initialize TanStack Query |
| QueryKeyFactory | Maintain centralized typed query keys |
| CacheInvalidationService | Apply business dependency invalidation |
| CacheDependencyRegistry | Map operations and revisions to affected domains |
| SessionCacheManager | Maintain account-specific cache lifecycle |
| AuthorizationCacheManager | Remove inaccessible protected data |
| NotificationSyncService | Process notification-driven invalidation |
| DataSynchronizationService | Coordinate revision synchronization |
| RevisionTracker | Track observed revisions and pending refresh work |
| MutationErrorHandler | Handle validation, conflict and authorization errors |
| ProtectedQueryProvider | Enforce protected query scope |
| QueryClientConfig | Maintain approved cache timing defaults |
| SessionProvider | Maintain authenticated session context |

These components represent logical responsibilities.

The implementation may use typed functions, hooks, providers or classes according to the approved frontend architecture.

Unnecessary abstraction shall be avoided.

---

### 65. Backend Synchronization Component Responsibilities

| Component | Responsibility |
|---|---|
| SynchronizationController | Receive authorized synchronization requests |
| SynchronizationReadService | Retrieve authorized revision indicators |
| SynchronizationRevisionService | Coordinate required revision updates |
| SynchronizationScopePolicy | Determine permitted synchronization scopes |
| SynchronizationRepository | Retrieve and persist revision information |
| ChangeImpactResolver | Determine affected domains and authorized scopes |
| AuthorizationService | Revalidate current account permissions |
| TransactionManager | Maintain transactional revision persistence |
| NotificationService | Coordinate applicable notification persistence |
| IdempotencyService | Prevent duplicate committed mutation effects |

Synchronization logic shall integrate with the existing modular monolith architecture.

A separate synchronization microservice shall not be introduced.

Exact component names and source placement shall be finalized during implementation planning.

---

### 66. Proposed Frontend Source Organization

apps/web/src/

- providers/
  - query-provider.tsx
  - session-provider.tsx

- lib/
  - query/
    - query-client.ts
    - query-keys.ts
    - cache-invalidation.ts
    - cache-dependencies.ts
    - cache-security.ts
  - synchronization/
    - data-sync.ts
    - revision-tracker.ts
    - notification-sync.ts

- features/
  - authentication/
  - account-security/
  - dashboard/
  - tasks/
  - assignment/
  - completion/
  - queries/
  - employees/
  - registration/
  - notifications/
  - profile/

Feature-specific mutation hooks shall use the centralized cache dependency architecture.

The software shall avoid creating unnecessary empty folders or duplicate cache utilities.

---

### 67. Logical Database Requirements

Database Design shall support transactionally consistent revision synchronization.

#### 67.1 Required Logical Information

- Authorized synchronization scope reference.
- Data domain identifier.
- Current revision indicator.
- Applicable authorization context.
- Revision initialization information.
- Required consistency or recovery context.

#### 67.2 Required Database Properties

The revision implementation shall support:

- Atomic updates.
- Concurrent business mutations.
- Transaction rollback.
- Scope-specific revision retrieval.
- Efficient authorization-sensitive lookups.
- Private query isolation.
- Previous and new visibility handling.
- Idempotency consistency.
- Recovery and baseline invalidation.
- Multiple backend replicas.
- Multiple frontend sessions.

#### 67.3 Pending Physical Design

The following shall be finalized during Database Design:

- Physical revision table structure.
- Primary keys.
- Foreign keys.
- Unique constraints.
- Revision data types.
- Revision update strategy.
- Scope representation.
- Indexes.
- Locking order.
- Revision cleanup or retention requirements.
- Recovery generation strategy.
- Efficient affected-scope calculation.

The implementation shall not introduce an unrestricted global activity feed or user-facing audit log.

---

### 68. API Design Requirements

API Design shall establish:

- Synchronization endpoint contract.
- Authorized revision response schema.
- Scope representation.
- Full-refresh-required behaviour.
- Authentication requirements.
- Session eligibility requirements.
- Error response contracts.
- Rate limiting.
- Retry behaviour.
- Mutation response consistency.
- Applicable resource version contracts.
- Idempotency requirements.
- Notification retrieval synchronization contracts.

Synchronization endpoints shall not return unnecessary business record content.

Authorization-sensitive responses shall remain protected from public caching.

---

### 69. Performance and Scalability Requirements

The approved system capacity remains:

- Initial deployment approximately 40–50 employees.
- Future capacity of 500 registered employees.
- Peak target of 100 concurrent active employees.

#### 69.1 Baseline Polling Request Calculation

Assuming one visible browser tab per concurrent employee:

Notification polling requests per second:

Concurrent employees / 3

Business synchronization requests per second:

Concurrent employees / 5

Combined baseline polling requests per second:

Concurrent employees / 3 + Concurrent employees / 5

#### 69.2 Estimated Baseline Request Load

| Concurrent foreground employees | Notification requests/sec | Synchronization requests/sec | Combined requests/sec |
|---:|---:|---:|---:|
| 40 | 13.33 | 8.00 | 21.33 |
| 50 | 16.67 | 10.00 | 26.67 |
| 100 | 33.33 | 20.00 | 53.33 |
| 200 | 66.67 | 40.00 | 106.67 |

These calculations exclude:

- Revision-triggered business refetches.
- Initial page loading.
- Normal employee operations.
- Authentication requests.
- Retries.
- Multiple foreground browser windows.
- External email delivery.
- Worker processing.

These values represent theoretical baseline request rates rather than measured performance results.

#### 69.3 Optimization Requirements

The software shall:

- Keep synchronization responses lightweight.
- Avoid full Dashboard retrieval on every synchronization poll.
- Refetch only affected active data.
- Avoid unnecessary inactive list refetches.
- Deduplicate overlapping requests.
- Use appropriate database indexes.
- Apply controlled polling jitter.
- Avoid uncontrolled retry traffic.
- Measure revision update overhead.
- Measure synchronization endpoint latency.
- Measure mutation transaction duration.

---

### 70. Monitoring and Operational Requirements

Technical monitoring shall support applicable measurements for:

- Synchronization request volume.
- Synchronization endpoint latency.
- Synchronization error rate.
- Revision update failures.
- Revision transaction overhead.
- Business mutation latency.
- Cache refresh failures.
- Refetch request volume.
- Notification polling volume.
- Database connection utilization.
- Database lock contention.
- Session authorization failures.
- Retry and backoff behaviour.

Technical monitoring shall not unnecessarily record:

- Private query content.
- Completion remarks.
- Passwords.
- OTPs.
- Session secrets.
- Protected response bodies.

Operational monitoring shall not introduce a user-facing employee activity tracking module.

---

### 71. Exceptional Scenario Handling

| Scenario | Required behaviour |
|---|---|
| Revision unchanged | Avoid unnecessary business refetch |
| Relevant revision changed | Invalidate and refetch affected active data |
| Multiple domains changed | Combine invalidation requirements |
| Revision retrieval fails | Retry with controlled backoff |
| Business refetch fails | Preserve pending refresh work |
| Revision changes during refetch | Detect and process subsequent change |
| Revision baseline invalid | Perform full authorized refresh |
| Browser becomes hidden | Pause periodic polling |
| Browser regains focus | Revalidate session and applicable data |
| Network disconnected | Suspend unnecessary polling |
| Network restored | Resume authorized synchronization |
| Employee loses task access | Remove inaccessible protected data |
| Employee role changes | Replace previous authorization scope |
| Employee account deleted | Revoke backend access and clear frontend data when detected |
| Old response arrives after logout | Discard response |
| Task deleted while details are open | Remove protected task information |
| Task completed while query is open | Refresh read-only condition |
| Query resolved while reply form is open | Prevent reply submission until valid reopening |
| Mutation succeeds but refresh fails | Preserve committed business result |
| Optimistic notification mutation fails | Roll back applicable temporary read-state change |
| Unrelated private query changes | Do not expose private revision signal |
| Duplicate notification retrieved | Avoid duplicate invalidation |
| Database recovery invalidates revision context | Establish new authorized baseline |
| Unsaved form exists during ordinary refresh | Preserve authorized unsaved inputs |
| Authorization lost during form editing | Remove protected form data and prevent submission |

---

### 72. Acceptance Test Cases — Task Management

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-005-TC-01 | Generate task | Task lists, Dashboard and workload refreshed |
| LLD-COR-005-TC-02 | Deliberately open Assigned task | Task Log reflects In Progress |
| LLD-COR-005-TC-03 | Deliberately open Reopened task | Status statistics refreshed |
| LLD-COR-005-TC-04 | Ordinary task retrieval | No lifecycle mutation |
| LLD-COR-005-TC-05 | Task priority changed | Normal and Urgent lists refreshed |
| LLD-COR-005-TC-06 | Company name changed | Company analysis refreshed |
| LLD-COR-005-TC-07 | Task Date changed | Applicable date-filtered statistics refreshed |
| LLD-COR-005-TC-08 | Task reassigned | Previous employee workload decreased |
| LLD-COR-005-TC-09 | Task reassigned | Replacement employee workload increased |
| LLD-COR-005-TC-10 | Task reassigned | Dashboard status distribution refreshed |
| LLD-COR-005-TC-11 | Previous employee loses task access | Protected task cache removed |
| LLD-COR-005-TC-12 | Unassigned task recovered | Unassigned statistics refreshed |
| LLD-COR-005-TC-13 | Task permanently deleted | Associated protected caches removed |
| LLD-COR-005-TC-14 | No-change task edit | No unnecessary business revision increment |

---

### 73. Acceptance Test Cases — Completion Management

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-005-TC-15 | Completion submitted | Dashboard refreshed |
| LLD-COR-005-TC-16 | Completion submitted | Verification statistics refreshed |
| LLD-COR-005-TC-17 | Completion submitted | Unfinished workload total unchanged |
| LLD-COR-005-TC-18 | Completion accepted | Assigned employee unfinished workload decreased |
| LLD-COR-005-TC-19 | Completion accepted | Query mutation actions removed |
| LLD-COR-005-TC-20 | Completion rejected | Reopened statistics refreshed |
| LLD-COR-005-TC-21 | Completion resubmitted | New submission and historical records refreshed |
| LLD-COR-005-TC-22 | Unassigned completion accepted | Newly hidden task caches removed |
| LLD-COR-005-TC-23 | Unassigned completion rejected | Recovery eligibility refreshed |
| LLD-COR-005-TC-24 | Hidden Completed task accepted | Visible completion statistics exclude hidden task |

---

### 74. Acceptance Test Cases — Private Query Management

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-005-TC-25 | Query created | Query statistics refreshed |
| LLD-COR-005-TC-26 | Reply submitted | Awaiting-reply statistics refreshed |
| LLD-COR-005-TC-27 | Query resolved | Awaiting-reply count updated |
| LLD-COR-005-TC-28 | Query reopened | Awaiting-reply count recalculated |
| LLD-COR-005-TC-29 | Assignment relationship terminated | Query mutation permissions removed |
| LLD-COR-005-TC-30 | Historical query access lost | Private cache removed |
| LLD-COR-005-TC-31 | Historical query access regained | Authorized read-only data retrieved |
| LLD-COR-005-TC-32 | Query notification received | Relevant authorized conversation refreshed |
| LLD-COR-005-TC-33 | Unrelated private query changes | No unauthorized revision signal |
| LLD-COR-005-TC-34 | Task completed | Query cache reflects read-only condition |
| LLD-COR-005-TC-35 | Task deleted | Associated private query caches removed |

---

### 75. Acceptance Test Cases — Employee and Registration Management

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-005-TC-36 | Employee approved | Assignment candidates refreshed |
| LLD-COR-005-TC-37 | Employee name changed | Applicable display references refreshed |
| LLD-COR-005-TC-38 | Employee email changed | Account security and session state refreshed |
| LLD-COR-005-TC-39 | Employee promoted | Previous authorization scope replaced |
| LLD-COR-005-TC-40 | Employee demoted | Previous management permissions removed |
| LLD-COR-005-TC-41 | Employee deleted | Assignment eligibility refreshed |
| LLD-COR-005-TC-42 | Employee deleted with transfer | Replacement workload refreshed |
| LLD-COR-005-TC-43 | Employee deleted without transfer | Unassigned statistics refreshed |
| LLD-COR-005-TC-44 | Current Assigner transferred | Managed by Me refreshed |
| LLD-COR-005-TC-45 | Registration approved | Request Log and employee counts refreshed |
| LLD-COR-005-TC-46 | Registration rejected | Pending request count refreshed |
| LLD-COR-005-TC-47 | Applicant reapplies | New request visible and previous request preserved |
| LLD-COR-005-TC-48 | Completed task becomes hidden after employee deletion | Protected caches removed |

---

### 76. Acceptance Test Cases — Notifications

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-005-TC-49 | New notification retrieved | Notification list and count refreshed |
| LLD-COR-005-TC-50 | Notification marked read | Optimistic unread count updated |
| LLD-COR-005-TC-51 | Mark read succeeds | Authoritative read state reconciled |
| LLD-COR-005-TC-52 | Mark read fails | Applicable optimistic change rolled back |
| LLD-COR-005-TC-53 | Mark all read succeeds | Applicable notification variants refreshed |
| LLD-COR-005-TC-54 | Mark all read fails | Safe rollback and authoritative reconciliation |
| LLD-COR-005-TC-55 | Concurrent notification arrives during rollback | Unrelated new notification preserved |
| LLD-COR-005-TC-56 | Notification deleted | Total and unread counts refreshed |
| LLD-COR-005-TC-57 | Notification destination inaccessible | Restricted preview removed |
| LLD-COR-005-TC-58 | Same notification retrieved repeatedly | No repeated unnecessary invalidation |
| LLD-COR-005-TC-59 | Notification marked read | Task and query statuses unchanged |
| LLD-COR-005-TC-60 | Notification opened | No independent task lifecycle transition |

---

### 77. Acceptance Test Cases — Revision Synchronization

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-005-TC-61 | Foreground authenticated session | Business synchronization configured at five seconds |
| LLD-COR-005-TC-62 | Foreground authenticated session | Notification polling configured at three seconds |
| LLD-COR-005-TC-63 | Revision unchanged | No unnecessary business refetch |
| LLD-COR-005-TC-64 | Task revision changed | Relevant task data refreshed |
| LLD-COR-005-TC-65 | Workload revision changed | Workload data refreshed |
| LLD-COR-005-TC-66 | Registration revision changed | Authorized registration data refreshed |
| LLD-COR-005-TC-67 | Query revision changed | Authorized participant query data refreshed |
| LLD-COR-005-TC-68 | Authorization revision changed | Protected scope revalidated |
| LLD-COR-005-TC-69 | Task status changes without notification | Authorized monitoring data refreshed |
| LLD-COR-005-TC-70 | Multiple revisions change | Combined invalidation executed |
| LLD-COR-005-TC-71 | Required revision persistence fails | Business transaction rolled back |
| LLD-COR-005-TC-72 | Business transaction rolls back | No committed revision change |
| LLD-COR-005-TC-73 | Valid idempotency replay | No duplicate business revision increment |
| LLD-COR-005-TC-74 | Refetch fails after revision detection | Pending refresh work preserved |
| LLD-COR-005-TC-75 | Revision changes during refetch | Subsequent change processed |
| LLD-COR-005-TC-76 | Revision baseline invalid | Full authorized refresh performed |
| LLD-COR-005-TC-77 | Notification and revision detect same change | Unnecessary duplicate refetch avoided |
| LLD-COR-005-TC-78 | Employee loses previous task visibility | Previous scope receives appropriate removal signal |
| LLD-COR-005-TC-79 | Employee gains task visibility | Newly authorized data retrieved |
| LLD-COR-005-TC-80 | Database recovery changes synchronization context | New valid baseline established |
| LLD-COR-005-TC-81 | Business change occurs during initial synchronization | Change not silently missed |

---

### 78. Acceptance Test Cases — Session and Cache Security

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-005-TC-82 | Admin logs out and Member logs in | Previous Admin cache inaccessible |
| LLD-COR-005-TC-83 | Session expires | Protected data removed |
| LLD-COR-005-TC-84 | Session remotely revoked | Protected data removed when detected |
| LLD-COR-005-TC-85 | Employee account deleted | Backend access rejected |
| LLD-COR-005-TC-86 | Old request returns after logout | Response discarded |
| LLD-COR-005-TC-87 | Old mutation callback executes after account switch | New account cache remains unaffected |
| LLD-COR-005-TC-88 | Previous role response arrives after role change | Obsolete response discarded |
| LLD-COR-005-TC-89 | Protected API response cached publicly | Security test fails |
| LLD-COR-005-TC-90 | Private query stored in persistent browser storage | Security test fails |
| LLD-COR-005-TC-91 | Unauthorized data appears in Dashboard | Security test fails |
| LLD-COR-005-TC-92 | Unrelated employee requests private revision metadata | Protected information not disclosed |
| LLD-COR-005-TC-93 | Hidden Completed task remains in cache | Security test fails |
| LLD-COR-005-TC-94 | Authorization lost while protected form is open | Protected form data removed |

---

### 79. Acceptance Test Cases — Exceptional Behaviour

| Test ID | Scenario | Expected result |
|---|---|---|
| LLD-COR-005-TC-95 | Browser tab hidden | Periodic polling paused |
| LLD-COR-005-TC-96 | Browser regains focus | Session and applicable data revalidated |
| LLD-COR-005-TC-97 | Network disconnected | Unnecessary polling suspended |
| LLD-COR-005-TC-98 | Network reconnects | Authorized synchronization resumed |
| LLD-COR-005-TC-99 | Mutation transaction rolls back | No committed business change displayed |
| LLD-COR-005-TC-100 | Mutation succeeds but refetch fails | Committed result preserved |
| LLD-COR-005-TC-101 | Mutation response lost after possible commit | Approved idempotency reconciliation applied |
| LLD-COR-005-TC-102 | Concurrent task modification | Authoritative data refreshed |
| LLD-COR-005-TC-103 | Inactive filtered list becomes stale | Refresh on subsequent access |
| LLD-COR-005-TC-104 | Background refresh during authorized editing | Unsaved inputs preserved |
| LLD-COR-005-TC-105 | Editing becomes prohibited during form editing | Save blocked |
| LLD-COR-005-TC-106 | Current page becomes invalid after deletion | Valid page selected |
| LLD-COR-005-TC-107 | Synchronization request already pending | Unnecessary overlapping request prevented |
| LLD-COR-005-TC-108 | Synchronization endpoint temporarily unavailable | Controlled retry backoff |
| LLD-COR-005-TC-109 | Cache retention expires | Inactive entry eligible for garbage collection |
| LLD-COR-005-TC-110 | Authorization lost before cache retention expires | Immediate removal upon detection |

All applicable acceptance tests shall be incorporated into the approved testing strategy.

---

### 80. Testing Strategy

#### 80.1 Frontend Unit Testing — Vitest

Tests shall cover:

- Query key generation.
- Cache dependency mapping.
- Mutation invalidation.
- Revision comparison.
- Revision tracking.
- Pending refresh handling.
- Notification event deduplication.
- Account cache isolation.
- Protected cache removal.
- Optimistic notification rollback.
- Late response rejection.
- Filtered list invalidation.
- Polling lifecycle.
- Unsaved form preservation.

#### 80.2 Backend Unit Testing — Jest

Tests shall cover:

- SynchronizationScopePolicy.
- ChangeImpactResolver.
- Revision domain mapping.
- Authorized revision retrieval.
- Private query revision isolation.
- Previous and new visibility calculation.
- Revision update requirements.
- Idempotency consistency.

#### 80.3 Integration Testing — Testcontainers and Supertest

Tests shall use PostgreSQL to validate:

- Transactional revision persistence.
- Revision rollback.
- Concurrent revision updates.
- Notification and revision transaction consistency.
- Authorized synchronization responses.
- Role modification effects.
- Employee deletion effects.
- Private query revision privacy.
- Idempotency replay.
- Multiple backend replica compatibility.
- Recovery baseline invalidation.

#### 80.4 End-to-End Testing — Playwright

End-to-end tests shall use separate authenticated browser contexts to validate:

- Task generation across sessions.
- Deliberate task opening without notification.
- Cross-session Dashboard refresh.
- Ordinary task reassignment.
- Previous employee access removal.
- Replacement employee task retrieval.
- Completion submission and verification.
- Private query replies.
- Query resolution and reopening.
- Employee role modification.
- Employee deletion.
- Current Assigner transfer.
- Registration approval and rejection.
- Account switching.
- Session revocation.
- Notification optimistic rollback.
- Browser focus and reconnect behaviour.

#### 80.5 Performance Testing — k6

Performance testing shall validate:

- Three-second notification polling.
- Five-second synchronization polling.
- Concurrent active employee sessions.
- Revision endpoint latency.
- Revision update overhead.
- Database contention.
- Dashboard refetch volume.
- Notification retrieval volume.
- Concurrent business mutations.
- Recovery following temporary network or service failures.

Initial cache timing values shall be reviewed using measured performance results.

---

### 81. Required Document Synchronization

| Document or specification | Required modification |
|---|---|
| LLD §32 | Frontend cache architecture |
| LLD §33 | Server state and synchronization configuration |
| LLD §34 | Complete cache invalidation matrix |
| HLD | Change-aware cross-session synchronization |
| NFR | Synchronization timing interpretation and performance testing |
| Technology Stack | Confirm PostgreSQL-backed revision synchronization |
| Database Design | Revision persistence and scope representation |
| API Design | Authorized synchronization endpoint |
| Security Architecture | Cache isolation and private revision protection |
| Notification Workflow | Notification-driven cache invalidation |
| Dashboard Specification | Authoritative statistics refresh |
| Private Query Specification | Query statistics and protected cache removal |
| Employee Management Specification | Role and deletion cache effects |
| Registration Specification | Request history and status refresh |
| Account Security Specification | Session and credential-related cache clearing |
| Acceptance Test Specifications | Cache and synchronization test cases |
| Codex Implementation Instructions | Centralized invalidation and revision synchronization rules |

Conflicting or incomplete cache management descriptions shall be superseded by this correction.

---

### 82. Implementation Rules for Codex

Codex shall:

1. Use TanStack Query for server state management.
2. Use React State and React Context for applicable client state.
3. Use a centralized typed query key factory.
4. Include account scope in protected query keys.
5. Avoid authentication secrets in query keys.
6. Maintain centralized business cache dependency mappings.
7. Invalidate all affected cache domains following successful mutations.
8. Refetch relevant active queries.
9. Mark relevant inactive queries stale.
10. Remove inaccessible protected cache entries.
11. Refresh Task Log following deliberate task opening.
12. Refresh Dashboard following task lifecycle changes.
13. Refresh workload breakdown following completion submission.
14. Preserve unfinished workload totals during completion submission.
15. Refresh previous and replacement employee workload after reassignment.
16. Refresh assignment candidate workload information.
17. Remove permanently deleted task caches.
18. Remove newly hidden Completed-task caches.
19. Refresh unassigned task statistics after applicable operations.
20. Refresh completion verification statistics.
21. Refresh completion submission history.
22. Refresh private query statistics after query mutations.
23. Refresh awaiting-reply statistics after query replies.
24. Refresh awaiting-reply statistics after resolution and reopening.
25. Preserve private query participant restrictions.
26. Remove inaccessible historical conversations.
27. Refresh Employee Management after employee modifications.
28. Refresh assignment eligibility after employee approval.
29. Refresh assignment eligibility after role modification.
30. Remove deleted employees from active assignment candidates.
31. Refresh Managed by Me after Current Assigner transfer.
32. Revalidate completion verification authority.
33. Revalidate unassigned task recovery authority.
34. Preserve registration request history during reapplication.
35. Refresh applicable registration statistics.
36. Implement change-aware revision synchronization.
37. Configure foreground business synchronization at five seconds.
38. Preserve foreground notification polling at three seconds.
39. Pause periodic polling in hidden tabs.
40. Resume authorized synchronization after browser focus.
41. Resume authorized synchronization after network recovery.
42. Stop protected polling after logout.
43. Stop protected polling after session expiration.
44. Persist required revision updates transactionally.
45. Roll back business operations when required revision persistence fails.
46. Prevent duplicate revision effects from valid idempotency replays.
47. Calculate synchronization scopes using approved authorization policies.
48. Account for previous and new task visibility.
49. Prevent unauthorized private query revision disclosure.
50. Prevent unrestricted global private activity indicators.
51. Return only authorized synchronization metadata.
52. Use lightweight synchronization responses.
53. Refetch only affected authorized data domains.
54. Deduplicate overlapping invalidation requests.
55. Preserve pending refresh work after refetch failure.
56. Detect revision changes occurring during refetch.
57. Perform full authorized refresh when the revision baseline is invalid.
58. Prevent missed changes during initial synchronization.
59. Use confirmed updates for critical business mutations.
60. Use optimistic updates only for approved notification read-state operations.
61. Implement safe optimistic rollback.
62. Preserve unrelated concurrent notification changes during rollback.
63. Avoid treating pending mutations as committed changes.
64. Preserve committed backend outcomes when cache refresh fails.
65. Use approved idempotency reconciliation for uncertain mutation outcomes.
66. Revalidate authorization during protected data retrieval.
67. Remove previous account caches during account switching.
68. Remove previous authorization-scope caches after role changes.
69. Cancel applicable obsolete network requests.
70. Reject late responses belonging to obsolete account scopes.
71. Prevent stale mutation callbacks from updating a different account.
72. Prevent protected data persistence in localStorage.
73. Prevent protected data persistence in sessionStorage.
74. Prevent protected data persistence in IndexedDB.
75. Prevent protected data persistence through offline service worker caching.
76. Prevent public caching of protected API responses.
77. Prevent cross-account Next.js server-side cache reuse.
78. Preserve authorized unsaved form inputs during ordinary refresh.
79. Remove protected form data when authorization is lost.
80. Prevent stale form submissions from overriding current business rules.
81. Use authoritative backend Dashboard statistics.
82. Use authoritative backend employee workload values.
83. Refresh applicable filtered and paginated cache variants.
84. Avoid unnecessary refetching of unrelated domains.
85. Preserve approved initial cache timing configuration.
86. Tune cache timing only after measured performance evaluation.
87. Monitor synchronization request volume and failures.
88. Protect sensitive data in technical logs.
89. Implement all applicable automated acceptance tests.
90. Avoid introducing WebSocket or SSE for initial synchronization.
91. Avoid introducing Redis solely for synchronization.
92. Avoid introducing a separate synchronization microservice.
93. Avoid introducing a user-facing activity or audit module.
94. Follow approved frontend repository architecture.
95. Follow approved backend transaction architecture.
96. Follow finalized notification transaction boundaries.
97. Follow finalized unassigned Under Review recovery restrictions.
98. Follow finalized private query management requirements.
99. Preserve all approved task visibility and authorization rules.
100. Avoid introducing additional business functionality outside the approved scope.

---

### 83. Pending Technical Specifications

The following implementation details shall be finalized during subsequent technical design stages.

#### 83.1 Database Design

- Physical synchronization revision table structure.
- Scope identifiers.
- Revision data types.
- Atomic revision update mechanism.
- Previous and new visibility scope calculation.
- Efficient revision fan-out strategy.
- Foreign keys.
- Unique constraints.
- Database indexes.
- Locking order.
- Transaction isolation.
- Revision recovery context.
- Notification revision integration.
- Revision cleanup requirements.

#### 83.2 API Design

- Exact synchronization endpoint.
- Request and response schemas.
- Authorized domain representation.
- Revision indicator representation.
- Full refresh response contract.
- Error codes.
- Rate limits.
- Retry contracts.
- Mutation response contracts.
- Idempotency reconciliation contracts.

#### 83.3 Frontend Implementation

- Final typed query key signatures.
- Final cache dependency registry.
- Synchronization coordinator implementation.
- Revision tracking implementation.
- Request cancellation integration.
- Notification event deduplication.
- Concurrent optimistic update reconciliation.
- Full refresh coordination.
- Account scope generation.
- Browser visibility integration.
- Network reconnection integration.

#### 83.4 Security Architecture

- Authorization-sensitive synchronization scope enforcement.
- Protected response caching controls.
- Session revocation detection.
- Private query revision isolation.
- Late response protection.
- Protected frontend memory handling.
- Authorization-sensitive form clearing.

#### 83.5 Performance Testing

- Synchronization endpoint capacity.
- Revision persistence overhead.
- Database lock contention.
- Polling jitter configuration.
- Retry backoff configuration.
- Multiple-tab request overhead.
- Cache timing optimization.
- Dashboard aggregation refresh cost.
- Peak concurrent employee performance.

These pending technical specifications shall not independently change the approved synchronization interval, mutation strategy, privacy rules or cache consistency requirements.

---

### 84. Finalization Statement

The software shall implement centralized frontend server state management using TanStack Query.

All protected frontend cache entries shall remain isolated according to authenticated account and authorization context.

Successful business operations shall invalidate all applicable dependent task, Dashboard, workload, completion, private query, employee, registration, profile and notification data.

Active affected queries shall be refetched.

Inactive affected queries may remain stale until subsequently accessed.

Authorization-sensitive information shall be removed when access loss is detected.

The software shall implement change-aware revision synchronization using the approved PostgreSQL and REST-based architecture.

Business synchronization shall operate at a five-second foreground polling interval.

Notification polling shall remain configured at three seconds.

Required synchronization revision updates shall execute transactionally with the associated business operation.

Synchronization indicators shall remain authorization-scoped and shall not expose unrelated private activity.

The software shall support synchronization for both notification recipients and authorized monitoring employees.

Critical business mutations shall use confirmed updates.

Optimistic updates shall be restricted to approved notification read-state operations with safe rollback and authoritative reconciliation.

The approved initial cache timing configuration shall be implemented and subsequently tuned using measured performance results.

Protected data shall not be persisted in unauthorized browser storage or shared HTTP caches.

The software shall prevent obsolete responses from restoring cleared protected information.

Cross-session synchronization, frontend cache invalidation and notification-driven refresh shall preserve all approved business rules, authorization restrictions, transaction boundaries and private query privacy requirements.

This correction supersedes incomplete frontend cache invalidation and cross-session synchronization descriptions in the original Low-Level Design.

LLD Correction 5 is approved and finalized.

**End of Correction Document**



## 35. Frontend Form Implementation


Forms shall use React Hook Form and applicable shared Zod schemas.

Forms shall support:

Required field validation.

Field-specific feedback.

Submission state.

Duplicate submission prevention.

Unsaved modification warnings.

Backend error mapping.

Concurrency conflict handling.

Accessible labels.

Keyboard navigation.

Responsive layouts.

Applicable forms shall include:

Login.

Registration.

Password recovery.

Generate Task.

Edit Task.

Task reassignment.

Completion submission.

Completion rejection.

Private query creation.

Query replies.

Employee modification.

Profile modification.

Password modification.

Client-side validation shall not replace backend validation.


The authoritative six-field generation form, normalization, validation, reset and unknown-outcome behavior is COR-008 in §12.



## 36. Date and Time Implementation


The software shall store authoritative event timestamps using UTC-compatible database representations.

The frontend shall display applicable timestamps in Asia/Kolkata time.

The approved display format shall use DD/MM/YYYY for applicable dates.

Task Date shall remain a calendar date rather than a UTC event timestamp.

The implementation shall distinguish:

Task Date.

Generation timestamp.

First-view timestamp.

Latest modification timestamp.

Completion submission timestamp.

Verification timestamp.

Reassignment timestamp.

Registration decision timestamp.

Date filtering shall use the selected date type and applicable timezone boundaries.


## 37. Backend Source Organization


The proposed backend source organization shall be:

apps/api/src/

modules/

authentication/

authorization/

account-security/

registration/

employees/

tasks/

assignment/

completion/

queries/

dashboard/

notifications/

profile/

workflows/

database/

infrastructure/

common/

app.module.ts

main.ts

### 37.1 Major Module Structure

A major business module may contain:

controllers/

application/

domain/

repositories/

dto/

errors/

tests/

module definition file

### 37.2 Task Module Example

modules/tasks/

controllers/

task.controller.ts

application/

task-read.service.ts

task-write.service.ts

domain/

task-lifecycle.service.ts

task-validation.policy.ts

task-action.policy.ts

repositories/

task.repository.ts

task.repository.interface.ts

dto/

errors/

tests/

task.module.ts

### 37.3 Organization Restrictions

The implementation shall avoid:

Oversized controllers.

Oversized application services.

Uncontrolled common utility directories.

Circular module dependencies.

Duplicate business policies.

Unnecessary interfaces.

Empty boilerplate directories.

The exact repository-wide folder structure shall be finalized during Project Structure Design.


## 38. Module Dependency Rules


### 38.1 Permitted Dependency Direction

Controllers shall depend on application services.

Application services shall depend on domain policies, repository interfaces and approved workflow coordinators.

Workflow coordinators shall depend on participating module interfaces.

Repository implementations shall depend on database infrastructure.

Domain policies shall remain independent of HTTP transport.

### 38.2 Cross-Module Communication

Modules shall communicate through explicitly exported interfaces and services.

Modules shall not directly modify another module's private records without an approved application interface.

### 38.3 Dependency Injection

NestJS dependency injection shall provide service and repository dependencies.

TypeScript repository interfaces shall use appropriate runtime injection tokens where required.

### 38.4 Circular Dependencies

Circular dependencies shall be avoided through:

Workflow coordination.

Shared domain contracts.

Explicit module interfaces.

Controlled dependency direction.

Forward references shall not become the default solution for poorly separated modules.


## 39. Testing Strategy


### 39.1 Finalized Testing Tools

Testing category

Tool

Backend unit testing

Jest

Backend integration testing

Jest

Frontend unit testing

Vitest

API testing

Supertest

Database integration testing

Testcontainers

End-to-end testing

Playwright

Performance testing

k6

Supporting accessibility and security verification shall follow the approved Non-Functional Requirements.

### 39.2 Unit Testing

Unit tests shall verify:

Domain policies.

Application service decisions.

Validation rules.

Task lifecycle transitions.

Assignment eligibility.

Error mapping.

Retry policies.

Notification construction.

### 39.3 Database Integration Testing

Testcontainers shall provide isolated PostgreSQL instances for applicable integration tests.

Tests shall verify:

Database constraints.

Prisma operations.

Transactions.

Rollback.

Selective locking.

Concurrent writes.

Query numbering.

Idempotency.

Outbox claiming.

Database-specific behaviour shall not be verified exclusively through mocked repositories.

### 39.4 API Testing

Supertest shall verify:

Authentication.

Authorization.

Request validation.

Response contracts.

Error responses.

Role restrictions.

Record-level restrictions.

Concurrency conflicts.

Idempotency behaviour.

### 39.5 Frontend Testing

Vitest shall verify applicable:

Feature utilities.

Validation schemas.

Component behaviour.

Form logic.

Query key construction.

Error handling.

Permission-aware presentation.

React Testing Library may support component testing.

### 39.6 End-to-End Testing

Playwright shall verify complete workflows across all four roles.

Applicable scenarios include:

Registration and approval.

Login.

Task generation.

Task opening.

Completion submission.

Completion verification.

Rejection and resubmission.

Task editing.

Task reassignment.

Private queries.

Employee role modification.

Employee deletion.

Unassigned task recovery.

Password recovery.

Session expiry.

### 39.7 Performance Testing

k6 shall verify:

Normal load of 50 concurrent users.

Peak load of 100 concurrent users.

Stress testing with 200 concurrent users.

Three-second notification polling.

Task generation performance.

Dashboard aggregation.

Task searching and filtering.

Concurrent business operations.

Representative historical data volumes.

The 200-user stress test shall not redefine the approved peak concurrent user requirement.


## 40. Critical Acceptance Test Matrix


Test ID

Scenario

Expected result

LLD-TC-001

Unauthorized task access

Access rejected

LLD-TC-002

Unauthorized task modification

Operation rejected

LLD-TC-003

Admin accesses another private query

Access rejected

LLD-TC-004

Replay of the same task-generation idempotency key and canonical payload

One logical task created; distinct intentional submissions may create identical tasks

LLD-TC-005

Concurrent registration decisions

One valid decision committed

LLD-TC-006

Concurrent task editing and completion

Incompatible stale operation rejected

LLD-TC-007

Concurrent completion decisions

One valid decision committed

LLD-TC-008

Employee deletion during assignment

No invalid assignment remains

LLD-TC-009

Role modification with unfinished tasks

Modification rejected

LLD-TC-010

HOD demotion

Applicable management responsibilities transferred

LLD-TC-011

Employee deletion with transfer

Selected unfinished tasks transferred

LLD-TC-012

Employee deletion without transfer

Applicable tasks become unassigned

LLD-TC-013

Deleted employee session

Access revoked

LLD-TC-014

Completed task of deleted employee

Hidden from all roles

LLD-TC-015

Repeated assignment relationship

New relationship version created

LLD-TC-016

Historical query reply

Operation rejected

LLD-TC-017

Concurrent query creation

Unique task-specific query numbers

LLD-TC-018

Notification transaction failure

Required business transaction rolled back

LLD-TC-019

Email delivery failure

Committed business operation preserved

LLD-TC-020

Worker interruption

Event recovered safely

LLD-TC-021

Concurrent worker claiming

Controlled exclusive claim

LLD-TC-022

Expired OTP event

Event discarded

LLD-TC-023

Stale idempotency replay

Current authorization enforced

LLD-TC-024

Dashboard aggregation

Authorized records only

LLD-TC-025

Logout and account replacement

Previous authenticated cache removed

LLD-TC-026

Monitoring task details

No automatic status transition

LLD-TC-027

Assigned employee opens task

Authorized transition to In Progress

LLD-TC-028

Under Review task editing

Operation rejected

LLD-TC-029

Unassigned Under Review acceptance

Completed with applicable visibility restriction

LLD-TC-030

Unassigned Under Review rejection

Reopened and remains unassigned

LLD-TC-031

Worker reaches five email attempts

No further ordinary automatic delivery attempts

LLD-TC-032

Same idempotency key with different payload

Conflict returned

LLD-TC-033

Permanent task deletion

No normal user-facing access remains

LLD-TC-034

Restricted HOD workload retrieval

Only approved aggregate count returned

LLD-TC-035

Assignment relationship closes during query creation

Incompatible query creation rejected


The ten embedded correction catalogs add 874 specified acceptance cases, including the 12 reconciliation cases. Together with these 35 baseline cases, this document specifies 909 uniquely identified cases. None is reported as executed.



## 41. Implementation Performance Requirements


The implementation shall support the approved Non-Functional Requirements.

Parameter

Target

Registered users

500

Peak concurrent users

100

Stress testing

200 concurrent users

Standard API response time

p95 within 500 ms

Dashboard API response time

p95 within 1 second

Initial page loading

Within 3 seconds under defined conditions

Task generation

Within 2 seconds under defined conditions

Search and workload retrieval

Within 1 second

In-app notification availability

Within 5 seconds under normal foreground conditions

Unexpected server error rate

Below 0.1% under defined test conditions

Performance optimization shall prioritize:

Appropriate database indexes.

Efficient authorization scopes.

Controlled response sizes.

Server-side pagination.

Efficient aggregation.

Controlled transaction duration.

Database connection pooling.

Lightweight notification polling.

Efficient worker event claiming.

Performance targets shall be verified through testing rather than assumed from technology selection.


## 42. Security Implementation Constraints


The implementation shall:

Use backend-managed PostgreSQL sessions.

Use protected HttpOnly cookies.

Implement applicable CSRF protection.

Validate current account eligibility.

Enforce backend role permissions.

Enforce record-level authorization.

Protect private query information.

Use Argon2id password hashing.

Enforce compromised-password protection.

Protect OTP challenges.

Apply rate limiting.

Validate external identity information.

Revoke applicable sessions.

Protect sensitive logs.

Protect production credentials.

Prevent unsafe database queries.

Validate all external request input.

Prevent unauthorized cache exposure.

Prevent restored deleted-account access.

Avoid unapproved application-issued JWT architecture.

Exact security parameters shall be finalized during Security Architecture Design.


## 43. Development and Code Quality Rules


### 43.1 TypeScript

TypeScript strict-mode checking shall be enabled where practical across the applications.

Unsafe type assertions and unnecessary use of any shall be avoided.

### 43.2 Code Naming

Code naming shall remain consistent.

Element

Convention

Classes

PascalCase

Methods

camelCase

Variables

camelCase

Constants

UPPER_SNAKE_CASE where appropriate

Source files

Consistent kebab-case

Environment variables

UPPER_SNAKE_CASE

### 43.3 Code Quality

The project shall use applicable:

ESLint.

Prettier.

Type checking.

Automated tests.

Dependency vulnerability checks.

Secret detection.

Code review.

### 43.4 Dependency Management

Dependencies shall be installed through pnpm.

The dependency lockfile shall remain version-controlled.

New dependencies shall require appropriate technical justification.

### 43.5 Comments and Documentation

Comments shall explain important business decisions, security constraints and non-obvious concurrency behaviour.

Comments shall not substitute for clear code or automated tests.


## 44. Implementation Rules for Codex


Codex shall follow the finalized requirements and architecture documents.

The following rules shall apply:

Do not independently modify approved business requirements.

Do not introduce unapproved roles.

Do not introduce unapproved task statuses.

Do not introduce unapproved task fields.

Do not introduce unapproved application pages.

Do not introduce application-issued JWT authentication.

Do not bypass backend authorization.

Do not bypass repository interfaces.

Do not place business logic inside controllers.

Do not duplicate domain policies.

Do not bypass workflow coordinators.

Do not create uncontrolled independent transactions.

Do not execute external email delivery inside business transactions.

Do not directly modify task status outside authorized lifecycle operations.

Do not reactivate historical private conversations.

Do not expose private queries to unauthorized roles.

Do not restore access to deleted employees.

Do not expose hidden completed tasks.

Do not introduce unnecessary infrastructure.

Do not use production secrets or employee data in AI prompts.

Follow the approved Stitch designs.

Implement automated tests for critical business operations.

Validate concurrency-sensitive operations.

Maintain shared API contract consistency.

Report conflicts between approved documents before changing implementation.

Codex shall not resolve ambiguous business requirements by silently inventing functionality.


## 45. Definition of Done for Individual Modules


A module shall be considered implementation-complete only when applicable conditions are satisfied:

Approved functional requirements implemented.

Controller responsibilities implemented.

Application services implemented.

Domain policies implemented.

Repository operations implemented.

Shared validation contracts implemented.

Authorization implemented.

Business state validation implemented.

Transaction boundaries implemented.

Concurrency protection implemented.

Error handling implemented.

Applicable frontend integration implemented.

Unit tests passing.

Integration tests passing.

Applicable end-to-end tests passing.

Security restrictions verified.

Documentation updated.

Code review completed.

No unresolved critical defects.

Completion of the LLD document shall not imply completion of any software module.


## 46. Low-Level Design Decision Records


Decision ID

Decision

Status

LLD-001

Repository per major business entity

Finalized

LLD-002

Explicit transaction context passing

Finalized

LLD-003

Separate workflows directory

Finalized

LLD-004

Dedicated reusable domain policy classes

Finalized

LLD-005

UUID v7 internal identifiers

Finalized

LLD-006

Separate readable sequential Task ID

Finalized

LLD-007

Integer concurrency version field

Finalized

LLD-008

Atomic per-task query counter

Finalized

LLD-009

PostgreSQL idempotency storage with 24-hour retention

Finalized

LLD-010

One-second worker polling

Finalized

LLD-011

Maximum worker batch of 20 events

Finalized

LLD-012

Five concurrent events per worker replica

Finalized

LLD-013

Maximum five email delivery attempts

Finalized

LLD-014

Feature-based frontend architecture

Finalized

LLD-015

TanStack Query server-state management

Finalized

LLD-016

Shared Zod schemas and TypeScript types

Finalized

LLD-017

Custom domain errors and global exception filter

Finalized

LLD-018

Jest, Vitest, Supertest, Testcontainers, Playwright and k6

Finalized


## 47. Pending Detailed Technical Decisions


### 47.1 Database Design

The following shall be finalized during Database Design:

Complete entity inventory.

Entity relationship diagram.

PostgreSQL table definitions.

Column names and data types.

Primary keys.

Foreign keys.

Unique constraints.

Check constraints.

Database indexes.

UUID v7 generation mechanism.

Sequential Task ID display format.

Record version initialization.

Assignment relationship schema.

Query counter implementation.

Completion submission constraints.

Session schema.

OTP schema.

Notification schema.

Outbox schema.

Idempotency schema.

Deletion accountability records.

Database deletion behaviour.

Database migration strategy.

### 47.2 API Design

The following shall be finalized during API Design:

Complete endpoint inventory.

HTTP methods.

Request parameters.

Request bodies.

Response contracts.

Error contracts.

Pagination.

Filtering.

Sorting.

Expected version transport.

Idempotency key transport.

Notification polling cursor.

OpenAPI documentation integration.

### 47.3 Security Architecture

The following shall be finalized during Security Architecture Design:

Session idle timeout.

Absolute session lifetime.

Session rotation.

Cookie configuration.

CSRF implementation.

Argon2id parameters.

OTP storage protection.

OAuth security configuration.

Password reset authorization.

Distributed rate limiting.

Secret management.

Security headers.

Security monitoring.

### 47.4 Infrastructure Design

The following shall be finalized during Infrastructure Design:

Hosting provider.

Infrastructure budget.

Application replica sizing.

PostgreSQL failover.

Connection pooling.

Reverse proxy.

Monitoring provider.

Log retention.

Backup configuration.

Independent deletion reconciliation mechanism.

Disaster recovery.

Deployment strategy.

### 47.5 Implementation Validation

The following supporting details shall be verified during development:

Exact method signatures.

NestJS dependency injection configuration.

Database lock ordering.

Transaction isolation levels.

Transaction timeouts.

Worker retry intervals.

Worker lease behaviour.

Notification polling efficiency.

Cache invalidation completeness.

Performance under concurrent load.

These decisions shall not independently modify approved business requirements.


## 48. Finalization Statement


This version consolidates the original master, all ten approved corrections and the supplied Final Reconciliation. Correction decisions remain approved; overall LLD approval remains conditional. The integrated document and replacement diagram source are prepared for final review. No implementation, runtime test, security audit, deployment validation or user acceptance result is implied.

Final database constraints/indexes/locks, API contracts, security parameters and infrastructure specifications remain pending as described in §47 and COR-010 §§146–149. Implementation approval requires passing the specified tests. Production approval additionally requires migration, security, performance, backup/restore, operational and client acceptance evidence. Do not label this document or the software production-ready solely because correction decisions were approved.

# Appendix A — Reconciled architecture diagrams


These four replacement diagrams express the reconciled requirements. Mermaid source is editable; the diagrams do not certify implementation behavior. Original business-flow image files are unchanged.

## Transaction and notification boundary

```mermaid
flowchart TD
    A[Authenticate and validate input] --> B[Begin transaction and protect concurrent state]
    B --> C[Revalidate current authority and business conditions]
    C --> D[Persist business records, notifications, outbox, revisions and idempotency result]
    D --> E{All required writes succeed?}
    E -->|No| F[Roll back entire transaction]
    E -->|Yes| G[Commit]
    G --> H[Authorized readers see committed notifications]
    G --> I[Worker claims committed outbox event]
    I --> J[Check recipient, expiry, supersession and lease ownership]
    J --> K{Eligible?}
    K -->|No| L[Discard or suppress delivery]
    K -->|Yes| M[Call provider outside business transaction]
    M --> N{Delivery outcome}
    N -->|Success| O[Record success with lease fencing]
    N -->|Retryable| P[Bounded retry with jitter and expiry checks]
    N -->|Terminal| Q[Record failure and alert operations]
```

## Email change and OTP lifecycle

```mermaid
flowchart TD
    A[Initiator authenticates and recently reauthenticates] --> B[Validate authority, target and proposed email]
    B --> C[Begin initiation transaction and revalidate]
    C --> D[Supersede old request and challenge]
    D --> E[Create 24-hour request and initial five-minute OTP]
    E --> F[Persist required notification, OTP outbox, revisions and idempotency]
    F --> G[Commit initiation]
    G --> H[Worker checks request and challenge eligibility before delivery]
    H --> I[Affected employee submits OTP]
    G --> R[Controlled resend by affected employee]
    R --> S[Check ownership, request expiry, rate limits and 60-second cooldown]
    S --> T[Atomically invalidate old OTP and persist replacement plus outbox]
    T --> U[Commit without extending request expiry]
    U --> H
    I --> J[Begin verification transaction and protect concurrent state]
    J --> K[Validate ownership, purpose, attempts, both expiries and single use]
    K --> L[Revalidate initiator authority, target eligibility and email uniqueness]
    L --> M{All checks pass?}
    M -->|No| N[Reject; persist applicable failed-attempt accounting]
    M -->|Yes| O[Atomically update email, consume OTP, complete request and revoke target sessions]
    O --> P[Persist notifications, old and new address outbox events, revisions and idempotency]
    P --> Q[Commit; clear target cache and require fresh login]
    Q --> V[Worker delivers security alerts after commit]
```

Effective OTP expiry = minimum of challenge expiry and request expiry. Delivery delay does not extend either. The previous email remains authoritative until the verification transaction commits. Initiation or verification persistence failure rolls back its transaction. External delivery failure does not reverse a committed email change.

## Notification component architecture

```mermaid
flowchart TD
    A[Business workflow coordinator] --> B[Approved event registry]
    B --> C[Recipient and eligibility policies]
    C --> D[Authorized bulk aggregation and safe summary factory]
    D --> E[Event and recipient deduplication]
    E --> F[Notification repository and email outbox repository]
    F --> G[(PostgreSQL - shared business transaction)]
    G --> H[Authorized notification read service after commit]
    H --> I[Current visibility and redaction policies]
    I --> J[Controller - bell, notifications and unread counts]
    J --> K[Owned notification UI]
    K --> L[Destination request rechecks current authorization]
    G --> M[Worker claims committed outbox]
    M --> N[Eligibility, expiry, retry and fenced lease checks]
    N --> O[Resend adapter - outside business transaction]
```

Notification ownership never grants task or query access. Event types, channels, recipients, aggregation rules and non-events are specified in COR-010; this diagram does not add notification types.

## Frontend synchronization and cache invalidation

```mermaid
flowchart TD
    A[Business transaction updates affected authorization-scoped revisions] --> B[Commit]
    B --> C[Foreground business polling every five seconds]
    B --> D[Foreground notification polling every three seconds]
    C --> E[Scoped revision tracker]
    D --> E
    F[Confirmed local mutation] --> G[Typed mutation dependency registry]
    E --> G
    G --> H[Refetch active affected queries]
    G --> I[Mark inactive affected queries stale]
    G --> J[Remove newly restricted data and cancel stale requests]
    H --> K{Refresh succeeded for current scope and revision?}
    K -->|Yes| L[Advance applied revision]
    K -->|No| M[Keep pending invalidation and retry safely]
    N[New revision during refetch] --> M
    O[Focus or reconnect] --> P[Revalidate account and refresh scoped data]
    P --> E
    Q[Logout, revocation or account replacement] --> R[Stop polling, cancel requests and clear protected cache]
    R --> S[Discard late responses from the old account scope]
```

Pause polling while hidden. Scope private-query revisions to authorized participants; do not expose global private activity. Remote revocation is checked by the backend on every request; polling is not instantaneous removal from an offline screen. A revision discontinuity requires an authorized full refresh. Notification read-state optimism follows the limited per-operation rollback rules; business mutations remain confirmed updates.
