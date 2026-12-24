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

CR-002 uses the existing modular monolith, transaction coordinator, PostgreSQL and synchronization mechanisms for collaborative assignment and assignee transfer.

## AUTH-004 — 12 December 2026 · Approved amendment

Admin, HOD (Head), HOD and Member may link their own verified Google identity from My Profile → Account Security → Sign-in Methods. Preserve password login, account identity, approval, protections, history and tasks. No delegated linking, automatic email-based linking, unlinking or access elevation. Prepare the independent journal before mutation. Atomically associate the identity, advance account version, revoke prior sessions, issue a replacement within the original lifetime and scope, and queue one owner-only Account Security notification and one email via the outbox. Finalize after commit. For HTTP 202 use GET /api/v1/operations/{operationId} to reconcile the journal using the committed receipt without repeating association.

## CR-003 · Assignee transfer authority · 15 December 2026

The existing task module handles all assignee transfers. Its shared transfer policy is independent of generation and manager reassignment. The current ownership chain, notification and synchronization infrastructure remain in place. See [CR-003](<../Task Document/CR-003 Transfer Authority.md>).

## CR-004 · Temporary employee chat · 17 December 2026

The protected Next.js chat view calls the NestJS Chat module. Existing PostgreSQL accounts and sessions remain authoritative. A dedicated volatile PostgreSQL 18 cluster per environment stores private text. Temporary storage failure never redirects messages to business storage. One worker job runs independently of the email outbox. See docs/operations/BACKUP_AND_DISASTER_RECOVERY.md for the release gate.


## CR-005 · Personal task reminders · 18 December 2026

The Next.js client reads private summaries in one request per visible personal page. Nest validates the session and owns scheduling. The main PostgreSQL database stores the schedule and cancels within task workflows. The existing worker executes bounded batches. No device timer or external scheduler is required. Only the owner’s TASKS and NOTIFICATIONS revisions change on delivery.
