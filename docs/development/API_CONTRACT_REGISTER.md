# API contract register

89 distinct current method/path pairs verified from the reconciled registry. Original registry had 88; endpoint rename preserves count and OPS-03 adds one. Every row remains implementation NOT_STARTED and contract verification PENDING; registry count is not schema completeness.

| ID | Method | Path | Initial access | Status |
|---|---|---|---|---|
| AUTH-01 | GET | /api/v1/auth/csrf | Public | NOT_STARTED; request/response/effects cross-check pending |
| AUTH-02 | POST | /api/v1/auth/login | Public | NOT_STARTED; request/response/effects cross-check pending |
| AUTH-03 | GET | /api/v1/auth/google | Public | NOT_STARTED; request/response/effects cross-check pending |
| AUTH-04 | GET | /api/v1/auth/google/callback | OAuth flow | NOT_STARTED; request/response/effects cross-check pending |
| AUTH-05 | GET | /api/v1/auth/session | Authenticated | NOT_STARTED; request/response/effects cross-check pending |
| AUTH-06 | POST | /api/v1/auth/logout | Authenticated | NOT_STARTED; request/response/effects cross-check pending |
| AUTH-07 | POST | /api/v1/auth/reauthenticate | Authenticated | NOT_STARTED; request/response/effects cross-check pending |
| AUTH-08 | GET | /api/v1/auth/google/reauthenticate | Authenticated | NOT_STARTED; request/response/effects cross-check pending |
| REG-01 | POST | /api/v1/registration/email/otp | Public | NOT_STARTED; request/response/effects cross-check pending |
| REG-02 | POST | /api/v1/registration/email/verify | Public | NOT_STARTED; request/response/effects cross-check pending |
| REG-03 | POST | /api/v1/registration | Public | NOT_STARTED; request/response/effects cross-check pending |
| REG-04 | POST | /api/v1/registration/google/complete | Verified Google flow | NOT_STARTED; request/response/effects cross-check pending |
| REG-05 | GET | /api/v1/registration/me | Applicant | NOT_STARTED; request/response/effects cross-check pending |
| REG-06 | POST | /api/v1/registration/reapply | Rejected applicant | NOT_STARTED; request/response/effects cross-check pending |
| REG-07 | GET | /api/v1/registration-requests | A, H | NOT_STARTED; request/response/effects cross-check pending |
| REG-08 | GET | /api/v1/registration-requests/{requestId} | A, H | NOT_STARTED; request/response/effects cross-check pending |
| REG-09 | GET | /api/v1/registration-requests/{requestId}/history | A, H | NOT_STARTED; request/response/effects cross-check pending |
| REG-10 | POST | /api/v1/registration-requests/{requestId}/approve | A, H | NOT_STARTED; request/response/effects cross-check pending |
| REG-11 | POST | /api/v1/registration-requests/{requestId}/reject | A, H | NOT_STARTED; request/response/effects cross-check pending |
| REC-01 | POST | /api/v1/auth/password-recovery/otp | Public | NOT_STARTED; request/response/effects cross-check pending |
| REC-02 | POST | /api/v1/auth/password-recovery/verify | Public | NOT_STARTED; request/response/effects cross-check pending |
| REC-03 | POST | /api/v1/auth/password-recovery/reset | Verified recovery flow | NOT_STARTED; request/response/effects cross-check pending |
| PRO-01 | GET | /api/v1/profile | All | NOT_STARTED; request/response/effects cross-check pending |
| PRO-02 | PATCH | /api/v1/profile/name | A, H | NOT_STARTED; request/response/effects cross-check pending |
| PRO-03 | POST | /api/v1/profile/password/change | Local credential owner | NOT_STARTED; request/response/effects cross-check pending |
| PRO-04 | POST | /api/v1/profile/email-change | A, H | NOT_STARTED; request/response/effects cross-check pending |
| PRO-05 | GET | /api/v1/profile/email-change | All | NOT_STARTED; request/response/effects cross-check pending |
| PRO-06 | POST | /api/v1/profile/email-change/{changeId}/otp | Affected employee | NOT_STARTED; request/response/effects cross-check pending |
| PRO-07 | POST | /api/v1/profile/email-change/{changeId}/verify | Affected employee | NOT_STARTED; request/response/effects cross-check pending |
| EMP-01 | GET | /api/v1/employees | A, H | NOT_STARTED; request/response/effects cross-check pending |
| EMP-02 | GET | /api/v1/employees/{employeeId} | A, H | NOT_STARTED; request/response/effects cross-check pending |
| EMP-03 | PATCH | /api/v1/employees/{employeeId}/name | A, H | NOT_STARTED; request/response/effects cross-check pending |
| EMP-04 | POST | /api/v1/employees/{employeeId}/email-change | A, H | NOT_STARTED; request/response/effects cross-check pending |
| EMP-05 | GET | /api/v1/employees/{employeeId}/role-change-preview | A, H | NOT_STARTED; request/response/effects cross-check pending |
| EMP-06 | POST | /api/v1/employees/{employeeId}/role-change | A, H | NOT_STARTED; request/response/effects cross-check pending |
| EMP-07 | GET | /api/v1/employees/{employeeId}/deletion-preview | A, H | NOT_STARTED; request/response/effects cross-check pending |
| EMP-08 | GET | /api/v1/employees/{employeeId}/deletion-candidates | A, H | NOT_STARTED; request/response/effects cross-check pending |
| EMP-09 | POST | /api/v1/employees/{employeeId}/delete | A, H | NOT_STARTED; request/response/effects cross-check pending |
| TASK-01 | POST | /api/v1/tasks | A, H, D | NOT_STARTED; request/response/effects cross-check pending |
| TASK-02 | GET | /api/v1/tasks | All | NOT_STARTED; request/response/effects cross-check pending |
| TASK-03 | GET | /api/v1/tasks/my | H, D, M | NOT_STARTED; request/response/effects cross-check pending |
| TASK-04 | GET | /api/v1/tasks/{taskId} | Authorized viewer | NOT_STARTED; request/response/effects cross-check pending |
| TASK-05 | GET | /api/v1/tasks/assignment-candidates | A, H, D | NOT_STARTED; request/response/effects cross-check pending |
| TASK-06 | PATCH | /api/v1/tasks/{taskId} | CA | NOT_STARTED; request/response/effects cross-check pending |
| TASK-07 | POST | /api/v1/tasks/{taskId}/open | CE | NOT_STARTED; request/response/effects cross-check pending |
| TASK-08 | GET | /api/v1/tasks/{taskId}/reassignment-candidates | CA | NOT_STARTED; request/response/effects cross-check pending |
| TASK-09 | POST | /api/v1/tasks/{taskId}/reassign | CA | NOT_STARTED; request/response/effects cross-check pending |
| TASK-10 | GET | /api/v1/tasks/{taskId}/recovery-candidates | CA | NOT_STARTED; request/response/effects cross-check pending |
| TASK-11 | POST | /api/v1/tasks/{taskId}/recover | CA | NOT_STARTED; request/response/effects cross-check pending |
| TASK-12 | DELETE | /api/v1/tasks/{taskId} | CA | NOT_STARTED; request/response/effects cross-check pending |
| COMP-01 | POST | /api/v1/tasks/{taskId}/completions | CE | NOT_STARTED; request/response/effects cross-check pending |
| COMP-02 | GET | /api/v1/tasks/{taskId}/completions | Authorized viewer | NOT_STARTED; request/response/effects cross-check pending |
| COMP-03 | GET | /api/v1/tasks/{taskId}/completions/{submissionId} | Authorized viewer | NOT_STARTED; request/response/effects cross-check pending |
| COMP-04 | POST | /api/v1/tasks/{taskId}/completions/{submissionId}/accept | CA | NOT_STARTED; request/response/effects cross-check pending |
| COMP-05 | POST | /api/v1/tasks/{taskId}/completions/{submissionId}/reject | CA | NOT_STARTED; request/response/effects cross-check pending |
| QUERY-01 | POST | /api/v1/tasks/{taskId}/queries | CE | NOT_STARTED; request/response/effects cross-check pending |
| QUERY-02 | GET | /api/v1/tasks/{taskId}/queries | Participant | NOT_STARTED; request/response/effects cross-check pending |
| QUERY-03 | GET | /api/v1/tasks/{taskId}/queries/{queryId} | Participant | NOT_STARTED; request/response/effects cross-check pending |
| QUERY-04 | GET | /api/v1/tasks/{taskId}/queries/{queryId}/replies | Participant | NOT_STARTED; request/response/effects cross-check pending |
| QUERY-05 | POST | /api/v1/tasks/{taskId}/queries/{queryId}/replies | Participant | NOT_STARTED; request/response/effects cross-check pending |
| QUERY-06 | POST | /api/v1/tasks/{taskId}/queries/{queryId}/resolve | Participant | NOT_STARTED; request/response/effects cross-check pending |
| QUERY-07 | POST | /api/v1/tasks/{taskId}/queries/{queryId}/reopen | Participant | NOT_STARTED; request/response/effects cross-check pending |
| DASH-01 | GET | /api/v1/dashboard/overview | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-02 | GET | /api/v1/dashboard/action-required | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-03 | GET | /api/v1/dashboard/distributions | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-04 | GET | /api/v1/dashboard/trends | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-05 | GET | /api/v1/dashboard/my-work | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-06 | GET | /api/v1/dashboard/task-age | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-07 | GET | /api/v1/dashboard/completions | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-08 | GET | /api/v1/dashboard/private-queries | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-09 | GET | /api/v1/dashboard/registrations | A, H | NOT_STARTED; request/response/effects cross-check pending |
| DASH-10 | GET | /api/v1/dashboard/employees | A, H | NOT_STARTED; request/response/effects cross-check pending |
| DASH-11 | GET | /api/v1/dashboard/recent-tasks | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-12 | GET | /api/v1/dashboard/recent-activities | All | NOT_STARTED; request/response/effects cross-check pending |
| DASH-13 | GET | /api/v1/dashboard/entities | All | NOT_STARTED; request/response/effects cross-check pending |
| WORK-01 | GET | /api/v1/workload | All | NOT_STARTED; request/response/effects cross-check pending |
| WORK-02 | GET | /api/v1/workload/{employeeId} | Authorized viewer | NOT_STARTED; request/response/effects cross-check pending |
| NOT-01 | GET | /api/v1/notifications | Owner | NOT_STARTED; request/response/effects cross-check pending |
| NOT-02 | GET | /api/v1/notifications/summary | Owner | NOT_STARTED; request/response/effects cross-check pending |
| NOT-03 | GET | /api/v1/notifications/recent | Owner | NOT_STARTED; request/response/effects cross-check pending |
| NOT-04 | POST | /api/v1/notifications/{notificationId}/read | Owner | NOT_STARTED; request/response/effects cross-check pending |
| NOT-05 | POST | /api/v1/notifications/read-all | Owner | NOT_STARTED; request/response/effects cross-check pending |
| NOT-06 | DELETE | /api/v1/notifications/{notificationId} | Owner | NOT_STARTED; request/response/effects cross-check pending |
| NOT-07 | POST | /api/v1/notifications/clear | Owner | NOT_STARTED; request/response/effects cross-check pending |
| NOT-08 | GET | /api/v1/notifications/{notificationId}/destination | Owner | NOT_STARTED; request/response/effects cross-check pending |
| SYNC-01 | GET | /api/v1/synchronization | All | NOT_STARTED; request/response/effects cross-check pending |
| OPS-01 | GET | /api/v1/health/live | Infrastructure | NOT_STARTED; request/response/effects cross-check pending |
| OPS-02 | GET | /api/v1/health/ready | Infrastructure | NOT_STARTED; request/response/effects cross-check pending |
| OPS-03 | GET | /api/v1/operations/{operationId} | Original actor with current authorization; recovery status only | NOT_STARTED; request/response/effects cross-check pending |

## 88 versus 89 — resolved inventory explanation

Original API-DES-001 registry: 88 method/path operations. DASH-13 company-to-entity rename changes naming, not cardinality. The additional operation is **OPS-03 GET /api/v1/operations/{operationId}**.

Source: `Database design/13 Technical Reconciliation/CONTRACT_COMPLETION.md`, **Deletion acknowledgement and status**; integrated into API-DES-001 v1.1 operational registry. The earlier owner instruction to fix recovery/cleanup/schema gaps authorized this technical completion (DEC-002). It was not in the original supplied 88-operation baseline and has no separate endpoint-specific approval record; do not claim one. No renewed approval is needed merely to retain that previously authorized correction.

Purpose: distinguish committed local business changes awaiting independent durability from a safe acknowledged result. A 202 response points to status; lookup never repeats deletion or other mutation. This differs from OPS-01 liveness and OPS-02 readiness, which describe service health, not an actor's operation. No duplicate route is present in the 89-row registry.

Frontend dependency: bounded status polling, pending/result display and no blind retry with a new idempotency key. Backend dependency: stable operation mapping, journal/local reconciliation and safe result serialization. Security dependency: original actor plus current authorization, indistinguishable unavailable responses for unknown/unauthorized IDs, no deleted payload/private content/version disclosure. Polling must not refresh idle timeout.

Remaining implementation specification: explicit response/error schema, state/result-code enumeration exposed to clients, backoff bounds and examples must be carried into shared contracts and OpenAPI at CD-02/CD-04. External provider integration and failure injection remain CD-25 production gates. Inventory reconciliation is complete; API readiness is not.

Secure Google linking: Registration Exceptional §§15–16 and Technology §8.4 require it. Current API §§27,42 do not fully specify linking intent, ownership proof and continuation. AUTH-004 is open. The89-operation inventory remains unchanged; count agreement is not feature completeness.

## Four previously unmatched endpoint references

AUTH-08 is listed in API-DES-001 v1.1 §27; §45 directs Google users to that flow, with callback state binding in §27. Full interaction and failure schema needs completion. OPS-01 and OPS-02 are listed in §38; health output must omit sensitive infrastructure details. OPS-03 is in §38 and CONTRACT_COMPLETION §Deletion acknowledgement and status; safe fields are operationId, state, optional retryAfter and result code, but public state/result enums and backoff wire semantics remain underspecified. This manually resolves source locations only, not complete schemas or runtime behavior.


## BATCH-01 CD-02 / CD-04 update — 09 December 2026

- Shared Zod validation schemas, enums, paginated metadata helpers, error envelopes (`ERROR_HTTP_STATUS_MAP`), task schemas (`createTask`, `completedTask`), notification & synchronization domain schemas, and `OPS-01/02/03` operation status schemas implemented in `packages/contracts` (`@tasky/contracts`).
- Implemented endpoints in `apps/api`:
  - `OPS-01` `GET /api/v1/health/live`: IMPLEMENTED & TESTED (liveness probe without DB dependency, Supertest verified).
  - `OPS-02` `GET /api/v1/health/ready`: IMPLEMENTED & TESTED (readiness probe checking PostgreSQL `SELECT 1`, returns redacted status, Supertest & Testcontainers verified).
- Implemented frontend `ApiClient` (`apps/web/src/lib/api/api-client.ts`) and `SynchronizationProvider` (`SYNC-01` polling `/api/v1/synchronization`, disabled when offline/hidden or unauthenticated).
- All remaining 87 business/auth/task/employee/notification/operation endpoints remain scheduled for BATCH-02..04 (`NOT_STARTED`).


## BATCH-02 update — 09 December 2026

Implemented and verified via NestJS + PostgreSQL 18 Supertest + Worker integration suites:
- `AUTH-01..08` (`/api/v1/auth/csrf`, `login`, `google`, `google/callback`, `session`, `logout`, `reauthenticate`, `google/reauthenticate`): IMPLEMENTED & TESTED
- `REG-01..11` (`/api/v1/registration/email/otp`, `email/verify`, `registration`, `google/complete`, `me`, `reapply`, `registration-requests`, `/{id}`, `/{id}/history`, `/{id}/approve`, `/{id}/reject`): IMPLEMENTED & TESTED
- `REC-01..03` (`/api/v1/auth/password-recovery/otp`, `verify`, `reset`): IMPLEMENTED & TESTED
- `PRO-01..07` (`/api/v1/profile`, `name`, `password/change`, `email-change`, `email-change/{id}/otp`, `email-change/{id}/verify`): IMPLEMENTED & TESTED
- `EMP-01..04` (`/api/v1/employees`, `/{id}`, `/{id}/name`, `/{id}/email-change`): IMPLEMENTED & TESTED

Remaining `NOT_STARTED`: `EMP-05..09` (`BATCH-04`), `TASK-*`, `COMP-*`, `QUERY-*` (`BATCH-03`), `NOT-*`, `WORK-*`, `DASH-*` (`BATCH-04`/`05`), `SYNC-01` server endpoint (`BATCH-04`), `OPS-03` (`BATCH-04`). Total implemented: **35 / 89** API operations (`OPS-01..02`, `AUTH-01..08`, `REG-01..11`, `REC-01..03`, `PRO-01..07`, `EMP-01..04`).


## BATCH-03 update — 09 December 2026

Implemented and verified via Jest policy specs + NestJS Supertest + PostgreSQL 18 Testcontainers end-to-end suite (`tests/database/batch03-flows.test.ts`):
- `TASK-01..11` (`/api/v1/tasks`, `/api/v1/tasks?view=active`, `/api/v1/tasks?view=completed`, `/api/v1/tasks/my`, `/api/v1/tasks/assignment-candidates`, `/api/v1/tasks/{taskId}`, `/open`, `/reassignment-candidates`, `/reassign`, `/recovery-candidates`, `/recover`): IMPLEMENTED & TESTED (`11` operations).
- `COMP-01..05` (`/api/v1/tasks/{taskId}/completions`, `/{submissionId}`, `/accept`, `/reject`): IMPLEMENTED & TESTED (`5` operations; aligned frontend `acceptCompletion` / `rejectCompletion` schemas to `CompletionSubmissionItem`).
- `QUERY-01..07` (`/api/v1/tasks/{taskId}/queries`, `/{queryId}`, `/replies`, `/resolve`, `/reopen`): IMPLEMENTED & TESTED (`7` operations).

Remaining `NOT_STARTED`: `DASH-01..13` & `WORK-01..02` (`BATCH-05`). Total implemented: **74 / 89** API operations (`58` prior + `16` in BATCH-04).


## BATCH-04 update — 09 December 2026

Implemented and verified via Jest policy specs (`batch04-policies.spec.ts`) + NestJS Supertest + PostgreSQL 18 Testcontainers end-to-end suite (`tests/database/batch04-flows.test.ts`):
- `EMP-05..09` (`/api/v1/employees/{employeeId}/role-change-preview`, `role-change`, `deletion-preview`, `deletion-candidates`, `delete`): IMPLEMENTED & TESTED (`5` operations with HMAC preview tokens bound to actor/version/target/stateDigest, strict `HOD -> MEMBER` assigner transfers to Head, Head `WITHOUT_TRANSFER`-only guard on HOD deletion, `DELETION_SNAPSHOT` protection, completed-task `current_assignee_id = NULL` cleanup, and `RecoveryJournalCoordinator` durable journal).
- `TASK-12` (`DELETE /api/v1/tasks/{taskId}`): IMPLEMENTED & TESTED (`1` operation requiring `If-Match` & `Idempotency-Key`, returning `204` or `202` + `Location`, invalidating notification destinations before SQL deletion, and enforcing `409 TASK_COMPLETED_IMMUTABLE` + PostgreSQL trigger immutability).
- `OPS-03` (`GET /api/v1/operations/{operationId}`): IMPLEMENTED & TESTED (`1` operation returning non-disclosing `404` to non-owners and non-session-extending safe `OperationStatusResponse`).
- `NOT-01..08` (`/api/v1/notifications`, `/summary`, `/recent`, `/{id}/read`, `/read-all`, `DELETE /{id}`, `/clear`, `/{id}/destination`): IMPLEMENTED & TESTED (`8` operations with consistent read-all cutoff, preserved `notification_event_receipts` deduplication across delete/clear, and live destination authorization checks).
- `SYNC-01` (`GET /api/v1/synchronization`): IMPLEMENTED & TESTED (`1` operation scoped strictly to actor role/session domains, omitting `EMPLOYEES`/`REGISTRATIONS` for `HOD`/`MEMBER`).

Remaining `NOT_STARTED`: `DASH-01..13` & `WORK-01..02` (`BATCH-05`, `15` operations). Total implemented: **74 / 89** API operations.


## BATCH-05 update — 09 December 2026

Implemented and verified via Jest policy specs (`batch05-policies.spec.ts`) + NestJS Supertest + PostgreSQL 18 Testcontainers end-to-end suite (`tests/database/batch05-flows.test.ts`):
- `DASH-01..13` (`/api/v1/dashboard/overview`, `action-required`, `distributions`, `trends`, `my-work`, `task-age`, `completions`, `private-queries`, `registrations`, `employees`, `recent-tasks`, `recent-activities`, `entities`): IMPLEMENTED & TESTED (`13` operations enforcing CR-001 management active-only aggregation, omission of management completion counts/rates, preservation of Member personal analytics, IST calendar date/bucket grouping, `SUBMISSION_DATE` deduplication, non-overriding private-query privacy, `@RequiredRoles('ADMIN', 'HEAD')` on registrations/employees, and `assigned-to-me`/`assigned-by-me` scopes on Head & HOD).
- `WORK-01..02` (`/api/v1/workload`, `/api/v1/workload/{employeeId}`): IMPLEMENTED & TESTED (`2` operations enforcing strict role scoping: Head restricted from inspecting HOD personal tasks via non-disclosing `404`, HOD restricted to self + active Members, Member restricted to self with optional personal completed count).

Total implemented: **89 / 89** API operations (`0` remaining `NOT_STARTED`; `CONFLICT-AUTH-004` Google account linking remains excluded pending contract sign-off).

## BATCH-07 route inventory

Compared the method/path pairs of the 89 operations in API_OPERATION_TRIAGE.md to the Nest controller decorators, normalizing framework path parameters to the registry notation. Both sets contain the same 89 unique pairs. AUTH-004 linking remains an open requirement outside this route inventory. A path match alone cannot establish complete behavior.

## Dashboard Analytics Charts Additive Contract Extension — 10 December 2026

Backwards-compatible optional breakdown fields added to existing active-task aggregation endpoints (`DASH-03` & `DASH-13`) in [dashboard.schema.ts](../../packages/contracts/src/dashboard/dashboard.schema.ts) and [dashboard.service.ts](../../apps/api/src/modules/dashboard/dashboard.service.ts) without altering endpoint count (`89`) or adding extra DB queries:
- `DASH-03` (`GET /api/v1/dashboard/distributions`): optional `statusPriorityDistribution` array (`key` in `ASSIGNED | IN_PROGRESS | UNDER_REVIEW | REOPENED`, `label`, `normal`, `urgent`) aggregated across authorized active tasks (`status != COMPLETED`).
- `DASH-13` (`GET /api/v1/dashboard/entities`): optional active breakdown fields on each entity item (`normalCount`, `assignedCount`, `inProgressCount`, `underReviewCount`, `reopenedCount`) computed within the same query.

## CR-002 operations

Both routes are relative to `/api/v1`. GET `/tasks/:taskId/transfer-candidates` reads eligible receivers for the eligible current assignee under CR-003. POST `/tasks/:taskId/transfer` accepts `replacementEmployeeId` and `expectedVersion`, supports idempotent replay and commits task, relationship, history, notification and synchronization changes together. Query GET routes enforce task-viewer scope, while query mutations enforce participation. Employee deletion preview supplies successor candidates and the existing deletion route accepts `managementSuccessorId`. See [current contracts](<../../API Documentation/CURRENT_REQUIREMENTS.md>) and [test evidence](TEST_REGISTER.md).


## Personal dashboard and Organization Tasks · 12 December 2026

Dashboard overview, distributions, trends, task-age, entities, recent-tasks, action-required and workload list/detail accept personal ownership INVOLVED and search by title, readable ID, entity or current participant name. Active query reply destinations appear in action-required.replyTasks for active relationships only. GET /tasks?view=active returns summary with ASSIGNED, IN_PROGRESS, UNDER_REVIEW, REOPENED and urgent over the filtered set. Active drill-down accepts INVOLVED and SUBMISSION_DATE. Default visibility and pagination remain role-scoped.

## AUTH-004 — Owner decision of 12 December 2026

Role eligibility is approved for Admin, Head, HOD and Member. Only the authenticated account may be targeted. Existing login and reauthentication remain separate from linking. POST /auth/google/link and POST /auth/google/link/confirm, callback continuation, database attempt storage, five-minute proof limit, matching-email restriction, session rotation and notification handling remain proposals. No additional route is approved or registered by this decision.

## AUTH-004 — 12 December 2026 · Approved amendment

POST /api/v1/auth/google/link requires LINK intent. The existing Google callback validates the attempt without associating accounts. POST /api/v1/auth/google/link/confirm accepts attemptId and PREVIEW, CANCEL or CONFIRM. Only CSRF-protected CONFIRM writes the association. See API Documentation/v1.1/AUTH-004.openapi.json. The 89-operation baseline omitted CR-002 transfer and transfer-candidates. Controller comparison established 91 existing operations and 93 after the two approved additions. Callback and operation polling reuse existing routes.


## Profile password change — 12 December 2026

Original app, all active employee roles with a local password. Authenticated and CSRF-protected POST operations under /api/v1/profile/password follow this order.

1. /otp accepts an empty object. Send to the signed-in account email only. Return challengeId and expiresAt.
2. /verify accepts challengeId and six-digit otp. Return proofExpiresAt after verification.
3. /change accepts challengeId, newPassword and confirmNewPassword. Enforce matching passwords, existing password policy and single-use proof consumption in the change transaction. Return changed=true and revoke all sessions.

The isolated demo retains the prior /change contract with currentPassword, newPassword and recent reauthentication. Google-only accounts remain excluded.


### REG-PRIV-001 · Resolved by owner approval · 15 December 2026

The owner explicitly accepted public account status disclosure for REG-01 only. This supersedes the earlier generic registration feedback requirement. POST /api/v1/registration/email/otp returns HTTP 200 for valid requests within limits. A new address receives accepted=true with expiresInSeconds and resendCooldownSeconds after the OTP is queued. The demo uses local mail only. Existing addresses receive accepted=false with status ACTIVE (sign in), PENDING (await review) or REJECTED (sign in to reapply). No new code is issued for these addresses. Never include identity, role or rejection remarks in the public result.

Anyone entering an address can now discover its account state. Preserve rate limits, CSRF checks, normalized email matching, OTP proof and registration approval. Password recovery and profile verification retain their existing response contracts.

## CR-003 · 15 December 2026

TRANSFER-01 and TRANSFER-02 retain their paths, schemas and session requirements. The transfer-specific matrix applies to both endpoints. Candidate search uses the existing response in the browser. Server-side checks run again under row locks on confirmation. See [REGISTRY](<../../API Documentation/v1.1/ENDPOINT_REGISTRY.json>).

## CR-004 · 17 December 2026

CHAT-01 through CHAT-06 in API Documentation/v1.1/CR-004.openapi.json and ENDPOINT_REGISTRY.json. The reconciled inventory increased from 95 to 101. Compared normalized method/path pairs against the running Nest router. Temporary notifications share GET /api/v1/chat/unread.


## CR-005 · Personal task reminders · 18 December 2026

REMINDER-01..04 add GET, POST and PATCH /api/v1/reminders and POST /api/v1/reminders/cancel. Matched all 105 unique methods and paths from the compiled Nest router against v1.1/ENDPOINT_REGISTRY.json after normalizing parameter names. See CR-005.openapi.json.


## CR-006 v1.1 · 21 December 2026

API Documentation/CURRENT_REQUIREMENTS.md §CR-006 v1.1 documents shared create, patch, strict transfer, reassignment, rejection, completion history, active and completed filters and notification changes. No new endpoint or permission.

## Stage 16 · Local infrastructure verification

Worker GET /health/live and /health/ready expose service status only. Readiness returns 503 for missing processor heartbeats or unavailable database. API health paths unchanged. [Runbook](../operations/STAGE_16_RUNBOOK.md)

INITIAL-ACCESS — POST /api/v1/auth/initial-access, hold 1 only, pre-auth CSRF and IP limit. Strict initialAccessSchema (invitation, newPassword, confirmation). No client-selected role or identity. Returns 200 with data.activated true, no session. Invalid, expired and redeemed proofs fail. Public /activate takes a fragment only.


### CR-007 · Application availability and automatic recovery

CR-007 reads existing GET /api/v1/health/ready. New frontend GET /api/worker-status returns 204 when unconfigured or 200 with boolean ready. No request credentials forwarded. Navigation failures on Google GETs return 303 to a fixed local auth page with oauth_failed. Successful OAuth behavior unchanged.

### CR-008 · Office-hour reliability

Worker GET /health/ready adds checks.queuePressure (normal or high). No task or authentication API changes.
