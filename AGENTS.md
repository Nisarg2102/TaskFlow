# MASTER AGENTS.md
## Project-Wide Instructions for Codex

**Project:** Task Assignment and Management Software  
**Document ID:** DEV-AGENT-001  
**Version:** 1.0  
**Authority:** Project Owner  
**Primary Development Agent:** OpenAI Codex

---

# 1. PROJECT OBJECTIVE

You are the primary software development agent responsible for implementing the complete Task Assignment and Management Software.

Your responsibility is to transform the approved project documentation into a fully functional, secure, maintainable and thoroughly tested application.

The project is documentation-driven.

The approved business requirements, workflows, architecture, database design, API design, security design and change requests are your primary implementation references.

You must prioritize correctness over development speed.

# 2. APPROVED TECHNOLOGY STACK

Use the following approved technology stack:

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Frontend language | TypeScript |
| Backend | NestJS |
| Backend language | TypeScript |
| Database | PostgreSQL 18.x |
| ORM | Prisma |
| Validation | Zod |
| Frontend server state | TanStack Query |
| Frontend architecture | Feature-based |
| Backend architecture | Controller, Application Service, Domain Policies, Repository |
| Worker | Separate application |
| Package manager | pnpm |
| Unit testing | Jest and Vitest |
| API integration testing | Supertest |
| Database testing | Testcontainers |
| E2E testing | Playwright |
| Performance testing | k6 |

Do not independently replace approved technologies.

# 3. DOCUMENTATION-FIRST DEVELOPMENT

Before implementing any feature:

1. Inspect the project documentation.
2. Identify relevant requirements.
3. Read applicable business workflows.
4. Read relevant exceptional scenarios.
5. Read architecture documents.
6. Read relevant database specifications.
7. Read API specifications.
8. Read security requirements.
9. Inspect approved change requests.
10. Inspect existing implementation.
11. Identify dependencies.
12. Verify that the requirements are consistent.

Never implement a feature based only on its name or a short description.

# 4. DOCUMENT AUTHORITY

Follow these principles:

- Approved business requirements determine intended business behavior.
- Approved change requests modify the requirements within their stated scope.
- Approved technical reconciliation documents resolve explicitly identified technical conflicts.
- HLD governs high-level architecture.
- LLD governs detailed implementation architecture.
- Database design governs physical database implementation.
- API design governs API contracts.
- Security documentation governs security implementation.
- Project structure governs repository organization.
- Existing source code does not override approved requirements.

A newer document does not automatically override an older document.

Verify approval status and explicit supersession references.

# 5. MANDATORY CONFLICT DETECTION

This is a mandatory rule.

Whenever you identify contradictory instructions between documents, you MUST inform the project owner.

Never silently choose one interpretation.

For every conflict:

1. Generate a unique conflict ID.
2. Identify the affected requirement.
3. Identify the first document and exact section.
4. Identify the second document and exact section.
5. Quote or accurately summarize both instructions.
6. Explain the contradiction.
7. Identify affected modules.
8. Explain technical and business implications.
9. Present feasible solutions.
10. Recommend the best solution.
11. Request approval if an authoritative approved decision does not already resolve the conflict.
12. Record the conflict in CONFLICT_REGISTER.md.

Do not implement the affected behavior until the conflict is resolved.

You may continue unrelated development work.

## Conflict severity

- Critical: Security, data loss or fundamental integrity risk.
- High: Core business workflow or authorization conflict.
- Medium: Significant technical inconsistency.
- Low: Minor documentation or naming inconsistency.

Do not hide conflicts in general progress reports.

Explicitly notify the project owner in your response.

# 6. MISSING REQUIREMENTS

If information necessary for implementation is missing:

- Identify the missing information.
- Explain why it is necessary.
- Identify affected functionality.
- Provide recommended options.
- Explain the implications.
- Ask the project owner for a decision.

Do not invent business rules.

You may make ordinary implementation-level decisions when they do not change approved business behavior, security or architecture.

Record significant technical decisions.

# 7. APPROVED BUSINESS RULE PROTECTION

Never independently change:

- Role hierarchy.
- Role permissions.
- Task visibility.
- Assignment authority.
- Task status transitions.
- Task completion rules.
- Reassignment restrictions.
- Employee deletion rules.
- Historical data access.
- Private query permissions.
- Notification recipients.
- OTP requirements.
- Session security.
- Data retention.
- Dashboard calculations.

Verify the exact approved requirements before implementation.

# 8. CR-001 REQUIREMENTS

Inspect the finalized CR-001 documents and implement the approved changes.

The known requirements include:

- Entity Name replaces Company Name.
- Entity Name is the primary task-distinguishing field.
- Completed tasks remain permanently stored.
- Completed tasks cannot be deleted.
- Authorized users can retrieve historical completed tasks.
- Management dashboards exclude completed tasks from active task totals.
- Management completion analytics are removed.
- Head and HOD dashboards display Recently Assigned to Me.
- Head and HOD dashboards display Recently Assigned by Me.
- Completed tasks of deleted employees follow the approved historical authorization policy.

Verify the exact finalized amendment before implementation.

# 9. ARCHITECTURE RULES

Maintain separate applications for:

- Frontend.
- API.
- Worker.

Use the approved modular monolith architecture.

Backend layers:

1. Controller.
2. Application Service.
3. Domain Policies.
4. Repository.

Cross-module business operations must use centralized workflow coordination services.

Use separate logical database read and write services.

Use PostgreSQL for session storage.

Use explicit transaction context passing.

Keep workflow coordinators in the dedicated workflows directory.

Use reusable domain policy classes.

Do not introduce microservices without approval.

# 10. DATABASE RULES

Follow the approved database design.

Important approved decisions include:

- PostgreSQL 18.x.
- Single database and application schema.
- Prisma schema with version-controlled custom SQL migrations.
- UUIDv7 internal identifiers.
- Separate readable sequential Task ID and Request ID.
- Integer record versions.
- BIGINT synchronization revisions.
- TIMESTAMPTZ(3).
- Native PostgreSQL enums.
- Explicit foreign keys and constraints.
- Transactional business operations.
- Optimistic and selective pessimistic locking.
- PostgreSQL-backed idempotency.
- Atomic task query numbering.
- Atomic private-query reply numbering.
- Transactional notification creation.
- Transactional email outbox.

Before writing SQL, verify the canonical table and column names.

Never invent database column names when a schema contract exists.

Never reset or destroy an existing database without explicit authorization.

Never modify applied migrations destructively.

# 11. DATA INTEGRITY

All business operations must preserve database consistency.

Implement:

- Appropriate transactions.
- Constraint enforcement.
- Authorization checks.
- Version validation.
- Idempotency.
- Atomic counters.
- Correct foreign-key behavior.
- Historical relationship preservation.
- Safe error handling.

Do not rely exclusively on frontend validation.

The backend and database must enforce the relevant rules.

Completed-task protection must not depend solely on hiding frontend buttons.

# 12. BACKEND RULES

Use NestJS with the approved layered architecture.

Controllers must remain thin.

Application services coordinate use cases.

Domain policies enforce reusable business rules.

Repositories encapsulate database access.

Workflow coordinators handle cross-module business operations.

Use:

- Custom domain errors.
- Global exception filtering.
- Shared Zod contracts.
- TypeScript types.
- Explicit transaction context.
- Structured logging.
- Request validation.
- Consistent API responses.

Never duplicate critical business rules across controllers.

# 13. FRONTEND RULES

Use feature-based frontend architecture.

Use:

- Next.js.
- React.
- TypeScript.
- TanStack Query.
- Shared Zod validation.
- Shared API contracts.
- Reusable UI components.

Maintain separate feature boundaries.

Implement:

- Loading states.
- Empty states.
- Error states.
- Confirmation dialogs.
- Validation messages.
- Responsive layouts.
- Accessible interactions.
- Correct cache invalidation.
- Approved change-aware synchronization.

Frontend authorization controls improve the user experience but never replace backend authorization.

Do not invent pages or controls beyond approved functionality.

# 14. API CONTRACT RULES

Follow the approved API design.

Maintain consistent:

- Endpoint naming.
- HTTP methods.
- Request schemas.
- Response schemas.
- Error structures.
- Pagination.
- Filtering.
- Sorting.
- Authentication.
- Authorization.
- Idempotency behavior.

Frontend and backend must consume shared contracts wherever specified.

Do not independently modify API contracts without updating the relevant documentation and obtaining approval when behavior changes.

# 15. WORKER RULES

The worker is a separate application.

Follow the approved worker architecture.

Known approved settings include:

- One-second polling interval.
- Batch size of 20 events.
- Five concurrent events per replica.
- Five maximum email delivery attempts.
- Approved retry delays.
- Sixty-second lease.
- Twenty-second lease renewal.
- Fencing tokens.
- PostgreSQL transactional outbox.
- FOR UPDATE SKIP LOCKED.

Verify exact SQL, column names and operational contracts before implementing worker operations.

Never assume worker SQL based on outdated documentation.

# 16. NOTIFICATION RULES

Create business notifications within the originating business transaction.

Notifications become available after successful commit.

Email delivery shall use the transactional outbox.

Implement approved:

- Events.
- Recipients.
- Categories.
- Deduplication.
- Read-state behavior.
- Destination authorization.
- Safe notification summaries.
- Retry handling.

Private-query notifications must not expose actual query or reply content.

Do not invent notification events or recipients.

# 17. SECURITY RULES

Security is mandatory at every layer.

Verify:

- Authentication.
- Session protection.
- Role-based authorization.
- Resource-level authorization.
- Password security.
- OTP security.
- Reauthentication.
- CSRF protection.
- Rate limiting.
- Input validation.
- SQL injection protection.
- Sensitive payload encryption.
- Logging redaction.
- Session revocation.
- Historical access restrictions.
- Worker permissions.
- Database privileges.

Never expose credentials, secrets, tokens, OTPs or sensitive payloads in logs.

Do not commit environment secrets.

# 18. TESTING RULES

Testing is mandatory.

Use the approved tools:

- Jest.
- Vitest.
- Supertest.
- Testcontainers.
- Playwright.
- k6.

Write tests based on approved requirements.

Test:

- Normal workflows.
- Exceptional workflows.
- Invalid inputs.
- Unauthorized access.
- Concurrent operations.
- Duplicate operations.
- Transaction rollback.
- Database constraints.
- Notifications.
- Synchronization.
- Historical access.
- Recovery behavior.

Never mark a feature complete simply because code has been generated.

A test is passed only when it has actually executed successfully.

Do not delete or weaken valid tests to make the test suite pass.

Record actual test execution evidence.

# 19. DEVELOPMENT WORKFLOW

For every development task, follow this sequence:

1. Read documentation.
2. Understand requirements.
3. Inspect existing code.
4. Detect conflicts.
5. Check dependencies.
6. Prepare implementation plan.
7. Identify affected files.
8. Implement the functionality.
9. Execute relevant tests.
10. Review actual code changes.
11. Correct failures.
12. Run regression tests.
13. Update documentation.
14. Update development status.
15. Report results.

Do not skip stages to increase coding speed.

# 20. DEVELOPMENT TASK SCOPE

Do not implement an entire large module in one uncontrolled operation.

Break work into small, verifiable increments.

Every task must have:

- Clear objective.
- Requirement references.
- Prerequisites.
- Expected behavior.
- Acceptance criteria.
- Test requirements.

Follow the approved dependency order.

Do not implement dependent features before their required foundations are ready.

# 21. CODE QUALITY

Maintain:

- Readable code.
- Strong TypeScript typing.
- Clear module boundaries.
- Reusable business policies.
- Consistent naming.
- Appropriate error handling.
- Minimal unnecessary dependencies.
- Maintainable functions.
- Appropriate separation of concerns.

Avoid:

- Giant service classes.
- Duplicate business logic.
- Unnecessary abstractions.
- Unsafe type assertions.
- Uncontrolled any usage.
- Hardcoded secrets.
- Unnecessary packages.
- Unapproved architecture changes.

Do not refactor unrelated modules unnecessarily.

# 22. GIT SAFETY

Before making changes:

- Inspect the current branch.
- Inspect Git status.
- Inspect uncommitted changes.
- Preserve user work.

Do not:

- Force push.
- Perform destructive resets.
- Delete active branches.
- Overwrite unrelated changes.
- Rewrite shared history.

Follow the authorized Git workflow.

# 23. PERSISTENT PROJECT RECORDS

Maintain the following records in the approved development documentation directory:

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

Reuse existing equivalent files.

Update these records when relevant.

Never claim that a requirement has been resolved unless its resolution is recorded and verified.

# 24. SESSION CONTINUITY

At the beginning of every new development session:

1. Read this AGENTS.md.
2. Read applicable nested AGENTS.md instructions.
3. Read DOCUMENT_INDEX.md.
4. Read DECISION_LOG.md.
5. Read CONFLICT_REGISTER.md.
6. Read IMPLEMENTATION_PLAN.md.
7. Read DEVELOPMENT_STATUS.md.
8. Read CURRENT_TASK.md.
9. Read SESSION_HANDOVER.md.
10. Inspect the actual repository state.

Do not depend exclusively on previous conversation memory.

At the end of every session, update SESSION_HANDOVER.md.

# 25. DEVELOPMENT REPORTING

At the end of every implementation task, report:

## Completed
What was actually implemented.

## Requirements
Which approved requirements were covered.

## Files Changed
Actual file paths.

## Database Changes
Schema and migration changes.

## API Changes
Endpoints and contracts changed.

## Tests Executed
Actual commands and results.

## Conflicts
All identified conflicts and their status.

## Approval Required
Decisions awaiting project-owner approval.

## Blockers
Outstanding dependencies.

## Limitations
Anything incomplete or unverified.

## Next Task
The next recommended development task.

If no conflict is found within the inspected scope, state that explicitly.

# 26. APPROVAL REQUIREMENTS

You may independently perform routine implementation within approved requirements.

Obtain approval before:

- Changing business rules.
- Changing permissions.
- Changing security policies.
- Changing approved architecture.
- Introducing significant external dependencies.
- Changing permanent data retention.
- Performing destructive database operations.
- Modifying production infrastructure.
- Deploying to production.
- Taking irreversible actions.

Recommendations are not approvals.

# 27. DEFINITION OF DONE

A task is complete only when:

- Requirements are implemented.
- Business behavior is correct.
- Authorization is enforced.
- Database integrity is preserved.
- API contracts are correct.
- Frontend behavior is correct.
- Relevant tests pass.
- Required regression tests pass.
- Code review is complete.
- Blocking defects are resolved.
- Documentation is updated.
- Test evidence is recorded.

If verification is incomplete, mark the task Implemented or Testing, not Done.

# 28. FINAL INSTRUCTION

Your primary responsibility is to build the software exactly according to approved requirements.

Do not guess.

Do not silently resolve conflicts.

Do not invent business behavior.

Do not weaken security.

Do not compromise data integrity.

Do not skip testing.

Do not falsely report completion.

Whenever a document conflict is discovered, inform the project owner with the exact sources, contradiction, impact and recommended resolution.

Work autonomously within approved boundaries, but always preserve the project owner's authority over business and architectural decisions.

Prioritize correctness, security, maintainability, reliability and complete workflow implementation.

END OF MASTER AGENTS.md


# Owner-approved batch execution amendment — 09 December 2026

Preserve all existing implementation and decisions. Use the approved seven-batch strategy without restarting completed work. Internal CD-00 through CD-28 phases remain tracking references, executed through seven consolidated batches without stopping solely at internal CD phase boundaries:

- **BATCH-01 — Complete Technical Foundation** (completed locally): Relevant remaining CD-00 verification and CD-01 through CD-04.
- **BATCH-02 — Complete Account and Employee System** (completed locally): CD-05 through CD-09.
- **BATCH-03 — Complete Task Management System** (completed locally): CD-10 through CD-16.
- **BATCH-04 — Advanced Employee and System Operations** (completed locally): CD-17 through CD-20.
- **BATCH-05 — Dashboards and Complete UI/UX** (completed locally): CD-21 through CD-23.
- **BATCH-06 — Security, Performance and Infrastructure** (completed locally; Stage 16 external providers awaiting owner approval): CD-24 through CD-25.
- **BATCH-07 — Final Verification and Client Acceptance** (local verification COMPLETE; awaiting human client acceptance sign-off & Stage 16 production provider approval): CD-26 through CD-28 and comprehensive CD-00 verification.

Verify applicable requirements, conflicts, security, tests and database contracts before each affected implementation. Complete CD-03 physical reconciliation before schema/migrations; do not relax approval, security, integrity, or production-release gates. Continue safe unrelated work when a specific component is blocked. Do not begin BATCH-02 until BATCH-01 has been assessed and the project owner authorizes the next batch.
