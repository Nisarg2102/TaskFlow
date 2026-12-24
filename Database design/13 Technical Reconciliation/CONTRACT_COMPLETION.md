# Recovery and maintenance contracts

These contracts form part of TECH-REC-001 v1.1. They are selected design decisions, not deployed services or verified operational guarantees.

## Recovery journal and operation identity

Use a durable external journal with conditional creation and versioned compare-and-swap transitions. Each operation has a random immutable operation ID, actor identity, operation type, canonical request digest, plan revision, plan digest, target identifiers, expected versions, creation time, journal version and state. The request digest excludes plaintext credentials and private content. A repeated client idempotency key resolves to the same operation ID; using it for a different request conflicts.

A PREPARED plan is immutable. Local execution records its operation ID and plan digest in the same transaction as the business changes. A changed plan requires a new plan revision and confirmed termination of the old attempt. Do not reuse an ABORTED plan or assume a timeout means rollback. A coordinator must establish that no old transaction can still commit before marking it ABORTED. An unknown transaction outcome remains UNRESOLVED until authoritative evidence establishes its outcome.

The journal permits PREPARED to COMMITTED, ABORTED or UNRESOLVED; UNRESOLVED to COMMITTED or ABORTED only with verified evidence; COMMITTED to RECONCILED after restoration checks. ABORTED is terminal. State transitions are conditional on the previous journal version. A response loss never allocates a new operation identity automatically.

## Deletion acknowledgement and status

The local transaction commits only after the independent PREPARED intent is durably confirmed. It revalidates the exact task set, target and replacement versions, then writes its local reconciliation record with business_event_id equal to the operation ID. Durable success is returned only after external COMMITTED confirmation. A failure of external finalization leaves the local deletion committed and the operation pending.

Add GET /api/v1/operations/{operationId} as a technical status contract. It returns only operationId, state, retryAfter where applicable and a safe result code. It exposes no deleted task payload, private content or resource-version details. Authenticate and authorize the original actor against current policy; unauthorized callers receive the same unavailable-resource response as an unknown operation. Status lookup cannot execute a deletion. Polling uses bounded backoff. A 202 response includes the status URL; without a working authorized status mechanism, do not deploy asynchronous acknowledgement. Recalculate the API inventory when integrated; do not assert 88 endpoints remains correct.

The API establishes the operation-to-idempotency-key mapping in the journal before local execution. Persist that mapping at least as long as the corresponding unresolved operation or recovery record. Expiration of the ordinary 24-hour database idempotency row does not permit blind repetition of an unresolved operation.

## Recovery coordinator and reopening barrier

Run reconciliation under a separate technical service identity, app_recovery_coordinator, with no ordinary business-table access. This is a database/infrastructure role, not an employee role or new business table. Grant narrowly scoped functions to read pending local reconciliation metadata and record confirmed external persistence. Recovery repair functions are available only in an isolated recovery deployment with explicitly enabled administrative access. The mail worker receives neither journal write credentials nor business recovery permissions.

Before restoration, disable API mutation traffic, mail dispatch and identifier allocation. Fence prior application/worker generations so a former primary cannot continue accepting writes. Verify the external journal is complete and readable for the recovery interval before using it to justify reopening.

Replay only confirmed committed deletion plans. Match stable UUIDs and versions; preserve deletion dependency order. If an intended transfer recipient is absent, deleted or has conflicting restored eligibility, isolate the affected task and obtain evidence-based repair; do not silently transfer it to another employee or undo deletion. If the plan depends on post-backup state that is unavailable, keep that scope isolated. Do not blindly re-execute an unresolved intent.

The selected initial recovery policy keeps the entire application closed while journal completeness or affected-scope isolation cannot be proved. Four-hour RTO remains a target, not a guarantee that ambiguity will be resolved within four hours. Record unresolved operations and escalation ownership in the recovery runbook and exercise this case in drills.

## Security state changes

Use PREPARED intent before password replacement/recovery, email change, role change, activation and Google association changes. Bind identity, event type, old/new resource versions and a digest of the intended non-secret outcome. Never copy password hashes, OTPs, tokens or private messages into the journal. Atomically bind the local security change and its idempotency result to the operation ID; finalize COMMITTED after confirmed local commit.

If journal preparation fails, reject the new security mutation before execution. If finalization fails, preserve committed security changes and revoked sessions, expose only the safe pending outcome and reconcile without rerunning the mutation. Any irreversible proof consumption belongs to the same local transaction. A fresh credential check must never accept an older restored credential solely because the backup contains it.

After restoration, if current credential, verified email, role or activation state cannot be established for an identity touched by committed or unresolved security intents, keep that identity inaccessible. If journal coverage cannot establish the complete affected set, keep all restored authentication disabled until verified recovery completes. Current email ownership must be independently verified before sending credential recovery material to a restored address. Recovery of the protected Admin/Head uses an independently authenticated operator procedure, not the potentially obsolete restored password/email alone.

## Identifier allocation

Each sequence has an external high-water mark and generation. Reserve 1,000-value ranges by atomic conditional increment, keyed by reservation ID. Lost responses resolve that same reservation ID. Never reserve overlapping ranges. Runtime SQL roles have no direct sequence USAGE; a protected allocator checks the current fencing generation and confirmed local range before allocating. When a range is exhausted, stop allocation, reserve the next range outside the transaction and resume only after durable confirmation.

Recovery abandons all old reserved ranges, fences the old generation and starts beyond the independent high-water mark. If fencing cannot exclude the old primary, writes remain disabled. Range-boundary checks, concurrent reservation and lost acknowledgements require real failure-injection tests with the selected provider.

## Worker boundaries

Claiming consumes no attempt. Attempt reservation locks eligibility dependencies before outbox, then checks current owner/token/expiry, attempt limit and absence of any unresolved STARTED attempt for the event. Increment and STARTED insertion commit together. Each reserved attempt may issue at most one provider call. A crash before the call can consume an attempt; recovery records uncertainty rather than refunding it.

Use a provider idempotency key stable for the logical outbox event where supported. Provider acceptance finalizes one matching STARTED attempt and one outbox row atomically; require exact affected-row counts. Set finished_at, accepted_at and terminal_at, clear lease and retry fields, and clear protected payload. Stale owners cannot finalize. Unknown provider outcome is not proof of nondelivery. Maximum five reservations bounds attempts but cannot guarantee successful delivery or prevent all duplicates.

After an expired lease, revalidate dependencies in canonical lock order, mark outstanding STARTED attempts OUTCOME_UNKNOWN, cancel ineligible events, fail exhausted events, otherwise persist the next retry time. With no reserved attempt, return to PENDING with next_attempt_at set to current database time. Never leave a ready state with null next_attempt_at.

## Restricted cleanup functions

All functions accept batch_size INTEGER in 1–500, use a transaction-scoped advisory lock for that cleanup operation, bounded row locking and a five-second transaction budget. Reject arbitrary target/table identifiers. Return only deleted/updated counts and sanitized error codes. A dedicated NOLOGIN maintenance owner has the minimum necessary table/column grants. Runtime roles cannot assume that owner. Revoke PUBLIC function execution in the same migration transaction that creates the function, grant only the required role and fix a trusted search_path with pg_temp last. PostgreSQL documents these SECURITY DEFINER safeguards. [PostgreSQL CREATE FUNCTION](https://www.postgresql.org/docs/18/sql-createfunction.html)

| Function family | Permitted effects |
|---|---|
| cleanup_expired_sessions | Delete only revoked/absolute-expired/idle-expired sessions beyond retention eligibility; never revive or extend them |
| clear_ineligible_protected_payloads | Clear obsolete encrypted payload and cancel unsent ineligible outbox events under lease coordination |
| cleanup_terminal_email_events | Delete eligible terminal outbox rows and cascading attempts; preserve unresolved delivery/recovery dependencies |
| cleanup_terminal_otp_challenges | Detach eligible terminal outbox references under the schema amendment, then delete expired/terminal challenges with no usable proof |
| expire_email_change_requests | Expire eligible requests and invalidate challenges; cancel dependent unsent emails; update authorized profile/notification revisions |
| cleanup_terminal_email_changes | Invalidate notification destinations, clear allowed expired-challenge references, then delete eligible terminal requests and increment affected recipient revisions atomically |
| cleanup_expired_idempotency | Delete only expired settled rows; preserve unresolved operation dependencies |
| cleanup_expired_rate_limits | Delete only after both window and block have ended plus selected retention |
| cleanup_notification_receipts | Delete only after 30 days and a verified no-replay/no-unresolved-recovery predicate; otherwise retain |

The worker has EXECUTE on these functions, not direct notification/revision/business-table privileges. Function ownership grants cover necessary destination invalidation and revision updates. Notification content remains unchanged; redaction on reads still follows current authorization. Administrative authorization does not grant private-query access.

For records required removed within seven days, set cleanup eligibility at six days after effective expiry/terminal time, schedule hourly and alert at six days twelve hours. Drain bounded batches until no eligible work remains; monitor oldest eligible age. Daily cleanup remains for 30-day metadata and rate-limit retention. A scheduling outage can breach the deadline and must be reported, not relabeled compliant. Effective session expiry is the earlier of absolute expiry and last qualified interactive activity plus the applicable idle timeout; polling does not extend activity.

Known invalidation clears sensitive payload within its business transaction when the row is locally available; minute-level cleanup is the fallback for clock-derived expiry. Encrypted backup copies follow the backup retention policy. Reconciliation and legal holds are explicit exceptions with reason and release condition, not indefinite undocumented retention.
