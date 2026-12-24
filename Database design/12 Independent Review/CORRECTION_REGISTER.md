# Database design correction register

Status on 8 December 2026: open. These are review findings and proposed corrections. The preserved source documents have not been rewritten. Source evidence and explanations are in DATABASE_DESIGN_REVIEW.md.

| ID | Required correction | Affected material | Closure evidence |
|---|---|---|---|
| DBR001 | Issue the initial manager email-change OTP at initiation, atomically with request, notification, outbox, revisions and idempotency | DB002 §§18,73; DB003 §16.6 and N024; DB004 §§21,47.1 and test 87; DB006 §71; DB007 §52; DB009 §§10,97; DB010 DBAT-064/065; DB011 §18 and §89 Correction 9 | Every narrative, transaction and test agrees with Master LLD v1.1 §20; delivery remains after commit and target alone verifies |
| DBR002 | Replace PROVIDER_ACCEPTED with ACCEPTED and fencing_token with lease_token; define a complete worker transition and one attempt-allocation boundary | DB006 §§108–110; DB009 §§29,68–69 | Schema-valid example, complete state/lease/timestamp/payload handling, crash and stale-owner acceptance cases |
| DBR003 | Remove persisted reply-counter instructions; allocate under parent query lock | DB006 §§3,53,154,158 and TXN-085; DB007 §§143,146; DB009 §§25,64; DB011 Correction 12 | One documented allocation protocol and matching tests; no extra counter column |
| DBR004 | Reconcile names, uniqueness, event types and index expressions | DB004 §§18,32–33,41; DB005 §§25,33,34.6,47,71; DB006 §110; DB009 and DB011 correction registry | One exact physical manifest, examples use its fields and enum values; index expressions agree with queries |
| DBR005 | Complete cleanup dependencies and restricted privileges | DB007 §§26,73,79–93; DB009 §§39,81–82,99 | Per-operation cleanup/grant/FK matrix, including receipt cleanup and security-destination invalidation; no retained-record or privacy violation |
| DBR006 | Specify deletion durability, transfer recovery, sequence reservations and restored security-state reconciliation | DB006 §§69,83; DB007 §§101–116; DB008 §§58–61,116; DB011 recovery dependencies | Defined success boundary, crash recovery protocol and manifest; independent high-water allocator; later recovery drill results |
| DBR007 | Complete implementation design manifests, then implement only in a separately authorized implementation stage | DB009 §§98–100; DB011 §94 | Full field/enum/FK/constraint/index/trigger/privilege/event mapping; later valid executable package and migration evidence |
| DBR008 | Reconcile invariant IDs, stage suites and consolidated acceptance expectations | DB002 §98; DB010; DB011 §§84,90 | Qualified invariant IDs, requirement-to-test mapping, corrected OTP cases, later recorded execution results |
| ERD01 | Treat supplied PNG as overview; preserve distinct actor roles in detailed diagrams | PNG, DB002 §89, DB003 | Detailed diagrams identify each FK role and optionality; separate physical ERD after exact schema is settled |

## Exact naming decisions already supported by the consolidated sources

| Item | Canonical representation |
|---|---|
| Notification owner column | notifications.recipient_account_id |
| Delivery-attempt parent column | email_delivery_attempts.outbox_id |
| Worker fencing column | email_outbox.lease_token |
| Provider-accepted outbox status | ACCEPTED |
| Readable task identifier | tasks.task_id; a Prisma readableTaskId property must map to this column |
| Receipt uniqueness | business_event_id, recipient_identity_id, event_type |
| Email uniqueness | business_event_id, event_type, destination_fingerprint |
| Google uniqueness | account_id; separately provider_issuer, provider_subject |
| Reconciliation uniqueness | business_event_id; employee_deletion_id and task_deletion_id as applicable; no assumed unique external_reference |
| Reassignment history | Ordinary reassignment and selected employee-deletion transfers; not ordinary unassigned recovery or current-assigner transfer |
| Reply allocation | Parent query lock, then next reply number, same transaction; no extra persisted counter |
| Connection budget | 45 total: 20 API, 10 worker, 5 administration/migrations, 10 reserve |

These mappings resolve existing documentation drift. They do not authorize new business behavior or make the remaining SQL examples executable.
