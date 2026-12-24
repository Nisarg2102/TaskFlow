# Current requirements and source precedence

Updated 08 December 2026 after checking all Tasky folders.

CR-001 v2.0 governs Entity Name, active-only management dashboards, permanent read-only completed history and authorized history after employee deletion. TECH-REC-002 v1.1 and its historical contracts define the selected implementation design. TECH-REC-001 v1.1 and its companions govern unrelated corrections, including initial manager OTP, five-minute split-verification proof, parent-locked reply numbering without a stored counter, and controlled email retry jitter. The owner-approved 11 December 2026 password policy is 8–128 characters, without mandatory composition rules.

The original RTF/DOCX/PNG files remain preserved evidence and are not current where they conflict with these corrections. Required local notification/outbox/revision persistence is atomic; only external post-commit delivery failure is retried without reversing a committed business operation. Current Assigner controls operations; creator identity is historical. Ordinary Under Review edits, deletion, reassignment and recovery remain prohibited. CR-001 authorized completed details expose historical creator information without granting operational authority.

Read [full-folder findings](</Users/mac/Desktop/Tasky/Document Reconciliation/FULL_FOLDER_RECHECK.md>) and the current corrected documents below.

- [Current CR-001 contracts](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>)
- [Corrected API specification](</Users/mac/Desktop/Tasky/API Documentation/v1.1/API_DES_001_REVISED_v1.1.md>)
- [Complete endpoint registry](</Users/mac/Desktop/Tasky/API Documentation/v1.1/ENDPOINT_REGISTRY.json>)
- [Corrected LLD sections](</Users/mac/Desktop/Tasky/Task Document/System Architecture(LLD)/v1.2/CR-001 Reconciled LLD.md>)

## CR-002 reconciliation

The approved assignment matrix applies to generation and candidates. Assignee transfer uses GET /tasks/:taskId/transfer-candidates and POST /tasks/:taskId/transfer. Existing and future queries are readable by authorized task viewers, with interaction restricted to participants. Employee deletion requires a selected eligible management successor for managed unfinished work.

Both endpoints use the existing employee session and task UUID. POST accepts only `replacementEmployeeId` and `expectedVersion`. It requires the existing CSRF protection and supports the Idempotency-Key header. A successful transfer returns HTTP 200 with `transferred: true` in the data envelope. The eligibility read returns active CR-003 candidates and excludes the sender and current assigner. Transfer writes revalidate eligibility, task state and version inside the transaction. The task log, completion and query routes keep their existing paths. The deletion request accepts `managementSuccessorId` when unfinished managed tasks exist.

The v1.1 JSON registry is a historical inventory. Apply these two routes alongside it when integrating CR-002.

## 12 December 2026 — Management workload and active Task Log

GET /api/v1/workload and /api/v1/workload/:employeeId use the same employee scope. Dashboard omits the INVOLVED filter for workload only. GET /api/v1/tasks (active) and active task detail use the revised management coverage. See Task Document/CURRENT_REQUIREMENTS.md, Management workload and active Task Log. No response shape changes.

## AUTH-004 — Owner decision of 12 December 2026

Role eligibility is approved for Admin, Head, HOD and Member. Only the authenticated account may be targeted. Existing login and reauthentication remain separate from linking. POST /auth/google/link and POST /auth/google/link/confirm, callback continuation, database attempt storage, five-minute proof limit, matching-email restriction, session rotation and notification handling remain proposals. No additional route is approved or registered by this decision.

## AUTH-004 — 12 December 2026 · Approved amendment

POST /api/v1/auth/google/link requires LINK intent. The existing Google callback validates the attempt without associating accounts. POST /api/v1/auth/google/link/confirm accepts attemptId and PREVIEW, CANCEL or CONFIRM. Only CSRF-protected CONFIRM writes the association. See API Documentation/v1.1/AUTH-004.openapi.json.

### REG-PRIV-001 · Resolved by owner approval · 15 December 2026

The owner explicitly accepted public account status disclosure for REG-01 only. This supersedes the earlier generic registration feedback requirement. POST /api/v1/registration/email/otp returns HTTP 200 for valid requests within limits. A new address receives accepted=true with expiresInSeconds and resendCooldownSeconds after the OTP is queued. The demo uses local mail only. Existing addresses receive accepted=false with status ACTIVE (sign in), PENDING (await review) or REJECTED (sign in to reapply). No new code is issued for these addresses. Never include identity, role or rejection remarks in the public result.

Anyone entering an address can now discover its account state. Preserve rate limits, CSRF checks, normalized email matching, OTP proof and registration approval. Password recovery and profile verification retain their existing response contracts.

## CR-003 · Assignee transfer authority · 15 December 2026

TRANSFER-01 GET /api/v1/tasks/{taskId}/transfer-candidates filters active recipients by the [CR-003 matrix](<../Task Document/CURRENT_REQUIREMENTS.md>). TRANSFER-02 POST /api/v1/tasks/{taskId}/transfer rechecks the same policy under lock. Existing UUID, CSRF, Idempotency-Key and request body (replacementEmployeeId, expectedVersion) are unchanged. Non-assignees receive 404. Ineligible recipients receive 403, self-transfer 422, stale versions and invalid states 409. No reason field.

## CR-004 · Temporary employee chat · 17 December 2026

The revised operation inventory has 101 entries. See [CR-004 OpenAPI](v1.1/CR-004.openapi.json) and [registry](v1.1/ENDPOINT_REGISTRY.json). Six chat operations reuse authentication, validation, CSRF and response envelopes.


## CR-005 · Personal task reminders · 18 December 2026

See v1.1/CR-005.openapi.json and v1.1/ENDPOINT_REGISTRY.json. The 105 operations include REMINDER-01 GET /api/v1/reminders?tasks=UUID,... (1–100), REMINDER-02 POST and REMINDER-03 PATCH on the same path and REMINDER-04 POST /api/v1/reminders/cancel. Writes require CSRF and a UUID Idempotency-Key. Active assignees only. Responses contain server time and current eligible assignments. Stale writes return 409 or 404. Replayed writes return current state.

## CR-006 v1.1 · optional task deadlines

Existing authenticated /api/v1 routes retain CSRF, version, idempotency and role policies. UTC ISO date-time input is deadlineAt. POST /tasks accepts absent or null. PATCH /tasks/:id accepts omission to retain, null to remove, future instant to set. A new selection must be strictly later than server time. Ordinary updates require the current assigner and Assigned, In Progress or Reopened. POST /tasks/:id/reassign permits omission or future replacement. POST /tasks/:id/transfer accepts only replacementEmployeeId and expectedVersion. POST /tasks/:id/recover retains existing deadline. No override for management roles.

GET /tasks/:id, GET /tasks/my and GET /tasks return optional deadlineAt and applicable deadlineCondition. Task resources carry deadlineRevision, deadlineModifiedAt, deadlineModifiedBy and deadlineAction. Active deadline filters are NONE, HAS, TODAY, UPCOMING and OVERDUE. Completed view uses NONE, ON_TIME and LATE on accepted evidence. Omit deadline for all. GET and POST /tasks/:id/completions expose deadlineAtSubmission and deadlineTimeliness. POST /tasks/:id/completions/:submissionId/reject requires deadlineAt only after expiry, in addition to the existing instructions and versions. Acceptance retains snapshot. No client-controlled submission timestamp. Notifications add DEADLINE_ADVANCE, DEADLINE_TODAY and DEADLINE_OVERDUE under TASK_MANAGEMENT. Resolve TASK through the existing authorized destination operation.
