# Project structure and codebase architecture

Reconciled working revision · 08 December 2026. Original RTF is preserved. Source tables and directory trees retain their extracted reading order. This document specifies development work; it does not report implementation or test execution.

STAGE 17 — PROJECT STRUCTURE AND CODEBASE ARCHITECTURE
## 1. Document Information
Parameter
Details
Document ID
PRJ-STR-001
Version
1.1
Stage
17
Document Type
Technical Architecture Specification
Architecture
Modular Monolith
Repository Strategy
Monorepo
Frontend
Next.js, React, TypeScript
Backend
NestJS, TypeScript
Database
PostgreSQL
ORM
Prisma
Package Manager
pnpm
Requirement Amendment
CR-001 v2.0
Technical References
TECH-REC-001 v1.1 with companion contracts, TECH-REC-002 v1.1
Infrastructure
Stage 16 — Postponed
Status
Proposed Development Baseline

# PART A — PROJECT ARCHITECTURE
## 2. Purpose
This document defines the complete project structure, codebase organization, module boundaries, dependency rules, development conventions and technical responsibilities required for implementing the software.
The architecture shall support:
Maintainable frontend and backend development.
Clear separation of business modules.
Role-based access control.
Secure authentication.
Transactional business operations.
Permanent completed-task history.
Historical employee information.
Background email processing.
Revision-based synchronization.
Automated testing.
Independent application deployment.
Future scalability.
Long-term maintenance.
## 3. Architecture Strategy
The software shall follow a modular monolith architecture organized within a single monorepo.
The monorepo shall contain three independently executable applications:
Application
Responsibility
Web
User interface and frontend interactions
API
Authentication, authorization and business operations
Worker
Background email processing and scheduled maintenance
Shared packages shall contain reusable technical components.
Business modules shall remain logically separated while operating within the same backend application.
Microservices shall not be introduced during initial development.
## 4. Architectural Principles
The following principles shall govern development:
Separation of concerns.
Single responsibility.
Explicit module boundaries.
Centralized authorization.
Transactional data integrity.
Type-safe contracts.
Reusable components.
Secure-by-default configuration.
Minimal unnecessary abstractions.
Independent testing.
Controlled dependency direction.
Configuration-driven environments.
Provider-independent deployment architecture.
## 5. Application Responsibilities
5.1 Web Application
Responsible for:
Rendering pages.
Displaying task information.
User interaction.
Form validation.
API communication.
Client-side state management.
Dashboard presentation.
Navigation.
Synchronization.
Error presentation.
The frontend shall not directly access PostgreSQL.
5.2 API Application
Responsible for:
Authentication.
Session management.
Authorization.
Business validation.
Task lifecycle operations.
Employee management.
Registration approval.
Completed-task protection.
Historical authorization.
Database transactions.
Notifications.
Dashboard calculations.
API response generation.
5.3 Worker Application
Responsible for:
Email outbox processing.
Email delivery attempts.
Retry scheduling.
Worker lease management.
Eligible cleanup operations.
Only maintenance jobs allowed by its restricted identity; recovery reconciliation uses the separately scoped coordinator, not email-worker journal credentials.
Background processing metrics.
The worker shall not independently implement user-facing business workflows.

# PART B — COMPLETE ROOT PROJECT STRUCTURE
## 6. Root Directory Structure
software/
│
├── apps/
│   ├── web/
│   ├── api/
│   └── worker/
│
├── packages/
│   ├── database/
│   ├── contracts/
│   ├── config/
│   └── utils/
│
├── tests/
│   ├── integration/
│   ├── e2e/
│   ├── database/
│   ├── performance/
│   ├── security/
│   ├── recovery/
│   ├── acceptance/
│   ├── fixtures/
│   └── helpers/
│
├── docs/
│   ├── requirements/
│   ├── research/
│   ├── functional-design/
│   ├── workflows/
│   ├── ui-ux/
│   ├── architecture/
│   ├── database/
│   ├── api/
│   ├── security/
│   ├── infrastructure/
│   ├── change-requests/
│   ├── reconciliation/
│   ├── development/
│   ├── testing/
│   ├── deployment/
│   ├── maintenance/
│   └── decisions/
│
├── scripts/
│   ├── development/
│   ├── database/
│   ├── validation/
│   ├── testing/
│   └── deployment/
│
├── .github/
│   ├── workflows/
│   ├── ISSUE_TEMPLATE/
│   ├── pull_request_template.md
│   └── CODEOWNERS
│
├── .husky/
│
├── .editorconfig
├── .gitignore
├── .dockerignore
├── .env.example
├── .npmrc
├── .node-version
├── eslint.config.mjs
├── prettier.config.mjs
├── tsconfig.base.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── package.json
├── compose.yaml
├── README.md
├── CONTRIBUTING.md
├── SECURITY.md
└── CHANGELOG.md
## 7. Root Directory Responsibilities
Directory
Responsibility
apps
Independently executable applications
packages
Shared technical packages
tests
Cross-application and system-level testing
docs
Authoritative project documentation
scripts
Development and operational automation
.github
CI/CD and repository governance
.husky
Optional local Git validation hooks
## 8. Monorepo Configuration
pnpm workspaces shall manage all applications and packages.
Workspace configuration:
packages:
  - "apps/*"
  - "packages/*"
Internal packages shall use workspace dependencies.
Example package names:
@software/web
@software/api
@software/worker
@software/database
@software/contracts
@software/config
@software/utils
A single pnpm-lock.yaml shall be maintained.
Individual applications shall not maintain separate dependency lock files.

# PART C — FRONTEND ARCHITECTURE
## 9. Frontend Technology
The frontend shall use:
Next.js App Router.
React.
TypeScript.
Tailwind CSS.
shadcn/ui component patterns.
Radix UI.
TanStack Query.
TanStack Table.
React Hook Form.
Zod.
Recharts.
Lucide React.
date-fns.
The frontend shall follow a feature-based architecture.
## 10. Complete Frontend Folder Structure
apps/web/
│
├── public/
│   ├── icons/
│   ├── images/
│   └── branding/
│
├── src/
│   │
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   ├── register/
│   │   │   │   └── page.tsx
│   │   │   ├── forgot-password/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   │
│   │   ├── (applicant)/
│   │   │   ├── registration-status/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   │
│   │   ├── (protected)/
│   │   │   ├── dashboard/
│   │   │   │   ├── page.tsx
│   │   │   │   └── loading.tsx
│   │   │   ├── generate-task/
│   │   │   │   └── page.tsx
│   │   │   ├── my-tasks/
│   │   │   │   └── page.tsx
│   │   │   ├── task-log/
│   │   │   │   ├── page.tsx
│   │   │   │   └── loading.tsx
│   │   │   ├── tasks/
│   │   │   │   └── [taskId]/
│   │   │   │       └── page.tsx
│   │   │   ├── request-log/
│   │   │   │   └── page.tsx
│   │   │   ├── employee-management/
│   │   │   │   └── page.tsx
│   │   │   ├── notifications/
│   │   │   │   └── page.tsx
│   │   │   ├── profile/
│   │   │   │   └── page.tsx
│   │   │   ├── layout.tsx
│   │   │   └── error.tsx
│   │   │
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── global-error.tsx
│   │   └── not-found.tsx
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── registration/
│   │   ├── password-recovery/
│   │   ├── dashboard/
│   │   ├── tasks/
│   │   ├── completions/
│   │   ├── private-queries/
│   │   ├── employees/
│   │   ├── workload/
│   │   ├── notifications/
│   │   ├── profile/
│   │   └── synchronization/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── navigation/
│   │   ├── forms/
│   │   ├── tables/
│   │   ├── feedback/
│   │   ├── dialogs/
│   │   ├── filters/
│   │   └── charts/
│   │
│   ├── providers/
│   │   ├── app-provider.tsx
│   │   ├── query-provider.tsx
│   │   ├── session-provider.tsx
│   │   └── synchronization-provider.tsx
│   │
│   ├── hooks/
│   │   ├── use-session.ts
│   │   ├── use-permissions.ts
│   │   ├── use-debounce.ts
│   │   ├── use-pagination.ts
│   │   └── use-document-visibility.ts
│   │
│   ├── lib/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── query/
│   │   ├── errors/
│   │   ├── dates/
│   │   └── formatting/
│   │
│   ├── config/
│   │   ├── env.ts
│   │   ├── navigation.ts
│   │   └── application.ts
│   │
│   ├── constants/
│   ├── types/
│   └── test/
│
├── next.config.ts
├── tsconfig.json
├── postcss.config.mjs
├── components.json
├── vitest.config.ts
├── package.json
├── .env.example
└── Dockerfile
## 11. Frontend Feature Organization Standard
Every major feature shall follow a consistent structure.
features/example/
├── api/
├── components/
├── hooks/
├── schemas/
├── types/
├── utils/
├── tests/
└── index.ts
Responsibilities:
Directory
Responsibility
api
Feature-specific API calls
components
Feature-specific interface components
hooks
Feature-specific React hooks
schemas
UI-specific validation
types
Feature-local types
utils
Feature-local pure functions
tests
Feature unit and component tests
index.ts
Explicit public exports
Directories shall be created only when required.
Empty architectural folders shall not be maintained unnecessarily.
## 12. Authentication Feature
features/auth/
├── api/
│   └── auth.api.ts
├── components/
│   ├── login-form.tsx
│   ├── google-login-button.tsx
│   ├── session-expired-dialog.tsx
│   ├── reauthentication-dialog.tsx
│   └── protected-content.tsx
├── hooks/
│   ├── use-login.ts
│   ├── use-logout.ts
│   ├── use-reauthenticate.ts
│   └── use-auth-session.ts
├── schemas/
│   └── login.schema.ts
├── tests/
└── index.ts
The authentication feature shall not store session tokens in browser local storage.
## 13. Registration Feature
features/registration/
├── api/
│   └── registration.api.ts
├── components/
│   ├── registration-form.tsx
│   ├── registration-otp-form.tsx
│   ├── google-registration-form.tsx
│   ├── registration-status.tsx
│   ├── reapplication-form.tsx
│   ├── registration-request-table.tsx
│   ├── registration-request-details.tsx
│   ├── approve-request-dialog.tsx
│   ├── reject-request-dialog.tsx
│   └── registration-history.tsx
├── hooks/
│   ├── use-registration.ts
│   ├── use-registration-otp.ts
│   ├── use-registration-requests.ts
│   └── use-registration-review.ts
├── schemas/
├── tests/
└── index.ts
Registration and registration-request review shall remain part of the same business feature.
## 14. Password Recovery Feature
features/password-recovery/
├── api/
│   └── password-recovery.api.ts
├── components/
│   ├── recovery-email-form.tsx
│   ├── recovery-otp-form.tsx
│   └── reset-password-form.tsx
├── hooks/
│   └── use-password-recovery.ts
├── schemas/
├── tests/
└── index.ts
The existing secure OTP workflow shall remain applicable.
## 15. Dashboard Feature
features/dashboard/
├── api/
│   └── dashboard.api.ts
│
├── components/
│   ├── layouts/
│   │   ├── admin-dashboard.tsx
│   │   ├── head-dashboard.tsx
│   │   ├── hod-dashboard.tsx
│   │   └── member-dashboard.tsx
│   │
│   ├── overview/
│   │   ├── active-task-summary.tsx
│   │   ├── assigned-task-card.tsx
│   │   ├── in-progress-task-card.tsx
│   │   ├── under-review-task-card.tsx
│   │   └── reopened-task-card.tsx
│   │
│   ├── charts/
│   │   ├── active-status-distribution.tsx
│   │   ├── active-priority-distribution.tsx
│   │   ├── task-generation-trend.tsx
│   │   ├── entity-distribution.tsx
│   │   └── member-completion-chart.tsx
│   │
│   ├── recent-tasks/
│   │   ├── recent-task-list.tsx
│   │   ├── recent-assigned-to-me.tsx
│   │   └── recent-assigned-by-me.tsx
│   │
│   ├── action-required/
│   ├── workload/
│   ├── task-age/
│   ├── my-work/
│   ├── private-queries/
│   ├── registration/
│   ├── employees/
│   └── recent-activities/
│
├── hooks/
│   ├── use-dashboard-overview.ts
│   ├── use-dashboard-distributions.ts
│   ├── use-dashboard-trends.ts
│   ├── use-dashboard-workload.ts
│   ├── use-dashboard-action-required.ts
│   ├── use-recent-assigned-to-me.ts
│   └── use-recent-assigned-by-me.ts
│
├── utils/
│   ├── dashboard-query-keys.ts
│   └── dashboard-formatters.ts
├── tests/
└── index.ts
15.1 CR-001 Dashboard Rules
Admin, Head and HOD dashboard components shall not display completed-task counts or completion analytics.
Management dashboard totals shall include only active tasks.
Head and HOD dashboards shall display:
Recently Assigned to Me.
Recently Assigned by Me.
Each recent-task section shall display a maximum of five records by default.
Member-specific completion components shall be accessible only through the Member dashboard.
Dashboard calculations shall be performed by the backend.
## 16. Task Feature
features/tasks/
├── api/
│   └── tasks.api.ts
│
├── components/
│   ├── generation/
│   │   ├── task-generation-form.tsx
│   │   ├── entity-name-field.tsx
│   │   ├── task-title-field.tsx
│   │   ├── employee-assignment-select.tsx
│   │   └── task-priority-select.tsx
│   │
│   ├── active/
│   │   ├── active-task-list.tsx
│   │   ├── active-task-table.tsx
│   │   └── active-task-filters.tsx
│   │
│   ├── completed/
│   │   ├── completed-task-list.tsx
│   │   ├── completed-task-table.tsx
│   │   ├── completed-task-filters.tsx
│   │   ├── completed-task-details.tsx
│   │   └── historical-employee-label.tsx
│   │
│   ├── my-tasks/
│   │   ├── my-task-list.tsx
│   │   └── my-task-filters.tsx
│   │
│   ├── task-log/
│   │   ├── task-log.tsx
│   │   ├── task-log-tabs.tsx
│   │   └── task-log-filters.tsx
│   │
│   ├── details/
│   │   ├── task-details.tsx
│   │   ├── task-identity-header.tsx
│   │   ├── task-information.tsx
│   │   ├── task-assignment-information.tsx
│   │   └── task-reassignment-history.tsx
│   │
│   ├── modification/
│   │   └── edit-task-dialog.tsx
│   │
│   ├── reassignment/
│   │   └── reassign-task-dialog.tsx
│   │
│   ├── recovery/
│   │   └── recover-task-dialog.tsx
│   │
│   ├── deletion/
│   │   └── delete-task-dialog.tsx
│   │
│   └── shared/
│       ├── task-card.tsx
│       ├── task-status-badge.tsx
│       ├── task-priority-badge.tsx
│       ├── task-search.tsx
│       └── task-actions.tsx
│
├── hooks/
│   ├── use-create-task.ts
│   ├── use-active-tasks.ts
│   ├── use-completed-tasks.ts
│   ├── use-my-tasks.ts
│   ├── use-task-details.ts
│   ├── use-task-assignment-candidates.ts
│   ├── use-open-task.ts
│   ├── use-update-task.ts
│   ├── use-reassign-task.ts
│   ├── use-recover-task.ts
│   └── use-delete-task.ts
│
├── schemas/
│   ├── task-generation.schema.ts
│   ├── task-modification.schema.ts
│   └── task-filter.schema.ts
│
├── utils/
│   ├── task-query-keys.ts
│   ├── task-display.ts
│   └── task-filter-utils.ts
│
├── tests/
└── index.ts
16.1 Universal Task Identity Component
The task-identity-header component shall provide a consistent task display hierarchy.
Entity Name: primary display.
Task Title: secondary display.
Task ID: authoritative readable identifier.
All task-related features shall reuse the approved task identity presentation rather than independently defining inconsistent layouts.
16.2 Completed Task Interface
Completed tasks shall be displayed through the Completed Tasks view within Task Log.
Completed-task components shall:
Support historical search.
Support historical employee filters.
Display completion dates.
Display historical names and roles.
Support pagination.
Present read-only information.
Exclude edit, reassignment, recovery and deletion actions.
Frontend restrictions shall supplement backend enforcement.
## 17. Completion Feature
features/completions/
├── api/
│   └── completions.api.ts
├── components/
│   ├── submit-completion-dialog.tsx
│   ├── completion-remarks-form.tsx
│   ├── completion-review-panel.tsx
│   ├── accept-completion-dialog.tsx
│   ├── reject-completion-dialog.tsx
│   ├── completion-history.tsx
│   ├── completion-submission-details.tsx
│   └── accepted-completion-summary.tsx
├── hooks/
│   ├── use-submit-completion.ts
│   ├── use-completion-history.ts
│   ├── use-accept-completion.ts
│   └── use-reject-completion.ts
├── schemas/
├── tests/
└── index.ts
## 18. Private Query Feature
features/private-queries/
├── api/
│   └── private-queries.api.ts
├── components/
│   ├── private-query-list.tsx
│   ├── private-query-details.tsx
│   ├── create-query-form.tsx
│   ├── query-reply-list.tsx
│   ├── query-reply-form.tsx
│   ├── resolve-query-dialog.tsx
│   ├── reopen-query-dialog.tsx
│   └── historical-query-indicator.tsx
├── hooks/
│   ├── use-private-queries.ts
│   ├── use-query-details.ts
│   ├── use-query-replies.ts
│   ├── use-create-query.ts
│   ├── use-reply-to-query.ts
│   ├── use-resolve-query.ts
│   └── use-reopen-query.ts
├── schemas/
├── tests/
└── index.ts
Private-query data shall not be included in general task response caches unless explicitly authorized through the relevant query contract.
## 19. Employee Management Feature
features/employees/
├── api/
│   └── employees.api.ts
├── components/
│   ├── employee-list.tsx
│   ├── employee-table.tsx
│   ├── employee-details.tsx
│   ├── employee-filters.tsx
│   ├── edit-employee-name-dialog.tsx
│   ├── initiate-email-change-dialog.tsx
│   ├── role-change/
│   │   ├── role-change-dialog.tsx
│   │   └── role-change-preview.tsx
│   └── deletion/
│       ├── employee-deletion-dialog.tsx
│       ├── employee-deletion-preview.tsx
│       ├── task-transfer-selection.tsx
│       ├── replacement-employee-select.tsx
│       └── deletion-confirmation.tsx
├── hooks/
│   ├── use-employees.ts
│   ├── use-employee-details.ts
│   ├── use-role-change-preview.ts
│   ├── use-change-role.ts
│   ├── use-employee-deletion-preview.ts
│   ├── use-deletion-candidates.ts
│   └── use-delete-employee.ts
├── schemas/
├── tests/
└── index.ts
Completed tasks shall not appear as transferable tasks during employee deletion.
## 20. Workload Feature
features/workload/
├── api/
│   └── workload.api.ts
├── components/
│   ├── workload-summary.tsx
│   ├── employee-workload-table.tsx
│   ├── employee-workload-details.tsx
│   └── workload-task-list.tsx
├── hooks/
│   ├── use-workload.ts
│   └── use-employee-workload.ts
├── tests/
└── index.ts
Management workload information shall exclude completed tasks.
## 21. Notification Feature
features/notifications/
├── api/
│   └── notifications.api.ts
├── components/
│   ├── notification-bell.tsx
│   ├── notification-dropdown.tsx
│   ├── notification-list.tsx
│   ├── notification-item.tsx
│   ├── notification-filters.tsx
│   ├── clear-notifications-dialog.tsx
│   └── notification-empty-state.tsx
├── hooks/
│   ├── use-notifications.ts
│   ├── use-notification-summary.ts
│   ├── use-recent-notifications.ts
│   ├── use-mark-notification-read.ts
│   ├── use-mark-all-read.ts
│   ├── use-delete-notification.ts
│   └── use-clear-notifications.ts
├── tests/
└── index.ts
Notification navigation shall resolve destinations through current backend authorization.
## 22. Profile Feature
features/profile/
├── api/
│   └── profile.api.ts
├── components/
│   ├── profile-information.tsx
│   ├── edit-name-form.tsx
│   ├── change-password-form.tsx
│   ├── email-change-form.tsx
│   ├── pending-email-change.tsx
│   ├── email-change-otp-form.tsx
│   └── profile-security-panel.tsx
├── hooks/
│   ├── use-profile.ts
│   ├── use-update-name.ts
│   ├── use-change-password.ts
│   ├── use-email-change.ts
│   └── use-verify-email-change.ts
├── schemas/
├── tests/
└── index.ts
## 23. Synchronization Feature
features/synchronization/
├── api/
│   └── synchronization.api.ts
├── hooks/
│   ├── use-synchronization.ts
│   └── use-revision-polling.ts
├── services/
│   ├── revision-coordinator.ts
│   ├── query-invalidation.ts
│   └── session-generation.ts
├── constants/
│   └── synchronization-domains.ts
├── tests/
└── index.ts
Synchronization shall use the existing approved revision-based polling mechanism.
Foreground revision polling: five seconds.
Foreground notification polling: three seconds.
Hidden or offline tabs: polling paused.
Focus and reconnection: controlled refresh.
Account changes: previous account caches cleared.
Stale responses: discarded.
No WebSocket infrastructure shall be introduced.

# PART D — FRONTEND ROUTING AND STATE MANAGEMENT
## 24. Route Registry
Route
Purpose
/login
Employee and applicant login
/register
Registration
/forgot-password
Password recovery
/registration-status
Restricted applicant status
/dashboard
Role-specific dashboard
/generate-task
Task generation
/my-tasks
Personally assigned tasks
/task-log
Active and completed task history
/tasks/[taskId]
Authorized task details
/request-log
Registration request management
/employee-management
Employee management
/notifications
Personal notifications
/profile
My Profile
Registration-status and task-detail routes shall be supporting routes rather than additional sidebar modules.
## 25. Role-Based Navigation
Navigation item
Admin
Head
HOD
Member
Dashboard
Yes
Yes
Yes
Yes
Generate Task
Yes
Yes
Yes
No
My Tasks
No
Yes
Yes
Yes
Task Log
Yes
Yes
Yes
Yes
Request Log
Yes
Yes
No
No
Employee Management
Yes
Yes
No
No
Notifications
Yes
Yes
Yes
Yes
My Profile
Yes
Yes
Yes
Yes
Navigation visibility shall be derived from the authenticated role and approved permission configuration.
The backend shall remain the authoritative permission enforcement layer.
## 26. State Management Strategy
State category
Management mechanism
API server state
TanStack Query
Form state
React Hook Form
Validation
Zod
Local UI state
React state
Session presentation
Session provider
Search and filters
URL parameters and local state
Table state
TanStack Table
Synchronization revisions
Synchronization coordinator
Redux or additional global state libraries shall not be introduced without demonstrated need.
## 27. API Client Structure
src/lib/api/
├── api-client.ts
├── api-request.ts
├── api-response.ts
├── api-error.ts
├── csrf-manager.ts
├── idempotency-key.ts
├── request-id.ts
└── request-cancellation.ts
The API client shall centrally handle:
API base path.
Cookie-based session requests.
CSRF protection.
Request identifiers.
Idempotency keys.
Response parsing.
Error mapping.
Request cancellation.
Session-expiration handling.
Mutation retries shall not occur blindly.
## 28. Query Key Organization
Query keys shall be:
Feature-specific.
Account-generation scoped.
Filter-aware.
Deterministic.
Centrally maintained within each feature.
Example logical keys:
tasks.active
tasks.completed
tasks.details
tasks.my
dashboard.overview
dashboard.distributions
dashboard.recent.assigned-to-me
dashboard.recent.assigned-by-me
employees.list
notifications.summary
Actual keys shall include relevant account scope and request parameters.
Sensitive server state shall not be persisted in browser storage.
## 29. Shared Frontend Components
components/
├── ui/
│   ├── button.tsx
│   ├── input.tsx
│   ├── select.tsx
│   ├── dialog.tsx
│   ├── badge.tsx
│   ├── dropdown-menu.tsx
│   ├── tooltip.tsx
│   └── skeleton.tsx
├── layout/
│   ├── app-shell.tsx
│   ├── sidebar.tsx
│   ├── header.tsx
│   ├── page-header.tsx
│   └── content-container.tsx
├── navigation/
│   ├── navigation-item.tsx
│   └── role-navigation.tsx
├── tables/
│   ├── data-table.tsx
│   ├── table-pagination.tsx
│   ├── table-toolbar.tsx
│   └── table-empty-state.tsx
├── feedback/
│   ├── loading-state.tsx
│   ├── error-state.tsx
│   ├── empty-state.tsx
│   └── success-feedback.tsx
├── dialogs/
│   └── confirmation-dialog.tsx
├── forms/
├── filters/
└── charts/
Generic UI components shall not contain role-specific business logic.

# PART E — BACKEND ARCHITECTURE
## 30. Backend Technology
The backend shall use:
NestJS.
TypeScript.
Node.js.
Prisma.
PostgreSQL.
Passport-based Google OAuth/OIDC integration.
Argon2id.
Node.js cryptographic utilities.
Helmet.
PostgreSQL-backed sessions.
PostgreSQL-backed rate limiting.
Pino structured logging.
## 31. Complete Backend Folder Structure
apps/api/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── accounts/
│   │   ├── registration/
│   │   ├── password-recovery/
│   │   ├── profile/
│   │   ├── employees/
│   │   ├── tasks/
│   │   ├── completions/
│   │   ├── private-queries/
│   │   ├── dashboard/
│   │   ├── workload/
│   │   ├── notifications/
│   │   ├── synchronization/
│   │   └── health/
│   │
│   ├── workflows/
│   │   ├── registration/
│   │   ├── account-security/
│   │   ├── employee-management/
│   │   ├── task-management/
│   │   └── completion-management/
│   │
│   ├── infrastructure/
│   │   ├── database/
│   │   ├── transactions/
│   │   ├── email-outbox/
│   │   ├── recovery-journal/
│   │   ├── cryptography/
│   │   ├── idempotency/
│   │   ├── rate-limiting/
│   │   └── logging/
│   │
│   ├── common/
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── filters/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   ├── middleware/
│   │   ├── errors/
│   │   ├── policies/
│   │   ├── types/
│   │   └── constants/
│   │
│   ├── config/
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   ├── auth.config.ts
│   │   ├── security.config.ts
│   │   └── env.schema.ts
│   │
│   └── test/
│
├── test/
├── nest-cli.json
├── tsconfig.json
├── tsconfig.build.json
├── jest.config.ts
├── package.json
├── .env.example
└── Dockerfile
## 32. Backend Module Organization Standard
Each business module shall follow the following structure where applicable:
modules/example/
├── example.module.ts
├── controllers/
├── services/
├── repositories/
├── policies/
├── dto/
├── mappers/
├── validators/
├── types/
└── tests/
## 33. Backend Layer Responsibilities
Layer
Responsibility
Controller
HTTP request and response handling
DTO
Transport-level request structure
Validator
Input and structural validation
Policy
Business authorization and eligibility
Service
Feature-level business operations
Workflow
Cross-module transactional coordination
Repository
Database access
Mapper
Database-to-contract transformation
Infrastructure
Technical services and external integrations
Controllers shall not contain direct Prisma queries.
Repositories shall not independently make role authorization decisions.
Business policies shall not directly perform HTTP operations.
## 34. Authentication Module
modules/auth/
├── auth.module.ts
├── controllers/
│   └── auth.controller.ts
├── services/
│   ├── authentication.service.ts
│   ├── session.service.ts
│   ├── password-auth.service.ts
│   ├── google-auth.service.ts
│   ├── reauthentication.service.ts
│   └── csrf.service.ts
├── repositories/
│   ├── session.repository.ts
│   ├── password-credential.repository.ts
│   └── google-identity.repository.ts
├── strategies/
│   └── google.strategy.ts
├── policies/
│   ├── authentication.policy.ts
│   └── session.policy.ts
├── dto/
├── mappers/
└── tests/
Responsibilities:
Password login.
Google login.
Session issuance.
Session validation.
Session revocation.
Reauthentication.
CSRF token management.
Authentication eligibility.
Restricted applicant sessions.
Application authentication shall use opaque server-side sessions rather than application-issued JWT access tokens.
## 35. Accounts Module
modules/accounts/
├── accounts.module.ts
├── services/
│   ├── account.service.ts
│   ├── account-identity.service.ts
│   └── account-security-state.service.ts
├── repositories/
│   ├── account.repository.ts
│   └── account-identity.repository.ts
├── policies/
│   ├── account-status.policy.ts
│   └── protected-account.policy.ts
├── mappers/
└── tests/
The Accounts module shall provide internal account operations.
It shall not introduce unauthorized public account-management endpoints.
## 36. Registration Module
modules/registration/
├── registration.module.ts
├── controllers/
│   ├── registration.controller.ts
│   └── registration-requests.controller.ts
├── services/
│   ├── registration.service.ts
│   ├── registration-verification.service.ts
│   ├── registration-request.service.ts
│   └── registration-history.service.ts
├── repositories/
│   └── registration-request.repository.ts
├── policies/
│   ├── registration.policy.ts
│   ├── registration-review.policy.ts
│   └── reapplication.policy.ts
├── dto/
├── mappers/
└── tests/
## 37. Password Recovery Module
modules/password-recovery/
├── password-recovery.module.ts
├── controllers/
│   └── password-recovery.controller.ts
├── services/
│   └── password-recovery.service.ts
├── policies/
│   └── password-recovery.policy.ts
├── dto/
└── tests/
Password recovery shall reuse the centralized OTP and credential-security mechanisms.
## 38. Profile Module
modules/profile/
├── profile.module.ts
├── controllers/
│   └── profile.controller.ts
├── services/
│   ├── profile.service.ts
│   ├── password-change.service.ts
│   └── email-change.service.ts
├── repositories/
│   └── email-change-request.repository.ts
├── policies/
│   ├── profile.policy.ts
│   └── email-change.policy.ts
├── dto/
├── mappers/
└── tests/
## 39. Employee Management Module
modules/employees/
├── employees.module.ts
├── controllers/
│   └── employees.controller.ts
├── services/
│   ├── employee.service.ts
│   ├── employee-role.service.ts
│   ├── employee-deletion.service.ts
│   ├── role-change-preview.service.ts
│   └── deletion-preview.service.ts
├── repositories/
│   ├── employee-read.repository.ts
│   └── employee-deletion-record.repository.ts
├── policies/
│   ├── employee-visibility.policy.ts
│   ├── employee-modification.policy.ts
│   ├── role-change.policy.ts
│   ├── employee-deletion.policy.ts
│   └── replacement-employee.policy.ts
├── dto/
├── mappers/
└── tests/
Employee deletion shall be coordinated through a dedicated cross-module workflow.
## 40. Task Module
modules/tasks/
├── tasks.module.ts
├── controllers/
│   └── tasks.controller.ts
│
├── services/
│   ├── task-generation.service.ts
│   ├── task-read.service.ts
│   ├── active-task.service.ts
│   ├── completed-task.service.ts
│   ├── task-modification.service.ts
│   ├── task-opening.service.ts
│   ├── task-reassignment.service.ts
│   ├── task-recovery.service.ts
│   ├── task-deletion.service.ts
│   └── assignment-candidate.service.ts
│
├── repositories/
│   ├── task.repository.ts
│   ├── active-task.repository.ts
│   ├── completed-task.repository.ts
│   ├── assignment-relationship.repository.ts
│   ├── task-reassignment-history.repository.ts
│   └── task-deletion-record.repository.ts
│
├── policies/
│   ├── task-visibility.policy.ts
│   ├── historical-task-visibility.policy.ts
│   ├── task-assignment.policy.ts
│   ├── task-modification.policy.ts
│   ├── task-state-transition.policy.ts
│   ├── task-reassignment.policy.ts
│   ├── task-recovery.policy.ts
│   ├── task-deletion.policy.ts
│   └── completed-task-protection.policy.ts
│
├── dto/
│   ├── create-task.dto.ts
│   ├── update-task.dto.ts
│   ├── task-list-query.dto.ts
│   ├── completed-task-query.dto.ts
│   ├── reassign-task.dto.ts
│   └── recover-task.dto.ts
│
├── mappers/
│   ├── task.mapper.ts
│   ├── active-task.mapper.ts
│   ├── completed-task.mapper.ts
│   └── assignment-history.mapper.ts
│
├── validators/
│   ├── entity-name.validator.ts
│   └── task-filter.validator.ts
│
├── types/
└── tests/
40.1 Active and Completed Task Separation
Active-task and completed-task repositories shall provide distinct query contracts.
They shall operate on the same underlying tasks table.
The completed-task repository shall enforce historical query requirements and receive authorized visibility scopes.
No separate completed-task storage table shall be created.
40.2 Historical Authorization
Historical-task-visibility.policy.ts shall implement the reconciled historical access policy.
It shall distinguish:
Current requesting employee role.
Permanent participant identities.
Historical role classification.
Historical task relationships.
Deleted employee references.
Exact authorization rules shall follow the finalized CR-001 historical policy.
40.3 Completed Task Protection
Completed-task-protection.policy.ts shall centrally reject prohibited completed-task mutations.
Database-level protection shall independently enforce completed-task integrity.
## 41. Completion Module
modules/completions/
├── completions.module.ts
├── controllers/
│   └── completions.controller.ts
├── services/
│   ├── completion-submission.service.ts
│   ├── completion-review.service.ts
│   ├── completion-history.service.ts
│   └── historical-snapshot.service.ts
├── repositories/
│   └── completion-submission.repository.ts
├── policies/
│   ├── completion-submission.policy.ts
│   ├── completion-review.policy.ts
│   └── completion-integrity.policy.ts
├── dto/
│   ├── submit-completion.dto.ts
│   ├── accept-completion.dto.ts
│   └── reject-completion.dto.ts
├── mappers/
│   └── completion.mapper.ts
└── tests/
Historical-snapshot.service.ts shall prepare approved employee snapshots for successful completion acceptance.
Snapshots shall be persisted within the same business transaction.
## 42. Private Query Module
modules/private-queries/
├── private-queries.module.ts
├── controllers/
│   └── private-queries.controller.ts
├── services/
│   ├── private-query.service.ts
│   ├── query-reply.service.ts
│   └── query-resolution.service.ts
├── repositories/
│   ├── task-query.repository.ts
│   └── query-reply.repository.ts
├── policies/
│   ├── private-query-visibility.policy.ts
│   ├── private-query-creation.policy.ts
│   ├── query-reply.policy.ts
│   └── query-resolution.policy.ts
├── dto/
├── mappers/
└── tests/
Query creation atomically increments tasks.query_counter. There is no task_queries.reply_counter. Reply creation follows canonical lock order, locks the parent query, revalidates eligibility and expected version, allocates COALESCE(MAX(reply_number),0)::bigint + 1 under that lock, validates integer bounds and inserts with required effects in one transaction. Preserve positive numbering and UNIQUE(query_id,reply_number); rollback must not leave a committed numbering gap.
Private-query authorization shall remain independent of general task authorization.
## 43. Dashboard Module
modules/dashboard/
├── dashboard.module.ts
├── controllers/
│   └── dashboard.controller.ts
├── services/
│   ├── dashboard-overview.service.ts
│   ├── dashboard-distribution.service.ts
│   ├── dashboard-trend.service.ts
│   ├── dashboard-action-required.service.ts
│   ├── dashboard-my-work.service.ts
│   ├── dashboard-task-age.service.ts
│   ├── dashboard-completion.service.ts
│   ├── dashboard-private-query.service.ts
│   ├── dashboard-registration.service.ts
│   ├── dashboard-employee.service.ts
│   ├── dashboard-recent-task.service.ts
│   ├── dashboard-recent-activity.service.ts
│   └── dashboard-entity.service.ts
├── repositories/
│   ├── dashboard-read.repository.ts
│   ├── dashboard-active-task.repository.ts
│   ├── dashboard-aggregation.repository.ts
│   └── dashboard-recent-task.repository.ts
├── policies/
│   ├── dashboard-visibility.policy.ts
│   └── dashboard-metric.policy.ts
├── dto/
├── mappers/
└── tests/
Management dashboard calculations shall exclude completed tasks before aggregation.
Historical completion analytics shall not be returned for Admin, Head or HOD.
## 44. Workload Module
modules/workload/
├── workload.module.ts
├── controllers/
│   └── workload.controller.ts
├── services/
│   └── workload.service.ts
├── repositories/
│   └── workload.repository.ts
├── policies/
│   └── workload-visibility.policy.ts
├── dto/
├── mappers/
└── tests/
## 45. Notification Module
modules/notifications/
├── notifications.module.ts
├── controllers/
│   └── notifications.controller.ts
├── services/
│   ├── notification.service.ts
│   ├── notification-event.service.ts
│   ├── notification-recipient.service.ts
│   └── notification-destination.service.ts
├── repositories/
│   ├── notification.repository.ts
│   ├── notification-effect.repository.ts
│   └── notification-event-receipt.repository.ts
├── policies/
│   ├── notification-visibility.policy.ts
│   └── notification-destination.policy.ts
├── templates/
│   └── notification-template.registry.ts
├── dto/
├── mappers/
└── tests/
## 46. Synchronization Module
modules/synchronization/
├── synchronization.module.ts
├── controllers/
│   └── synchronization.controller.ts
├── services/
│   ├── synchronization.service.ts
│   └── revision.service.ts
├── repositories/
│   └── synchronization-revision.repository.ts
├── dto/
└── tests/
Synchronization revisions shall be incremented atomically with successful business mutations.
## 47. Health Module
modules/health/
├── health.module.ts
├── controllers/
│   └── health.controller.ts
├── indicators/
│   ├── database-health.indicator.ts
│   └── application-health.indicator.ts
└── tests/
Liveness and readiness endpoints shall remain separate.
Health responses shall not expose credentials, connection strings or sensitive infrastructure information.

# PART F — BUSINESS WORKFLOW ARCHITECTURE
## 48. Workflow Coordination
Cross-module business operations shall be implemented through explicit workflow coordinators.
Workflows shall manage:
Transaction boundaries.
Lock ordering.
Authorization revalidation.
Multi-repository operations.
Historical snapshots.
Notification effects.
Email outbox effects.
Synchronization revisions.
Idempotency.
## 49. Workflow Directory
apps/api/src/workflows/
├── workflows.module.ts
│
├── registration/
│   ├── register-account.workflow.ts
│   ├── register-google-account.workflow.ts
│   ├── reapply-registration.workflow.ts
│   ├── approve-registration.workflow.ts
│   └── reject-registration.workflow.ts
│
├── account-security/
│   ├── change-password.workflow.ts
│   ├── reset-password.workflow.ts
│   ├── initiate-email-change.workflow.ts
│   ├── request-email-change-otp.workflow.ts
│   └── complete-email-change.workflow.ts
│
├── employee-management/
│   ├── change-employee-role.workflow.ts
│   ├── delete-employee.workflow.ts
│   └── transfer-assigner-responsibility.workflow.ts
│
├── task-management/
│   ├── generate-task.workflow.ts
│   ├── open-task.workflow.ts
│   ├── modify-task.workflow.ts
│   ├── reassign-task.workflow.ts
│   ├── recover-task.workflow.ts
│   └── delete-task.workflow.ts
│
└── completion-management/
    ├── submit-completion.workflow.ts
    ├── accept-completion.workflow.ts
    └── reject-completion.workflow.ts
## 50. Workflow Dependency Rules
Workflow coordinators may depend on:
Exported business services.
Approved repositories.
Business policies.
Transaction coordinator.
Notification event service.
Email outbox service.
Synchronization revision service.
Business modules shall not create circular dependencies with workflow coordinators.
NestJS module composition shall separate internal business providers from HTTP entry-point wiring where necessary.
forwardRef shall not be used as the default solution for architectural dependency cycles.
## 51. Completion Acceptance Workflow Responsibilities
accept-completion.workflow.ts shall coordinate:
Authentication context validation.
Current authorization.
Applicable account and task locking.
Expected version validation.
Pending submission validation.
Historical snapshot preparation.
Completion acceptance.
Task status transition.
Historical relationship preservation.
Notification effects.
Synchronization revisions.
Atomic transaction commit.
The workflow shall not directly calculate frontend dashboard totals.
Dashboard totals shall be derived from the committed task state.
## 52. Employee Deletion Workflow Responsibilities
delete-employee.workflow.ts shall coordinate:
Protected account validation.
Current actor authorization.
Employee deletion preview revalidation.
Active task transfer.
Active task unassignment.
Assigner responsibility transfer.
Completed-task preservation.
Historical identification preservation.
Session revocation.
Live account deletion.
Deletion accountability.
Notification effects.
Synchronization revisions.
Approved independent recovery protocol.
Completed tasks shall never be transferred to replacement employees.
Independent deletion durability shall remain dependent on the finalized Stage 16 architecture.

# PART G — BACKEND INFRASTRUCTURE
## 53. Transaction Infrastructure
infrastructure/transactions/
├── transaction.module.ts
├── transaction-coordinator.ts
├── transaction-context.ts
├── transaction-options.ts
├── transaction-retry.service.ts
├── lock-order.service.ts
└── database-error-classifier.ts
All transactional repositories shall receive an explicit transaction context.
A transactional workflow shall not silently fall back to a global Prisma client.
Transaction rules:
READ COMMITTED as the default isolation level.
REPEATABLE READ for approved consistent multi-query reads.
Selective SERIALIZABLE where justified.
Deterministic lock ordering.
Five-second standard transaction timeout.
Thirty-second complex transaction timeout.
Maximum three total attempts for eligible transaction failures.
Controlled backoff and jitter for eligible transaction retries.
No external network operations inside database transactions.
Ambiguous commit outcomes shall not trigger blind mutation retries.
## 54. Idempotency Infrastructure
infrastructure/idempotency/
├── idempotency.module.ts
├── idempotency.service.ts
├── idempotency.repository.ts
├── request-fingerprint.service.ts
├── idempotency-context.ts
└── idempotency-result.mapper.ts
Idempotency shall use the existing PostgreSQL-backed design.
The standard retention window shall remain 24 hours.
Replay responses shall be subject to current authorization.
## 55. Cryptography Infrastructure
infrastructure/cryptography/
├── cryptography.module.ts
├── password-hashing.service.ts
├── password-screening.service.ts
├── secure-token.service.ts
├── token-digest.service.ts
├── hmac.service.ts
├── encryption.service.ts
├── key-provider.ts
└── key-version.service.ts
Cryptographic implementation shall follow the approved security architecture.
No custom cryptographic algorithms shall be introduced.
## 56. OTP Infrastructure
infrastructure/cryptography/otp/
├── otp.service.ts
├── otp.repository.ts
├── otp-policy.ts
├── otp-proof.service.ts
└── otp-attempt.service.ts
Email-change verification consumes OTP atomically with the email change. Registration/password recovery split verification consumes the OTP and issues the purpose-bound five-minute proof; final execution consumes that proof atomically with the business operation. Apply the exact proof fields, nullability, invalidation and replay contracts in TECH-REC-001 v1.1 SCHEMA_CONTRACT_AMENDMENTS.md.
Failed attempts shall remain independently committed according to the approved security design.
OTP validity is not extended. The consumed OTP cannot be reused; the separate proof expires five minutes after successful verification according to the corrected lifecycle.
## 57. Rate Limiting Infrastructure
infrastructure/rate-limiting/
├── rate-limiting.module.ts
├── rate-limit.service.ts
├── rate-limit.repository.ts
├── rate-limit-policy.registry.ts
└── rate-limit-key.service.ts
Rate limits shall be centralized and operation-specific.
PostgreSQL shall remain the initial shared rate-limit storage mechanism.
## 58. Email Outbox Infrastructure
infrastructure/email-outbox/
├── email-outbox.module.ts
├── email-outbox.service.ts
├── email-outbox.repository.ts
├── email-event.registry.ts
├── email-payload-builder.ts
└── protected-payload.service.ts
The API shall persist approved email events within business transactions.
The API shall not directly perform routine external email delivery.
## 59. Recovery Journal Infrastructure
infrastructure/recovery-journal/
├── recovery-journal.module.ts
├── recovery-journal.port.ts
├── recovery-journal-coordinator.ts
├── deletion-reconciliation.repository.ts
└── recovery-journal.types.ts
The recovery journal shall expose provider-independent interfaces.
Production adapters and durability guarantees shall be finalized during Stage 16.
A development-only adapter shall not be treated as satisfying production recovery requirements.

Define journal operation identity, state transitions, result reconciliation, fencing and fail-closed contracts before implementing affected business operations. The app_recovery_coordinator identity is separate from the mail worker. Provider selection and restoration verification remain Stage 16 work; local adapters are not production durability evidence.

# PART H — AUTHORIZATION AND ERROR HANDLING
## 60. Common Backend Structure
common/
├── decorators/
│   ├── current-account.decorator.ts
│   ├── required-roles.decorator.ts
│   ├── public-route.decorator.ts
│   └── session-scope.decorator.ts
├── guards/
│   ├── authentication.guard.ts
│   ├── session-scope.guard.ts
│   ├── role.guard.ts
│   ├── csrf.guard.ts
│   ├── reauthentication.guard.ts
│   └── rate-limit.guard.ts
├── filters/
│   └── global-exception.filter.ts
├── interceptors/
│   ├── response.interceptor.ts
│   └── request-logging.interceptor.ts
├── pipes/
│   └── schema-validation.pipe.ts
├── middleware/
│   ├── request-id.middleware.ts
│   └── security-headers.middleware.ts
├── errors/
│   ├── domain-error.ts
│   ├── authorization.error.ts
│   ├── validation.error.ts
│   ├── conflict.error.ts
│   └── error-code.registry.ts
├── policies/
│   └── authorization-context.ts
├── types/
└── constants/
## 61. Authorization Layers
Authorization shall be enforced through multiple layers.
Layer
Responsibility
Authentication guard
Validate authenticated session
Session scope guard
Restrict applicant and employee capabilities
Role guard
Enforce broad endpoint eligibility
Business policy
Enforce operation-specific permissions
Repository visibility scope
Restrict returned records
Transaction revalidation
Prevent stale authorization decisions
Database protection
Enforce applicable data integrity
Role checks alone shall not be considered sufficient for task-level authorization.
## 62. Error Handling
The backend shall use centralized domain errors and exception mapping.
Error responses shall follow the existing API response envelope.
Error handling shall distinguish:
Authentication failure.
Authorization failure.
Invisible resources.
Invalid input.
Business state conflict.
Optimistic concurrency conflict.
Rate-limit violation.
Temporary service unavailability.
Unexpected internal errors.
Completed-task mutation conflicts shall use the approved immutable-task error contract.
Internal database errors and stack traces shall not be exposed to users.

# PART I — BACKGROUND WORKER ARCHITECTURE
## 63. Worker Application Structure
apps/worker/
├── src/
│   ├── main.ts
│   ├── worker.module.ts
│   │
│   ├── jobs/
│   │   ├── email-delivery/
│   │   │   ├── email-delivery.module.ts
│   │   │   ├── email-outbox.processor.ts
│   │   │   ├── email-delivery.service.ts
│   │   │   ├── email-claim.repository.ts
│   │   │   ├── email-attempt.repository.ts
│   │   │   ├── email-lease.service.ts
│   │   │   ├── email-retry.service.ts
│   │   │   └── email-eligibility.service.ts
│   │   │
│   │   ├── cleanup/
│   │   │   ├── cleanup.module.ts
│   │   │   ├── session-cleanup.job.ts
│   │   │   ├── otp-cleanup.job.ts
│   │   │   ├── email-change-cleanup.job.ts
│   │   │   ├── idempotency-cleanup.job.ts
│   │   │   ├── rate-limit-cleanup.job.ts
│   │   │   └── email-outbox-cleanup.job.ts
│   │   │
│   │   └── reconciliation/
│   │       ├── reconciliation.module.ts
│   │       └── deletion-reconciliation.job.ts
│   │
│   ├── providers/
│   │   └── email/
│   │       ├── email-provider.interface.ts
│   │       ├── resend-email.provider.ts
│   │       └── development-email.provider.ts
│   │
│   ├── templates/
│   │   └── email/
│   │
│   ├── infrastructure/
│   │   ├── database/
│   │   ├── cryptography/
│   │   ├── logging/
│   │   └── scheduling/
│   │
│   ├── config/
│   └── test/
│
├── tsconfig.json
├── jest.config.ts
├── package.json
├── .env.example
└── Dockerfile
## 64. Email Processing Rules
The worker shall use the approved email delivery architecture.
Parameter
Value
Polling interval
One second
Claim batch
20
Processing concurrency
Five per replica
Lease duration
60 seconds
Lease renewal
20 seconds
Maximum attempts
Five
Retry delays
5, 15, 45, 120 seconds
External request timeout
Ten seconds
Email retry base delays receive independent uniform zero-to-20-percent jitter, persisted once in next_attempt_at per failed attempt. Polling does not redraw jitter. Maximum five reserved attempts. Database transaction retry jitter is a separate policy.
Worker claims shall use the approved PostgreSQL locking and lease-fencing mechanism.
Provider acceptance shall not be represented as guaranteed inbox delivery.
## 65. Worker Security
The worker shall operate using a restricted database role.
It shall not receive unrestricted access to:
Password credentials.
Active session tokens.
Private query content.
Employee-management operations.
Task mutation operations.
Historical completed-task business records.
Worker access shall be limited to approved functions, tables and cleanup operations.

The email worker has no recovery-journal write credentials or business-repair privileges. A separate recovery coordinator uses restricted reconciliation functions; repair is enabled only in isolated recovery administration. Do not broaden mail-worker grants merely because both components run background jobs.

## 66. Cleanup Restrictions
No cleanup job shall remove completed tasks or their required historical dependencies.
The worker shall clean only approved temporary and operational records according to their retention policies.
Completed-task retention shall remain indefinite.

# PART J — SHARED PACKAGES
## 67. Shared Package Structure
packages/
├── database/
├── contracts/
├── config/
└── utils/
Shared packages shall expose explicit public interfaces.
Applications shall not import private internal files from other applications.
## 68. Database Package
packages/database/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed/
│       ├── development.seed.ts
│       ├── test.seed.ts
│       └── system-accounts.seed.ts
│
├── sql/
│   ├── constraints/
│   ├── triggers/
│   ├── indexes/
│   ├── functions/
│   ├── permissions/
│   ├── verification/
│   └── recovery/
│
├── src/
│   ├── client.ts
│   ├── transaction.types.ts
│   ├── database.types.ts
│   ├── database-errors.ts
│   └── index.ts
│
├── prisma.config.ts
├── tsconfig.json
└── package.json
The database package shall contain:
Prisma schema.
Generated Prisma client configuration.
Version-controlled migrations.
Custom PostgreSQL SQL.
Database types.
Seed routines.
Schema verification scripts.
Business repositories shall remain inside their owning backend modules.
The database package shall not contain frontend dependencies.
## 69. Database SQL Organization
packages/database/sql/
├── constraints/
│   ├── task-integrity.sql
│   ├── completion-integrity.sql
│   └── historical-integrity.sql
├── triggers/
│   ├── immutable-records.sql
│   ├── permanent-identities.sql
│   ├── assignment-consistency.sql
│   ├── completion-consistency.sql
│   └── completed-task-protection.sql
├── indexes/
│   ├── active-task-indexes.sql
│   ├── completed-task-indexes.sql
│   ├── entity-search-indexes.sql
│   └── operational-indexes.sql
├── functions/
│   ├── worker-claim-functions.sql
│   ├── worker-finalization-functions.sql
│   └── cleanup-functions.sql
├── permissions/
│   ├── database-roles.sql
│   ├── api-grants.sql
│   ├── worker-grants.sql
│   └── default-privileges.sql
├── verification/
│   ├── schema-verification.sql
│   ├── integrity-verification.sql
│   ├── completed-task-verification.sql
│   └── permission-verification.sql
└── recovery/
    └── recovery-verification.sql
Version-controlled migrations shall remain the authoritative deployment history.
SQL source files shall support migration authoring, review and verification.
They shall not be independently executed in production as an uncontrolled second migration mechanism.
## 70. Database Table Registry
The existing 25-table architecture shall remain the baseline.
No.
Table
1
account_identities
2
accounts
3
password_credentials
4
google_identities
5
sessions
6
otp_challenges
7
email_change_requests
8
registration_requests
9
tasks
10
assignment_relationships
11
task_reassignment_history
12
completion_submissions
13
task_queries
14
query_replies
15
notifications
16
notification_effect_tasks
17
notification_event_receipts
18
email_outbox
19
email_delivery_attempts
20
synchronization_revisions
21
idempotency_records
22
rate_limit_counters
23
employee_deletion_records
24
task_deletion_records
25
deletion_reconciliation_records
CR-001 modifications shall be incorporated into the existing schema where possible.
No separate completed-task table or entity master table is currently proposed.
## 71. Database Migration Organization
Migration directories shall use descriptive names.
Examples of migration groups:
migrations/
├── <timestamp>_initial_account_schema/
├── <timestamp>_authentication_schema/
├── <timestamp>_registration_schema/
├── <timestamp>_task_schema/
├── <timestamp>_assignment_history/
├── <timestamp>_completion_schema/
├── <timestamp>_private_query_schema/
├── <timestamp>_notification_schema/
├── <timestamp>_email_outbox_schema/
├── <timestamp>_operational_schema/
├── <timestamp>_integrity_constraints/
├── <timestamp>_historical_task_protection/
└── <timestamp>_database_permissions/
These are illustrative migration groups, not an executed migration history.
If development starts from an empty database, the initial schema shall directly use entity_name.
If an existing database already uses company_name, a controlled rename migration shall be created.
Applied migrations shall remain immutable.
## 72. Contracts Package
packages/contracts/
├── src/
│   ├── common/
│   │   ├── api-response.schema.ts
│   │   ├── api-error.schema.ts
│   │   ├── pagination.schema.ts
│   │   ├── identifier.schema.ts
│   │   └── version.schema.ts
│   │
│   ├── enums/
│   │   ├── account-role.ts
│   │   ├── account-status.ts
│   │   ├── task-status.ts
│   │   ├── task-priority.ts
│   │   ├── completion-status.ts
│   │   └── synchronization-domain.ts
│   │
│   ├── auth/
│   ├── registration/
│   ├── password-recovery/
│   ├── profile/
│   ├── employees/
│   ├── tasks/
│   ├── completions/
│   ├── private-queries/
│   ├── dashboard/
│   ├── workload/
│   ├── notifications/
│   ├── synchronization/
│   └── index.ts
│
├── tsconfig.json
└── package.json
Each contract module shall contain applicable:
Request schemas.
Response schemas.
Shared TypeScript types.
Validation definitions.
Public enums.
The contracts package shall remain independent of NestJS, Next.js and Prisma.
## 73. Task Contracts
packages/contracts/src/tasks/
├── task.schema.ts
├── create-task.schema.ts
├── update-task.schema.ts
├── active-task.schema.ts
├── completed-task.schema.ts
├── task-list-query.schema.ts
├── historical-task-query.schema.ts
├── historical-employee.schema.ts
├── assignment-history.schema.ts
├── task-reassignment.schema.ts
├── task-recovery.schema.ts
└── index.ts
All public task contracts shall use entityName.
Database column names shall not be directly exposed through API contracts.
Prisma-generated model types shall not serve as public API response types.
## 74. Configuration Package
packages/config/
├── eslint/
├── typescript/
│   ├── base.json
│   ├── nextjs.json
│   └── node.json
├── prettier/
├── src/
│   ├── public-constants.ts
│   └── index.ts
└── package.json
The configuration package shall contain shared development configuration and non-sensitive constants.
Runtime secrets shall remain application-specific.
## 75. Utilities Package
packages/utils/
├── src/
│   ├── strings/
│   │   ├── normalize-entity-name.ts
│   │   └── normalize-whitespace.ts
│   ├── dates/
│   │   ├── date-only.ts
│   │   └── date-formatting.ts
│   ├── identifiers/
│   │   └── readable-id-format.ts
│   ├── pagination/
│   ├── validation/
│   └── index.ts
├── tests/
├── tsconfig.json
└── package.json
Shared utilities shall contain pure, environment-independent functions.
Authorization policies, database operations and server-only cryptography shall not be placed in the general utilities package.

# PART K — DEPENDENCY ARCHITECTURE
## 76. Application Dependency Rules
Consumer
Permitted shared dependencies
Web
Contracts, Config, Utils
API
Database, Contracts, Config, Utils
Worker
Database, Contracts, Config, Utils
Database
Approved configuration and database libraries
Contracts
Validation libraries and approved pure utilities
Config
No application dependencies
Utils
No application dependencies
The frontend shall never import the database package.
The worker shall never import private files from the API application.
Applications shall communicate through approved contracts and database-backed mechanisms.
## 77. Backend Business Dependency Rules
Module
Permitted functional dependencies
Auth
Accounts, security infrastructure
Registration
Accounts, authentication support, notification effects
Profile
Accounts, credential security, email-change support
Employees
Accounts, task policies, workflow coordinators
Tasks
Accounts, assignment policies, transaction infrastructure
Completions
Task policies, accounts, completion workflows
Private Queries
Task visibility and permanent identities
Dashboard
Authorized read services and repositories
Workload
Authorized task and employee read services
Notifications
Account identity and destination authorization
Synchronization
Accounts and revision repositories
Health
Infrastructure health indicators
This table defines logical dependencies rather than mandatory direct NestJS module imports.
Cross-module coordination shall be organized without circular imports.
## 78. Read and Write Separation
The software shall maintain logical separation between:
Read-oriented repositories.
Mutation-oriented repositories.
Business workflow coordinators.
A separate CQRS infrastructure or event-sourcing architecture shall not be introduced.
Dashboard and historical search repositories may use optimized parameterized SQL where Prisma queries are insufficient.
## 79. Public Module Interfaces
Each business module shall expose only necessary services and contracts.
Internal repositories shall not become unrestricted global dependencies.
Cross-module calls shall use explicit exported interfaces.

# PART L — ENVIRONMENT CONFIGURATION
## 80. Environment Strategy
The software shall support:
Local development.
Automated testing.
Staging.
Production.
Environment-specific configuration shall remain external to the application source code.
## 81. Frontend Environment Variables
Illustrative configuration:
NEXT_PUBLIC_APP_NAME=
NEXT_PUBLIC_API_BASE_PATH=/api/v1
APP_INTERNAL_API_ORIGIN=
Only explicitly approved public values shall use NEXT_PUBLIC_ prefixes.
Database credentials, encryption keys and provider secrets shall never be exposed through frontend environment variables.
## 82. API Environment Variables
Illustrative configuration categories:
NODE_ENV=
PORT=
APP_ORIGIN=
DATABASE_URL=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=

SESSION_COOKIE_NAME=
CSRF_SECRET=

OTP_HMAC_KEY=
OTP_HMAC_KEY_VERSION=

IDEMPOTENCY_HMAC_KEY=
OUTBOX_ENCRYPTION_KEY_REFERENCE=

LOG_LEVEL=
Exact key storage, secret-manager integration and production configuration shall be finalized during Stage 16.
## 83. Worker Environment Variables
Illustrative configuration categories:
NODE_ENV=
DATABASE_URL=

EMAIL_PROVIDER=
RESEND_API_KEY=
EMAIL_FROM_ADDRESS=

OUTBOX_DECRYPTION_KEY_REFERENCE=

WORKER_ID=
WORKER_POLL_INTERVAL_MS=
WORKER_BATCH_SIZE=
WORKER_CONCURRENCY=

LOG_LEVEL=
Production worker credentials shall be distinct from API credentials.
## 84. Environment Validation
Every application shall validate required environment variables during startup.
Invalid mandatory configuration shall cause controlled startup failure.
Secrets shall not be:
Committed to Git.
Printed in logs.
Included in frontend bundles.
Stored in test fixtures.
Shared through documentation.
.env.example files shall contain variable names and safe placeholder values only.

# PART M — LOGGING AND MONITORING
## 85. Logging Architecture
Structured logging shall use Pino.
Log records may include:
Request ID.
Operation name.
Application name.
Timestamp.
Log severity.
Safe actor reference.
Duration.
Response status.
Sanitized error classification.
Logs shall not contain:
Passwords.
Session tokens.
OTP values.
Encryption keys.
Private query messages.
Sensitive completion remarks.
Unredacted authentication payloads.
## 86. Monitoring Organization
infrastructure/logging/
├── logger.module.ts
├── logger.service.ts
├── log-redaction.ts
└── request-context.ts
Monitoring shall cover:
API latency.
Unexpected errors.
Database connections.
Worker queue age.
Email delivery failures.
Worker lease failures.
Database storage growth.
Historical search performance.
Recovery reconciliation failures.
The exact monitoring provider shall remain configurable.

# PART N — TESTING ARCHITECTURE
## 87. Testing Technology
Test category
Technology
Backend unit tests
Jest
Frontend unit tests
Vitest
Component tests
React Testing Library
API integration
Supertest
PostgreSQL integration
Testcontainers
Browser E2E
Playwright
Accessibility
axe
Performance
k6
Security verification
Automated tests and OWASP ZAP
## 88. System-Level Test Structure
tests/
├── integration/
│   ├── auth/
│   ├── registration/
│   ├── employees/
│   ├── tasks/
│   ├── completions/
│   ├── private-queries/
│   ├── notifications/
│   ├── synchronization/
│   └── worker/
│
├── database/
│   ├── schema/
│   ├── constraints/
│   ├── transactions/
│   ├── concurrency/
│   ├── indexes/
│   ├── migrations/
│   ├── permissions/
│   └── historical-retention/
│
├── e2e/
│   ├── authentication/
│   ├── admin/
│   ├── head/
│   ├── hod/
│   ├── member/
│   ├── task-lifecycle/
│   ├── employee-deletion/
│   └── completed-task-history/
│
├── performance/
│   ├── baseline/
│   ├── normal-load/
│   ├── peak-load/
│   ├── stress/
│   ├── endurance/
│   └── historical-search/
│
├── security/
│   ├── authentication/
│   ├── authorization/
│   ├── csrf/
│   ├── otp/
│   ├── injection/
│   ├── rate-limiting/
│   └── historical-access/
│
├── recovery/
│   ├── backup-restore/
│   ├── deletion-reconciliation/
│   ├── identifier-recovery/
│   ├── security-state-recovery/
│   └── completed-task-recovery/
│
├── acceptance/
│   ├── functional/
│   ├── database/
│   ├── api/
│   ├── security/
│   └── cr-001/
│
├── fixtures/
└── helpers/
## 89. Unit Test Organization
Feature-local unit tests shall remain close to the corresponding implementation.
Examples:
task-visibility.policy.spec.ts
completed-task-protection.policy.spec.ts
completion-review.service.spec.ts
task-generation-form.test.tsx
completed-task-table.test.tsx
System-level integration tests shall remain under the root tests directory.
## 90. CR-001 Test Organization
tests/acceptance/cr-001/
├── management-dashboard.spec.ts
├── entity-name.spec.ts
├── completed-task-history.spec.ts
├── completed-task-protection.spec.ts
├── historical-authorization.spec.ts
├── historical-snapshots.spec.ts
├── employee-deletion-history.spec.ts
├── recent-assignment-sections.spec.ts
├── historical-search.spec.ts
└── completed-task-recovery.spec.ts
All 90 planned; none represented as executed CR-001 scenarios shall be mapped to executable tests or controlled manual verification procedures.
Duplicate coverage shall not be reported as independent unique tests.
## 91. Test Data Organization
tests/fixtures/
├── accounts.fixture.ts
├── employees.fixture.ts
├── registrations.fixture.ts
├── tasks.fixture.ts
├── completions.fixture.ts
├── private-queries.fixture.ts
├── notifications.fixture.ts
└── historical-tasks.fixture.ts
Test data shall be synthetic.
Production credentials and actual client employee information shall not be used in development fixtures.
## 92. Test Quality Gates
The existing quality targets shall remain applicable:
All critical business tests must pass.
All authorization tests must pass.
No unresolved critical security vulnerabilities.
No unresolved critical or high-severity database integrity defects.
Minimum 80% core business logic coverage.
Successful migration verification.
Successful recovery verification before production readiness.
Successful client acceptance testing.
Documented test scenarios shall not be represented as executed tests.

# PART O — CODING STANDARDS
## 93. Naming Conventions
Component
Convention
Example
React component
PascalCase
CompletedTaskTable
React component file
kebab-case
completed-task-table.tsx
TypeScript class
PascalCase
TaskService
Function
camelCase
createTask
Variable
camelCase
entityName
Boolean
Descriptive camelCase
isCompleted
Constant
UPPER_SNAKE_CASE
MAX_TASK_TITLE_LENGTH
Database table
snake_case plural
completion_submissions
Database column
snake_case
entity_name
Prisma field
camelCase
entityName
API field
camelCase
entityName
API path
kebab-case
/private-queries
Environment variable
UPPER_SNAKE_CASE
DATABASE_URL
Test file
.spec.ts or .test.tsx
task.service.spec.ts
## 94. TypeScript Standards
The codebase shall use strict TypeScript configuration.
Requirements:
Explicit public interfaces.
Type-safe API contracts.
Controlled use of unknown.
No unrestricted use of any.
No unexplained TypeScript suppression.
Explicit null handling.
Exhaustive handling of business enums.
Safe numeric serialization.
Explicit transaction-context types.
PostgreSQL BIGINT synchronization revisions shall be serialized as decimal strings according to the approved API contract.
## 95. Frontend Coding Standards
Frontend components shall:
Remain focused on presentation and interaction.
Reuse shared components.
Avoid duplicate business rules.
Handle loading, empty and error states.
Support keyboard navigation.
Use accessible labels.
Avoid unsafe HTML rendering.
Preserve account-scoped query caches.
Avoid unauthorized optimistic business mutations.
## 96. Backend Coding Standards
Backend services shall:
Validate inputs.
Enforce authorization.
Use explicit transaction boundaries.
Avoid duplicated state-transition logic.
Use parameterized database queries.
Return contract-compliant responses.
Avoid exposing internal database models.
Preserve idempotency.
Maintain deterministic concurrency behavior.
## 97. Commenting Standards
Comments shall explain:
Non-obvious business rules.
Security-sensitive decisions.
Concurrency requirements.
Transaction boundaries.
Historical retention constraints.
Important implementation trade-offs.
Comments shall not merely repeat obvious code behavior.
## 98. Formatting and Linting
The repository shall use:
ESLint.
Prettier.
EditorConfig.
TypeScript type checking.
Formatting and linting shall be enforced consistently across all applications.

# PART P — VERSION CONTROL AND DEVELOPMENT AUTOMATION
## 99. Git Repository Strategy
A single Git repository shall contain the complete monorepo.
The proposed branching strategy shall use short-lived branches and protected main.
Branch naming:
feat/task-generation
feat/completed-task-history
feat/dashboard-recent-tasks
fix/task-authorization
fix/email-worker-lease
refactor/task-repository
test/completion-concurrency
docs/cr-001-reconciliation
chore/dependency-update
Long-lived environment branches shall not be introduced unless deployment requirements justify them.
## 100. Commit Convention
Conventional Commit format shall be used.
Examples:
feat(tasks): add entity name validation
feat(tasks): implement completed task history
fix(auth): enforce session revocation
fix(dashboard): exclude completed tasks from totals
test(completions): verify concurrent acceptance
docs(architecture): update project structure
## 101. Pull Request Requirements
Every pull request shall include:
Purpose of the change.
Related requirement or task reference.
Affected modules.
Database migration impact.
Security impact.
Test evidence.
Screenshots for relevant UI changes.
Known limitations.
Review checklist.
Protected branches shall require successful automated checks before merging.
## 102. GitHub Configuration
.github/
├── workflows/
│   ├── ci.yml
│   ├── database-validation.yml
│   ├── integration-tests.yml
│   ├── e2e-tests.yml
│   ├── security-checks.yml
│   ├── deploy-staging.yml
│   └── deploy-production.yml
├── ISSUE_TEMPLATE/
│   ├── bug-report.yml
│   └── feature-request.yml
├── pull_request_template.md
└── CODEOWNERS
Deployment workflow definitions shall remain placeholders until Stage 16 is finalized.
## 103. Continuous Integration Checks
The CI pipeline shall perform applicable:
Dependency installation using the frozen lock file.
Formatting verification.
Linting.
Type checking.
Shared package builds.
Application builds.
Unit testing.
Database migration validation.
Integration testing.
Browser testing.
Dependency security scanning.
Secret scanning.
Test report generation.
Production deployment shall not proceed when mandatory checks fail.
## 104. Dependency Management
Dependencies shall be:
Version-controlled through the lock file.
Reviewed before introduction.
Updated through controlled pull requests.
Scanned for known vulnerabilities.
Removed when no longer required.
Major version upgrades shall receive compatibility testing.
The exact Node.js, Next.js, NestJS, Prisma and supporting library versions shall be pinned during repository initialization.

# PART Q — DEVELOPMENT SCRIPTS
## 105. Root Package Scripts
The root package.json shall expose standardized commands.
Command
Responsibility
pnpm dev
Start local development applications
pnpm dev:web
Start frontend
pnpm dev:api
Start backend
pnpm dev:worker
Start worker
pnpm build
Build required packages and applications
pnpm lint
Run linting
pnpm format
Apply formatting
pnpm format:check
Verify formatting
pnpm typecheck
Run TypeScript checks
pnpm test
Run unit tests
pnpm test:integration
Run integration tests
pnpm test:e2e
Run browser tests
pnpm test:database
Run database tests
pnpm test:security
Run security tests
pnpm test:performance
Run performance tests
pnpm db:generate
Generate Prisma client
pnpm db:migrate:dev
Create or apply development migrations
pnpm db:migrate:deploy
Apply approved migrations
pnpm db:seed:dev
Seed synthetic development data
pnpm db:verify
Verify schema and integrity
These are required script interfaces. Their executable implementations shall be created during repository initialization.
## 106. Development Automation Scripts
scripts/
├── development/
│   ├── setup-local.ts
│   └── verify-environment.ts
├── database/
│   ├── verify-schema.ts
│   ├── verify-permissions.ts
│   └── verify-historical-integrity.ts
├── validation/
│   ├── validate-contracts.ts
│   └── validate-dependencies.ts
├── testing/
│   ├── prepare-test-database.ts
│   └── generate-test-report.ts
└── deployment/
    └── README.md
Deployment scripts shall be finalized after infrastructure decisions.
## 107. Local Development Environment
Docker Compose shall support a reproducible local environment.
Initial local services:
PostgreSQL.
API application where containerized development is required.
Worker application where containerized development is required.
Optional development email sink.
The frontend may run directly through the local Next.js development server.
Local Docker Compose shall not be treated as the final production infrastructure design.

# PART R — TECHNICAL DOCUMENTATION STRUCTURE
## 108. Documentation Directory
docs/
├── requirements/
│   ├── requirement-analysis.md
│   ├── functional-requirements.md
│   └── non-functional-requirements.md
│
├── research/
│   └── competitor-analysis.md
│
├── functional-design/
│   ├── roles-and-permissions.md
│   ├── screen-planning.md
│   └── exceptional-scenarios.md
│
├── workflows/
│   ├── authentication.md
│   ├── registration.md
│   ├── employee-management.md
│   ├── task-management.md
│   ├── completion-management.md
│   ├── private-queries.md
│   └── notifications.md
│
├── ui-ux/
│   ├── design-system.md
│   ├── dashboard-design.md
│   ├── task-log-design.md
│   └── screen-specifications.md
│
├── architecture/
│   ├── technology-stack.md
│   ├── high-level-design.md
│   ├── low-level-design.md
│   └── project-structure.md
│
├── database/
│   ├── DB-DES-001.md
│   ├── DB-DES-002.md
│   ├── DB-DES-003.md
│   ├── DB-DES-004.md
│   ├── DB-DES-005.md
│   ├── DB-DES-006.md
│   ├── DB-DES-007.md
│   ├── DB-DES-008.md
│   ├── DB-DES-009.md
│   ├── DB-DES-010.md
│   └── DB-DES-011.md
│
├── api/
│   ├── api-design.md
│   ├── openapi.yaml
│   └── error-code-registry.md
│
├── security/
│   ├── security-architecture.md
│   └── security-test-plan.md
│
├── infrastructure/
│   └── infrastructure-design.md
│
├── change-requests/
│   └── CR-001.md
│
├── reconciliation/
│   ├── TECH-REC-001.md
│   └── TECH-REC-002.md
│
├── development/
│   ├── development-plan.md
│   ├── coding-standards.md
│   └── development-checklist.md
│
├── testing/
│   ├── master-test-plan.md
│   ├── acceptance-test-registry.md
│   └── requirement-traceability.md
│
├── deployment/
│   ├── deployment-plan.md
│   └── rollback-procedure.md
│
├── maintenance/
│   ├── maintenance-plan.md
│   └── recovery-runbook.md
│
└── decisions/
    └── README.md
Existing authoritative documents shall be imported without losing their document IDs, revision histories or approval status.
Placeholder documentation files shall not be represented as finalized documents.
## 109. Architecture Decision Records
Significant technical decisions shall be recorded using Architecture Decision Records.
Each ADR shall contain:
Decision ID.
Context.
Alternatives.
Selected decision.
Reasoning.
Consequences.
Approval status.
Related documents.
Potential ADR topics:
Modular monolith architecture.
Monorepo organization.
PostgreSQL-backed sessions.
PostgreSQL-backed email outbox.
Revision-based synchronization.
Permanent completed-task retention.
Historical role classification.
Database-level completed-task protection.
## 110. Requirement Traceability
Every significant implementation task shall reference applicable:
Functional requirement.
Business workflow.
API operation.
Database requirement.
Security requirement.
Acceptance test.
Change request.
CR-001 requirements shall remain traceable throughout development.

# PART S — CR-001 CODEBASE INTEGRATION
## 111. Entity Name Implementation Locations
Entity Name changes shall be incorporated into:
Prisma schema.
Task contracts.
Task generation forms.
Task modification forms.
Task repositories.
Search repositories.
Dashboard aggregations.
Historical task responses.
Notification task references.
Test fixtures.
Database migrations.
The previous companyName terminology shall not remain active in the new canonical application contracts.
## 112. Completed Task Implementation Locations
Permanent completed-task support shall be implemented through:
Component
Responsibility
Completed task repository
Authorized historical retrieval
Historical visibility policy
Historical authorization
Historical snapshot service
Capture historical employee information
Completed task protection policy
Reject prohibited operations
Completion acceptance workflow
Atomic completion persistence
Database protection triggers
Prevent prohibited deletion and mutation
Completed task frontend feature
Searchable read-only history
Historical retention tests
Verify long-term preservation
## 113. Dashboard Implementation Locations
Management dashboard requirements shall be implemented through:
Dashboard active-task repository.
Dashboard aggregation repository.
Dashboard metric policy.
Dashboard recent-task service.
Active-task summary components.
Recently Assigned to Me component.
Recently Assigned by Me component.
Completed-task analytics shall not be returned or rendered for management roles.
## 114. Employee Deletion Integration
Employee deletion shall coordinate:
Employee deletion workflow.
Active task repository.
Assignment relationship repository.
Historical snapshot services.
Permanent identity repository.
Completed-task protection.
Deletion accountability.
Recovery journal interface.
Completed-task history shall remain available to authorized roles after employee deletion.
## 115. Synchronization Integration
Successful completion shall invalidate:
Active task lists.
Completed task lists.
Dashboard totals.
Dashboard distributions.
Workload.
Recent assignment sections.
Applicable completion history.
Notifications.
Existing synchronization domains shall be reused.

# PART T — SECURITY AND ARCHITECTURAL RESTRICTIONS
## 116. Mandatory Restrictions
The following architectural violations shall not be permitted:
Direct frontend database access.
Authorization implemented only in frontend components.
Direct controller-level Prisma queries.
Unrestricted worker database access.
Hard-coded secrets.
Circular business module dependencies.
Unparameterized SQL using user input.
Plaintext password or OTP storage.
Browser local-storage session tokens.
Manual mutation of completed tasks.
Automatic deletion of completed-task history.
External network calls inside database transactions.
Duplicate authoritative business rules across modules.
Uncontrolled production database schema changes.
## 117. Scope Exclusions
The initial architecture shall not introduce:
Microservices.
Kubernetes.
Redis.
WebSockets.
Event sourcing.
Separate archive database.
Separate completed-task table.
Entity Management module.
File attachment management.
Native mobile applications.
Offline synchronization.
General-purpose audit reporting.
Unnecessary additional user roles.
Future architectural expansion shall require demonstrated business or technical need.
## 118. Performance Architecture
Performance shall be supported through:
Server-side pagination.
Indexed database queries.
Authorized SQL aggregation.
Controlled connection pooling.
Feature-based code splitting.
Request cancellation.
Debounced search.
Efficient query caching.
Controlled background polling.
Minimal unnecessary API calls.
Completed-task history shall be queried through indexed historical search rather than loaded entirely into frontend memory.

# PART U — PROJECT INITIALIZATION CHECKLIST
## 119. Repository Initialization
Create Git repository. 
Initialize pnpm workspace. 
Create root package.json. 
Configure shared TypeScript settings. 
Configure ESLint. 
Configure Prettier. 
Configure EditorConfig. 
Create application directories. 
Create shared package directories. 
Create documentation directories. 
Configure Git ignore rules. 
Configure dependency lock file. 
Configure repository contribution standards. 
## 120. Frontend Initialization
Initialize Next.js application. 
Configure TypeScript. 
Configure Tailwind CSS. 
Configure shared UI components. 
Configure TanStack Query. 
Configure React Hook Form. 
Configure shared validation contracts. 
Create public route structure. 
Create protected route structure. 
Create applicant route structure. 
Configure API client. 
Configure session provider. 
Configure synchronization provider. 
Configure frontend test environment. 
## 121. Backend Initialization
Initialize NestJS application. 
Configure API versioning. 
Configure global validation. 
Configure exception handling. 
Configure structured logging. 
Configure request identifiers. 
Configure environment validation. 
Configure database connection. 
Configure transaction infrastructure. 
Create business module skeletons. 
Create workflow coordinator structure. 
Configure security guards. 
Configure backend test environment. 
## 122. Database Initialization
Initialize Prisma package. 
Reconcile final physical schema. 
Incorporate Entity Name. 
Finalize historical snapshot columns. 
Finalize historical authorization requirements. 
Implement database constraints. 
Implement completed-task protection. 
Implement required indexes. 
Configure migrations. 
Configure development seeds. 
Configure system-account bootstrap. 
Configure database roles. 
Configure database verification tests. 
## 123. Worker Initialization
Initialize worker application. 
Configure restricted database connection. 
Configure email provider interface. 
Configure email outbox processing. 
Configure worker leases. 
Configure retry scheduling. 
Configure cleanup job structure. 
Configure development email provider. 
Configure worker testing. 
## 124. Testing Initialization
Configure Jest. 
Configure Vitest. 
Configure React Testing Library. 
Configure Supertest. 
Configure Testcontainers. 
Configure Playwright. 
Configure accessibility testing. 
Configure k6. 
Create synthetic fixtures. 
Import existing test registries. 
Map CR-001 acceptance scenarios. 
Configure test report generation. 
## 125. CI/CD Initialization
Configure GitHub Actions. 
Configure build validation. 
Configure lint checks. 
Configure type checking. 
Configure unit test execution. 
Configure integration tests. 
Configure migration validation. 
Configure dependency security scanning. 
Configure secret scanning. 
Configure branch protection. 
Prepare provider-independent deployment placeholders. 

# PART V — FINAL ARCHITECTURE SUMMARY
## 126. Architecture Inventory
Component
Planned structure
Repository
One monorepo
Executable applications
Three
Shared packages
Four
Primary backend modules
Fourteen
Frontend business features
Twelve
Database tables
Existing 25-table baseline
Application roles
Four
Unique internal navigation pages
Eight
Primary public authentication pages
Three
Task statuses
Five
Completed-task storage
Existing tasks table
API operations
89 reconciled operations: 88 original, DASH-13 renamed without count change, plus OPS-03 recovery status
CR-001 acceptance scenarios
90 planned; none represented as executed
Infrastructure
Stage 16 pending
Supporting routes, infrastructure modules and workflow coordinators are not counted as additional primary business modules.
## 127. Final Architecture Decisions
The software shall use:
pnpm monorepo.
Next.js frontend.
NestJS modular backend.
Independent background worker.
PostgreSQL relational database.
Prisma ORM.
Shared Zod and TypeScript contracts.
Feature-based frontend organization.
Domain-based backend organization.
Explicit workflow coordinators.
Centralized authorization.
Transactional business operations.
PostgreSQL-backed sessions.
PostgreSQL-backed email outbox.
Revision-based synchronization.
Permanent completed-task retention.
Historical role-based authorization.
Automated testing.
Controlled Git-based development.
## 128. Remaining Technical Dependencies
The following items shall be finalized before their corresponding implementation or production release:
Complete physical database schema.
Historical authorization edge cases.
Exact historical snapshot fields.
Executable OpenAPI specification.
Exact package versions.
Production hosting provider.
Production database configuration.
Independent deletion durability.
Completed-task recovery durability.
Identifier sequence recovery.
Credential and role recovery reconciliation.
Production secrets management.
Deployment and rollback procedures.
Actual test execution and verification.
## 129. Stage 17 Completion Criteria
Stage 17 shall be considered approved when:
The monorepo architecture is accepted.
Application responsibilities are accepted.
Frontend module organization is accepted.
Backend module organization is accepted.
Shared package boundaries are accepted.
Database package organization is accepted.
Workflow coordination structure is accepted.
Dependency rules are accepted.
Testing architecture is accepted.
Coding standards are accepted.
CR-001 integration locations are accepted.
Remaining technical dependencies are documented.
Repository initialization and implementation shall occur during subsequent development stages.
## 130. Next Stage
Stage 18 — Development Planning.
The next stage shall define:
Development phases.
Implementation sequence.
Module dependencies.
Development milestones.
Feature-wise task breakdown.
Frontend and backend coordination.
Database implementation sequence.
Testing milestones.
Definition of Done.
Development priorities.
Progress tracking.
Release readiness criteria.
Stage 16 shall remain postponed until infrastructure planning is resumed.
END OF DOCUMENT

Revision history
08 December 2026 — v1.1: aligned reply allocation, OTP-proof lifecycle, email jitter, coordinator privileges and architecture inventory with corrected technical baseline and API registry. Implementation and tests remain pending.
