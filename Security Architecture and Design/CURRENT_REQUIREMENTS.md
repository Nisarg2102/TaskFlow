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

CR-002 broadens historical query reading only to authorized task viewers, retains participant-only interaction, and removes former-assignee access absent another authorization. Successor selection must prevent task self-assignment and self-verification.

## AUTH-004 — Owner decision of 12 December 2026

Require explicit intent, successful local credential verification, a verified Google identity and explicit confirmation. Email equality alone grants no access. Bind to the authenticated account and session, enforce identity uniqueness, reject replay and apply the same security journal guarantees for every role. Preserve existing session scope. The exact proof, continuation, session and notification contracts remain pending. Admin and Head are eligible on the same terms as HOD and Member. Protected account administration remains restricted.

## AUTH-004 — 12 December 2026 · Approved amendment

Require local password reauthentication within five minutes through confirmation. Bind the single-use attempt to session, account, version, proof, state, nonce and PKCE. Protect sensitive context with encryption. Validate signature, issuer, audience, expiry, nonce and matching verified email. Enforce provider subject and account uniqueness under transaction locks. Reject stale, revoked, replayed and restricted sessions. Prepare the independent journal before mutation. Atomically associate the identity, advance account version, revoke prior sessions, issue a replacement within the original lifetime and scope, and queue one owner-only Account Security notification and one email via the outbox. Finalize after commit. For HTTP 202 use GET /api/v1/operations/{operationId} to reconcile the journal using the committed receipt without repeating association.


## Profile password change — 12 December 2026

Owner amendment applies to the original app only. All four employee roles with a local credential verify a six-digit account email OTP before choosing and confirming a new password. No current password prompt. Reuse the existing password recovery challenge infrastructure with a distinct profile scope bound to account, session, email, account version and credential timestamp. Consume the five-minute proof once. Preserve session revocation, journal, password screening, security notifications and email. This makes access to the signed-in session and mailbox sufficient for password change. Google linking, other reauthentication and isolated demo rules remain unchanged.

## CR-004 · Temporary employee chat · 17 December 2026

Only authenticated active employees have access. Neither task access nor privileged roles override pair scoping. Strict request shapes, session-bound CSRF, tab account comparison, no-store, parameterized SQL and text-only rendering apply. Chat GETs and receipts do not extend idle sessions. Limits per account per minute are 40 sends and 300 other operations. No message content or peer identifiers in operational logs. Prohibit request-body capture, query-string logging, persistent browser caches and chat exports. Production requires HTTPS and verified storage isolation. No end-to-end encryption claim.


## CR-005 · Personal task reminders · 18 December 2026

Authenticated, active HEAD, HOD or MEMBER only. Enforce owner by session and current assignment, including the exact open relationship. The optional account header only checks for stale tabs. Strict bodies reject owner overrides. Apply CSRF, private no-store responses, account and epoch cache keys, per-account limits of 300 reads and 40 writes per minute and optimistic version checks. Do not log schedules. Notification previews and destinations require fresh task authorization. Restored dispatch remains fenced under CD-25.
