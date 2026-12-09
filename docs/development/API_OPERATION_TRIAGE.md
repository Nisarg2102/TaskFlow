# API operation source coverage triage

Automated lexical indicators from the existing section excerpts, not an assessment of contract completeness. Shared rules and correction documents may provide details absent from an excerpt; matching words do not prove a valid contract. Every operation remains subject to manual semantic review.

| Operation | Method and path | Access in registry | Excerpt mentions |
|---|---|---|---|
| AUTH-01 | GET `/api/v1/auth/csrf` | Public | response |
| AUTH-02 | POST `/api/v1/auth/login` | Public | request, response, error, authorization, paging |
| AUTH-03 | GET `/api/v1/auth/google` | Public | authorization |
| AUTH-04 | GET `/api/v1/auth/google/callback` | OAuth flow | authorization |
| AUTH-05 | GET `/api/v1/auth/session` | Authenticated | response, authorization |
| AUTH-06 | POST `/api/v1/auth/logout` | Authenticated | response, effects |
| AUTH-07 | POST `/api/v1/auth/reauthenticate` | Authenticated | request, response |
| AUTH-08 | GET `/api/v1/auth/google/reauthenticate` | Authenticated | request, response |
| REG-01 | POST `/api/v1/registration/email/otp` | Public | request, response, authorization, effects |
| REG-02 | POST `/api/v1/registration/email/verify` | Public | request |
| REG-03 | POST `/api/v1/registration` | Public | request, error, authorization |
| REG-04 | POST `/api/v1/registration/google/complete` | Verified Google flow | request |
| REG-05 | GET `/api/v1/registration/me` | Applicant | response, authorization |
| REG-06 | POST `/api/v1/registration/reapply` | Rejected applicant | request |
| REG-07 | GET `/api/v1/registration-requests` | A, H | none |
| REG-08 | GET `/api/v1/registration-requests/{requestId}` | A, H | none |
| REG-09 | GET `/api/v1/registration-requests/{requestId}/history` | A, H | none |
| REG-10 | POST `/api/v1/registration-requests/{requestId}/approve` | A, H | request, authorization, idempotency, effects |
| REG-11 | POST `/api/v1/registration-requests/{requestId}/reject` | A, H | request, error, authorization |
| REC-01 | POST `/api/v1/auth/password-recovery/otp` | Public | request, response, authorization |
| REC-02 | POST `/api/v1/auth/password-recovery/verify` | Public | request |
| REC-03 | POST `/api/v1/auth/password-recovery/reset` | Verified recovery flow | request, authorization, effects |
| PRO-01 | GET `/api/v1/profile` | All | request, response |
| PRO-02 | PATCH `/api/v1/profile/name` | A, H | request, error, authorization, effects |
| PRO-03 | POST `/api/v1/profile/password/change` | Local credential owner | request, effects |
| PRO-04 | POST `/api/v1/profile/email-change` | A, H | request, effects |
| PRO-05 | GET `/api/v1/profile/email-change` | All | request, response |
| PRO-06 | POST `/api/v1/profile/email-change/{changeId}/otp` | Affected employee | request |
| PRO-07 | POST `/api/v1/profile/email-change/{changeId}/verify` | Affected employee | request, effects |
| EMP-01 | GET `/api/v1/employees` | A, H | response, authorization |
| EMP-02 | GET `/api/v1/employees/{employeeId}` | A, H | response, authorization |
| EMP-03 | PATCH `/api/v1/employees/{employeeId}/name` | A, H | request, authorization |
| EMP-04 | POST `/api/v1/employees/{employeeId}/email-change` | A, H | request, idempotency, effects |
| EMP-05 | GET `/api/v1/employees/{employeeId}/role-change-preview` | A, H | response, authorization |
| EMP-06 | POST `/api/v1/employees/{employeeId}/role-change` | A, H | request, authorization, effects |
| EMP-07 | GET `/api/v1/employees/{employeeId}/deletion-preview` | A, H | response, authorization |
| EMP-08 | GET `/api/v1/employees/{employeeId}/deletion-candidates` | A, H | response, authorization |
| EMP-09 | POST `/api/v1/employees/{employeeId}/delete` | A, H | request, error, authorization, idempotency, effects |
| TASK-01 | POST `/api/v1/tasks` | A, H, D | request, authorization |
| TASK-02 | GET `/api/v1/tasks` | All | response, authorization, paging |
| TASK-03 | GET `/api/v1/tasks/my` | H, D, M | response, authorization |
| TASK-04 | GET `/api/v1/tasks/{taskId}` | Authorized viewer | paging |
| TASK-05 | GET `/api/v1/tasks/assignment-candidates` | A, H, D | authorization, effects |
| TASK-06 | PATCH `/api/v1/tasks/{taskId}` | CA | request, authorization, effects |
| TASK-07 | POST `/api/v1/tasks/{taskId}/open` | CE | authorization, effects |
| TASK-08 | GET `/api/v1/tasks/{taskId}/reassignment-candidates` | CA | authorization |
| TASK-09 | POST `/api/v1/tasks/{taskId}/reassign` | CA | request, effects |
| TASK-10 | GET `/api/v1/tasks/{taskId}/recovery-candidates` | CA | none |
| TASK-11 | POST `/api/v1/tasks/{taskId}/recover` | CA | request, authorization, effects |
| TASK-12 | DELETE `/api/v1/tasks/{taskId}` | CA | response, authorization, idempotency, version, effects |
| COMP-01 | POST `/api/v1/tasks/{taskId}/completions` | CE | request, error |
| COMP-02 | GET `/api/v1/tasks/{taskId}/completions` | Authorized viewer | authorization |
| COMP-03 | GET `/api/v1/tasks/{taskId}/completions/{submissionId}` | Authorized viewer | authorization |
| COMP-04 | POST `/api/v1/tasks/{taskId}/completions/{submissionId}/accept` | CA | request, effects |
| COMP-05 | POST `/api/v1/tasks/{taskId}/completions/{submissionId}/reject` | CA | request, error |
| QUERY-01 | POST `/api/v1/tasks/{taskId}/queries` | CE | request, authorization |
| QUERY-02 | GET `/api/v1/tasks/{taskId}/queries` | Participant | paging |
| QUERY-03 | GET `/api/v1/tasks/{taskId}/queries/{queryId}` | Participant | paging |
| QUERY-04 | GET `/api/v1/tasks/{taskId}/queries/{queryId}/replies` | Participant | paging |
| QUERY-05 | POST `/api/v1/tasks/{taskId}/queries/{queryId}/replies` | Participant | request, authorization, effects |
| QUERY-06 | POST `/api/v1/tasks/{taskId}/queries/{queryId}/resolve` | Participant | request, authorization |
| QUERY-07 | POST `/api/v1/tasks/{taskId}/queries/{queryId}/reopen` | Participant | request, authorization |
| DASH-01 | GET `/api/v1/dashboard/overview` | All | authorization |
| DASH-02 | GET `/api/v1/dashboard/action-required` | All | response, authorization |
| DASH-03 | GET `/api/v1/dashboard/distributions` | All | authorization |
| DASH-04 | GET `/api/v1/dashboard/trends` | All | response, authorization |
| DASH-05 | GET `/api/v1/dashboard/my-work` | All | response, authorization |
| DASH-06 | GET `/api/v1/dashboard/task-age` | All | none |
| DASH-07 | GET `/api/v1/dashboard/completions` | All | authorization |
| DASH-08 | GET `/api/v1/dashboard/private-queries` | All | authorization |
| DASH-09 | GET `/api/v1/dashboard/registrations` | A, H | response, authorization |
| DASH-10 | GET `/api/v1/dashboard/employees` | A, H | response, authorization |
| DASH-11 | GET `/api/v1/dashboard/recent-tasks` | All | authorization |
| DASH-12 | GET `/api/v1/dashboard/recent-activities` | All | authorization |
| DASH-13 | GET `/api/v1/dashboard/entities` | All | authorization |
| WORK-01 | GET `/api/v1/workload` | All | none |
| WORK-02 | GET `/api/v1/workload/{employeeId}` | Authorized viewer | none |
| NOT-01 | GET `/api/v1/notifications` | Owner | response, authorization, effects, paging |
| NOT-02 | GET `/api/v1/notifications/summary` | Owner | response, effects |
| NOT-03 | GET `/api/v1/notifications/recent` | Owner | response, effects |
| NOT-04 | POST `/api/v1/notifications/{notificationId}/read` | Owner | effects |
| NOT-05 | POST `/api/v1/notifications/read-all` | Owner | response, effects |
| NOT-06 | DELETE `/api/v1/notifications/{notificationId}` | Owner | response, effects |
| NOT-07 | POST `/api/v1/notifications/clear` | Owner | response, effects |
| NOT-08 | GET `/api/v1/notifications/{notificationId}/destination` | Owner | response, authorization, effects |
| SYNC-01 | GET `/api/v1/synchronization` | All | response, authorization, effects |
| OPS-01 | GET `/api/v1/health/live` | Infrastructure | response, authorization |
| OPS-02 | GET `/api/v1/health/ready` | Infrastructure | response, authorization |
| OPS-03 | GET `/api/v1/operations/{operationId}` | Original actor with current authorization; recovery status only | response, authorization |
