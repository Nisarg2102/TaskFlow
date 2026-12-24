# Database design review

Review date: 8 December 2026. Scope: all eleven supplied database design documents, the supplied ERD, and reconciliation against the consolidated LLD and approved workflow decisions.

**Decision: retain this as a design baseline requiring correction. It does not yet pass final workflow conformance or production readiness.** The 25-entity architecture supports the main business workflows, but the manager email-change flow contradicts the approved LLD. Several examples also disagree with the final dictionary. Recovery and security contracts remain unfinished.

This review concerns design and planning. No database, executable schema, migration, seed accounts or runtime tests were created or run as part of this work. Statements such as “Approved Design” inside the supplied files are preserved source text, not a new approval. The supplied final review itself records DESIGN_BASELINE_PREPARED and NOT_READY for implementation and production. [Supplied final status](</Users/mac/Desktop/Tasky/Database design/11 Supplied Final Review/SUPPLIED_FINAL_REVIEW.md:2679>)

## Document organization

All eleven source documents are preserved unchanged in folders 01–11. The original PNG is in folder 02. Folder 12 contains this independent assessment, a correction register, workflow coverage, readiness checklist and source verification. The root README links each deliverable.

## Business workflow conformance

The model correctly separates permanent identities from live accounts. Employee deletion can remove credentials and sessions while retaining historical actor references. Original task creator, current assigner and current assignee remain distinct. Accepted completion submissions determine the completed employee, so clearing the current assignee does not accidentally expose hidden Completed tasks.

The design also preserves immutable assignment relationships across repeated reassignment. Current assigner responsibility can transfer to Head without granting access to the previous participants’ private queries. Unassigned Under Review tasks retain their pending submission: acceptance completes and hides the task for a deleted submitter; rejection leaves it unassigned and Reopened. Selected deletion transfers instead supersede pending submissions and reset tasks to Assigned. These are important points of agreement, not proof of an implemented system. See WORKFLOW_COVERAGE.md for the synchronized cases.

## Corrections required before freezing the design

### DBR001 Manager email change reverses the approved OTP timing

**Priority: High. Confirmed business conflict.** The approved LLD requires the initial OTP challenge and proposed-address outbox event during manager initiation, in the same transaction as the pending request, affected-employee notification, revisions and idempotency result. Only the affected employee verifies it. [Master LLD v1.1](</Users/mac/Desktop/Tasky/Task Document/System Architecture(LLD)/v1.1/Master LLD v1.1.md:18323>)

The database documents instead require the employee to request the initial OTP later. This appears in conceptual design, dictionary, physical design, transactions, security, Prisma specification and final review. DBAT-064 explicitly expects no automatic initial OTP, so implementing the approved LLD would fail that test. [DB-DES-006](</Users/mac/Desktop/Tasky/Database design/06 Transactions and Concurrency/TRANSACTION_DESIGN.md:1437>) [DB-DES-009](</Users/mac/Desktop/Tasky/Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md:385>) [DB-DES-010](</Users/mac/Desktop/Tasky/Database design/10 Acceptance Testing/ACCEPTANCE_TESTING.md:474>) [DB-DES-011](</Users/mac/Desktop/Tasky/Database design/11 Supplied Final Review/SUPPLIED_FINAL_REVIEW.md:2123>)

**Required correction:** restore initiation-time issuance throughout those documents and their tests. Keep the 24-hour request lifetime, five-minute OTP lifetime, effective minimum expiry, target-only verification, 60-second resend cooldown and five failed attempts. Resend replaces the old challenge without extending the request. No new business decision is needed to restore the already approved rule.

### DBR002 Worker SQL uses names absent from the selected schema

**Priority: High for implementation handoff. Confirmed specification mismatch.** The fencing example sets status to `PROVIDER_ACCEPTED` and compares `fencing_token`. The final schema registry uses status `ACCEPTED` and column `lease_token`. Copying the example against that registry would not produce a valid update. [DB-DES-006](</Users/mac/Desktop/Tasky/Database design/06 Transactions and Concurrency/TRANSACTION_DESIGN.md:2012>) [DB-DES-009](</Users/mac/Desktop/Tasky/Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md:879>)

**Required correction:** use the final physical names consistently and define the full terminal transition: validate owner, token and unexpired lease, finalize the attempt, set acceptance and terminal timestamps, clear processing lease fields and remove sensitive payload when no longer needed. Preserve OUTCOME_UNKNOWN for ambiguous delivery; do not equate provider acceptance with inbox delivery.

DB-DES-006 separates claim and attempt preparation; DB-DES-009 §68 combines selection, lease establishment and attempt creation. Choose one exact worker protocol, identify when an attempt is counted, and test crashes before send, during send and after provider acceptance. Neither outline alone is the complete protocol.

### DBR003 Reply allocation has two conflicting representations

**Priority: Medium. Direction resolved, source reconciliation pending.** Transaction design requires a stored reply counter, and security design says to add it to the schema. The dictionary, Prisma specification and final review prohibit an additional persisted counter and allocate `MAX(reply_number) + 1` while holding the parent query lock. [DB-DES-006](</Users/mac/Desktop/Tasky/Database design/06 Transactions and Concurrency/TRANSACTION_DESIGN.md:1088>) [DB-DES-007](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md:2411>) [DB-DES-009](</Users/mac/Desktop/Tasky/Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md:1808>) [DB-DES-011](</Users/mac/Desktop/Tasky/Database design/11 Supplied Final Review/SUPPLIED_FINAL_REVIEW.md:2141>)

**Required correction:** propagate the later consolidated rule to DB-DES-006/007, their schema-impact lists and TXN-085. Every insertion path must lock the same parent query and insert the reply, update message metadata and persist effects in one transaction. The unique query/reply-number constraint remains necessary. The issue is contradictory instructions, not an assertion that a protected maximum calculation is unsafe.

### DBR004 Physical names and uniqueness definitions remain inconsistent

**Priority: Medium. Direction largely resolved by the final review.** Examples include `email_outbox_id` instead of `outbox_id`, `recipient_id` instead of `recipient_account_id`, a channel component in the outbox key despite no channel column, and optional extra components in the receipt key. The indexing registry also proposes external-reference uniqueness where the consolidated rule instead requires unique `business_event_id`. [DB-DES-004](</Users/mac/Desktop/Tasky/Database design/04 Physical Design and Constraints/PHYSICAL_DESIGN.md:1391>) [DB-DES-004](</Users/mac/Desktop/Tasky/Database design/04 Physical Design and Constraints/PHYSICAL_DESIGN.md:1443>) [DB-DES-005](</Users/mac/Desktop/Tasky/Database design/05 Indexing and Optimization/INDEXING_STRATEGY.md:761>) [DB-DES-005](</Users/mac/Desktop/Tasky/Database design/05 Indexing and Optimization/INDEXING_STRATEGY.md:940>) [DB-DES-005](</Users/mac/Desktop/Tasky/Database design/05 Indexing and Optimization/INDEXING_STRATEGY.md:1024>) [DB-DES-011](</Users/mac/Desktop/Tasky/Database design/11 Supplied Final Review/SUPPLIED_FINAL_REVIEW.md:2058>)

**Required correction:** publish one exact name and constraint manifest and update every example. Preserve receipt uniqueness on `(business_event_id, recipient_identity_id, event_type)` and outbox uniqueness on `(business_event_id, event_type, destination_fingerprint)`. Preserve both Google uniqueness rules. Do not copy final-review Correction 9: it is the business regression in DBR001.

Search examples also disagree: DB-DES-005 uses `lower(title)` in both index and query, whereas DB-DES-009 illustrates an index on `title`. Specify the actual query/index pair and measure it; do not assume the two example sets have identical optimization behavior.

### DBR005 Retention and privileges need an executable dependency contract

**Priority: High before implementation acceptance.** The security matrix gives the worker no routine receipt access, while the retention schedule requires daily receipt cleanup. Email-change cleanup must also account for notification destinations. The physical specification leaves optional security FK actions unresolved. [DB-DES-007](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md:520>) [DB-DES-007](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md:1411>) [DB-DES-007](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md:1515>) [DB-DES-009](</Users/mac/Desktop/Tasky/Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md:1113>)

This is not evidence that deployed cleanup fails; no such implementation was supplied. It is an incomplete contract between retention, immutable references, FK deletion actions and runtime grants.

**Required correction:** specify, per cleanup operation, its authorized role or restricted function, eligible lifecycle states, retained dependents, FK actions, destination invalidation, revision effects and locking order. Resolve seven-day OTP retention against longer-lived outbox/request dependencies without weakening required history. Verify cleanup and task cascades using the actual restricted roles rather than owner credentials.

## Requirements still needed before production approval

### DBR006 Recovery guarantees are not yet fully specified

**Priority: High. Explicit open design dependency.** The local-first deletion protocol has a documented interval between local commit and external persistence. Irrecoverable primary loss in that interval can lose the unacknowledged deletion event. Waiting to acknowledge full durability does not remove that interval. [DB-DES-007](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md:1725>) [DB-DES-007](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md:1755>)

Resolve whether the guarantee covers every locally committed deletion, as the general workflow language suggests, or only independently acknowledged deletions. If it covers every commit, specify a recovery-safe intent/commit protocol and how recovery distinguishes aborted intents from committed deletions. Do not silently narrow the guarantee.

The external manifest must also retain enough approved transfer/unassignment decisions to reconstruct deletion effects without preserving deleted private content. Sequence reservations require atomic independent high-water advancement and an allocator that cannot bypass the reserved boundary. Restored password/email/role changes require a defined security reconciliation process; invalidating sessions alone does not solve restoration of an old password. [DB-DES-007](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md:1698>) [DB-DES-007](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md:1878>) [DB-DES-008](</Users/mac/Desktop/Tasky/Database design/08 Migration and Seeding/MIGRATION_STRATEGY.md:1043>)

Document these protocols, crash boundaries, retry outcomes and reopening conditions before production acceptance. The sources acknowledge these dependencies; this review does not claim they were already solved.

### DBR007 The implementation specification is not a completed schema package

**Priority: High before implementation acceptance.** DB-DES-009 provides a 25-model field registry, enum blocks and SQL examples. It explicitly lists complete executable Prisma schema and SQL migrations as pending. Deferred triggers, optional FK actions, complete email enums, event/destination mapping, grants and exact index manifests remain unresolved. [DB-DES-009](</Users/mac/Desktop/Tasky/Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md:2445>) [DB-DES-009](</Users/mac/Desktop/Tasky/Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md:2465>) [DB-DES-009](</Users/mac/Desktop/Tasky/Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md:2483>)

Finish the design manifests first. Later implementation must supply and validate the schema, migrations, triggers, seeds and checks against pinned PostgreSQL/Prisma versions. Their absence is a production gate, not a reason to build a database during this documentation task.

### DBR008 Acceptance coverage does not yet establish a pass

**Priority: High for release evidence; Medium for traceability.** There are 360 consolidated DBAT scenarios, with no execution results. Earlier stage suites require an explicit mapping to the consolidated suite; counts alone cannot prove coverage. Invariant IDs also collide: DB-DES-002 INV-004 means pending registration uniqueness, while DB-DES-011 INV-004 means protected-account requirements. INV-008 similarly changes meaning. [DB-DES-002](</Users/mac/Desktop/Tasky/Database design/02 Conceptual Design and ERD/CONCEPTUAL_DESIGN.md:2276>) [DB-DES-011](</Users/mac/Desktop/Tasky/Database design/11 Supplied Final Review/SUPPLIED_FINAL_REVIEW.md:1935>) [DB-DES-011](</Users/mac/Desktop/Tasky/Database design/11 Supplied Final Review/SUPPLIED_FINAL_REVIEW.md:2149>) [DB-DES-010](</Users/mac/Desktop/Tasky/Database design/10 Acceptance Testing/ACCEPTANCE_TESTING.md:1999>)

Use document-qualified invariant identifiers or one canonical registry, map requirements to constraints/policies and tests, and correct the OTP expectations before execution. Production evidence must include migration/cascade tests, concurrent workflow and worker races, authorization leakage checks, retention under restricted privileges, realistic load measurements and restore drills. A written test requirement is neither a passing nor a failing executed test.

## ERD assessment

The PNG represents the 25 entity areas and correctly separates permanent identities, live accounts, assignment relationships, completion history, private queries, notification associations and technical records. It is useful as a conceptual overview.

It is not an exhaustive physical ERD: most boxes have no fields, keys or constraints. Several actor roles are collapsed into generic edges such as assignment “participates”, reassignment “references” and task-deletion “references”. The textual ERD explicitly distinguishes those roles. The rate-limit box shows conceptual `scope`, `operation`, `window` labels rather than the final dictionary fields. These labels must not be used to generate a schema.

An editable `CONCEPTUAL_RELATIONSHIPS.mmd` has been extracted from DB-DES-002 §89, retaining all 54 listed relationships and the independent rate-limit entity. It supplements the unchanged PNG; it is not a regenerated physical schema or a rendered diagram validation. Conditional rules still need explicit constraints: exactly one reconciliation target, at most one active assignment, and status-dependent pending/accepted submissions.

## Approval recommendation

Accept the organization and the broad architecture as planning material. Withhold final design conformance approval until DBR001–DBR005 are reconciled and the remaining contracts have clear completion criteria. Withhold production approval until DBR006–DBR008 and the readiness checklist have evidence of closure. Correcting prose alone cannot certify production readiness.
