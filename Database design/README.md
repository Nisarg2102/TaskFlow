# Database design

Current baseline: [TECH-REC-002 v1.1](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/CHANGELOG.md>) and its versioned replacement sections.

The eleven supplied planning documents and ERD are organized below. Original document contents are preserved. Read the independent review before treating any source approval statement as implementation or production approval.

**Historical pre-amendment technical documentation: [TECH-REC-001 v1.1](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_REVISED_v1.1.md>) and its companion contracts. Production readiness remains unestablished.**

Folders 01–11 preserve the supplied source documents; each contains CURRENT_CORRECTIONS.md linking the applicable current corrections. Earlier review findings describe the supplied versions.

## Review deliverables

- [Complete design review](</Users/mac/Desktop/Tasky/Database design/12 Independent Review/DATABASE_DESIGN_REVIEW.md>)
- [Required corrections and closure criteria](</Users/mac/Desktop/Tasky/Database design/12 Independent Review/CORRECTION_REGISTER.md>)
- [Business workflow coverage](</Users/mac/Desktop/Tasky/Database design/12 Independent Review/WORKFLOW_COVERAGE.md>)
- [Design and production readiness gates](</Users/mac/Desktop/Tasky/Database design/12 Independent Review/READINESS_CHECKLIST.md>)
- [Source preservation and review coverage](</Users/mac/Desktop/Tasky/Database design/12 Independent Review/VERIFICATION.md>)

## Supplied documents

| Document | Preserved file |
|---|---|
| DB-DES-001 | [Requirements And Entities](</Users/mac/Desktop/Tasky/Database design/01 Requirements and Entities/REQUIREMENTS_AND_ENTITIES.md>) |
| DB-DES-002 | [Conceptual Design](</Users/mac/Desktop/Tasky/Database design/02 Conceptual Design and ERD/CONCEPTUAL_DESIGN.md>) |
| DB-DES-003 | [Data Dictionary](</Users/mac/Desktop/Tasky/Database design/03 Logical Design and Dictionary/DATA_DICTIONARY.md>) |
| DB-DES-004 | [Physical Design](</Users/mac/Desktop/Tasky/Database design/04 Physical Design and Constraints/PHYSICAL_DESIGN.md>) |
| DB-DES-005 | [Indexing Strategy](</Users/mac/Desktop/Tasky/Database design/05 Indexing and Optimization/INDEXING_STRATEGY.md>) |
| DB-DES-006 | [Transaction Design](</Users/mac/Desktop/Tasky/Database design/06 Transactions and Concurrency/TRANSACTION_DESIGN.md>) |
| DB-DES-007 | [Security And Retention](</Users/mac/Desktop/Tasky/Database design/07 Security and Retention/SECURITY_AND_RETENTION.md>) |
| DB-DES-008 | [Migration Strategy](</Users/mac/Desktop/Tasky/Database design/08 Migration and Seeding/MIGRATION_STRATEGY.md>) |
| DB-DES-009 | [Prisma Sql Specification](</Users/mac/Desktop/Tasky/Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md>) |
| DB-DES-010 | [Acceptance Testing](</Users/mac/Desktop/Tasky/Database design/10 Acceptance Testing/ACCEPTANCE_TESTING.md>) |
| DB-DES-011 | [Supplied Final Review](</Users/mac/Desktop/Tasky/Database design/11 Supplied Final Review/SUPPLIED_FINAL_REVIEW.md>) |

## Diagrams

- [Original supplied ERD](</Users/mac/Desktop/Tasky/Database design/02 Conceptual Design and ERD/SUPPLIED_ERD.png>)
- [Editable conceptual relationships](</Users/mac/Desktop/Tasky/Database design/02 Conceptual Design and ERD/CONCEPTUAL_RELATIONSHIPS.mmd>)

This folder contains design and review material. Database execution was outside this task.

## Technical reconciliation follow up

- [Supplied TECH-REC-001](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_SUPPLIED.md>)
- [Reconciliation assessment](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/RECONCILIATION_REVIEW.md>)

Earlier corrected revision, before CR-001: [TECH-REC-001 v1.1](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/TECH_REC_001_REVISED_v1.1.md>). Read its [change record](</Users/mac/Desktop/Tasky/Database design/13 Technical Reconciliation/CHANGELOG.md>) for resolved documentation conflicts and remaining implementation gates. The supplied v1.0 and its assessment are historical evidence.

## CR-001 Version 2.0 amendment

The [approved business amendment](</Users/mac/Desktop/Tasky/Database design/14 CR-001 Requirement Amendment/CR_001_v2.0_SUPPLIED.md>) supersedes conflicting earlier rules, including hiding completed tasks after employee deletion. Read the [impact review and remaining technical decisions](</Users/mac/Desktop/Tasky/Database design/14 CR-001 Requirement Amendment/IMPACT_REVIEW.md>). Full LLD/database reconciliation is pending; the earlier document checks do not validate this amendment.

## Stage 15B reconciliation review

[TECH-REC-002 v1.0 supplied proposal](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/TECH_REC_002_v1.0_SUPPLIED.md>) has been reviewed against CR-001 v2.0 and TECH-REC-001 v1.1. The [review records required revisions](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/RECONCILIATION_REVIEW.md>), including regressions in Part K and unresolved historical authorization/snapshot cases. Stage 15B remains unreconciled.

## Current CR-001 design revision

[TECH-REC-002 v1.1 current revision](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/CHANGELOG.md>) resolves the reviewed technical decisions. Use [current database replacement sections](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/CURRENT_DESIGN/README.md>) and the LLD v1.2 pointer for affected topics. Earlier Stage 15B review conclusions describe supplied v1.0. Full external source integration and implementation/recovery evidence remain pending.

## AUTH-004 — 12 December 2026 · Approved amendment

Migration 20261212164000_auth004_google_link adds google_link_attempts, a unique nullable link_operation_id on google_identities and GOOGLE_ACCOUNT_LINKED. Both local databases passed all seven migration checksum checks and retained identical digests for the 25 original tables across their existing columns.

## CR-004 · Temporary employee chat · 17 December 2026

The additive initializer packages/database/chat/init.sql runs only on the dedicated volatile cluster. One unlogged chat_message row owns UUIDv7 id, sender and recipient UUIDs, text, retry UUID, sent, expires and nullable seen. The unordered pair is the conversation. A unique sender/retry constraint provides concurrent deduplication. Pair, sender, recipient, unread and expiration indexes support reads and cleanup. No row survives as separate conversation metadata. No business schema migration. The service checks locked business identities in place of cross-cluster foreign keys.


## CR-005 · Personal task reminders · 18 December 2026

Migration 20261218120000_cr005_personal_reminders adds app.personal_task_reminders (27 application tables), the notification enum value, assignment guard, transactional cancellation triggers and worker-only dispatch function. UUIDv7 primary key and cascading references to task, active account, assignment and notification. TIMESTAMPTZ(3) for scheduled, created, updated and actual trigger times. Pending means no notification or trigger. The partial unique index covers employee and task while pending. due_reminders orders pending rows by time and ID. A unique notification link and the existing event receipt prevent replay. Cancellation removes the row. Trigger metadata ends on notification clearing or related record deletion. No permanent reminder archive. Recovery uses main backups.

## CR-006 v1.1 · deadline storage
Migration packages/database/prisma/migrations/20261219020000_cr006_deadlines/migration.sql adds task deadline metadata and immutable per-submission evidence. No backfill of due dates. app.deadline_jobs holds only pending work and cascades on task deletion. Only the worker may invoke app.dispatch_due_deadlines() among runtime roles. The live task row is locked before a pending job is consumed. Cycle UUID, event and identity identify a delivery receipt. Jobs, receipts, notifications and revisions roll back together. Restore with deadline and reminder workers paused until independent reconciliation. See Task Document/CR-006 Task Deadlines.md.
