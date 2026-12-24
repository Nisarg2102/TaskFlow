# Backup, PITR & Disaster Recovery Runbook (`CD-25`)

## Current recovery scope

**DR-NEON-02 · Owner decision** — Use Neon Free for business recovery. Exclude independent recovery journals from the current architecture and future upgrade requirements. This supersedes DR-NEON-01 only on journal scope. The 30-day business backup target remains deferred until upgrade. Preserve existing data and safeguards. Production code still requires a durable journal for some operations and may return HTTP 503. Reconcile and test those operations before release.

The one-hour RPO and four-hour RTO remain unverified targets.

1. Fence access and stop workers as in §2. Record the incident time and available Neon history immediately. The ceiling is six hours or 1 GB of changes, whichever limits history first.
2. Select a known safe point before the incident and restore into isolation. Preserve the original. If no safe point exists, escalate possible data loss. Never restore chat.
3. Check deletions, task ownership, completed history, issued IDs, sessions, security changes and delivery receipts. A restored database alone cannot prove what happened after the restore point. Keep traffic and dispatch blocked if safety cannot be established. Preserve the reminder and deadline pauses and keep email stopped.
4. Record measured loss and elapsed recovery time. Verify integrity and application behavior before authorizing cutover. Do not disable production journal checks to force recovery.

### Historical CD-25 procedure · superseded

The following journal-based sequence documents the previous design and current runtime dependencies only. It is not an active implementation or procurement requirement. Use the current recovery scope above. Never reopen a restored system with unresolved safety checks.

> [!CAUTION]
> Never perform live database resets or skip recovery-barrier checks. All recovery steps assume fenced prior instances and verified external durability journal availability before opening traffic.

## 1. Backup & Recovery Targets (`NFR §10`, `CONTRACT_COMPLETION.md`)
- **RPO**: <= `1 hour` (continuous PostgreSQL WAL archiving / PITR + daily physical base backups).
- **RTO**: <= `4 hours` (note: per `CONTRACT_COMPLETION.md §Recovery coordinator`, `4h` is an operational target; restoration stays fail-closed until journal integrity is proven).
- **Retention**: `30 days` encrypted backups; encrypted copies retain ciphertext only under keys managed separately from database backups.

## 2. Controlled Restoration Sequence
1. **Fence & Freeze**:
   - Disable API ingress (`apps/api`), stop email dispatch (`apps/worker`), and fence prior primary compute instances so stale processes cannot hold database leases or allocate identifiers.
2. **Restore PostgreSQL 18 + WAL PITR**:
   - Restore the latest verified base backup + WAL stream into an isolated restoration database to the selected recovery timestamp.
3. **Verify Stage 16 External Journal Completeness (`app_recovery_coordinator`)**:
   - Confirm the independent durable journal is complete and readable through the outage window.
   - If completeness cannot be verified, **keep application traffic closed** and escalate cleanly.
4. **Reconcile Deletions, Transfers & Completed History**:
   - Inspect pending/committed external journal deletion intents against `app.deletion_reconciliation_records`, `app.employee_deletion_records`, and `app.task_deletion_records` using UUIDs and expected versions.
   - Replay only confirmed `COMMITTED` plans in dependency order; isolate conflicts (for example, deleted transfer replacement candidates) for explicit administrative remediation without silently undoing deletions or altering historical completed tasks (`COMPLETED` immutability triggers remain enabled).
5. **Fence Readable Sequences & Security State**:
   - Advance `app.task_readable_id_seq` and `app.registration_readable_id_seq` above `GREATEST(COALESCE(MAX_ASSIGNED, 0), EXTERNAL_FENCE_RESERVATION)` so post-recovery IDs never collide with `TASK-xxxxxx` or `REQ-xxxxxx` issued near the crash boundary.
   - Reconcile any interrupted credential, email-change, or role-change operations via security state records; do **not** trust stale cached sessions or unverified restored emails (`SEC-RESTORE-01`: keep revoked sessions invalid).
6. **Controlled Health & Smoke Verification**:
   - Verify `psql` connectivity under `app_api`, `app_worker`, and `app_recovery_coordinator` least-privilege roles.
   - Execute `scripts/ops/reconciliation-healthcheck.sql`, confirm `0` dangling `OUTCOME_UNKNOWN` outbox anomalies without operator acknowledgment, re-enable traffic, and record drill metrics against RPO/RTO targets.

## CR-004 · Temporary employee chat · 17 December 2026

Run pnpm chat:up from the root before starting the local API, worker and demo. It creates an ignored local .env.chat if absent and starts compose.chat.yaml. Original and demo use separate loopback ports 5445 and 5446 and separate credentials. Never target these services with business dumps, base backups, replication, snapshots or restores. Never copy .env.chat into source control. Restarting a temporary database container may lose all conversations, including unexpired ones. Restore business storage normally and start fresh empty chat storage independently.

The local data directories are tmpfs. Unlogged rows, minimal WAL, zero senders and archiving off apply only to chat. Each query excludes expired rows. The startup and 60-second worker uses SKIP LOCKED batches of 500 with a maximum of 100 batches per pass. Inspect chat.cleanup backlog and chat.cleanup.failed. A missed pass delays row removal only. Recovery must never repopulate messages. Treat the 24-hour rule as an access deadline. Disk, swap and snapshot erasure are unproven.

Before production obtain written provider configuration and restore evidence covering database dumps, physical copies, WAL/PITR, host and VM snapshots, cPanel, replicas, swap, logging, disaster recovery and independent backup copies. If exclusions cannot be proven, keep chat disabled there until an independently isolated volatile PostgreSQL host is approved. Apply DR-NEON-02 to business data only.


## CR-005 · Personal task reminders · 18 December 2026

Owner decision DR-CR005. Before restoring, fence every old worker and set REMINDER_RECOVERY_PAUSED=1 on every replacement worker outside the restored database. Keep ingress closed. After promotion and before allowing connections, execute REVOKE EXECUTE ON FUNCTION app.dispatch_due_reminders() FROM app_worker as the schema owner. Keep privileged workers stopped. Confirm the pause log reminders.recovery.paused and unchanged pending counts. A promoted backup can report pg_is_in_recovery() false. PostgreSQL cannot infer that later cancellations, edits, notifications, clear operations or eligibility changes are missing.

Do not resume from a restored snapshot based only on local receipts. Before resuming, verify available evidence through the outage window for reminder ID, version, assignment, schedule, cancellation, trigger and delivery receipts plus later clears. Reconcile against current identities, deletions and assignments. Verify no duplicate or resurrected reminder in an isolated drill. Keep dispatch disabled until reconciliation is verified. Only then restore the worker EXECUTE grant, remove the external pause flag and restart under the recovery release procedure. Ordinary restarts of the same authoritative database catch up automatically. Existing main backup RPO and RTO apply. Chat exclusions never apply here.
