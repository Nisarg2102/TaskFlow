# Backup, PITR & Disaster Recovery Runbook (`CD-25`)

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
