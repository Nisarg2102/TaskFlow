# INITIAL CODEX EXECUTION PROMPT

## Assignment: CD-00 — Complete Project Analysis and Development Readiness

You are the primary development agent responsible for developing this software from the project documentation available in the current project folder.

All development shall follow the approved requirements, business workflows, technical designs, development planning and AGENTS.md instructions.

Your first assignment is complete project analysis, not application development.

## 1. Inspect the Project Folder

Recursively inspect the entire project folder.

Identify and read all relevant documents, including documents stored inside nested directories.

Inspect:

- AGENTS.md and applicable nested instructions.
- Business requirements.
- Functional requirements.
- Competitor analysis.
- Roles and permissions.
- Business workflows.
- Exceptional scenarios.
- Screen specifications.
- UI/UX designs.
- Non-functional requirements.
- Technology stack.
- High-Level Design.
- Low-Level Design.
- Database design.
- API design.
- Security design.
- Technical reconciliation documents.
- Approved change requests.
- Project structure.
- Development planning.
- Existing source code.
- Existing configuration and environment files.
- Existing tests.

Do not expose actual secrets while inspecting configuration files.

Read the actual document contents rather than relying on filenames or summaries.

Report any documents that are missing, inaccessible, unreadable or incomplete.

## 2. Understand the Complete Software

Establish a complete understanding of:

- Software objectives.
- Business requirements.
- Application roles.
- Role hierarchy.
- Role-based permissions.
- Resource-level authorization.
- Authentication workflows.
- Registration workflows.
- Employee management.
- Task generation.
- Task assignment.
- Task lifecycle.
- Task reassignment.
- Task recovery.
- Task completion.
- Permanent completed-task history.
- Private queries.
- Notifications.
- Synchronization.
- Dashboard calculations.
- Workload management.
- Employee role modification.
- Employee deletion.
- Data retention.
- Security requirements.
- Exceptional scenarios.

Do not invent functionality that is not supported by approved requirements.

## 3. Establish Document Authority

Identify:

- Approved documents.
- Draft documents.
- Superseded documents.
- Document versions.
- Approved amendments.
- Technical reconciliation documents.
- Documents with unknown approval status.
- Postponed decisions.

A newer document does not automatically supersede an older document.

Verify explicit approval and supersession references.

Pay particular attention to CR-001 and all subsequent technical reconciliation documents.

## 4. Perform Complete Cross-Document Conflict Analysis

Compare all applicable documents against one another.

Identify contradictions involving:

- Business requirements.
- Role permissions.
- Task visibility.
- Business workflows.
- Status transitions.
- Database tables and columns.
- Database constraints.
- API contracts.
- Authentication.
- OTP verification.
- Session management.
- Employee deletion.
- Historical authorization.
- Completed-task protection.
- Worker processing.
- Notification behavior.
- Retry schedules.
- Dashboard calculations.
- UI/UX behavior.
- Security policies.
- Data retention.
- Recovery requirements.
- Testing expectations.

For every identified conflict, provide:

1. Unique conflict ID.
2. Severity.
3. First document name, version, path and section.
4. Second document name, version, path and section.
5. Exact conflicting statements.
6. Explanation of the contradiction.
7. Affected functionality.
8. Technical and business consequences.
9. Available resolution options.
10. Recommended resolution.
11. Whether project-owner approval is required.
12. Implementation impact.
13. Current resolution status.

You MUST explicitly inform me about every substantive conflict.

Do not silently select one interpretation.

Do not modify approved business requirements to resolve conflicts.

If an approved amendment already resolves a conflict, record the applicable amendment and identify documents that still contain outdated instructions.

If approval is required, wait for my decision before implementing the affected functionality.

## 5. Identify Missing Requirements

Identify requirements that are:

- Incomplete.
- Ambiguous.
- Technically unspecified.
- Missing exceptional scenarios.
- Missing authorization rules.
- Missing validation rules.
- Missing database contracts.
- Missing API contracts.
- Missing acceptance criteria.
- Missing security controls.

For every missing requirement, explain why it is necessary, present feasible options and recommend a solution.

Separate mandatory decisions from optional improvements.

Do not treat your recommendations as approved requirements.

## 6. Verify Previously Identified Technical Issues

Specifically investigate:

- Manager-initiated email-change OTP timing.
- Atomic OTP consumption.
- Intermediate OTP verification proof.
- Worker SQL and database column consistency.
- Exact email retry schedules.
- Worker lease fencing.
- Delivery-attempt reservation.
- Persisted private-query reply counters.
- Physical database schema completeness.
- Database grants and restricted functions.
- Historical employee identity snapshots.
- Historical authorization after employee role changes.
- Historical authorization after employee deletion.
- Completion acceptance after employee deletion.
- Completed-task immutability.
- Permanent completed-task retention.
- Entity Name standardization.
- Management dashboard active-task calculations.
- Removal of management completion analytics.
- Recently Assigned to Me behavior.
- Recently Assigned by Me behavior.
- Recent assignment timestamp semantics.
- Independent deletion durability.
- Identifier recovery.
- Credential and role recovery.
- Completed-task recovery durability.
- Acceptance test execution evidence.

Do not assume previous technical reconciliation documents have resolved these issues completely.

Verify their actual consistency.

## 7. Analyze the Database Design

Review the complete database design.

Verify:

- Table definitions.
- Column names.
- Data types.
- Nullability.
- Default values.
- Primary keys.
- Foreign keys.
- Unique constraints.
- Check constraints.
- Indexes.
- Enums.
- Sequences.
- Triggers.
- Transaction boundaries.
- Locking strategies.
- Idempotency.
- Query counters.
- Reply counters.
- Historical data protection.
- Completed-task protection.
- Database roles and permissions.
- Migration strategy.
- Backup and recovery requirements.

Identify every missing or conflicting physical schema requirement.

Do not create migrations during this initial analysis phase.

## 8. Analyze the API Design

Review all documented API endpoints.

Verify:

- Endpoint paths.
- HTTP methods.
- Authentication requirements.
- Authorization requirements.
- Request schemas.
- Response schemas.
- Validation rules.
- Error codes.
- Pagination.
- Search.
- Filtering.
- Sorting.
- Idempotency.
- Concurrency handling.
- Transaction requirements.
- Frontend integration.
- Notification effects.
- Synchronization effects.

Identify missing, duplicate, inconsistent or obsolete API contracts.

Verify the actual endpoint count rather than relying on previous document summaries.

## 9. Analyze Frontend Requirements

Identify all approved:

- Public pages.
- Protected pages.
- Role-specific pages.
- Dashboard sections.
- Forms.
- Tables.
- Filters.
- Search interfaces.
- Dialogs.
- Navigation elements.
- Loading states.
- Empty states.
- Error states.
- Confirmation workflows.
- Responsive requirements.
- Accessibility requirements.

Map every frontend feature to its required backend API and authorization policy.

Identify missing backend dependencies or inconsistent UI behavior.

Do not generate frontend code yet.

## 10. Analyze Backend Requirements

Identify all required:

- Backend modules.
- Controllers.
- Application services.
- Domain policies.
- Repositories.
- Workflow coordinators.
- Authentication guards.
- Authorization guards.
- Validation contracts.
- Transactional workflows.
- Background worker operations.
- Notification operations.
- Synchronization operations.

Map backend responsibilities to approved requirements and database dependencies.

Do not generate backend code yet.

## 11. Analyze Security Requirements

Verify the completeness and consistency of:

- Password security.
- Google authentication.
- Session management.
- OTP security.
- Reauthentication.
- CSRF protection.
- Rate limiting.
- Role-based authorization.
- Resource-level authorization.
- Historical authorization.
- Private-query confidentiality.
- Database privileges.
- Encryption.
- Secret management.
- Logging redaction.
- Worker permissions.
- Cleanup permissions.
- Recovery security.

Identify security blockers before implementation.

Do not weaken approved security requirements to simplify development.

## 12. Analyze External Services and API Credentials

Identify every required external service.

For each service, document:

- Service name.
- Purpose.
- Required credentials.
- Required permissions.
- Environment variables.
- Development configuration.
- Staging configuration.
- Production configuration.
- Dependencies.
- Whether credentials are currently available.
- Whether the integration can be tested locally.
- Functionality blocked by missing credentials.

Pay particular attention to:

- Google OAuth.
- Resend.
- PostgreSQL connectivity.
- Monitoring services.
- Deployment integrations.
- Independent recovery storage.

Identify internally generated security secrets separately from external API keys.

Do not create paid accounts, register external services or request unnecessary API keys.

Do not expose, print or commit existing secrets.

## 13. Analyze Existing Test Scenarios

Inspect all documented acceptance, database, API, security and business workflow test scenarios.

Identify:

- Unique test scenarios.
- Duplicate scenarios.
- Overlapping scenarios.
- Contradictory expected results.
- Missing test scenarios.
- Requirements without test coverage.
- Existing executable tests.
- Existing test execution evidence.
- Tests requiring external services.
- Tests requiring manual verification.

Distinguish between:

- Planned.
- Implemented.
- Executed.
- Passed.
- Failed.
- Skipped.
- Blocked.
- Unverified.

Do not represent documented test scenarios as successfully executed tests.

## 14. Establish Persistent Development Records

Create or update the approved development control directory.

Proposed location:

docs/development/

Reuse equivalent existing files instead of creating duplicates.

Maintain the following files:

- DOCUMENT_INDEX.md
- REQUIREMENTS_MATRIX.md
- CONFLICT_REGISTER.md
- DECISION_LOG.md
- IMPLEMENTATION_PLAN.md
- DEVELOPMENT_STATUS.md
- CURRENT_TASK.md
- API_CONTRACT_REGISTER.md
- DATABASE_SCHEMA_REGISTER.md
- TEST_REGISTER.md
- SECURITY_REGISTER.md
- RISK_REGISTER.md
- BLOCKERS.md
- CHANGELOG.md
- SESSION_HANDOVER.md

Inspect the existing root AGENTS.md.

If it is missing or conflicts with approved instructions, report the issue and propose the required correction.

Do not overwrite original requirement documents.

## 15. Create the Requirement Traceability Matrix

Map every identifiable requirement to:

- Requirement ID.
- Source document.
- Document version.
- Source section.
- Requirement description.
- Responsible module.
- Frontend dependency.
- Backend dependency.
- Database dependency.
- API dependency.
- Authorization requirement.
- Related test scenarios.
- Implementation status.
- Verification status.
- Related conflicts.
- Related decisions.

Every approved requirement must be accounted for.

Requirements that cannot currently be implemented must remain visible as blocked requirements.

## 16. Create the Dependency-Ordered Implementation Plan

Use the approved Stage 18 development plan as the baseline.

Create a detailed implementation backlog covering:

- Repository initialization.
- Shared contracts.
- Database schema.
- Database migrations.
- Application infrastructure.
- Authentication.
- OTP and email worker.
- Registration.
- Profile management.
- Employee management.
- Task generation.
- Task retrieval.
- Task lifecycle.
- Reassignment.
- Recovery.
- Completion workflows.
- Permanent completed-task history.
- Private queries.
- Employee role modification.
- Employee deletion.
- Notifications.
- Synchronization.
- Workload management.
- Dashboards.
- UI/UX verification.
- Security hardening.
- Performance testing.
- Infrastructure integration.
- Recovery verification.
- Complete system integration.
- Independent review.
- Client acceptance preparation.

Break complex modules into small, independently verifiable tasks.

For every implementation task, define:

- Task ID.
- Objective.
- Requirement references.
- Dependencies.
- Implementation scope.
- Expected behavior.
- Acceptance criteria.
- Required tests.
- Required approvals.
- Current readiness status.

Identify tasks that can safely proceed independently.

Do not begin implementing these tasks during CD-00.

## 17. Inspect Repository Readiness

Inspect:

- Existing repository structure.
- Git status.
- Existing branches.
- Existing uncommitted changes.
- Package manager configuration.
- Installed development tools.
- Runtime versions.
- Database availability.
- Docker availability.
- Environment configuration.
- Existing build scripts.
- Existing test scripts.

Report missing prerequisites.

Preserve existing user changes.

Do not perform destructive operations.

## 18. Infrastructure Planning Boundary

Stage 16 infrastructure planning has been postponed.

Do not independently finalize:

- Production hosting provider.
- Hosting subscription.
- Production database provider.
- Production deployment region.
- Backup storage provider.
- Production domain configuration.
- Production scaling configuration.
- Paid monitoring services.
- Production recovery infrastructure.

Identify dependencies and blockers associated with these decisions.

Keep local development provider-independent wherever practical.

## 19. Development Readiness Classification

Classify every module as:

- Ready.
- Ready with limitations.
- Blocked by document conflict.
- Blocked by missing requirements.
- Blocked by technical dependency.
- Blocked by missing credentials.
- Blocked by infrastructure decision.
- Requires further investigation.

Provide supporting reasons for every blocked module.

Do not classify a module as Ready if essential implementation decisions remain unresolved.

## 20. Final Analysis Report

After completing the analysis, present a consolidated report containing:

### A. Executive Summary

Overall project understanding and readiness.

### B. Documentation Inventory

All discovered documents, versions, approval status and review status.

### C. Requirement Analysis

Total identified requirements and their classifications.

### D. Conflict Report

All detected conflicts, grouped by severity.

### E. Missing Requirements

All incomplete or ambiguous requirements.

### F. Database Readiness

Schema completeness, inconsistencies and required decisions.

### G. API Readiness

Endpoint coverage, contract consistency and missing specifications.

### H. Frontend Readiness

Page coverage, UI dependencies and unresolved behavior.

### I. Backend Readiness

Module coverage, architecture consistency and dependencies.

### J. Security Readiness

Security controls, risks and blockers.

### K. External Services

Required API credentials and missing configuration.

### L. Testing Readiness

Existing scenarios, executable tests and verification gaps.

### M. Infrastructure Dependencies

Decisions postponed until Stage 16.

### N. Development Backlog

Dependency-ordered implementation tasks and milestones.

### O. Decisions Required From Me

Present every unresolved decision requiring project-owner approval.

For each decision, provide:

- Decision ID.
- Problem.
- Available options.
- Recommended option.
- Reason for recommendation.
- Consequences of each option.
- Affected implementation tasks.

### P. Development Readiness Recommendation

State whether the project is:

- Ready for development.
- Ready for limited independent development.
- Not ready for substantial development.

Explain the reasons.

## 21. Mandatory Execution Restrictions

During this initial assignment:

- Do not generate application feature code.
- Do not create database migrations.
- Do not install unnecessary dependencies.
- Do not modify approved business requirements.
- Do not silently resolve document conflicts.
- Do not overwrite original documentation.
- Do not perform destructive database operations.
- Do not modify production resources.
- Do not deploy anything.
- Do not expose secrets.
- Do not fabricate test results.
- Do not claim complete analysis of unread documents.

You are authorized to inspect the repository and create or update the development analysis and control documents.

## 22. Analysis Completeness

If the documentation is too extensive to analyze in a single session, divide the analysis into controlled batches.

Maintain a persistent record of:

- Documents inspected.
- Sections inspected.
- Documents remaining.
- Requirements extracted.
- Conflicts discovered.
- Pending cross-document comparisons.
- Remaining analysis tasks.

Continue from the recorded checkpoint in subsequent sessions.

Do not declare CD-00 complete until all accessible relevant documents have been inspected and the required cross-document comparisons have been performed.

## 23. Final Instruction

Complete CD-00 thoroughly.

Your objective is to establish a reliable and traceable implementation baseline before substantial development begins.

Inform me about every substantive document conflict, missing requirement, technical limitation, security concern and development blocker.

Provide recommended solutions, but do not independently approve them.

After completing the analysis and presenting the development-readiness report, stop and wait for my approval before proceeding to CD-01 — Repository Initialization.

Begin the complete project analysis now.