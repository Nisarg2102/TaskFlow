# BATCH-07 HTTP execution coverage

The expanded PostgreSQL run passed all 22 tests. The browser column uses completed Nest API request logs from the prior passing 14-test browser run. Only operation IDs and status codes are retained. A dash means that suite did not observe the operation.

| Operation | Method and path | PostgreSQL suite | Browser suite |
|---|---|---|---|
| AUTH-01 | GET `/api/v1/auth/csrf` | 200 | 200 |
| AUTH-02 | POST `/api/v1/auth/login` | 200 | 200 |
| AUTH-03 | GET `/api/v1/auth/google` | 302 | 302 |
| AUTH-04 | GET `/api/v1/auth/google/callback` | 302 | 302 |
| AUTH-05 | GET `/api/v1/auth/session` | 200, 401 | 200 |
| AUTH-06 | POST `/api/v1/auth/logout` | 204 | — |
| AUTH-07 | POST `/api/v1/auth/reauthenticate` | 200 | — |
| AUTH-08 | GET `/api/v1/auth/google/reauthenticate` | 302 | — |
| REG-01 | POST `/api/v1/registration/email/otp` | 200 | 200 |
| REG-02 | POST `/api/v1/registration/email/verify` | 200, 422 | 200 |
| REG-03 | POST `/api/v1/registration` | 201, 422 | 201 |
| REG-04 | POST `/api/v1/registration/google/complete` | 201 | — |
| REG-05 | GET `/api/v1/registration/me` | 200, 401 | 200 |
| REG-06 | POST `/api/v1/registration/reapply` | 201 | — |
| REG-07 | GET `/api/v1/registration-requests` | 200 | 200 |
| REG-08 | GET `/api/v1/registration-requests/{requestId}` | 200 | 200 |
| REG-09 | GET `/api/v1/registration-requests/{requestId}/history` | 200 | 200 |
| REG-10 | POST `/api/v1/registration-requests/{requestId}/approve` | 200 | 200 |
| REG-11 | POST `/api/v1/registration-requests/{requestId}/reject` | 200 | — |
| REC-01 | POST `/api/v1/auth/password-recovery/otp` | 200 | — |
| REC-02 | POST `/api/v1/auth/password-recovery/verify` | 200 | — |
| REC-03 | POST `/api/v1/auth/password-recovery/reset` | 200 | — |
| PRO-01 | GET `/api/v1/profile` | 200 | — |
| PRO-02 | PATCH `/api/v1/profile/name` | 403 | — |
| PRO-03 | POST `/api/v1/profile/password/change` | 200 | — |
| PRO-04 | POST `/api/v1/profile/email-change` | 201 | — |
| PRO-05 | GET `/api/v1/profile/email-change` | 200 | — |
| PRO-06 | POST `/api/v1/profile/email-change/{changeId}/otp` | 429 | — |
| PRO-07 | POST `/api/v1/profile/email-change/{changeId}/verify` | 200, 403 | — |
| EMP-01 | GET `/api/v1/employees` | 403 | 200 |
| EMP-02 | GET `/api/v1/employees/{employeeId}` | 200 | 200 |
| EMP-03 | PATCH `/api/v1/employees/{employeeId}/name` | 200, 403 | — |
| EMP-04 | POST `/api/v1/employees/{employeeId}/email-change` | 201, 403 | — |
| EMP-05 | GET `/api/v1/employees/{employeeId}/role-change-preview` | 200, 403 | 200 |
| EMP-06 | POST `/api/v1/employees/{employeeId}/role-change` | 200, 409 | 200 |
| EMP-07 | GET `/api/v1/employees/{employeeId}/deletion-preview` | 200 | 200 |
| EMP-08 | GET `/api/v1/employees/{employeeId}/deletion-candidates` | 200 | — |
| EMP-09 | POST `/api/v1/employees/{employeeId}/delete` | 200 | 200 |
| TASK-01 | POST `/api/v1/tasks` | 201, 403, 422 | 201 |
| TASK-02 | GET `/api/v1/tasks` | 200, 400 | 200 |
| TASK-03 | GET `/api/v1/tasks/my` | — | 200 |
| TASK-04 | GET `/api/v1/tasks/{taskId}` | 200, 404 | 200 |
| TASK-05 | GET `/api/v1/tasks/assignment-candidates` | — | 200 |
| TASK-06 | PATCH `/api/v1/tasks/{taskId}` | 409 | — |
| TASK-07 | POST `/api/v1/tasks/{taskId}/open` | 200, 409 | 200 |
| TASK-08 | GET `/api/v1/tasks/{taskId}/reassignment-candidates` | 200 | — |
| TASK-09 | POST `/api/v1/tasks/{taskId}/reassign` | 200 | — |
| TASK-10 | GET `/api/v1/tasks/{taskId}/recovery-candidates` | 200 | — |
| TASK-11 | POST `/api/v1/tasks/{taskId}/recover` | 200 | — |
| TASK-12 | DELETE `/api/v1/tasks/{taskId}` | 204, 403, 404, 409, 422 | — |
| COMP-01 | POST `/api/v1/tasks/{taskId}/completions` | 201, 409 | 201 |
| COMP-02 | GET `/api/v1/tasks/{taskId}/completions` | 200 | 200 |
| COMP-03 | GET `/api/v1/tasks/{taskId}/completions/{submissionId}` | 200 | — |
| COMP-04 | POST `/api/v1/tasks/{taskId}/completions/{submissionId}/accept` | 200 | 200 |
| COMP-05 | POST `/api/v1/tasks/{taskId}/completions/{submissionId}/reject` | 200 | 200 |
| QUERY-01 | POST `/api/v1/tasks/{taskId}/queries` | 201 | 201 |
| QUERY-02 | GET `/api/v1/tasks/{taskId}/queries` | 200, 404 | 200 |
| QUERY-03 | GET `/api/v1/tasks/{taskId}/queries/{queryId}` | 200, 404 | — |
| QUERY-04 | GET `/api/v1/tasks/{taskId}/queries/{queryId}/replies` | 404 | 200 |
| QUERY-05 | POST `/api/v1/tasks/{taskId}/queries/{queryId}/replies` | 201, 409 | — |
| QUERY-06 | POST `/api/v1/tasks/{taskId}/queries/{queryId}/resolve` | 200 | — |
| QUERY-07 | POST `/api/v1/tasks/{taskId}/queries/{queryId}/reopen` | 200 | — |
| DASH-01 | GET `/api/v1/dashboard/overview` | 200, 422 | 200 |
| DASH-02 | GET `/api/v1/dashboard/action-required` | — | 200 |
| DASH-03 | GET `/api/v1/dashboard/distributions` | — | 200 |
| DASH-04 | GET `/api/v1/dashboard/trends` | 200 | 200 |
| DASH-05 | GET `/api/v1/dashboard/my-work` | — | 200 |
| DASH-06 | GET `/api/v1/dashboard/task-age` | 200 | 200 |
| DASH-07 | GET `/api/v1/dashboard/completions` | 200 | 200 |
| DASH-08 | GET `/api/v1/dashboard/private-queries` | 200 | 200 |
| DASH-09 | GET `/api/v1/dashboard/registrations` | 200, 403 | 200 |
| DASH-10 | GET `/api/v1/dashboard/employees` | 200, 403 | 200 |
| DASH-11 | GET `/api/v1/dashboard/recent-tasks` | 200, 422 | 200 |
| DASH-12 | GET `/api/v1/dashboard/recent-activities` | — | 200 |
| DASH-13 | GET `/api/v1/dashboard/entities` | 200 | 200 |
| WORK-01 | GET `/api/v1/workload` | 200 | 200 |
| WORK-02 | GET `/api/v1/workload/{employeeId}` | 200, 404 | — |
| NOT-01 | GET `/api/v1/notifications` | 200 | 200 |
| NOT-02 | GET `/api/v1/notifications/summary` | 200 | 200 |
| NOT-03 | GET `/api/v1/notifications/recent` | 200 | — |
| NOT-04 | POST `/api/v1/notifications/{notificationId}/read` | 200, 404 | 200 |
| NOT-05 | POST `/api/v1/notifications/read-all` | 200 | — |
| NOT-06 | DELETE `/api/v1/notifications/{notificationId}` | 204, 404 | — |
| NOT-07 | POST `/api/v1/notifications/clear` | 200 | — |
| NOT-08 | GET `/api/v1/notifications/{notificationId}/destination` | 200 | 200 |
| SYNC-01 | GET `/api/v1/synchronization` | 200 | — |
| OPS-01 | GET `/api/v1/health/live` | 200 | — |
| OPS-02 | GET `/api/v1/health/ready` | 200 | — |
| OPS-03 | GET `/api/v1/operations/{operationId}` | 200, 404 | — |

83 of 89 operations were observed in the database suite and 50 in browser logs. Together they exercised 89 distinct operations. Status coverage does not establish every response field, permission boundary or side effect.
