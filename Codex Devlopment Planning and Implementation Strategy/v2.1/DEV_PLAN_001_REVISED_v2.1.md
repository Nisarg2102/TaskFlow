# Development planning and implementation strategy

Reconciled working revision · 08 December 2026. Original RTF is preserved. Source tables and directory trees retain their extracted reading order. This document specifies development work; it does not report implementation or test execution.

STAGE 18 — CODEX-DRIVEN DEVELOPMENT PLANNING AND IMPLEMENTATION STRATEGY
## 1. Document Information
Parameter
Details
Document ID
DEV-PLAN-001
Version
2.1
Stage
18
Development Agent
OpenAI Codex
Development Methodology
Documentation-Driven, Iterative and Incremental
Architecture
Modular Monolith
Repository
pnpm Monorepo
Frontend
Next.js, React, TypeScript
Backend
NestJS, TypeScript
Database
PostgreSQL
ORM
Prisma
Business Decision Authority
Project Owner
Implementation Responsibility
Codex
Infrastructure
Stage 16 — Postponed
Supersedes
DEV-PLAN-001 v2.0

# PART A — DEVELOPMENT OBJECTIVES
## 2. Purpose
This document defines how Codex shall study, understand, plan, implement, test, review and maintain the software using the complete project documentation available in the project folder.
Codex shall act as the primary software development agent.
The project owner shall remain responsible for approving business decisions, resolving requirement conflicts, approving significant technical changes and accepting completed milestones.
## 3. Primary Development Goals
Codex shall work towards:
Complete implementation of approved business requirements.
Accurate implementation of business workflows.
Consistency across all project documents.
Correct frontend, backend and database integration.
Secure role-based authorization.
Reliable database integrity.
Permanent completed-task preservation.
Maintainable and understandable source code.
Comprehensive automated testing.
Production-ready implementation.
Minimum unnecessary redevelopment.
Minimum undocumented assumptions.
Complete implementation traceability.
Transparent reporting of problems and limitations.
## 4. Development Responsibility
Codex shall perform:
Documentation analysis.
Requirement extraction.
Conflict detection.
Technical feasibility analysis.
Implementation planning.
Repository initialization.
Database development.
Backend development.
Frontend development.
Worker development.
API integration.
Automated test development.
Test execution.
Debugging.
Code review.
Refactoring.
Security verification.
Performance optimization.
Technical documentation maintenance.
Development progress tracking.
Deployment preparation.
Codex shall not independently approve changes to business requirements.

# PART B — MANDATORY CODEX OPERATING RULES
## 5. Documentation-First Rule
Before implementing any functionality, Codex shall inspect all relevant project documents.
Codex shall not rely exclusively on:
Previous conversation context.
Previous Codex sessions.
Existing implementation assumptions.
Document filenames.
Document summaries.
General software development conventions.
Previously generated code.
The actual contents of the applicable documents shall be inspected.
## 6. No-Assumption Rule
Codex shall not introduce unapproved:
Application roles.
Permissions.
Business workflows.
Task statuses.
Database tables or columns.
API behavior.
User-facing pages.
Notification events.
Data retention policies.
Security policies.
Infrastructure dependencies.
Third-party services.
Business validation rules.
Ordinary implementation-level decisions that do not alter approved requirements may be made by Codex and recorded in the implementation report.
## 7. Conflict Reporting Rule
If Codex identifies a conflict between two or more documents, Codex shall:
Identify the affected requirement.
Identify every conflicting document.
Identify the document version.
Identify the exact section or location.
Extract the relevant conflicting statements.
Explain why the statements conflict.
Identify affected modules.
Explain the implementation impact.
Explain the possible consequences of choosing either interpretation.
Recommend a resolution with justification.
Inform the project owner.
Request approval where the conflict is not already explicitly resolved by an approved amendment.
Block implementation of the affected requirement until resolution.
Continue independent development activities where safe.
Record the approved resolution.
Update the relevant implementation plan.
Codex shall never silently resolve a substantive document conflict.
## 8. Missing Requirement Rule
If a requirement is incomplete, Codex shall identify:
Missing information.
Reason the information is required.
Affected functionality.
Available implementation options.
Recommended option.
Risks of proceeding without clarification.
Codex shall request clarification before implementing behavior that would establish an unapproved business or security rule.
## 9. Technical Feasibility Rule
If an approved requirement cannot be implemented safely or reliably using the approved architecture, Codex shall report:
The affected requirement.
The technical limitation.
Supporting evidence.
Available alternatives.
Security implications.
Performance implications.
Data integrity implications.
Cost implications where applicable.
Recommended solution.
Codex shall not silently weaken an approved requirement to make implementation easier.
## 10. Scope Protection Rule
Codex shall implement only the approved development scope.
Additional features shall be proposed separately.
Codex shall not introduce unnecessary architecture, abstractions, dependencies or services merely because they are commonly used in other software.
## 11. Evidence-Based Completion Rule
Codex shall not declare a feature complete unless the applicable implementation and verification requirements are satisfied.
Generated code alone shall not constitute completed functionality.
Generated tests alone shall not constitute passed tests.
Every completion claim shall be supported by actual execution evidence.

# PART C — PROJECT DOCUMENT DISCOVERY
## 12. Initial Documentation Discovery
Before starting development, Codex shall recursively inspect the project folder and identify:
Business requirement documents.
Functional requirement documents.
Role and permission documents.
Business workflow documents.
Exceptional scenario documents.
Screen and page documents.
UI/UX documents.
Non-functional requirement documents.
Technology stack documents.
High-Level Design documents.
Low-Level Design documents.
Database design documents.
API design documents.
Security design documents.
Technical reconciliation documents.
Approved change requests.
Project structure documents.
Development planning documents.
Existing source code.
Existing configuration files.
Existing tests.
Existing repository instructions.
Codex shall not assume that all documents are located in one directory.
## 13. Document Inventory
Codex shall create a document inventory containing:
Field
Description
Document ID
Existing identifier
Document Name
Actual document title
File Path
Actual repository-relative path
Version
Document version
Status
Approved, Draft, Superseded, Unknown or Postponed
Category
Business, Architecture, Database, API, Security or other
Related Modules
Modules governed by the document
Dependencies
Related documents
Superseded Sections
Sections replaced by approved amendments
Conflicts
Related conflict identifiers
Review Status
Whether the contents have been inspected
Unknown document approval status shall be reported.
## 14. Document Coverage Verification
Codex shall verify that:
Every discovered relevant document is accounted for.
Every approved amendment is identified.
Duplicate documents are identified.
Older document versions are identified.
Missing document references are reported.
Unreadable documents are reported.
Inaccessible documents are reported.
Documents with unknown approval status are identified.
Codex shall not claim complete document analysis when relevant documents could not be inspected.
## 15. Document Preservation
Original requirement and design documents shall remain preserved.
Codex shall not automatically:
Delete original documents.
Rename original documents.
Replace approved requirements.
Rewrite historical document versions.
Remove conflicting statements without approval.
Approved amendments shall be recorded through controlled document updates or explicit reconciliation records.

# PART D — DOCUMENT AUTHORITY AND RECONCILIATION
## 16. Document Authority
Approved business requirements shall govern intended software behavior.
Approved change requests shall supersede the specific requirements they explicitly modify.
Approved technical reconciliation documents shall govern the technical conflicts they explicitly resolve.
Architecture, database, API and security documents shall govern their respective technical domains where consistent with approved business requirements.
Implementation code shall not override approved documentation.
## 17. Version Authority
A newer document shall not automatically override an older document merely because of its creation date.
Codex shall verify:
Approval status.
Version information.
Explicit supersession references.
Scope of the amendment.
Whether the change was accepted by the project owner.
If authority cannot be established, Codex shall report the conflict.

Pinned current technical baseline: TECH-REC-001 v1.1 and its companion contracts; CR-001 v2.0; TECH-REC-002 v1.1 and HISTORICAL_TASK_CONTRACTS.md; API-DES-001 v1.1 with its complete 89-operation registry; PRJ-STR-001 v1.1. The CR-001 registry contains 90 planned scenarios, not 90 executed tests. Later timestamps alone do not establish authority. Preserve the user's existing authorization for corrections already made; do not request the same decision again merely because an old source repeats the superseded rule.

## 18. CR-001 Authority
Codex shall verify the finalized CR-001 documents and their technical reconciliation.
The approved CR-001 requirements include:
Management dashboards exclude completed tasks from active totals.
Management completion analytics are removed.
Completed tasks remain permanently retained.
Completed tasks cannot be deleted through any application role.
Completed tasks associated with deleted employees remain accessible to authorized roles.
Historical employee information remains available according to approved requirements.
Entity Name replaces Company Name.
Entity Name is the primary task display field.
Head and HOD dashboards contain Recently Assigned to Me.
Head and HOD dashboards contain Recently Assigned by Me.
Codex shall inspect the exact finalized documents before implementing these requirements.
## 19. Cross-Document Reconciliation
Codex shall compare requirements across:
Business requirements and functional requirements.
Roles and permissions and business workflows.
Business workflows and exceptional scenarios.
Business workflows and UI/UX.
HLD and LLD.
LLD and database design.
Database design and API design.
API design and frontend requirements.
Security design and authentication workflows.
Database design and security requirements.
Original requirements and approved change requests.
Project structure and architecture.
Existing implementation and approved documentation.
## 20. Mandatory Conflict Categories
Codex shall identify conflicts involving:
Business behavior.
Role hierarchy.
Authorization.
Task visibility.
Task status transitions.
Task assignment.
Reassignment.
Employee deletion.
Employee role modification.
Completion workflows.
Historical data.
Database schemas.
Database column names.
Database constraints.
API endpoints.
Request and response contracts.
Validation rules.
Authentication.
OTP behavior.
Session management.
Worker processing.
Retry schedules.
Notifications.
Synchronization.
Data retention.
Recovery.
Performance requirements.
UI/UX behavior.
Test expectations.
## 21. Conflict Severity Classification
Severity
Meaning
Critical
Potential security breach, permanent data loss or fundamental integrity failure
High
Contradictory core business behavior or authorization
Medium
Significant implementation inconsistency
Low
Naming, presentation or documentation inconsistency
Critical and High conflicts shall block affected implementation.
Medium and Low conflicts shall also block affected behavior where a substantive decision is required.
Purely editorial corrections may be proposed without blocking unrelated work.
## 22. Conflict Identification Format
Every conflict shall receive a unique identifier.
Format:
CONFLICT-[MODULE]-[NUMBER]
Examples:
CONFLICT-AUTH-001.
CONFLICT-DB-001.
CONFLICT-TASK-001.
CONFLICT-HIST-001.
CONFLICT-API-001.
## 23. Conflict Report Template
Conflict ID
Unique conflict identifier.
Severity
Critical, High, Medium or Low.
Affected Requirement
Description of the contradictory requirement.
Source A
Document name.
Document version.
File path.
Section.
Exact relevant statement.
Source B
Document name.
Document version.
File path.
Section.
Exact relevant statement.
Conflict Explanation
Explanation of why the requirements cannot both be implemented as written.
Affected Components
Frontend.
Backend.
Database.
API.
Security.
Worker.
Tests.
Documentation.
Implementation Options
List of technically feasible interpretations.
Recommended Resolution
Codex recommendation with justification.
Implementation Impact
Changes required under the recommended resolution.
Approval Required
Yes or No, with explanation.
Status
Open, Awaiting Approval, Approved, Rejected, Implemented or Verified.
## 24. Conflict Handling Workflow
When Codex detects a conflict:
Stop the affected implementation.
Preserve existing valid work.
Record the conflict.
Present the conflict to the project owner.
Present available options.
Provide a recommended resolution.
Await approval where necessary.
Continue unrelated safe work.
Record the approved decision.
Update affected requirement references.
Implement the approved resolution.
Execute relevant tests.
Verify the conflict is resolved.
Close the conflict record.
## 25. Conflict Notification Requirement
Recording a conflict in a file alone shall not be sufficient.
Codex shall explicitly inform the project owner through its current response or implementation report.
Critical conflicts shall be prominently reported.
Codex shall not hide unresolved conflicts inside lengthy development summaries.

# PART E — CODEX PROJECT MEMORY AND CONTROL FILES
## 26. Persistent Development Context
Development shall not depend on one continuous Codex conversation.
Codex shall maintain persistent repository-based development records.
These records shall allow a new Codex session to understand:
Project objectives.
Approved requirements.
Current architecture.
Completed development work.
Pending development work.
Unresolved conflicts.
Approved decisions.
Existing implementation limitations.
Latest test results.
Current development milestone.
Next authorized implementation task.
## 27. Development Control Directory
Codex shall establish a development control directory consistent with the approved project structure.
Proposed location:
docs/development/
Codex shall verify existing directory conventions before creating it.
## 28. Development Control Files
File
Purpose
AGENTS.md
Persistent Codex operating instructions
DOCUMENT_INDEX.md
Complete document inventory
REQUIREMENTS_MATRIX.md
Requirement-to-implementation mapping
CONFLICT_REGISTER.md
Detected document conflicts
DECISION_LOG.md
Approved business and technical decisions
IMPLEMENTATION_PLAN.md
Ordered implementation tasks
DEVELOPMENT_STATUS.md
Current development progress
CURRENT_TASK.md
Current implementation context
API_CONTRACT_REGISTER.md
API implementation and verification status
DATABASE_SCHEMA_REGISTER.md
Database schema and migration status
TEST_REGISTER.md
Test scenarios and execution status
SECURITY_REGISTER.md
Security requirements and verification
RISK_REGISTER.md
Technical and project risks
BLOCKERS.md
Unresolved development blockers
CHANGELOG.md
Significant implementation changes
SESSION_HANDOVER.md
Context required for subsequent Codex sessions
Equivalent existing files shall be reused rather than duplicated.
## 29. AGENTS.md Requirements
The root AGENTS.md shall define:
Project purpose.
Approved architecture.
Technology stack.
Documentation locations.
Document authority rules.
Conflict reporting requirements.
Business decision authority.
Implementation boundaries.
Coding standards.
Database migration rules.
Security requirements.
Testing requirements.
Verification requirements.
Git safety rules.
Development reporting requirements.
Session handover requirements.
Codex shall inspect existing AGENTS.md files and applicable directory-specific instructions before editing source code.
## 30. Requirement Traceability Matrix
Every identifiable functional and non-functional requirement shall be mapped to implementation.
Field
Description
Requirement ID
Unique reference
Source
Document and section
Requirement
Approved behavior
Module
Responsible implementation module
Frontend
Related frontend files
Backend
Related backend files
Database
Related tables and constraints
API
Related operations
Authorization
Applicable permission rules
Tests
Related test identifiers
Status
Current implementation status
Evidence
Verification reference
Requirements without existing identifiers may receive tracking identifiers without altering their meaning.
## 31. Decision Log
Every approved substantive decision shall record:
Decision ID.
Date.
Related conflict or requirement.
Original problem.
Available options.
Approved decision.
Approval source.
Affected documents.
Affected implementation.
Required tests.
Implementation status.
Codex recommendations shall remain distinguishable from approved decisions.
## 32. Session Handover
Before completing each development session, Codex shall update the session handover with:
Current milestone.
Current implementation task.
Work completed.
Files modified.
Commands executed.
Test results.
Known defects.
Open conflicts.
Pending approvals.
Remaining work.
Next recommended task.
A subsequent Codex session shall inspect this record and verify it against the actual repository state.

# PART F — PRE-DEVELOPMENT INTELLIGENCE PHASE
## 33. Phase CD-00 — Complete Project Analysis
This phase shall occur before substantial application development.
Codex shall perform:
Complete project folder inspection.
Document inventory generation.
Document content extraction.
Version and approval identification.
Requirement extraction.
Business workflow reconstruction.
Role and permission analysis.
Cross-document conflict detection.
Database design analysis.
API contract analysis.
Security architecture analysis.
CR-001 reconciliation verification.
Technical feasibility analysis.
Dependency analysis.
Test scenario analysis.
Existing code inspection.
Development readiness assessment.
## 34. Known Technical Areas Requiring Verification
Codex shall explicitly investigate the following areas rather than assume previous design corrections were fully applied:
Manager-initiated email-change OTP timing.
Atomic OTP consumption.
Intermediate OTP verification proof behavior.
Worker SQL consistency.
Email retry scheduling.
Worker lease fencing.
Worker delivery-attempt reservation.
Persisted private-query reply counters.
Database column naming consistency.
Complete physical schema definitions.
Database grants and restricted functions.
Historical employee snapshots.
Historical task authorization.
Completed-task immutability.
Permanent completed-task retention.
Employee deletion and historical relationships.
Entity Name standardization.
Management dashboard active-task calculations.
Removal of management completion analytics.
Recent assignment timestamp semantics.
Independent deletion durability.
Identifier recovery.
Credential and role recovery.
Completed-task recovery durability.
Existing acceptance scenario execution evidence.
These are mandatory verification targets, not a declaration that every issue remains unresolved.

Verification of a persisted reply counter means detecting and removing that superseded assumption, not implementing it. Canonical replies use parent-query locking and COALESCE(MAX(reply_number),0)::bigint + 1 under that lock, integer-bound validation and UNIQUE(query_id,reply_number). Keep tasks.query_counter for query numbering. The corrected split-verification flow and email jitter are mandatory regression checks, not open choices.

## 35. CD-00 Deliverables
Codex shall produce:
Document inventory.
Requirement traceability matrix.
Conflict register.
Missing information report.
Technical feasibility report.
Database readiness report.
API readiness report.
Security readiness report.
Dependency-ordered implementation backlog.
Test coverage inventory.
Risk register.
Development readiness recommendation.

Use DEPENDENCY_GATES.md and CD00_BACKLOG.md beside this revision as the starting task decomposition. Populate actual requirement mappings and evidence; these starting records are not proof that CD-00 is complete. The backlog covers the initial analysis assignment and foundation gates, not every later feature task. Before each later milestone, decompose its work using §64 and verify every predecessor gate.

## 36. CD-00 Approval Gate
Before substantial feature development begins, Codex shall present:
Documents inspected.
Documents that could not be inspected.
Requirements identified.
Conflicts identified.
Missing decisions.
Critical blockers.
High-risk requirements.
Recommended resolutions.
Proposed implementation sequence.
The project owner shall approve the development baseline or authorize a limited scope of independent work.

# PART G — MASTER CODEX DEVELOPMENT ROADMAP
## 37. Development Phase Registry
Phase
Implementation scope
CD-00
Complete documentation analysis
CD-01
Repository initialization
CD-02
Shared contracts and application foundation
CD-03
Physical database schema and migrations
CD-04
Core backend and frontend infrastructure
CD-05
Authentication and session management
CD-06
OTP and email worker
CD-07
Registration and request management
CD-08
Profile and account security
CD-09
Employee management foundation
CD-10
Task generation and assignment
CD-11
Task retrieval and visibility
CD-12
Task modification and lifecycle
CD-13
Task reassignment and recovery
CD-14
Completion submission and verification
CD-15
Permanent completed-task history
CD-16
Private task queries
CD-17
Employee role modification
CD-18
Task and employee deletion
CD-19
Notification system
CD-20
Synchronization
CD-21
Workload management
CD-22
Role-specific dashboards
CD-23
UI/UX and accessibility
CD-24
Security, performance and cleanup
CD-25
Infrastructure and recovery integration
CD-26
Complete system integration
CD-27
Independent final review
CD-28
Client acceptance preparation
## 38. Development Sequence Policy
Codex shall follow the dependency-ordered implementation backlog.
Frontend and backend development shall occur together within functional increments where appropriate.
Codex shall not implement the complete frontend independently of backend behavior.
Codex shall not implement the complete backend without verifying its integration with the frontend.
Independent modules may proceed concurrently only when their contracts and dependencies are stable.

Phase numbering is a roadmap, not permission to bypass dependencies. Follow DEPENDENCY_GATES.md. CD-04 must deliver working transactional notification/outbox/receipt/revision persistence and baseline authorization-sensitive cache handling before dependent business slices are Done. CD-19 and CD-20 finish notification UI, comprehensive event coverage and synchronization integration. They do not defer mandatory effects from earlier features. Recovery interfaces and failure contracts are defined before affected operations; provider-backed durability remains a separate Stage 16 release gate.

# PART H — FOUNDATION IMPLEMENTATION
## 39. CD-01 — Repository Initialization
Codex shall:
Inspect existing repository contents.
Preserve existing valid implementation.
Initialize or validate the Git repository.
Configure pnpm workspaces.
Establish approved application directories.
Establish approved shared packages.
Configure TypeScript.
Configure linting and formatting.
Configure environment validation.
Configure local PostgreSQL.
Configure Prisma.
Configure local Docker Compose where required.
Configure automated development checks.
Establish persistent Codex instructions.
Verify application build commands.
Completion requires successful installation, build and foundational checks.
## 40. CD-02 — Shared Contracts and Foundation
Codex shall implement:
Shared role definitions.
Shared status definitions.
Shared priority definitions.
Shared request and response schemas.
Shared validation schemas.
Shared pagination contracts.
Shared error contracts.
Shared date handling.
Entity Name normalization.
Readable identifier handling.
Shared application configuration.
Frontend and backend contract boundaries.
Codex shall verify that frontend-safe packages do not expose server-only dependencies.
## 41. CD-03 — Database Implementation
Before creating migrations, Codex shall reconcile all applicable database documents.
Codex shall establish:
Canonical physical schema.
Table definitions.
Column definitions.
Data types.
Nullability.
Defaults.
Primary keys.
Foreign keys.
Unique constraints.
Check constraints.
Indexes.
Enums.
Sequences.
Triggers.
Database permissions.
Historical data protection.
Completed-task protection.
Task query counter and parent-locked reply numbering without a stored reply counter.
Synchronization revisions.
Operational retention requirements.
Codex shall then:
Implement Prisma schema.
Implement required custom PostgreSQL SQL.
Create version-controlled migrations.
Implement development seeds.
Implement protected account bootstrap.
Execute migrations against a clean test database.
Verify constraints.
Verify runtime permissions.
Verify migration reproducibility.
Codex shall not silently introduce additional schema elements to resolve incomplete designs.
## 42. CD-04 — Core Application Infrastructure
Codex shall implement:
Backend
API versioning.
Request validation.
Response envelopes.
Global exception handling.
Request identifiers.
Structured logging.
Transaction coordinator.
Explicit transaction context.
Database error classification.
Concurrency handling.
Idempotency.
Rate limiting.
Health endpoints.
Notification event foundation.
Synchronization revision foundation.
Frontend
Application layouts.
Public and protected layouts.
Shared UI components.
API client.
TanStack Query.
Form handling.
Shared validation.
Loading states.
Error states.
Empty states.
Confirmation dialogs.
Role-based navigation foundation.

Foundation exit gate: implement transaction-bound event persistence, deduplication receipts, recipient-scope revision updates, account-scoped client caches, authorization-change/session-revocation cache clearing and rejection of obsolete responses. Every feature adds its own approved event recipients and invalidation matrix in its slice. Prove rollback of required local effects and no duplicate effects on replay before that feature is Done. A stub or no-op notification/revision adapter cannot satisfy this gate.
Define recovery operation IDs, PREPARED/COMMITTED/UNRESOLVED handling, safe acknowledgement contracts, fail-closed behavior and separate recovery-coordinator permissions now. Local test doubles may exercise contracts only and must be clearly development-only. They cannot establish production durability.

# PART I — AUTHENTICATION AND ACCOUNT IMPLEMENTATION
## 43. CD-05 — Authentication
Codex shall implement and verify:
Password login.
Google authentication.
Password hashing.
Secure sessions.
Session expiry.
Session revocation.
Restricted applicant sessions.
Authentication guards.
Authorization guards.
CSRF protection.
Reauthentication.
Logout.
Authentication rate limiting.
Secure frontend session handling.
Security-critical conflicts shall be resolved before implementing the affected authentication operation.
## 44. CD-06 — OTP and Email Worker
Codex shall implement and verify:
Secure OTP generation.
OTP digest protection.
OTP expiration.
Resend restrictions.
Failed-attempt persistence.
OTP supersession.
Approved verification proof.
Atomic OTP consumption.
Transactional email outbox.
Protected email payloads.
Worker claim operations.
Worker leases.
Lease renewal.
Lease fencing.
Delivery-attempt reservation.
Provider integration.
Retry scheduling.
Ambiguous delivery handling.
Worker recovery.
Restricted database permissions.
Worker settings shall match the reconciled approved requirements.
Codex shall execute concurrency and failure-path tests.

Email retry bases are 5/15/45/120 seconds with independent uniform zero-to-20-percent jitter, persisted once per failed attempt; maximum five reserved attempts. Polling never redraws jitter. Email-change initiation creates initial challenge/outbox atomically, and verification consumes OTP with the business change. Registration/password recovery split verification consumes the OTP and establishes a purpose-bound five-minute proof; final execution consumes the proof atomically. Follow the v1.1 proof schema, invalidation and independent failed-attempt persistence contracts.

## 45. CD-07 — Registration
Codex shall implement:
Registration page.
Email registration.
Google registration.
OTP verification.
Registration request creation.
Pending applicant access.
Rejected applicant access.
Reapplication.
Request Log.
Approval.
Rejection.
Registration history.
Notification effects.
Synchronization effects.
All role and applicant restrictions shall be tested.
## 46. CD-08 — Profile and Account Security
Codex shall implement:
My Profile.
Name modification.
Password change.
Password recovery.
Self-initiated email change.
Manager-initiated email change.
Pending email-change interface.
Email verification.
Session revocation.
Security notifications.
Manager-initiated OTP behavior shall be verified against the approved reconciliation.
## 47. CD-09 — Employee Management Foundation
Codex shall implement:
Employee Management page.
Employee directory.
Employee details.
Employee search.
Employee filters.
Employee visibility.
Authorized name modification.
Authorized email-change initiation.
Protected system-account rules.
Assignment candidate retrieval.
Role modification and employee deletion shall be completed after their task-related dependencies are available.

# PART J — TASK MANAGEMENT IMPLEMENTATION
## 48. CD-10 — Task Generation
Codex shall implement:
Generate Task page.
Entity Name.
Task Title.
Task Date.
Description.
Assign To.
Priority.
Assignment hierarchy.
Candidate validation.
Task identifier generation.
Initial assignment relationship.
Initial task status.
Task creation transaction.
Idempotency.
Notifications.
Synchronization.
Task generation shall be verified for every application role.
## 49. CD-11 — Task Retrieval and Visibility
Codex shall implement:
My Tasks.
Managed by Me.
Task Log.
Active Tasks view.
Task details.
Search.
Filters.
Pagination.
Assignment history.
Reassignment history.
Authorized task retrieval.
Entity Name shall be the primary distinguishing field throughout task presentation.
Search and pagination shall not bypass authorization.
## 50. CD-12 — Task Lifecycle
Codex shall implement:
Deliberate task opening.
Approved status transitions.
Task modification.
Edit eligibility.
Expected-version validation.
No-op modification behavior.
Concurrency conflict handling.
Notification effects.
Synchronization effects.
Passive retrieval shall not trigger business state changes.
## 51. CD-13 — Reassignment and Recovery
Codex shall implement:
Reassignment eligibility.
Replacement employee selection.
Assignment relationship closure.
Replacement relationship creation.
Reassignment history.
Pending submission handling.
Historical private-query preservation.
Unassigned task recovery.
Notification effects.
Synchronization effects.
The original task identifier shall remain preserved.
## 52. CD-14 — Completion Workflows
Codex shall implement:
Completion submission.
Mandatory remarks.
Under Review transition.
Completion verification.
Completion acceptance.
Completion rejection.
Mandatory rejection instructions.
Reopened transition.
Historical snapshot capture.
Accepted completion uniqueness.
Completed transition.
Completion history.
Notification effects.
Synchronization effects.
Codex shall verify transactional integrity and concurrent completion behavior.
## 53. CD-15 — Permanent Completed-Task History
Codex shall implement:
Completed Tasks interface.
Authorized historical retrieval.
Historical employee information.
Deleted employee identification.
Entity Name search.
Task Title search.
Task ID search.
Historical employee filters.
Task Date filters.
Completion Date filters.
Historical pagination.
Read-only completed-task details.
Completed-task deletion protection.
Historical dependency protection.
Codex shall verify:
Completed tasks remain stored.
Completed tasks cannot be deleted by application roles.
Runtime database access cannot bypass approved protection.
Employee deletion does not remove completed-task records.
Historical authorization remains correct.
Private-query confidentiality remains intact.
Completed tasks are excluded from management operational totals.
Permanent retention shall not be represented as verified disaster-recovery durability until recovery testing is completed.

Completed-row protection is established in CD-03 and enforced when CD-14 first accepts completion; CD-15 cannot be the first point at which accepted data becomes protected. CD-15 completes historical retrieval and UI. Deleted-submitter evidence contracts and fixtures exist before CD-14; full employee-deletion integration is verified again in CD-18. A cross-module test awaiting CD-18 stays explicitly pending and blocks the integrated feature completion claim, not unrelated safe work.

# PART K — ADMINISTRATIVE AND COMMUNICATION IMPLEMENTATION
## 54. CD-16 — Private Queries
Codex shall implement:
Private-query creation.
Query numbering.
Query retrieval.
Participant authorization.
Reply creation.
Atomic reply-number allocation under the locked parent query; no task_queries.reply_counter column.
Reply retrieval.
Query resolution.
Query reopening.
Historical query restrictions.
Awaiting-reply calculation.
Notification effects.
Synchronization effects.
Codex shall test unauthorized access using every relevant role.
## 55. CD-17 — Employee Role Modification
Codex shall implement:
Role modification eligibility.
Role modification preview.
Unfinished-task validation.
Responsibility transfer.
Role modification transaction.
Historical information preservation.
Session revocation.
Authorization synchronization.
Notifications.
Completed-task historical classification shall not be rewritten improperly.
## 56. CD-18 — Task and Employee Deletion
Codex shall implement:
Task deletion eligibility.
Completed-task deletion rejection.
Employee deletion eligibility.
Deletion previews.
Replacement employee selection.
Task transfer.
Task unassignment.
Assigner responsibility transfer.
Historical identity preservation.
Completed-task preservation.
Session revocation.
Deletion accountability.
Notification destination invalidation.
Synchronization.
Recovery integration interfaces.
Production deletion shall remain blocked until independent deletion durability and recovery requirements are implemented and verified.

Design and local contract testing may proceed against an isolated disposable environment. Production deletion is unavailable until the independently durable journal and acknowledgement gate passes. The same separation applies to identifier allocation, credential/role recovery and acknowledged completed-history durability: no development adapter or postponed phase may be represented as satisfying a production guarantee.

## 57. CD-19 — Notifications
Codex shall implement:
Approved event registry.
Recipient resolution.
Notification templates.
Notification deduplication.
Notification bell.
Unread counts.
Recent notifications.
Notifications page.
Mark-as-read.
Mark-all-as-read.
Individual deletion.
Clear notifications.
Authorized destination navigation.
Codex shall verify notification confidentiality and transactional creation.

CD-19 completes notification retrieval, bell/page/read/delete/clear interactions and comprehensive event coverage. Required creation, recipient privacy and deduplication already belong to each earlier business slice using the working CD-04 foundation. Re-run integration tests across those slices; do not add previously missing atomic effects only at this phase.

## 58. CD-20 — Synchronization
Codex shall implement:
Revision retrieval.
Revision updates.
Foreground polling.
Hidden-tab suspension.
Offline suspension.
Focus refresh.
Reconnection refresh.
Account-scoped cache keys.
Stale response rejection.
Feature-specific invalidation.
Account-change cache clearing.
Codex shall verify synchronization across multiple browser sessions.

CD-20 completes polling lifecycle and multi-session integration across all implemented modules. Baseline cache isolation, session/authorization invalidation and affected revision writes are prerequisites of earlier sensitive features. For each earlier slice, verify its actual invalidation behavior before marking it Done.

# PART L — DASHBOARD AND USER EXPERIENCE IMPLEMENTATION
## 59. CD-21 — Workload Management
Codex shall implement:
Authorized workload retrieval.
Active-task aggregation.
Employee workload details.
Priority distribution.
Workload filtering.
Workload pagination.
Role-specific workload presentation.
Completed tasks shall not contribute to management active workload.
## 60. CD-22 — Role-Specific Dashboards
Codex shall implement all approved dashboard sections for:
Admin.
Head.
HOD.
Member.
Management dashboards shall exclude completed tasks from active totals.
Management completion analytics shall be removed.
Head and HOD dashboards shall include:
Recently Assigned to Me.
Recently Assigned by Me.
Codex shall verify that recent assignment results follow the approved ownership, visibility and timestamp rules.
Member dashboard behavior shall remain consistent with approved requirements.
## 61. CD-23 — UI/UX Verification
Codex shall inspect the approved screen and UI/UX documents.
Codex shall verify:
Page structure.
Role-specific navigation.
Form fields.
Button availability.
Confirmation behavior.
Task display hierarchy.
Tables.
Filters.
Pagination.
Loading states.
Empty states.
Error states.
Responsive layouts.
Accessibility.
Keyboard navigation.
Focus management.
Color contrast.
Where visual designs are available, Codex shall compare the rendered application against them.
Codex shall not claim visual verification if browser execution or required visual references are unavailable.

# PART M — STANDARD IMPLEMENTATION WORKFLOW
## 62. Mandatory Workflow for Every Development Task
Every Codex development task shall follow the same controlled implementation process.
Step 1 — Understand
Read the current task.
Read applicable AGENTS.md instructions.
Read relevant requirement documents.
Read relevant technical documents.
Read approved amendments.
Read existing implementation.
Read related tests.
Step 2 — Validate
Verify requirement completeness.
Verify document consistency.
Verify module dependencies.
Verify authorization rules.
Verify database contracts.
Verify API contracts.
Verify implementation scope.
Step 3 — Detect Conflicts
Identify contradictions.
Identify missing decisions.
Identify incompatible existing code.
Record and report conflicts.
Obtain required approvals.
Step 4 — Plan
Identify affected files.
Identify database changes.
Identify API changes.
Identify frontend changes.
Identify security implications.
Identify required tests.
Identify possible regression risks.
Step 5 — Implement
Implement the approved requirement.
Follow existing architecture.
Reuse established patterns.
Preserve unrelated functionality.
Maintain transaction integrity.
Enforce authorization.
Maintain shared contracts.
Step 6 — Test
Execute relevant unit tests.
Execute integration tests.
Execute database tests.
Execute authorization tests.
Execute frontend tests.
Execute end-to-end tests where applicable.
Step 7 — Review
Inspect the actual code diff.
Verify business behavior.
Verify security.
Verify database integrity.
Verify error handling.
Verify performance implications.
Verify documentation compliance.
Step 8 — Correct
Investigate failures.
Identify root causes.
Correct implementation.
Execute affected tests again.
Execute relevant regression tests.
Step 9 — Document
Update requirement traceability.
Update development status.
Update test evidence.
Update decision records.
Update relevant technical documentation.
Step 10 — Report
Explain what was implemented.
Explain what was verified.
Report conflicts.
Report limitations.
Report pending work.
Identify the next development task.
## 63. Controlled Autonomy
Codex may independently perform:
Ordinary code implementation.
Approved feature integration.
Local builds.
Local automated tests.
Local debugging.
Safe refactoring.
Non-destructive repository inspection.
Development documentation updates.
Corrections that restore approved behavior.
Codex shall request approval before:
Changing business requirements.
Changing approved authorization behavior.
Introducing unapproved schema changes.
Changing architecture.
Introducing significant external dependencies.
Changing security policies.
Changing retention policies.
Performing destructive database operations.
Deleting original documentation.
Modifying production resources.
Deploying to production.
Performing irreversible external actions.

# PART N — DEVELOPMENT TASK EXECUTION CONTRACT
## 64. Development Task Specification
Every implementation task shall contain:
Task ID.
Module.
Objective.
Requirement references.
Document references.
Approved decisions.
Prerequisites.
Allowed implementation scope.
Expected behavior.
Authorization requirements.
Database requirements.
API requirements.
Frontend requirements.
Notification requirements.
Synchronization requirements.
Exceptional scenarios.
Acceptance criteria.
Required tests.
Scope exclusions.
## 65. Development Task Statuses
Status
Meaning
Backlog
Identified but not ready
Ready
Requirements and dependencies verified
In Progress
Implementation underway
Blocked
Conflict, dependency or decision prevents implementation
Implemented
Code written but verification incomplete
Testing
Verification underway
In Review
Implementation being reviewed
Verified
Required tests and review completed
Done
All completion requirements satisfied
Implemented and Done shall remain separate statuses.
## 66. Task Selection
Codex shall select the next task according to:
Approved implementation sequence.
Dependency readiness.
Security importance.
Business importance.
Existing blockers.
Regression risk.
Milestone objectives.
Codex shall not skip foundational dependencies to implement visually attractive but dependent features.
## 67. Implementation Scope
Codex shall avoid implementing an entire complex module in one uncontrolled change.
Development shall use independently verifiable increments.
Each increment shall have:
Clear objective.
Limited scope.
Explicit acceptance criteria.
Relevant tests.
Reviewable code changes.
Updated progress records.

# PART O — DATABASE DEVELOPMENT RULES
## 68. Database Authority
The approved physical schema and migration history shall govern database implementation.
Codex shall compare:
Database design documents.
Prisma schema.
Applied migrations.
Custom SQL.
Actual database schema.
Backend repositories.
API serialization.
Any inconsistency shall be reported.
## 69. Migration Safety
Codex shall:
Use version-controlled migrations.
Preserve applied migration history.
Verify migrations against clean databases.
Verify upgrade paths where existing data is present.
Verify historical data preservation.
Verify constraints.
Verify indexes.
Verify database permissions.
Codex shall not execute destructive migration resets against an existing non-disposable database.
## 70. Transaction Integrity
Codex shall implement transactional workflows according to the approved transaction architecture.
Verification shall include:
Atomic business mutations.
Rollback behavior.
Concurrent operations.
Deterministic lock ordering.
Idempotency.
Optimistic concurrency.
Notification consistency.
Synchronization consistency.
Task query-counter integrity and parent-locked reply-number uniqueness, rollback and concurrency integrity.
## 71. Permanent Data Protection
Codex shall ensure that:
Completed tasks are protected from application deletion.
Completed tasks are protected from unauthorized modification.
Employee deletion preserves required historical records.
Cleanup jobs do not remove completed-task history.
Database constraints and permissions enforce approved protections.
Recovery procedures preserve required permanent history.

# PART P — TEST-DRIVEN VERIFICATION
## 72. Test Development Strategy
Codex shall derive tests from approved requirements.
For each feature, Codex shall define expected behavior before or alongside implementation.
Tests shall not merely reproduce the behavior of generated code.
Where appropriate, regression tests shall be created before correcting identified defects.
## 73. Test Categories
Category
Purpose
Unit
Individual business rules
Database
Schema, constraints and transactions
API Integration
Actual backend behavior
Authorization
Role and resource-level permissions
Frontend
Components, forms and interactions
End-to-End
Complete business workflows
Concurrency
Simultaneous operations
Security
Vulnerabilities and security controls
Performance
Supported workload behavior
Recovery
Restoration and durability
Accessibility
Approved accessibility requirements
Regression
Previously implemented functionality
## 74. Existing Test Scenario Reconciliation
Codex shall inspect all existing planned test scenarios.
Codex shall:
Identify unique scenarios.
Identify overlapping scenarios.
Identify contradictory expected results.
Identify missing scenarios.
Map scenarios to requirements.
Map scenarios to executable tests.
Identify controlled manual verification requirements.
Previously documented scenario counts shall not be treated as verified test coverage.
## 75. Mandatory Test Conditions
Every relevant feature shall be tested for:
Valid inputs.
Invalid inputs.
Unauthorized access.
Missing records.
Invalid state transitions.
Duplicate requests.
Concurrent requests.
Database failures.
Transaction rollback.
Exceptional business scenarios.
Notification consistency.
Synchronization consistency.
## 76. Test Execution Evidence
Every executed test run shall record:
Test command.
Execution date.
Relevant commit or working-tree state.
Execution environment.
Tests executed.
Tests passed.
Tests failed.
Tests skipped.
Exit status.
Failure details.
Evidence location where available.
Codex shall distinguish between tests not executed and tests that passed.
## 77. Test Failure Policy
When a test fails, Codex shall:
Inspect the failure.
Determine whether the implementation, environment or test expectation is incorrect.
Verify the approved requirement.
Correct the actual cause.
Re-execute the affected test.
Execute relevant regression tests.
Record the result.
Codex shall not:
Remove a valid test to obtain a passing result.
Weaken an assertion to hide incorrect behavior.
Skip a failing test without reporting it.
Change expected business behavior without approval.
Claim successful execution when a command failed.
## 78. Unavailable Test Environment
If Codex cannot execute a required test because of missing credentials, unavailable services, restricted permissions or environment limitations, Codex shall:
Report the exact limitation.
Record the attempted command.
Explain the missing prerequisite.
Identify remaining verification.
Mark the affected functionality as unverified.
The affected functionality shall not receive Done status where mandatory verification remains incomplete.

# PART Q — CODE REVIEW AND QUALITY CONTROL
## 79. Mandatory Self-Review
After every implementation increment, Codex shall review the actual changes.
The review shall cover:
Requirement compliance.
Architecture compliance.
Authorization.
Business workflow correctness.
Database integrity.
Transaction boundaries.
Error handling.
Input validation.
Data exposure.
Performance.
Code readability.
Dependency usage.
Test quality.
Documentation consistency.
## 80. Review Against Original Requirements
Codex shall compare implemented behavior against the original approved requirements and amendments.
Codex shall not review code solely against its own implementation plan.
## 81. Independent Review Pass
At major milestones, a fresh review pass shall be performed.
Where supported, a separate Codex session or review agent shall inspect:
Approved documentation.
Actual implementation.
Actual tests.
Actual database migrations.
Actual API behavior.
Existing conflict records.
Security requirements.
The review shall attempt to identify defects rather than merely confirm the implementation.
A separate AI review shall not replace project-owner acceptance or necessary specialist security review.
## 82. Defect Handling
Every identified defect shall record:
Defect ID.
Severity.
Affected requirement.
Affected files.
Reproduction steps.
Expected behavior.
Actual behavior.
Root cause.
Proposed correction.
Test requirements.
Resolution status.
Critical defects shall receive immediate priority.
## 83. Review Completion
A review shall be considered complete only when:
Findings are documented.
Blocking findings are resolved.
Required corrections are verified.
Remaining limitations are reported.

# PART R — GIT AND REPOSITORY SAFETY
## 84. Repository Inspection
Before modifying files, Codex shall inspect:
Current branch.
Working-tree status.
Existing uncommitted changes.
Relevant repository instructions.
Recent implementation context.
Codex shall preserve existing user changes.
## 85. Change Isolation
Codex shall:
Limit changes to the current task.
Avoid unrelated formatting changes.
Avoid unnecessary file renaming.
Avoid unrelated refactoring.
Preserve existing valid functionality.
Maintain reviewable diffs.
## 86. Git Restrictions
Codex shall not perform without explicit authorization:
Force pushing.
Destructive Git resets.
Deleting active branches.
Overwriting unrelated user changes.
Rewriting shared Git history.
Pushing sensitive credentials.
Merging unverified production changes.
Commit and push behavior shall follow the project owner's authorized repository workflow.
## 87. Checkpoint Strategy
Development checkpoints shall be established after verified increments.
Each checkpoint shall identify:
Completed task.
Related requirements.
Implementation changes.
Test results.
Remaining limitations.
Related conflict resolutions.

# PART S — SECURITY, PERFORMANCE AND RECOVERY
## 88. CD-24 — Security and Performance Hardening
Codex shall verify:
Authentication.
Session security.
OTP security.
Reauthentication.
CSRF protection.
Role-based authorization.
Resource-level authorization.
Historical authorization.
Private-query confidentiality.
Database permissions.
SQL injection resistance.
Sensitive data protection.
Logging redaction.
Dependency vulnerabilities.
Rate limiting.
Content Security Policy.
Cleanup permissions.
Retention deadlines.
Completed-task protection.
Codex shall execute applicable performance tests and compare measured results against approved non-functional requirements.
## 89. CD-25 — Infrastructure and Recovery
Infrastructure implementation shall depend on finalized Stage 16 decisions.
Codex shall not independently select a production hosting provider or introduce unapproved paid services.
Codex shall implement approved:
Staging configuration.
Production configuration.
Database connectivity.
Secrets management.
Deployment automation.
Monitoring.
Alerting.
Backups.
Point-in-time recovery.
Independent deletion durability.
Identifier recovery.
Credential and role recovery.
Completed-task recovery.
Restoration reconciliation.
Rollback procedures.
Recovery requirements shall be verified through controlled restoration tests.

Infrastructure provider selection remains postponed, but contracts do not. Before production enablement, verify independent deletion durability, fenced identifier reservation, restored credential/role reconciliation and preservation of acknowledged completion dependencies. Fail closed if required journal state or recovery evidence is missing. The mail worker must not inherit recovery journal credentials; use the separately scoped app_recovery_coordinator technical identity.

## 90. CD-26 — Complete System Integration
Codex shall verify all application components together.
Verification shall cover:
Frontend.
Backend.
PostgreSQL.
Prisma.
Worker.
Email integration.
Authentication.
Authorization.
Business workflows.
Notifications.
Synchronization.
Dashboards.
Historical task retrieval.
Data protection.
Operational recovery.
## 91. CD-27 — Independent Final Review
Codex shall perform a complete requirement-to-implementation audit.
The audit shall identify:
Missing requirements.
Partially implemented requirements.
Incorrect implementations.
Unapproved features.
Unresolved conflicts.
Unverified functionality.
Security defects.
Database integrity defects.
Performance failures.
Documentation inconsistencies.
Recovery limitations.
The final review shall not rely exclusively on previous milestone completion claims.
## 92. CD-28 — Client Acceptance Preparation
Codex shall prepare:
Client acceptance scenarios.
Role-specific verification checklists.
Business workflow demonstrations.
Test execution reports.
Known limitations.
Resolved conflict summary.
Outstanding issue summary.
Deployment readiness report.
Client acceptance documentation.
Client approval shall remain a separate human decision.

# PART T — MILESTONE MANAGEMENT
## 93. Milestone Registry
Milestone
Phases
Deliverable
CM-00
CD-00
Verified documentation baseline
CM-01
CD-01 to CD-04
Development foundation
CM-02
CD-05 to CD-06
Authentication and verification
CM-03
CD-07 to CD-09
Account and employee foundation
CM-04
CD-10 to CD-13
Core task management
CM-05
CD-14 to CD-15
Completion and permanent history
CM-06
CD-16 to CD-18
Administrative and communication workflows
CM-07
CD-19 to CD-20
Notifications and synchronization
CM-08
CD-21 to CD-22
Workload and dashboards
CM-09
CD-23 to CD-24
UI, security and performance
CM-10
CD-25
Infrastructure and recovery
CM-11
CD-26 to CD-27
Integrated and reviewed software
CM-12
CD-28
Client acceptance readiness
## 94. Milestone Execution Policy
Codex shall complete development in controlled milestones.
Independent tasks within an approved milestone may proceed without repeated approval.
Codex shall pause for project-owner decisions when:
A substantive conflict is discovered.
A required business decision is missing.
An approved requirement is technically infeasible.
A significant architecture change is required.
A destructive or external operation requires authorization.
A milestone approval gate is reached.
## 95. Milestone Completion Report
Every milestone report shall include:
Milestone identifier.
Requirements implemented.
Requirements remaining.
Files created.
Files modified.
Database changes.
API changes.
Frontend changes.
Security changes.
Tests executed.
Actual test results.
Conflicts discovered.
Conflicts resolved.
Outstanding blockers.
Technical decisions.
Known limitations.
Review findings.
Recommended next milestone.
## 96. Milestone Approval
A milestone shall not be represented as fully complete while mandatory verification remains outstanding.
The project owner may authorize progression to independent work while explicitly recorded blockers remain unresolved.
Such authorization shall not convert blocked requirements into completed requirements.

# PART U — DEVELOPMENT PROGRESS AND REPORTING
## 97. Development Progress Calculation
Development progress shall be based on verified implementation tasks.
Documentation analysis, code generation and successful verification shall be tracked separately.
Codex shall report:
Total approved implementation tasks.
Ready tasks.
In-progress tasks.
Implemented but unverified tasks.
Verified tasks.
Done tasks.
Blocked tasks.
Open conflicts.
Executed tests.
Failed tests.
Remaining milestones.
## 98. Progress Accuracy
Codex shall not estimate development completion solely using:
Number of generated files.
Lines of code.
Number of prompts.
Number of completed Codex sessions.
Number of generated tests.
Number of documents.
Progress shall reflect approved functionality and actual verification.
## 99. Development Session Report
At the end of each development session, Codex shall provide:
Work Completed
Actual functionality implemented.
Requirements Covered
Relevant document and requirement references.
Files Changed
Actual repository-relative paths.
Database Changes
Migrations, constraints or schema changes.
Tests Executed
Commands and actual results.
Conflicts Detected
Explicit list of newly identified conflicts.
Decisions Made
Implementation decisions made within authorized scope.
Approval Required
Decisions requiring project-owner approval.
Blockers
Current unresolved dependencies.
Known Limitations
Incomplete or unverified functionality.
Next Task
Recommended next implementation task.
If no conflicts were found, Codex shall state that no conflicts were identified within the inspected scope.
Codex shall not claim that the entire project is conflict-free based on a limited review.
## 100. Development Estimation
Codex shall generate implementation estimates after completing CD-00.
Estimation shall account for:
Actual document complexity.
Number of unique requirements.
Number of unresolved conflicts.
Existing code.
Required database migrations.
Required API operations.
Required frontend pages.
Test requirements.
Security requirements.
Recovery requirements.
Tool and environment limitations.
Project-owner approval dependencies.
Estimates shall be updated using actual milestone progress.
No fixed delivery date shall be assumed solely because Codex performs implementation.

# PART V — DEFINITION OF READY AND DONE
## 101. Definition of Ready
A development task is Ready when:
Relevant documents have been inspected.
Requirements are sufficiently clear.
Applicable conflicts are resolved.
Required decisions are approved.
Dependencies are available.
Database contracts are available.
API contracts are available.
Authorization rules are available.
Acceptance criteria are defined.
Required tests are identified.
## 102. Definition of Done
A development task is Done when:
Approved functionality is implemented.
Relevant business rules are enforced.
Authorization is enforced.
Validation is implemented.
Error handling is implemented.
Database integrity is preserved.
Required notifications are implemented.
Required synchronization is implemented.
Required tests have been executed successfully.
Type checking passes.
Relevant linting passes.
Required build checks pass.
Code review is complete.
Blocking defects are resolved.
Requirement traceability is updated.
Development records are updated.
Known limitations are reported.
Required approval has been obtained.
## 103. Feature Completion Protection
Codex shall not mark a feature Done if:
Required tests were not executed.
A substantive document conflict remains unresolved.
Authorization is incomplete.
Database integrity is incomplete.
A mandatory dependency is missing.
Implementation relies on production-ineligible mock behavior.
Critical or High defects remain unresolved.

# PART W — PRODUCTION RELEASE GATES
## 104. Mandatory Release Conditions
Production release shall require:
Approved requirements implemented.
Approved workflows verified.
Required authorization tests passed.
Required database integrity tests passed.
Required security tests passed.
Required performance tests passed.
Completed-task protection verified.
Historical authorization verified.
Required recovery procedures verified.
Infrastructure configuration finalized.
Production secrets configured securely.
Client acceptance completed.
Deployment authorization obtained.
## 105. Release Blockers
Production release shall remain blocked by:
Unresolved critical document conflicts.
Unresolved critical security vulnerabilities.
High-severity authorization defects.
High-severity database integrity defects.
Unverified completed-task protection.
Unresolved deletion durability.
Unresolved identifier recovery.
Unresolved credential and role recovery.
Unverified required completed-task recovery.
Missing production infrastructure.
Missing client acceptance.
## 106. Production Deployment Authority
Codex may prepare deployment scripts and configuration.
Codex shall not deploy to production without explicit authorization and verified release prerequisites.

# PART X — INITIAL CODEX EXECUTION INSTRUCTION
## 107. First Development Assignment
The first assignment given to Codex shall be CD-00 — Complete Project Analysis.
Codex shall not begin substantial application implementation during this initial assignment.
Codex shall:
Inspect the entire project folder.
Discover all available documentation.
Read the actual document contents.
Identify approved and superseded requirements.
Extract the complete requirement baseline.
Identify conflicts between documents.
Identify missing requirements.
Identify technical feasibility issues.
Identify database, API and security inconsistencies.
Identify existing implementation where applicable.
Establish requirement traceability.
Establish persistent development control files.
Generate the dependency-ordered implementation backlog.
Present the development readiness report.
Inform the project owner of every substantive conflict.
Request necessary decisions.
Await approval before substantial feature implementation.
## 108. Subsequent Development Assignment
After CD-00 approval, Codex shall proceed with CD-01 and subsequent authorized milestones.
At the beginning of every new session, Codex shall:
Inspect AGENTS.md.
Inspect the document inventory.
Inspect the approved decision log.
Inspect unresolved conflicts.
Inspect development status.
Inspect session handover.
Verify actual repository state.
Identify the current authorized implementation task.
Codex shall not assume that previous session reports accurately represent the current repository without verification.
## 109. Continuous Development Principle
Codex shall work autonomously within approved implementation boundaries.
Codex shall continue safe independent work when an unrelated conflict exists.
Codex shall stop and request clarification when proceeding would establish unapproved business behavior or compromise security, integrity or recoverability.
## 110. Final Development Principle
The objective is not to generate the maximum amount of code.
The objective is to deliver software that:
Correctly implements approved requirements.
Follows approved workflows.
Preserves permanent business data.
Enforces authorization.
Maintains technical consistency.
Is maintainable.
Is thoroughly tested.
Is supported by actual verification evidence.
Is suitable for controlled production deployment.
Codex shall prioritize correctness, security, integrity and requirement compliance over implementation speed.
END OF DOCUMENT

Revision history
08 December 2026 — v2.1: corrected reply numbering, pinned approved technical versions, specified early effects/cache/protection and recovery-contract dependencies, distinguished late UI integration from mandatory foundations, added CD-00 task decomposition and explicit evidence gates. No application implementation authorized or performed by this document update.
