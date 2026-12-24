# Current requirements and source precedence

Updated 08 December 2026 after checking all Tasky folders.

CR-001 v2.0 governs Entity Name, active-only management dashboards, permanent read-only completed history and authorized history after employee deletion. TECH-REC-002 v1.1 and its historical contracts define the selected implementation design. TECH-REC-001 v1.1 and its companions govern unrelated corrections, including initial manager OTP, five-minute split-verification proof, parent-locked reply numbering without a stored counter, and controlled email retry jitter. The owner-approved 11 December 2026 password policy is 8–128 characters, without mandatory composition rules.

The original RTF/DOCX/PNG files remain preserved evidence and are not current where they conflict with these corrections. Required local notification/outbox/revision persistence is atomic; only external post-commit delivery failure is retried without reversing a committed business operation. Current Assigner controls operations; creator identity is historical. Ordinary Under Review edits, deletion, reassignment and recovery remain prohibited. CR-001 authorized completed details expose historical creator information without granting operational authority.

Read [full-folder findings](</Users/mac/Desktop/Tasky/Document Reconciliation/FULL_FOLDER_RECHECK.md>) and the current corrected documents below.

- [Current CR-001 contracts](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>)
- [Corrected API specification](</Users/mac/Desktop/Tasky/API Documentation/v1.1/API_DES_001_REVISED_v1.1.md>)
- [Complete endpoint registry](</Users/mac/Desktop/Tasky/API Documentation/v1.1/ENDPOINT_REGISTRY.json>)
- [Corrected LLD sections](</Users/mac/Desktop/Tasky/Task Document/System Architecture(LLD)/v1.2/CR-001 Reconciled LLD.md>)

## AUTH-004 — 12 December 2026 · Approved amendment

Require local password reauthentication within five minutes through confirmation. Bind the single-use attempt to session, account, version, proof, state, nonce and PKCE. Protect sensitive context with encryption. Validate signature, issuer, audience, expiry, nonce and matching verified email. Enforce provider subject and account uniqueness under transaction locks. Reject stale, revoked, replayed and restricted sessions.

## CR-004 · Temporary employee chat · 17 December 2026

CR-004 §§17–20 and 32 require immediate expiry filtering, indexed 500-row cleanup batches at startup and every minute, backlog monitoring and isolated 500-employee / 100-user load tests. A short local test does not establish sustained hosted capacity.


## CR-005 · Personal task reminders · 18 December 2026

CR-005 §35 applies the five-second healthy notification visibility target to personal reminders. Measure persistence and browser visibility separately. Test 500 accounts and 100 simultaneous clients, indexed backlog drain and restart. A local sample does not guarantee hosting performance. Keep the existing main database RPO and RTO.
