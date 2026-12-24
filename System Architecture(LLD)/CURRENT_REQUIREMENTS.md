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

CR-002 supersedes participant-only query reads, the old assignment matrix and automatic assigner transfer on role change. Read access follows task visibility. Query actions remain participant controlled. Direct assignee transfer resets to Assigned and preserves current assigner. Employee deletion requires an eligible selected management successor.

## AUTH-004 — 12 December 2026 · Approved amendment

POST /api/v1/auth/google/link requires LINK intent. The existing Google callback validates the attempt without associating accounts. POST /api/v1/auth/google/link/confirm accepts attemptId and PREVIEW, CANCEL or CONFIRM. Only CSRF-protected CONFIRM writes the association. See API Documentation/v1.1/AUTH-004.openapi.json. Require local password reauthentication within five minutes through confirmation. Bind the single-use attempt to session, account, version, proof, state, nonce and PKCE. Protect sensitive context with encryption. Validate signature, issuer, audience, expiry, nonce and matching verified email. Enforce provider subject and account uniqueness under transaction locks. Reject stale, revoked, replayed and restricted sessions. Prepare the independent journal before mutation. Atomically associate the identity, advance account version, revoke prior sessions, issue a replacement within the original lifetime and scope, and queue one owner-only Account Security notification and one email via the outbox. Finalize after commit. For HTTP 202 use GET /api/v1/operations/{operationId} to reconcile the journal using the committed receipt without repeating association.

## CR-003 · Assignee transfer authority · 15 December 2026

Transfer candidates and the task detail action use the shared transfer policy. Lock sender, receiver and current assigner in sorted order, then lock the task. Recheck active roles, assignee, exclusions, status, version and open relationship. Close and create relationships, append role snapshots, reset status and increment the version in one transaction. Notify the receiver and manager. Update TASKS, WORKLOAD, PRIVATE_QUERIES and NOTIFICATIONS for affected users. Keep the existing idempotency scope and preserve task age, submissions, instructions and query history.

## CR-004 · Temporary employee chat · 17 December 2026

CHAT-01..06 use the existing global guards and request validation. Lock the two active business identities in UUID order for pair operations, then use a single parameterized statement on the volatile store. No distributed commit. If a response is lost, retry with the same sender and retry UUID. Concurrent creation derives the same pair without a separate row. Deletion locks serialize with sends. After committed deletion, purge both directions. The worker reconciles missed purges against current account IDs. No identity reuse by email.

Active history polls every two seconds with 50-row descending UUIDv7 pages. Recent and unread poll every five seconds. A shared unread query serves the bell, notification links and sidebar. Account and authorization epoch scope cache entries. Opening a thread renders text nodes. IntersectionObserver checks incoming bubbles and document visibility before acknowledging. Inactive queries have zero garbage collection delay. Local expiry uses server UTC and elapsed time. Render timestamps in Asia/Kolkata.


## CR-005 · Personal task reminders · 18 December 2026

Use account-scoped idempotency reservation, active account share lock, current task update lock, open assignment share lock, then reminder mutation. The worker uses nonblocking account, task and relationship share locks before a version-checked pending row update lock. Recheck the clock, assignment and status. A changed or locked row is skipped. Workflow triggers run inside the coordinator transaction. An eligibility change that commits first removes the pending row. A delivery that commits first follows notification destination rules.

Worker contract — run immediately and every second without overlap, up to ten calls of 20 ordered rows per pass. Each call commits receipts, notifications, trigger timestamps and owner revisions together. Failure rolls back that call for the next pass. No upper lateness limit. On recovery follow the CD-25 runbook.

Notification registry — PERSONAL_TASK_REMINDER, category TASK_MANAGEMENT, recipient current reminder owner, event ID reminder UUID, destination TASK. Store a generic summary and readable task ID. Append current title and entity only on authorized reads. Recheck destination when opened. Existing read and clear operations apply. No outbox or chat event.
