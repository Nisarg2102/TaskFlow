# Schema contract amendments

This is the precise delta to the DB-DES-003 dictionary for TECH-REC-001 v1.1. All unlisted fields, limits, uniqueness and immutability rules remain as specified in that dictionary. There are 25 application tables, no reply_counter column, and no database changes have been executed.

## Verification proof fields

Add otp_challenges.proof_expires_at and proof_consumed_at, each nullable TIMESTAMPTZ(3), default NULL. No additional proof table or proof-token plaintext is stored. Existing challenge UUID identifies one proof authorization. Proof signing-key version belongs in the signed envelope, with a retained key ring sufficient for the short proof lifetime. HMAC/digest serialization must similarly carry its version without exposing the secret.

Use proofs only for registration/password recovery flows that separate verification from final execution. Email-change verification consumes OTP and changes email in one transaction and creates no proof. A successful split verification locks the challenge, validates current time/scope/purpose/attempts and changes ACTIVE to CONSUMED, records consumed_at and sets proof_expires_at to five minutes after successful verification. This five-minute proof duration is a selected technical default in this revision; it is distinct from OTP validity. Clear the OTP outbox protected payload in that transaction. The original OTP cannot be reused.

The proof binds challenge ID, operation scope, purpose, verified destination and applicable identity, issuance time and expiry. Transport it in a Secure HttpOnly operation cookie with the required CSRF protection. Its signature alone never authorizes the final operation.

Final execution locks applicable identity/account and challenge in canonical order. Require status CONSUMED, no invalidated_at, unexpired proof, proof_consumed_at NULL, matching bindings and current account/destination eligibility. Set proof_consumed_at atomically with the final business operation, required effects and idempotency result. A failed transaction leaves the proof usable only if it remains eligible. Replaying the original successful operation key resolves its safe committed result without consuming the proof again. Another key cannot reuse it.

Resend, password/email changes and account deletion invalidate conflicting unused proofs under the same account/scope lock. For a previously CONSUMED challenge, preserve status and consumed_at as historical verification evidence and set invalidated_at; never erase proof expiry/consumption history. This is an explicit exception to any earlier assumption that CONSUMED implies invalidated_at must be null. ACTIVE challenges transition to the applicable invalidated/superseded state. Proof acceptance always checks invalidated_at independently.

| Constraint | Exact required condition |
|---|---|
| Proof eligibility by purpose | Proof timestamps are NULL unless purpose is REGISTRATION or PASSWORD_RECOVERY |
| Proof expiry | Non-null proof_expires_at requires status CONSUMED and consumed_at non-null; proof_expires_at greater than consumed_at |
| Proof consumption | Non-null proof_consumed_at requires proof_expires_at non-null and consumed_at <= proof_consumed_at < proof_expires_at |
| Invalidation ordering | If consumed_at and invalidated_at both exist, invalidated_at >= consumed_at |
| OTP verification evidence | CONSUMED requires consumed_at; initial unsuccessful challenges cannot carry proof metadata |
| Cleanup | No usable proof may be deleted; restored proofs are invalidated before access resumes |

CHECK definitions must explicitly handle nullable fields; PostgreSQL permits a CHECK result of NULL, so nullability requirements cannot be inferred from comparisons alone. Cross-table conditions use FKs or coordinated integrity enforcement. [PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)

## Optional security references and retention exceptions

Select ON DELETE RESTRICT and ON UPDATE RESTRICT for otp_challenges.email_change_request_id and email_outbox.otp_challenge_id. Both remain nullable. Cleanup explicitly detaches them only through restricted maintenance functions before deleting the referenced record. This makes dependency handling visible and prevents accidental cascading deletion of retained email metadata.

Detachment is permitted only after the outbox is terminal, has no STARTED or unresolved OUTCOME_UNKNOWN attempt requiring that dependency, has no active lease and protected_payload is NULL. Clear otp_challenge_id before deleting an otherwise eligible challenge. Preserve event identity, destination fingerprint and attempt metadata. Active delivery references cannot be detached. If an unresolved dependency requires a challenge beyond seven days, retain it as a documented exception, minimize sensitive payload and alert on the hold.

Before removing a terminal email-change request, remove or detach its eligible terminal challenges; a challenge with an unresolved hold retains the request. Invalidate every notification destination_email_change_id by changing destination_type to NONE and clearing all typed destination columns in the same transaction. Update affected account revisions and preserve safe notification text. Use the same explicit invalidation approach for task, completion and query destinations before their permanent deletion. All six typed notification destination FKs use ON DELETE RESTRICT and ON UPDATE RESTRICT, so an omitted invalidation fails rather than creating a broken destination.

These are narrow lifecycle exceptions to immutable reference fields: a permitted reference can become NULL during authorized cleanup, but can never be reassigned to a different target. Migration-owner and runtime tests must verify both the allowed exception and prohibited rewrites.

## Relationship integrity

Retain UNIQUE(id, task_id, employee_id) on assignment_relationships. Completion references (assignment_relationship_id, task_id, submitted_by_id); query references (assignment_relationship_id, task_id, created_by_id). Both composite FKs use ON DELETE CASCADE, ON UPDATE RESTRICT. Keep direct task CASCADE references and test their combined graph. The chosen composite keys preserve same-task and original-employee integrity without confusing current assignment with historical submission ownership.

Use deferred assignment/completion checks triggered by changes to tasks and both dependent tables, inspecting final transaction state. Skip a task that has been legitimately deleted. All write paths coordinate through the parent task lock. Participant identity fields are immutable; reply author must be one of the relationship’s original participants. Read access and communication eligibility still require backend authorization.

## Exact canonical names

Use notifications.recipient_account_id, email_delivery_attempts.outbox_id, email_outbox.lease_token and outbox status ACCEPTED. Retain exact receipt/outbox uniqueness from revised §88. For search, select lower(title) with a matching expression trigram index and parameterized lower(title) search; do not combine that query with an assumed equivalent plain-title example. Case normalization and wildcard escaping are handled consistently before execution.

## Schema completion artifact

The implementation must generate a machine-readable catalog manifest from the reconciled dictionary plus this delta. Each column entry records table, column, type, length/precision, nullability, default, mutability and source. Each FK records ordered child/parent columns and update/delete actions. Each index records uniqueness, ordered keys, direction, predicate, included columns and operator class. Each trigger records function, timing, events, deferrability and protected invariant. Each grant records role, object, privilege and optional columns.

This revision closes the reviewed decisions; it does not mislabel the prose registry as a fully executable schema. Complete channel-specific enums, event-to-destination mappings, index catalog, trigger bodies and grant SQL remain deliverables checked against this contract before implementation acceptance. No missing definition may be invented implicitly by a migration generator.
