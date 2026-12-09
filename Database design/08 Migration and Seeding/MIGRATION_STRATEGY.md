# DATABASE MIGRATION AND SEEDING STRATEGY

## Document Information

| Parameter | Details |
|---|---|
| Document ID | DB-DES-008 |
| Document Name | Database Migration and Seeding Strategy |
| Version | 1.0 |
| Development Stage | 13.8 |
| Document Status | Finalized Design |
| Database | PostgreSQL 18.x |
| ORM | Prisma |
| Backend | NestJS |
| Architecture | Modular Monolith |
| Application Database Tables | 25 |
| Previous Stage | Database Security and Data Retention |
| Next Stage | Complete Prisma Schema and SQL Migrations |

---

# 1. Introduction

This document defines the database initialization, schema migration, version management, environment configuration, system account seeding, database deployment, migration verification, failure recovery and future schema evolution strategy of the software.

The migration architecture shall ensure that database changes are reproducible, controlled, versioned, secure and compatible with approved business requirements.

Database migrations shall not introduce unauthorized changes to existing business information, employee permissions, task lifecycle rules or historical records.

# 2. Objectives

The database migration and seeding strategy shall:

- Establish a reproducible database initialization process.
- Maintain consistent database structures across environments.
- Create all 25 approved application tables.
- Establish approved PostgreSQL enums.
- Establish primary and foreign key constraints.
- Establish approved indexes.
- Establish database integrity triggers.
- Establish readable identifier sequences.
- Establish database roles and privileges.
- Securely initialize default system accounts.
- Prevent duplicate seed records.
- Prevent unauthorized production data creation.
- Maintain database migration history.
- Support future database schema changes.
- Protect existing business information during upgrades.
- Minimize migration-related downtime.
- Support safe migration failure recovery.
- Prevent identifier reuse.
- Preserve historical business integrity.
- Support automated deployment pipelines.
- Establish migration and seeding acceptance criteria.

# 3. Finalized Technical Decisions

| Component | Selected Architecture |
|---|---|
| Migration framework | Prisma Migrate |
| Advanced PostgreSQL features | Version-controlled custom SQL |
| Migration history | Prisma migration history |
| Migration development | prisma migrate dev |
| Production migration execution | prisma migrate deploy |
| Migration validation | CI/CD and PostgreSQL integration testing |
| Schema synchronization | Migration-driven |
| Production db push | Prohibited |
| Migration execution | Dedicated deployment process |
| Migration concurrency | Single authorized migration executor |
| Migration locking | Prisma advisory locking and deployment serialization |
| Migration transaction strategy | Transactional where supported |
| Schema evolution | Expand-and-contract |
| Destructive migration policy | Explicit review and authorization |
| Production rollback strategy | Forward correction preferred |
| Database recovery | Backup and point-in-time recovery |
| Seeding architecture | Explicit environment-specific seed commands |
| Seed execution | Idempotent and transactional |
| Production seed accounts | Admin and Head only |
| Default passwords | Prohibited |
| Production demonstration data | Prohibited |
| Development demonstration data | Synthetic |
| Readable identifiers | Independent BIGINT sequences |
| Internal identifiers | PostgreSQL-native UUIDv7 |
| Migration credentials | Dedicated restricted migration role |
| Additional application tables | None |

# 4. Migration Architecture

The migration architecture shall consist of:

1. Prisma schema definitions.
2. Version-controlled migration directories.
3. Generated SQL migrations.
4. Reviewed custom PostgreSQL SQL.
5. Database infrastructure bootstrap scripts.
6. Environment-specific seed scripts.
7. Migration verification scripts.
8. Database integrity tests.
9. Deployment pipeline configuration.
10. Recovery procedures.

The Prisma schema and migration history shall be maintained within the project repository.

# 5. Database Source of Truth

The authoritative database definition shall consist of:

- Approved database design documents.
- Prisma schema.
- Version-controlled SQL migrations.
- Approved infrastructure bootstrap configuration.
- Approved database privilege configuration.

The Prisma schema alone shall not be considered a complete representation of every PostgreSQL database feature.

Custom constraints, partial indexes, triggers, database privileges and advanced functions shall remain represented through approved SQL migrations.

# 6. Database Schema Ownership

Database objects shall be owned by the approved schema owner role.

Ordinary API and worker processes shall not own database objects.

Schema changes shall be performed exclusively through the authorized migration process.

The application runtime shall not automatically create, modify or repair database structures during startup.

# 7. Application Database Table Count

The database shall contain the following 25 application tables:

| No. | Table |
|---:|---|
| 1 | account_identities |
| 2 | accounts |
| 3 | password_credentials |
| 4 | google_identities |
| 5 | sessions |
| 6 | otp_challenges |
| 7 | email_change_requests |
| 8 | registration_requests |
| 9 | tasks |
| 10 | assignment_relationships |
| 11 | task_reassignment_history |
| 12 | completion_submissions |
| 13 | task_queries |
| 14 | query_replies |
| 15 | notifications |
| 16 | notification_effect_tasks |
| 17 | notification_event_receipts |
| 18 | email_outbox |
| 19 | email_delivery_attempts |
| 20 | synchronization_revisions |
| 21 | idempotency_records |
| 22 | rate_limit_counters |
| 23 | employee_deletion_records |
| 24 | task_deletion_records |
| 25 | deletion_reconciliation_records |

# 8. Prisma Migration Metadata

Prisma shall maintain its internal migration metadata through the `_prisma_migrations` table.

This table shall record migration execution information, including applicable migration names, checksums, execution timestamps and migration outcomes.

The database shall therefore contain:

- 25 application tables.
- One Prisma migration metadata table.

The Prisma migration metadata table shall not be classified as an additional business entity.

Ordinary application runtime roles shall not receive modification privileges over migration metadata.

# 9. Environment Architecture

The software shall maintain four separate database environments.

| Environment | Purpose |
|---|---|
| Development | Local feature development |
| Testing | Automated database and application testing |
| Staging | Production-like deployment verification |
| Production | Actual client operations |

All environments shall use the same approved migration history.

Environment differences shall primarily involve infrastructure capacity, credentials, secrets and seed data.

# 10. Development Database

The development database shall support:

- Local PostgreSQL 18.x.
- Docker-based database initialization.
- Prisma migration development.
- Synthetic employee records.
- Synthetic task records.
- Synthetic notification records.
- Controlled database reset.
- Development-specific testing credentials.
- Development-specific encryption secrets.

Development database resets shall never target staging or production infrastructure.

# 11. Testing Database

The testing environment shall use isolated PostgreSQL databases or containers.

Testcontainers shall be used for database integration testing.

The testing environment shall support:

- Fresh database initialization.
- Complete migration execution.
- Constraint testing.
- Transaction testing.
- Authorization testing.
- Concurrency testing.
- Seed verification.
- Migration upgrade testing.
- Failure simulation.
- Controlled database cleanup.

SQLite or another database engine shall not replace PostgreSQL for tests involving PostgreSQL-specific behavior.

# 12. Staging Database

The staging database shall closely reproduce production database behavior.

Staging shall use:

- PostgreSQL 18.x.
- Approved database extensions.
- Production-equivalent schema.
- Production-equivalent constraints.
- Production-equivalent database privilege architecture.
- Production-equivalent migration procedures.
- Synthetic or explicitly sanitized datasets.
- Separate staging secrets.
- Restricted staging access.

Every production migration shall first be successfully validated in staging.

# 13. Production Database

The production database shall contain actual client business information.

Production shall prohibit:

- Uncontrolled schema synchronization.
- Automatic database resets.
- Development migration generation.
- Demonstration account seeding.
- Demonstration task seeding.
- Unreviewed SQL execution.
- Shared development credentials.
- Automatic destructive schema changes.

Production database changes shall occur only through the approved deployment process.

# 14. Environment Configuration

The project shall maintain separate environment configuration for:

- API runtime database connection.
- Worker runtime database connection.
- Migration database connection.
- Development database connection.
- Testing database connection.
- Staging database connection.
- Production database connection.
- Development shadow database connection.

Actual credentials shall remain within approved secret management systems.

# 15. Environment Configuration Validation

Before executing migrations or seeds, the execution process shall validate:

- Intended environment.
- Target database identity.
- Target database host.
- Required credentials.
- Expected application schema.
- PostgreSQL compatibility.
- Required migration configuration.
- Required seed configuration.
- Applicable execution authorization.

A mismatch between the intended environment and the actual database target shall terminate execution.

Environment names alone shall not be considered sufficient protection against accidental production execution.

# 16. Database Connection Separation

The software shall maintain separate connection credentials for:

| Connection | Responsibility |
|---|---|
| API runtime | Authorized business operations |
| Worker runtime | Email processing and technical cleanup |
| Migration | Schema migration execution |
| Monitoring | Database performance observation |
| Administrative | Controlled infrastructure operations |

Migration credentials shall not be available to ordinary application runtime processes.

# 17. Direct Migration Connection

Database migrations shall use a direct PostgreSQL connection or a provider-supported migration connection.

Transaction-mode connection pooling shall not be used for migrations where it interferes with:

- Advisory locks.
- Session-level configuration.
- Migration transactions.
- Schema modification operations.
- PostgreSQL extension management.

Runtime connection pooling shall remain governed by Stage 13.5.

# 18. Shadow Database Strategy

Prisma migration development shall use a dedicated shadow database where required.

The shadow database shall:

- Exist independently of production.
- Contain no actual client information.
- Use restricted development credentials.
- Support migration history replay.
- Support schema drift detection.
- Be disposable.

Production and staging databases shall never be configured as development shadow databases.

# 19. PostgreSQL Version Management

The software shall use PostgreSQL 18.x with the latest supported minor release available through the selected infrastructure.

Development, testing, staging and production shall use compatible PostgreSQL major versions.

Minor version differences shall be controlled and tested.

Major PostgreSQL upgrades shall be treated as separate infrastructure migration projects.

# 20. PostgreSQL Extension Initialization

The initial database shall support the following approved extensions:

| Extension | Purpose |
|---|---|
| pg_trgm | Authorized text search optimization |
| pg_stat_statements | Query performance monitoring |

PostgreSQL-native UUIDv7 generation shall be used.

A separate UUID generation extension shall not be required solely for UUIDv7 generation.

Additional extensions shall not be installed without technical justification.

# 21. Extension Privilege Management

Database extension installation shall be performed through the authorized infrastructure bootstrap or migration process.

Where a managed PostgreSQL provider requires elevated infrastructure permissions, extension installation shall be handled by the authorized provider administration mechanism.

Ordinary runtime roles shall not install or remove database extensions.

# 22. Database Bootstrap Architecture

Database initialization shall distinguish between:

1. Infrastructure provisioning.
2. Database bootstrap.
3. Application schema migration.
4. System account seeding.
5. Post-migration verification.
6. Application deployment.

Infrastructure provisioning and application migrations shall not be treated as identical operations.

# 23. Database Bootstrap Sequence

The initial database bootstrap shall execute the following sequence:

1. Provision PostgreSQL infrastructure.
2. Establish private network connectivity.
3. Configure encrypted connections.
4. Create the application database.
5. Create the schema owner role.
6. Create the migration role.
7. Create the API runtime role.
8. Create the worker runtime role.
9. Create monitoring access.
10. Establish backup and recovery access.
11. Create the application schema.
12. Configure secure search paths.
13. Restrict unnecessary PUBLIC privileges.
14. Configure required PostgreSQL extensions.
15. Configure initial default privileges.
16. Execute application migrations.
17. Apply final runtime grants.
18. Initialize system accounts.
19. Verify database integrity.
20. Enable authorized application access.

# 24. Infrastructure Bootstrap Idempotency

Infrastructure bootstrap scripts shall support safe repeated execution.

Repeated execution shall not:

- Recreate existing production databases.
- Delete existing schemas.
- Reset existing credentials unexpectedly.
- Remove existing application information.
- Replace existing system accounts.
- Reset readable identifier sequences.

Existing infrastructure objects shall be validated against their expected configuration.

Unexpected differences shall require controlled remediation.

# 25. Database Role Initialization

The approved database roles shall include:

| Role | Purpose |
|---|---|
| app_schema_owner | Application object ownership |
| app_migrator | Authorized schema migration |
| app_api | API runtime |
| app_worker | Background processing |
| app_monitor | Performance monitoring |
| app_backup | Backup and recovery, where applicable |

Emergency administrative access shall remain separate.

The exact provider-specific implementation shall be finalized during infrastructure design.

# 26. Schema Initialization

The database shall use one application schema within a single application database.

The recommended application schema name shall be `app`.

All application tables, approved sequences and application-specific database functions shall reside within the approved schema.

Extension objects may reside in their required trusted schemas.

The application schema shall not be writable by unauthorized database roles.

# 27. Database Ownership Configuration

Application tables, sequences and custom database objects shall be owned by the approved schema owner.

The migration role shall receive controlled authority to perform approved schema changes.

The implementation shall ensure that Prisma-created objects do not accidentally remain owned by ordinary runtime roles.

Object ownership shall be verified after migration execution.

# 28. Migration Repository Organization

The recommended database-related project organization shall be:

```text
packages/
  database/
    prisma/
      schema.prisma
      migrations/
        migration_lock.toml
        <timestamp>_<migration_name>/
          migration.sql
    seeds/
      system.seed.ts
      development.seed.ts
      testing.seed.ts
      performance.seed.ts
    scripts/
      bootstrap/
      verify/
      recovery/
    src/
      client/
      repositories/
      transactions/
    prisma.config.ts
    package.json

docs/
  database/
    migration-strategy.md
    seeding-strategy.md
    migration-runbook.md
    recovery-runbook.md
```

The final repository structure shall remain aligned with the subsequent project structure design.

# 29. Prisma Configuration

Prisma configuration shall define:

- Approved schema location.
- Migration directory location.
- PostgreSQL datasource configuration.
- Environment-specific migration connection.
- Approved seed command.
- Applicable development shadow database configuration.

The exact configuration syntax shall follow the Prisma version selected during implementation.

# 30. Prisma Version Control

Prisma packages shall use explicitly controlled compatible versions.

The project shall maintain:

- Compatible Prisma CLI version.
- Compatible generated Prisma Client version.
- Compatible PostgreSQL adapter or driver configuration.
- Version-controlled package lockfile.

Uncontrolled automatic dependency upgrades shall not be performed during production deployment.

# 31. Migration Naming Convention

Migration directories shall use timestamp-based ordering and descriptive names.

Examples:

```text
20261208090000_initial_database
20261208091000_account_integrity
20261208092000_task_lifecycle_constraints
20261208093000_notification_integrity
20261208094000_database_indexes
```

Actual timestamps shall be generated during implementation.

Migration names shall describe their primary structural purpose.

# 32. Migration Naming Rules

Migration names shall:

- Use lowercase characters.
- Use underscores between words.
- Describe the migration purpose.
- Avoid ambiguous names.
- Avoid employee information.
- Avoid client-sensitive information.
- Remain unchanged after shared deployment.

Names such as `fix`, `update`, `final` and `new_changes` shall be avoided unless accompanied by meaningful descriptions.

# 33. Migration History Immutability

Once a migration has been successfully applied to a shared environment, its contents shall remain immutable.

The software shall not:

- Modify previously applied migration SQL.
- Rename applied migration directories.
- Remove applied migration directories.
- Rewrite migration checksums.
- Reorder applied migrations.

Corrections shall be introduced through new migrations.

Unshared local development migrations may be revised before integration, subject to controlled development practices.

# 34. Migration File Review

Every migration shall undergo review before integration.

Review shall examine:

- Table definitions.
- Column definitions.
- Data types.
- Default values.
- Nullability.
- Foreign keys.
- Referential actions.
- Unique constraints.
- Check constraints.
- Index definitions.
- Enum changes.
- Trigger definitions.
- Database functions.
- Database privileges.
- Existing data compatibility.
- Locking behavior.
- Migration execution time.
- Recovery implications.

# 35. Initial Migration Architecture

The initial schema shall be established through an ordered migration series.

The recommended migration groups shall be:

| Group | Purpose |
|---|---|
| M001 | Application enums and readable identifier sequences |
| M002 | Permanent identities and account tables |
| M003 | Authentication and security tables |
| M004 | Registration request tables |
| M005 | Tasks and assignment relationships |
| M006 | Reassignment and completion records |
| M007 | Private queries and replies |
| M008 | Notifications and event receipts |
| M009 | Email outbox and delivery attempts |
| M010 | Synchronization, idempotency and rate limiting |
| M011 | Deletion accountability and reconciliation |
| M012 | Remaining composite foreign keys and integrity constraints |
| M013 | Indexes and search optimization |
| M014 | Database functions and integrity triggers |
| M015 | Runtime privilege configuration |

These groups represent the intended dependency order.

Stage 13.9 shall determine the exact executable migration boundaries.

# 36. Migration Group M001 — Enums and Sequences

This migration group shall establish:

- Approved PostgreSQL native enums.
- Account role enum.
- Account status enum.
- Session scope enum.
- Authentication method enum.
- OTP purpose and status enums.
- Email change status enum.
- Registration request status enum.
- Task priority and status enums.
- Assignment creation and closure source enums.
- Reassignment source enum.
- Completion submission status enum.
- Private query status enum.
- Notification category and destination enums.
- Approved notification event enums.
- Email event and processing status enums.
- Delivery attempt status enum.
- Synchronization domain enum.
- Idempotency scope enum.
- Rate-limit scope enum.
- Deletion reconciliation enums.
- Task readable identifier sequence.
- Registration request readable identifier sequence.

Exact enum mappings shall follow Stage 13.4.

# 37. Migration Group M002 — Account Architecture

This migration group shall create:

- account_identities.
- accounts.

It shall establish:

- Permanent account identity primary keys.
- Shared live account identity references.
- Unique normalized live email constraints.
- Account role restrictions.
- Account lifecycle constraints.
- System account protection.
- Initial account version defaults.

# 38. Migration Group M003 — Authentication Architecture

This migration group shall create:

- password_credentials.
- google_identities.
- sessions.
- email_change_requests.
- otp_challenges.

Email change requests shall be created before dependent OTP foreign keys are established.

The migration group shall establish:

- Credential ownership.
- Unique Google identity association.
- Session token digest uniqueness.
- Session lifecycle constraints.
- Email change request constraints.
- OTP lifecycle constraints.
- Active OTP conditional uniqueness.
- Approved authentication-related deletion actions.

# 39. Migration Group M004 — Registration Architecture

This migration group shall create:

- registration_requests.

It shall establish:

- Permanent applicant identity references.
- Reviewer identity references.
- Readable Request ID uniqueness.
- Approved requested role restrictions.
- Registration decision constraints.
- Historical registration snapshot protection.
- Conditional pending request uniqueness.
- Conditional approved request uniqueness.

# 40. Migration Group M005 — Task Architecture

This migration group shall create:

- tasks.
- assignment_relationships.

It shall establish:

- Readable Task ID uniqueness.
- Permanent original creator references.
- Current assigner references.
- Current assignee references.
- Task lifecycle defaults.
- Task priority defaults.
- Task version defaults.
- Query counter defaults.
- Assignment participant references.
- Assignment relationship lifecycle constraints.
- Conditional active relationship uniqueness.

# 41. Migration Group M006 — Reassignment and Completion Architecture

This migration group shall create:

- task_reassignment_history.
- completion_submissions.

It shall establish:

- Historical employee references.
- Reassignment actor references.
- Approved reassignment source values.
- Completion relationship references.
- Completion submitter references.
- Completion reviewer references.
- Completion lifecycle constraints.
- Conditional pending submission uniqueness.
- Conditional accepted submission uniqueness.

# 42. Migration Group M007 — Private Query Architecture

This migration group shall create:

- task_queries.
- query_replies.

It shall establish:

- Task and assignment relationship references.
- Original query creator references.
- Query numbering uniqueness.
- Reply numbering uniqueness.
- Approved query lifecycle fields.
- Original participant references.
- Historical communication integrity.
- Approved reply numbering mechanism from Stage 13.6.

# 43. Migration Group M008 — Notification Architecture

This migration group shall create:

- notifications.
- notification_effect_tasks.
- notification_event_receipts.

It shall establish:

- Live recipient references.
- Typed notification destination references.
- Notification destination constraints.
- Notification effect composite primary keys.
- Independent event receipt uniqueness.
- Approved notification deletion behavior.

# 44. Migration Group M009 — Email Architecture

This migration group shall create:

- email_outbox.
- email_delivery_attempts.

It shall establish:

- Stable business event references.
- Protected binary payload storage.
- JSON payload storage.
- Email destination fingerprint uniqueness.
- Processing status constraints.
- Lease ownership fields.
- Fencing token fields.
- Delivery attempt uniqueness.
- Delivery attempt limits.
- Approved terminal state constraints.

# 45. Migration Group M010 — Technical Coordination Architecture

This migration group shall create:

- synchronization_revisions.
- idempotency_records.
- rate_limit_counters.

It shall establish:

- Account-domain revision uniqueness.
- BIGINT revision counters.
- Idempotency scope uniqueness.
- Idempotency expiration.
- Protected request fingerprints.
- Rate-limit scope uniqueness.
- Rate-limit window constraints.
- Approved technical cleanup support.

# 46. Migration Group M011 — Deletion Architecture

This migration group shall create:

- employee_deletion_records.
- task_deletion_records.
- deletion_reconciliation_records.

It shall establish:

- Unique deleted employee identity references.
- Unique deleted task UUIDs.
- Unique deleted readable Task IDs.
- Minimal deletion accountability.
- Reconciliation event uniqueness.
- Reconciliation destination integrity.
- Approved reconciliation lifecycle constraints.

# 47. Migration Group M012 — Cross-Table Constraints

This migration group shall establish remaining constraints that require multiple previously created tables.

Applicable constraints shall include:

- Composite relationship foreign keys.
- Same-task completion references.
- Same-task private query references.
- Participant identity consistency.
- Typed notification destination references.
- Cross-table integrity dependencies.

Declarative constraints shall be preferred wherever PostgreSQL can enforce the required invariant directly.

# 48. Migration Group M013 — Indexing Architecture

This migration group shall establish the mandatory indexes approved during Stage 13.5.

Applicable indexes shall include:

- B-tree indexes.
- Composite indexes.
- Partial indexes.
- Unique indexes.
- Selective GIN indexes.
- Trigram search indexes.
- Foreign key supporting indexes.
- Email processing indexes.
- Technical cleanup indexes.
- Authorized task retrieval indexes.
- Notification retrieval indexes.

Indexes already established through primary keys or unique constraints shall not be duplicated unnecessarily.

# 49. Migration Group M014 — Functions and Triggers

This migration group shall establish approved database functions and triggers.

Applicable protections shall include:

- Immutable task identity fields.
- Immutable original creator.
- Immutable historical registration snapshots.
- Immutable assignment participants.
- Historical relationship reactivation prevention.
- Immutable reassignment history.
- Immutable private query replies.
- Immutable deletion accountability.
- Approved deferred cross-table integrity checks.
- Other specifically justified database invariants.

Triggers shall not replace the approved centralized business workflow architecture.

# 50. Migration Group M015 — Runtime Privileges

This migration group shall establish final application object privileges.

It shall configure:

- API runtime table access.
- Worker runtime table access.
- Sequence usage.
- Approved function execution.
- Restricted schema usage.
- Monitoring access.
- Default privileges for future objects.
- Migration metadata restrictions.
- Protected column permissions where applicable.

The final privileges shall follow Stage 13.7.

# 51. Migration Dependency Management

Migration execution shall respect database object dependencies.

A migration shall not reference:

- A table that has not been created.
- An enum that has not been created.
- A sequence that has not been created.
- A function that has not been created.
- A referenced key that is not eligible for foreign key enforcement.

Circular dependencies shall be resolved by creating the required tables first and adding the relevant constraints afterward.

# 52. Primary Key Initialization

Major application entities shall use PostgreSQL-native UUIDv7 defaults.

UUID generation shall occur through the approved database mechanism.

Application migrations shall not introduce competing UUID generation policies.

UUIDs shall remain identifiers rather than authentication secrets.

# 53. Timestamp Initialization

Timestamp columns shall follow the approved physical database design.

Applicable timestamps shall use TIMESTAMPTZ(3).

Task Date shall remain a DATE column.

Database-generated timestamps shall follow the approved operation timestamp semantics.

UTC-based storage and Asia/Kolkata application display shall remain unchanged.

# 54. Readable Identifier Sequence Initialization

The database shall maintain two independent BIGINT sequences.

| Sequence | Purpose |
|---|---|
| task_readable_id_seq | Task ID allocation |
| registration_readable_id_seq | Request ID allocation |

Both sequences shall use:

- Initial value of 1.
- Increment of 1.
- No cycling.
- Positive values.
- BIGINT-compatible maximum range.

Sequence configuration shall remain independent of application row counts.

# 55. Readable Identifier Formatting

Task identifiers shall follow:

- TASK-000001
- TASK-000002
- TASK-000003

Registration request identifiers shall follow:

- REQ-000001
- REQ-000002
- REQ-000003

Numeric portions shall use a minimum of six digits.

Values exceeding six digits shall expand naturally.

For example:

- TASK-999999
- TASK-1000000

Formatting shall never truncate larger sequence values.

# 56. Sequence Allocation Rules

Readable identifier allocation shall:

- Use the approved independent sequence.
- Occur through an authorized business workflow.
- Preserve identifier uniqueness.
- Permit gaps.
- Prevent reuse.
- Remain safe under concurrent requests.

A failed transaction may consume a sequence value.

Consumed values shall not be returned to the sequence.

# 57. Sequence Reset Restrictions

Production sequences shall never be reset because:

- A task was deleted.
- A registration request was rejected.
- A transaction failed.
- An employee was deleted.
- A table contains fewer records.
- A migration is executed again.
- A seed script is executed again.

Sequence values shall not be derived from COUNT(*) or the number of existing rows.

# 58. Independently Durable Sequence Reservation

Production identifier allocation shall support independently durable sequence high-water protection.

The recommended architecture shall reserve identifier ranges in independently durable storage before allowing those values to be allocated.

The initial proposed reservation size shall be 1,000 identifiers per range for each sequence.

Task and registration sequences shall maintain separate reservation boundaries.

Unused reserved identifiers may be permanently skipped.

# 59. Sequence Reservation Concurrency

Sequence reservation shall require:

- A single authoritative reservation coordinator per sequence.
- Independently durable atomic high-water advancement.
- Stable reservation operation identifiers.
- Idempotent reservation retries.
- Prevention of overlapping reservations.
- Prevention of allocation beyond the confirmed boundary.

PostgreSQL sequence allocation shall be gated by the confirmed durable reservation boundary.

A plain unrestricted sequence default shall not be considered sufficient for this guarantee.

The exact provider-supported coordination mechanism shall be finalized before production implementation.

# 60. Sequence Reservation Failure Handling

If a new identifier range cannot be durably reserved:

- Previously confirmed available identifiers may continue to be allocated.
- Unconfirmed identifiers shall not be allocated.
- The software shall not fall back to unsafe identifier generation.
- Exhaustion of the confirmed range shall produce a controlled temporary failure.
- Existing business information shall remain accessible.

# 61. Sequence Recovery

After database restoration, sequence initialization shall consider:

- Maximum existing live identifier.
- Maximum retained deleted identifier where applicable.
- Restored sequence state.
- Independently durable reserved high-water value.
- Applicable external reconciliation records.

The restored allocator shall advance beyond the greatest applicable protected boundary.

The sequence shall not be moved backward.

# 62. Initial Sequence Verification

Following database initialization, the verification process shall confirm:

- Both sequences exist.
- Both sequences use BIGINT-compatible values.
- Both sequences are independent.
- Neither sequence cycles.
- Formatting supports more than six digits.
- Runtime sequence permissions are restricted.
- Recovery protection is correctly configured.

Production verification shall avoid consuming identifiers unnecessarily.

# 63. Migration Transaction Strategy

Transactional PostgreSQL migrations shall be used where supported.

A migration containing compatible DDL statements shall use explicit transaction boundaries where atomic execution is required.

The implementation shall not assume that Prisma automatically wraps every PostgreSQL migration in a transaction.

Nontransactional operations shall be isolated and handled through dedicated migration procedures.

# 64. Transactional Migration Operations

Applicable transactional migration operations may include:

- Table creation.
- Ordinary column creation.
- Constraint creation.
- Ordinary index creation.
- Function creation.
- Trigger creation.
- Approved data updates.
- Privilege configuration.

The exact transaction behavior shall be reviewed for every migration.

# 65. Nontransactional Migration Operations

Operations that cannot execute inside a PostgreSQL transaction block shall be handled separately.

Applicable examples include:

- CREATE INDEX CONCURRENTLY.
- DROP INDEX CONCURRENTLY.
- Certain database-level administrative operations.

These migrations shall have dedicated:

- Execution instructions.
- Failure detection.
- Partial-state verification.
- Cleanup procedures.
- Recovery procedures.

# 66. Enum Migration Strategy

PostgreSQL native enums shall remain the approved physical representation.

Enum changes shall be reviewed for:

- Existing stored values.
- Application compatibility.
- Migration transaction behavior.
- New value availability.
- Removal or renaming implications.
- API contract compatibility.

Where a newly added enum value cannot be used until its creation transaction commits, the enum addition and dependent data operations shall execute in separate migration boundaries.

Business enum values shall not be changed without an approved requirement change.

# 67. Migration Locking Architecture

Only one authorized migration process shall execute against a target database at a time.

The architecture shall use:

- Deployment pipeline serialization.
- Prisma migration advisory locking.
- Restricted migration credentials.
- Controlled migration job execution.

API replicas and worker replicas shall not independently execute migrations during startup.

# 68. Migration Timeout Configuration

The recommended initial migration timeout configuration shall be:

| Parameter | Initial Configuration |
|---|---|
| Ordinary DDL lock timeout | 5 seconds |
| Standard migration statement timeout | 120 seconds |
| Extended reviewed migration timeout | Up to 15 minutes |
| Idle transaction timeout | 60 seconds |
| Deployment migration job timeout | 30 minutes |

Long-running operations shall require explicit review.

Migration timeouts shall remain separate from the 5-second and 30-second application transaction timeouts approved in Stage 13.6.

# 69. Migration Lock Contention Handling

If a migration cannot obtain its required database lock:

1. Terminate or pause the affected migration safely.
2. Identify the blocking operation.
3. Evaluate business impact.
4. Reschedule or retry through the approved deployment process.
5. Verify migration state before retrying.

Production transactions shall not be terminated automatically merely to allow a migration to proceed.

# 70. Development Migration Workflow

The development migration workflow shall be:

1. Review the approved database design change.
2. Update the Prisma schema.
3. Generate a development migration.
4. Review generated SQL.
5. Add approved custom SQL.
6. Execute the migration locally.
7. Regenerate Prisma Client.
8. Execute database integration tests.
9. Execute affected application tests.
10. Commit the schema and migration files together.
11. Submit the changes for review.

# 71. Migration Generation Command

The recommended development command shall be:

```bash
pnpm exec prisma migrate dev --name descriptive_migration_name
```

This command shall execute only against an approved development database.

Production credentials shall not be available to this command in ordinary development workflows.

# 72. Create-Only Migration Workflow

Where custom PostgreSQL SQL requires review before execution, the recommended command shall be:

```bash
pnpm exec prisma migrate dev --create-only --name descriptive_migration_name
```

The generated SQL shall then be reviewed and amended before local execution.

This workflow shall be used for migrations involving advanced constraints, partial indexes, triggers and other custom database objects.

# 73. Prisma Client Generation

Prisma Client generation shall be an explicit build step.

The recommended command shall be:

```bash
pnpm exec prisma generate
```

The generated client shall correspond to the approved Prisma schema.

Application deployment shall not assume that migration execution automatically generates the required Prisma Client.

# 74. Schema Validation

The project shall validate Prisma schema syntax using:

```bash
pnpm exec prisma validate
```

Prisma validation shall be supplemented by actual PostgreSQL migration execution.

A valid Prisma schema shall not automatically prove that all custom SQL constraints and triggers are correct.

# 75. Migration Status Verification

The recommended migration status command shall be:

```bash
pnpm exec prisma migrate status
```

Migration status verification shall identify applicable:

- Pending migrations.
- Failed migrations.
- Migration history inconsistencies.
- Database migration state.

Additional catalog verification shall be used for custom PostgreSQL objects.

# 76. Production Migration Command

Production migrations shall execute through:

```bash
pnpm exec prisma migrate deploy
```

The command shall execute through an authorized deployment job.

It shall apply reviewed pending migrations from the deployed repository revision.

It shall not generate new migrations from production database state.

# 77. Prohibited Production Commands

The following commands shall not be used against production databases as ordinary deployment operations:

```bash
prisma migrate dev
prisma migrate reset
prisma db push
```

Unreviewed manual schema modification shall also be prohibited.

Database recovery operations shall follow a separate authorized recovery procedure.

# 78. Development Reset Strategy

Development database resets may be permitted when the target database is disposable.

The recommended reset command shall be:

```bash
pnpm exec prisma migrate reset
```

Before execution, the process shall verify:

- Development environment.
- Approved database target.
- Absence of production information.
- Explicit reset authorization.

Required seed commands shall be executed explicitly according to the selected Prisma version and project configuration.

# 79. Schema Drift Detection

Schema drift occurs when the actual database structure differs from the expected migration-defined structure.

Drift detection shall examine:

- Tables.
- Columns.
- Data types.
- Constraints.
- Indexes.
- Enum definitions.
- Triggers.
- Database functions.
- Sequences.
- Object ownership.
- Database privileges.

Prisma migration status alone shall not be treated as complete drift detection.

# 80. Custom SQL Drift Verification

Custom SQL objects shall be verified through PostgreSQL system catalogs.

Verification shall inspect applicable:

- pg_class.
- pg_attribute.
- pg_constraint.
- pg_index.
- pg_trigger.
- pg_proc.
- pg_type.
- pg_enum.
- pg_sequence.
- PostgreSQL privilege metadata.

The verification process shall compare actual definitions against approved expected definitions.

# 81. Migration Checksum Protection

Applied migration files shall retain their original checksums.

The deployment pipeline shall identify unexpected changes to previously applied migration files.

Migration metadata shall not be manually modified to conceal checksum inconsistencies.

# 82. Continuous Integration Migration Validation

Every database-related pull request shall undergo:

1. Prisma schema validation.
2. Migration file review.
3. Fresh PostgreSQL initialization.
4. Complete migration history execution.
5. Prisma Client generation.
6. Database object verification.
7. Constraint testing.
8. Trigger testing.
9. Privilege testing.
10. Seed idempotency testing.
11. Application integration testing.
12. Migration upgrade compatibility testing.

A failed mandatory migration check shall block integration.

# 83. Fresh Database Migration Testing

The CI pipeline shall create an empty PostgreSQL database.

It shall execute the complete migration history from the beginning.

Successful fresh initialization shall demonstrate that the migration history is reproducible.

Fresh migration testing shall not depend on manually created application tables.

# 84. Existing Database Upgrade Testing

Migration testing shall also begin from the previous supported database version.

The test database shall contain representative existing information.

The migration shall be applied and verified against:

- Existing accounts.
- Existing registration requests.
- Existing tasks.
- Existing assignment relationships.
- Existing completion submissions.
- Existing private queries.
- Existing notifications.
- Existing technical records.

A migration that succeeds only on an empty database shall not be considered sufficient.

# 85. Production Deployment Prechecks

Before production migration execution, the deployment process shall verify:

- Approved source revision.
- Successful CI checks.
- Successful staging deployment.
- Expected database migration state.
- Required database credentials.
- Database connectivity.
- Database storage availability.
- Database connection availability.
- Backup health.
- Point-in-time recovery availability.
- Applicable migration compatibility.
- Required deployment authorization.

# 86. Pre-Migration Backup Strategy

Risk-bearing production migrations shall require a verified recovery point.

The deployment process shall establish:

- Available automated backup.
- Available recovery logs.
- Known pre-migration recovery timestamp.
- Recovery access.
- Expected recovery procedure.

A separate manual snapshot shall be created where justified by migration risk.

The existence of a backup alone shall not prove that restoration is operational.

# 87. Production Migration Deployment Sequence

The production deployment shall follow:

1. Complete CI validation.
2. Deploy and verify staging migration.
3. Obtain required deployment approval.
4. Validate production database health.
5. Verify recovery availability.
6. Acquire deployment execution lock.
7. Execute approved pending migrations.
8. Verify migration completion.
9. Verify database objects and privileges.
10. Execute applicable system seed verification.
11. Deploy compatible API and worker versions.
12. Deploy compatible frontend version.
13. Execute application smoke tests.
14. Monitor database and application health.
15. Release deployment lock.

# 88. Application Startup Verification

API and worker startup shall verify that the database is compatible with the deployed application version.

An incompatible database shall prevent the affected component from becoming ready to serve requests.

Startup verification shall not modify the database schema.

# 89. Rolling Deployment Compatibility

The migration architecture shall support compatible rolling deployments.

During deployment, older and newer application versions may temporarily coexist.

Database changes shall therefore preserve compatibility with all application versions expected to operate during the deployment window.

Incompatible schema changes shall require coordinated deployment or an approved maintenance window.

# 90. Expand-and-Contract Strategy

Future schema evolution shall primarily use the expand-and-contract strategy.

The strategy shall consist of:

1. Expand the database schema.
2. Deploy compatible application code.
3. Backfill existing information where required.
4. Verify migrated information.
5. Switch application reads and writes.
6. Remove obsolete structures after compatibility requirements end.

This strategy shall reduce deployment-related downtime and rollback risk.

# 91. Expand Phase

The expand phase may introduce:

- New nullable columns.
- New tables.
- New indexes.
- New compatible enum values.
- New database functions.
- New optional relationships.

Existing application versions shall continue operating during this phase.

# 92. Data Backfill Phase

Data backfills shall populate newly introduced fields or structures using controlled operations.

Backfills shall be:

- Idempotent.
- Restartable.
- Bounded.
- Validated.
- Observable.
- Compatible with concurrent business operations.

Large backfills shall not run as one unnecessarily long transaction.

# 93. Backfill Batch Configuration

The recommended initial backfill configuration shall be:

| Parameter | Initial Configuration |
|---|---|
| Initial batch size | 500 records |
| Transaction duration target | Under 5 seconds |
| Batch ordering | Deterministic primary key ordering |
| Retry policy | Controlled transient retry |
| Progress tracking | External deployment execution state or deterministic database predicates |

No additional application table shall be introduced solely for generic migration backfill tracking.

Batch size shall be adjusted using performance testing.

# 94. Concurrent Backfill Protection

A backfill shall not overwrite newer business changes.

Applicable protections shall include:

- Conditional updates.
- Row-level locking where required.
- Existing version checks.
- Deterministic selection.
- Revalidation before modification.
- Idempotent completion predicates.

The approved global lock ordering shall remain applicable.

# 95. Contract Phase

The contract phase shall remove obsolete database structures only after:

- All required application versions have been upgraded.
- Backfill verification has succeeded.
- Obsolete fields are no longer required.
- Recovery implications have been reviewed.
- Required approval has been obtained.

The contract phase shall not occur prematurely.

# 96. Adding Required Columns

A new required column on an existing populated table shall generally follow:

1. Add the column in a compatible form.
2. Deploy compatible application behavior.
3. Backfill existing records.
4. Validate the populated values.
5. Enforce the required constraint.
6. Remove temporary compatibility behavior.

A migration shall not introduce an invalid required column state for existing records.

# 97. Renaming Columns

Direct column renaming shall be avoided where it would break concurrently deployed application versions.

The preferred strategy shall be:

1. Introduce the replacement column.
2. Support compatible writes.
3. Backfill existing information.
4. Switch application reads.
5. Stop obsolete writes.
6. Remove the old column.

Direct renaming may be permitted for controlled deployments where compatibility is explicitly established.

# 98. Changing Column Types

Column type changes shall be reviewed for:

- Data conversion safety.
- Existing data compatibility.
- Table rewrite requirements.
- Locking behavior.
- Index rebuild requirements.
- Application compatibility.
- Precision loss.
- Recovery implications.

Potentially expensive changes shall use staged migration procedures.

# 99. Adding Unique Constraints

Before adding a unique constraint to an existing populated table, the migration shall identify duplicate values.

Duplicate business records shall not be deleted automatically merely to satisfy a new constraint.

Any required correction shall follow an approved deterministic business-safe procedure.

# 100. Adding Foreign Key Constraints

Foreign key migrations shall validate existing references.

Where appropriate, PostgreSQL's NOT VALID and subsequent VALIDATE CONSTRAINT mechanisms may be used to reduce initial validation-related disruption.

Invalid historical references shall be investigated and corrected through an approved procedure.

# 101. Adding Check Constraints

New check constraints shall be evaluated against existing records.

Where supported and appropriate, constraints may be introduced using staged validation.

A migration shall not silently change business statuses or remove records merely to satisfy a new check constraint.

# 102. Index Migration Strategy

Indexes on new empty tables may be created through ordinary transactional index creation.

For populated production tables, concurrent index creation shall be preferred where it provides a meaningful availability benefit.

Index creation shall consider:

- Existing indexes.
- Available storage.
- Database workload.
- Index build duration.
- Query execution impact.
- Invalid index recovery.

# 103. Failed Concurrent Index Recovery

A failed concurrent index creation may leave an invalid index.

The recovery procedure shall:

1. Identify the affected index.
2. Verify its catalog state.
3. Determine whether cleanup is required.
4. Remove or rebuild the invalid index safely.
5. Verify the final index definition.
6. Reconcile migration metadata only after the actual state is understood.

# 104. Trigger Migration Strategy

Trigger changes shall be reviewed for:

- Existing business workflows.
- Transaction ordering.
- Deferred constraint behavior.
- Cascade deletion behavior.
- Historical immutability.
- Concurrency impact.
- Existing data compatibility.

Triggers shall not be disabled globally to simplify ordinary migration execution.

# 105. Database Function Migration Strategy

Custom database functions shall use:

- Explicit schema qualification.
- Controlled execution privileges.
- Secure search paths.
- Version-controlled definitions.
- Approved input and output types.
- Appropriate volatility declarations.
- Controlled ownership.

Changes to function signatures shall preserve application compatibility during deployment.

# 106. Database Privilege Migration Strategy

New database objects shall not automatically receive unrestricted runtime access.

Every migration introducing new objects shall establish applicable:

- Object ownership.
- Runtime privileges.
- Function execution permissions.
- Sequence usage permissions.
- Monitoring access.
- Default privilege behavior.

Privileges shall follow least privilege.

# 107. Destructive Migration Classification

The following shall be classified as potentially destructive operations:

- Dropping tables.
- Dropping populated columns.
- Removing enum values.
- Changing data types with potential information loss.
- Deleting historical records.
- Removing integrity constraints.
- Resetting sequences.
- Changing referential deletion actions.
- Replacing permanent identifiers.

Such operations shall require explicit review.

# 108. Destructive Migration Approval

A destructive migration shall document:

- Reason for the change.
- Affected database objects.
- Affected business information.
- Data loss implications.
- Application compatibility.
- Backup availability.
- Recovery procedure.
- Expected downtime.
- Required approval.

Unapproved destructive migrations shall not reach production.

# 109. Migration Failure Classification

Migration failures shall be classified as:

| Failure Type | Description |
|---|---|
| Configuration failure | Invalid environment or credentials |
| Connectivity failure | Database connection unavailable |
| Lock failure | Required database lock unavailable |
| Syntax failure | Invalid SQL |
| Integrity failure | Existing data violates a new constraint |
| Resource failure | Insufficient storage or database resources |
| Transaction failure | Migration transaction rolled back |
| Partial execution failure | Nontransactional operation incomplete |
| Drift failure | Unexpected existing database structure |
| Compatibility failure | Application and database versions incompatible |

# 110. Migration Failure Handling

Following a migration failure:

1. Stop the affected deployment.
2. Preserve migration logs.
3. Identify the failed migration.
4. Inspect actual database state.
5. Determine whether changes were rolled back.
6. Identify partially applied operations.
7. Determine existing application compatibility.
8. Select the approved recovery approach.
9. Correct the migration state.
10. Revalidate the database.
11. Resume deployment only after approval.

Blind migration retries shall be prohibited.

# 111. Transactional Migration Failure

If an explicitly transactional migration fails and rolls back completely:

- Previously committed migrations shall remain applied.
- The failed migration shall be investigated.
- Existing business information shall remain protected.
- Migration metadata shall be reconciled through the approved procedure.
- Retry shall occur only after the failure cause is resolved.

# 112. Nontransactional Migration Failure

If a nontransactional migration fails:

- Partial changes may remain.
- The actual database state shall be inspected.
- Incomplete objects shall be identified.
- Required cleanup or completion shall be performed.
- Migration metadata shall be reconciled afterward.

The software shall not assume that every failed migration leaves the database unchanged.

# 113. Prisma Migration Resolution

Prisma migration resolution may be used for controlled migration recovery.

Applicable commands include:

```bash
pnpm exec prisma migrate resolve --rolled-back <migration_name>
```

```bash
pnpm exec prisma migrate resolve --applied <migration_name>
```

These commands shall be used only after authorized verification.

Marking a migration as rolled back does not reverse its SQL changes.

Marking a migration as applied does not execute missing SQL.

Migration metadata shall reflect verified database reality.

# 114. Migration Rollback Strategy

The preferred production recovery strategy shall be forward correction.

Where an applied migration introduces an issue, the preferred approach shall be:

- Preserve existing business information.
- Introduce a corrective migration.
- Restore application compatibility.
- Verify database integrity.

Automatic down migrations shall not be assumed to exist.

# 115. Application Rollback Strategy

Application rollback may be performed when the database remains compatible with the previous application version.

Before rolling back application code, the deployment process shall verify:

- Schema compatibility.
- Enum compatibility.
- Required column availability.
- Required function availability.
- Data representation compatibility.
- Worker processing compatibility.

Application rollback shall not automatically trigger database restoration.

# 116. Database Restoration as Last Resort

Database restoration shall be used only when forward correction or compatible application rollback is insufficient.

Restoration shall follow Stage 13.7.

The recovery process shall reconcile:

- Deleted employees.
- Deleted tasks.
- Readable identifier reservations.
- Session validity.
- OTP validity.
- Credential changes.
- Role changes.
- Email outbox processing.
- Historical business integrity.

Restoration shall not silently discard legitimate business changes occurring after the recovery point.

# 117. Seeding Architecture

Database seeding shall establish only approved initial records or synthetic environment-specific information.

Seeding shall remain separate from ordinary schema migration execution.

The architecture shall provide:

- System seed.
- Development seed.
- Testing seed.
- Performance seed.

Production shall permit only the approved system seed.

# 118. Seeding Principles

All seed processes shall:

- Validate their target environment.
- Use approved database credentials.
- Preserve database integrity.
- Support safe repeated execution.
- Avoid unnecessary information creation.
- Protect credentials.
- Respect approved business constraints.
- Use controlled transactions.
- Produce sanitized execution logs.
- Fail safely when prerequisites are missing.

# 119. Production System Seed Scope

Production system seeding shall create only:

- One protected Admin account.
- One protected Head account.
- Their permanent account identities.
- Their approved authentication credential records where applicable.
- Their synchronization revision records.

No HOD or Member account shall be automatically created.

# 120. Production Seed Data Exclusions

Production seeding shall not create:

- Demonstration employees.
- Sample registration requests.
- Sample tasks.
- Sample assignment relationships.
- Sample completion submissions.
- Sample private queries.
- Sample query replies.
- Sample notifications.
- Sample email outbox events.
- Sample deletion records.
- Artificial workload information.
- Artificial dashboard statistics.

# 121. System Account Configuration

The initial Admin and Head accounts shall use client-approved identity information.

Required configuration shall include:

| Parameter | Admin | Head |
|---|---|---|
| Full Name | Client-provided | Client-provided |
| Email | Client-provided | Client-provided |
| Role | ADMIN | HEAD |
| Status | ACTIVE after secure provisioning | ACTIVE after secure provisioning |
| System Account | True | True |
| Internal UUID | Database-generated | Database-generated |

The two accounts shall use distinct normalized email addresses.

# 122. System Account Provisioning Prerequisites

Before production system account provisioning:

- The client shall confirm the authorized Admin identity.
- The client shall confirm the authorized Head identity.
- The respective email addresses shall be verified through an approved provisioning procedure.
- Initial credential establishment shall be authorized.
- Database migrations shall be complete.
- Required security configuration shall be available.

Email verification timestamps shall not be fabricated merely to satisfy database constraints.

# 123. Initial System Account Password Strategy

The recommended initial system account authentication mechanism shall be securely provisioned local credentials.

Passwords shall comply with the approved password policy.

Initial passwords shall:

- Be established securely by the authorized account owner.
- Contain at least 15 characters.
- Contain no more than 128 characters.
- Pass required password screening.
- Be hashed using Argon2id.
- Never appear in source code.
- Never appear in migration files.
- Never appear in command-line arguments.
- Never appear in logs.

A controlled provisioning utility shall accept credentials through a secure input mechanism.

# 124. Default Password Prohibition

The following shall be prohibited in production:

- Shared default passwords.
- Hardcoded Admin passwords.
- Hardcoded Head passwords.
- Passwords derived from employee names.
- Passwords derived from email addresses.
- Passwords committed to source control.
- Passwords stored in seed configuration files.

The seed process shall not establish predictable credentials.

# 125. System Account Credential Establishment

Initial credential establishment shall occur through an authorized provisioning process.

The process shall:

1. Verify the intended system account owner.
2. Obtain the owner-established password securely.
3. Validate the password policy.
4. Perform compromised password screening.
5. Generate an Argon2id hash.
6. Create the required permanent identity.
7. Create the protected account.
8. Persist the credential hash.
9. Initialize synchronization revisions.
10. Commit the provisioning transaction.

The password hashing operation shall occur outside unnecessarily long database transactions.

# 126. System Account Google Identity Policy

The initial production seed shall not fabricate Google identity associations.

Google identity records shall be established only through an approved verified identity workflow.

Automatic linking based solely on email address shall remain prohibited.

No Google provider subject shall be invented by the seed process.

# 127. System Account Protection

The seeded Admin and Head accounts shall preserve the approved system account protections.

They shall not be subject to:

- Ordinary employee deletion.
- Ordinary employee role modification.
- Unauthorized profile modification by the other protected system account.
- Registration approval requirements intended for HOD and Member applicants.

Their approved self-service profile operations shall remain available.

# 128. System Account Uniqueness

The production architecture shall maintain exactly one protected Admin and one protected Head account.

The database shall enforce the applicable maximum uniqueness constraints.

Post-seeding verification shall establish the required existence of both accounts.

System account existence shall not rely exclusively on a uniqueness constraint because uniqueness alone does not guarantee that a required record exists.

# 129. System Seed Transaction

Initial production system seeding shall create both protected accounts through one controlled transaction.

The transaction shall include:

- Permanent Admin identity.
- Permanent Head identity.
- Admin live account.
- Head live account.
- Required credential records.
- Required synchronization revision records.

Failure of a required operation shall roll back the provisioning transaction.

# 130. System Seed Idempotency

Repeated execution of the production system seed shall not:

- Create another Admin.
- Create another Head.
- Create duplicate permanent identities.
- Reset existing passwords.
- Replace existing email addresses.
- Replace existing full names.
- Change existing roles.
- Revoke existing sessions.
- Reset synchronization revisions.

Existing protected system accounts shall be validated and preserved.

# 131. Existing System Account Handling

If both valid protected system accounts already exist, the system seed shall return a successful verification result without modifying their profile or credential information.

If one account is missing, or an existing protected account is inconsistent, the seed shall terminate with a controlled integrity error.

Partial or corrupted system account state shall require an authorized repair procedure.

The ordinary seed process shall not silently repair or replace existing protected identities.

# 132. System Account Email Collision

If a configured system account email conflicts with another existing live account:

- The seed shall fail.
- The existing account shall not be deleted.
- The existing account shall not be promoted.
- The existing account shall not be merged.
- Existing credentials shall not be replaced.

The collision shall require authorized resolution.

# 133. System Account Registration Records

Default Admin and Head accounts shall not receive fabricated registration request records.

They are infrastructure-provisioned protected system accounts.

The registration workflow shall remain applicable to HOD and Member applicants.

The system shall not consume readable Request IDs merely to initialize Admin and Head accounts.

# 134. System Account Activation Timestamps

System account creation and activation timestamps shall reflect actual provisioning events.

Historical timestamps shall not be fabricated.

Account activation shall occur only after the approved provisioning prerequisites have been satisfied.

# 135. Synchronization Revision Seeding

Each live system account shall receive one synchronization revision record for each approved domain.

The approved domains shall include:

1. TASKS.
2. WORKLOAD.
3. COMPLETIONS.
4. EMPLOYEES.
5. REGISTRATIONS.
6. PRIVATE_QUERIES.
7. AUTHORIZATION.
8. PROFILE.
9. NOTIFICATIONS.

Each initial revision shall use BIGINT value zero.

The initial two protected accounts shall therefore receive 18 synchronization revision records.

# 136. Synchronization Seed Idempotency

Repeated seed execution shall not reset existing synchronization revision values.

Existing nonzero revisions shall remain preserved.

The seed shall verify required domain coverage.

Missing or inconsistent revision records in an existing production account shall require a controlled repair process rather than resetting the complete revision set.

# 137. Production Initial Record Counts

Immediately following successful initial production provisioning, before ordinary employee activity, the expected application record counts shall be:

| Table | Expected Records |
|---|---:|
| account_identities | 2 |
| accounts | 2 |
| password_credentials | 2 |
| google_identities | 0 |
| sessions | 0 |
| otp_challenges | 0 |
| email_change_requests | 0 |
| registration_requests | 0 |
| tasks | 0 |
| assignment_relationships | 0 |
| task_reassignment_history | 0 |
| completion_submissions | 0 |
| task_queries | 0 |
| query_replies | 0 |
| notifications | 0 |
| notification_effect_tasks | 0 |
| notification_event_receipts | 0 |
| email_outbox | 0 |
| email_delivery_attempts | 0 |
| synchronization_revisions | 18 |
| idempotency_records | 0 |
| rate_limit_counters | 0 |
| employee_deletion_records | 0 |
| task_deletion_records | 0 |
| deletion_reconciliation_records | 0 |
| Total application records | 24 |

These counts assume the selected local credential provisioning process and no subsequent employee activity.

Prisma migration metadata records are excluded.

# 138. Production Seed Notification Behavior

Initial infrastructure provisioning shall not create artificial business notifications.

The production system seed shall not generate:

- Registration approval notifications.
- Task assignment notifications.
- Password change notifications for nonexistent previous credentials.
- Employee role modification notifications.
- Demonstration email events.

The provisioning process shall remain distinct from ordinary employee business operations.

# 139. Development Seed Architecture

Development seeding shall establish representative synthetic information.

The development dataset shall support:

- Frontend development.
- Backend development.
- Role-based authorization testing.
- Dashboard development.
- Task workflow testing.
- Private query testing.
- Registration workflow testing.
- Notification testing.
- Employee management testing.

# 140. Development Employee Dataset

The recommended initial development employee dataset shall contain:

| Role | Active Accounts |
|---|---:|
| Admin | 1 |
| Head | 1 |
| HOD | 8 |
| Member | 40 |
| Total active accounts | 50 |

Additional restricted applicant accounts may be created for registration workflow testing.

# 141. Development Applicant Dataset

The recommended development applicant dataset shall include:

- Five pending applicants.
- Five rejected applicants.
- Historical rejected requests associated with selected approved employees.
- Reapplication scenarios.
- Optional rejection reason scenarios.
- Verified and unverified registration-related test conditions where valid.

Every record shall comply with the approved registration lifecycle rules.

# 142. Development Task Dataset

The recommended initial development dataset shall contain 250 tasks.

| Task Status | Count |
|---|---:|
| Assigned | 50 |
| In Progress | 80 |
| Under Review | 40 |
| Reopened | 30 |
| Completed | 50 |
| Total | 250 |

The dataset shall include:

- Normal and Urgent priorities.
- Multiple company names.
- Past, present and future Task Dates.
- Different current assigners.
- Different assigned employees.
- Historical reassignment relationships.
- Valid unassigned unfinished tasks.
- Hidden Completed task scenarios.

# 143. Development Task Priority Distribution

The recommended initial priority distribution shall be:

| Priority | Count |
|---|---:|
| Normal | 175 |
| Urgent | 75 |
| Total | 250 |

Priority distribution shall not introduce additional task lifecycle rules.

# 144. Development Task Assignment Integrity

Every seeded task shall comply with:

- Approved role assignment hierarchy.
- Current assigner requirements.
- Current assignee eligibility.
- Active assignment relationship requirements.
- Historical relationship restrictions.
- Completion submission requirements.
- Task lifecycle invariants.

Development seeding shall not disable database constraints to create convenient but invalid task records.

# 145. Development Completion Dataset

The development dataset shall include:

- Pending completion submissions.
- Accepted completion submissions.
- Rejected completion submissions.
- Superseded completion submissions.
- Initial submissions.
- Resubmission histories.
- Under Review tasks with valid pending submissions.
- Completed tasks with valid accepted submissions.
- Reopened tasks with historical rejected submissions.

Completion records shall preserve their approved original assignment relationships.

# 146. Development Private Query Dataset

The development dataset shall include:

- Open queries.
- Resolved queries.
- Queries awaiting an employee reply.
- Queries awaiting an assigner reply.
- Historical read-only queries.
- Queries associated with reassigned tasks.
- Queries associated with Completed tasks.
- Reopened query scenarios.

Query messages and replies shall use synthetic content.

Original participant restrictions shall remain valid.

# 147. Development Notification Dataset

The development dataset shall include:

- Read notifications.
- Unread notifications.
- Approved notification categories.
- Valid typed destinations.
- Informational notifications without destinations.
- Consolidated task notifications.
- Historical notifications with inaccessible destinations.
- Independent notification event receipts.

Development notifications shall not trigger actual external email delivery.

# 148. Development Employee Deletion Dataset

Development seeding shall support scenarios involving:

- Deleted HOD accounts.
- Deleted Member accounts.
- Transferred unfinished tasks.
- Unassigned unfinished tasks.
- Automatic current assigner transfer to Head.
- Hidden Completed tasks.
- Historical permanent identities.
- Minimal deletion accountability records.

Deleted employee scenarios shall not contain live account credentials or active sessions.

# 149. Development Email Isolation

Development email processing shall use:

- A local email capture service.
- An approved provider sandbox.
- An explicitly configured test email destination.

Actual client or employee email addresses shall not be used.

Synthetic seed data shall not generate uncontrolled external email delivery.

# 150. Testing Seed Architecture

Automated testing shall use small scenario-specific fixtures.

Test fixtures shall create only the records required for each test.

Testing shall not depend on the complete development dataset.

Fixtures shall support:

- Account creation.
- Role configuration.
- Registration requests.
- Task assignment.
- Task reassignment.
- Completion verification.
- Private queries.
- Notifications.
- Security challenges.
- Deletion workflows.

# 151. Test Fixture Isolation

Each automated test shall receive isolated or appropriately reset database state.

Test execution shall not depend on:

- Test execution order.
- Previous test-created records.
- Shared mutable employee accounts.
- Existing readable identifier values.
- Existing session state.

Parallel test execution shall use isolated databases or equivalent verified isolation.

# 152. Deterministic Test Data

Test fixtures shall use deterministic synthetic values where reproducibility is required.

Applicable mechanisms shall include:

- Controlled random seeds.
- Fixed test timestamps.
- Predictable synthetic names.
- Predictable company names.
- Explicit scenario identifiers.
- Controlled test clocks.

Production cryptographic randomness shall not be weakened to support deterministic testing.

# 153. Test Credential Strategy

Test credentials may use controlled test-only passwords.

Test passwords shall:

- Remain restricted to isolated testing environments.
- Never be accepted as production default credentials.
- Never be copied into production configuration.

Where reduced hashing costs are used for ordinary automated tests, dedicated security tests shall still verify the actual approved production Argon2id configuration.

# 154. Performance Seed Architecture

Performance testing shall use the synthetic dataset approved during Stage 13.5.

The dataset shall support:

- 500 registered accounts.
- Approximately 100,000 tasks.
- Approximately 100,000 private queries.
- Representative assignment relationships.
- Representative completion histories.
- Representative notifications.
- Representative technical record distributions.

Exact supporting record counts shall follow the approved Stage 13.5 dataset specification.

# 155. Performance Seed Execution

Performance dataset generation shall use controlled bulk insertion and bounded batches.

The process shall:

- Preserve foreign key integrity.
- Preserve approved lifecycle invariants.
- Avoid unbounded memory consumption.
- Avoid unnecessary external email delivery.
- Maintain valid identifier allocation.
- Produce reproducible datasets.
- Verify final record counts.

Performance seeding shall never target production.

# 156. Seed Execution Commands

The recommended project-level commands shall include:

```bash
pnpm db:seed:system
pnpm db:seed:development
pnpm db:seed:testing
pnpm db:seed:performance
```

These shall be project-defined scripts.

They shall not be represented as existing executable commands until implemented.

# 157. Database Management Commands

The recommended project-level command architecture shall include:

| Command | Responsibility |
|---|---|
| pnpm db:validate | Validate Prisma schema |
| pnpm db:generate | Generate Prisma Client |
| pnpm db:migrate:dev | Generate and apply development migrations |
| pnpm db:migrate:deploy | Apply reviewed pending migrations |
| pnpm db:migrate:status | Verify migration state |
| pnpm db:verify | Verify database objects and integrity |
| pnpm db:reset:dev | Reset approved disposable development database |
| pnpm db:seed:system | Provision or verify protected accounts |
| pnpm db:seed:development | Create synthetic development data |
| pnpm db:seed:testing | Create test fixtures |
| pnpm db:seed:performance | Generate performance dataset |

Exact package scripts shall be implemented during development.

# 158. Seed Execution Authorization

Seed commands shall enforce environment-specific permissions.

| Seed Type | Development | Testing | Staging | Production |
|---|---|---|---|---|
| System | Allowed | Allowed | Allowed | Controlled |
| Development | Allowed | No | Controlled synthetic use | Prohibited |
| Testing | Allowed | Allowed | No routine use | Prohibited |
| Performance | Dedicated environment | Dedicated environment | Controlled | Prohibited |

Production system seeding shall require authorized execution.

# 159. Seed Failure Handling

If a seed operation fails:

- The applicable transaction shall roll back.
- Existing valid information shall remain preserved.
- Sensitive input shall not appear in error logs.
- The failure cause shall be reported safely.
- Retry shall require environment and state revalidation.

Partially completed synthetic bulk datasets shall be cleaned up or resumed through a controlled environment-specific procedure.

# 160. Seed Logging

Seed logs may contain:

- Seed type.
- Target environment identifier.
- Execution timestamp.
- Execution duration.
- Record counts.
- Success or failure status.
- Sanitized error codes.

Seed logs shall not contain:

- Plaintext passwords.
- Password hashes.
- OTP values.
- Session tokens.
- Database credentials.
- Encryption keys.
- Sensitive production employee information.

# 161. Post-Migration Database Verification

Following migration execution, the verification process shall confirm:

- All expected migrations are applied.
- All 25 application tables exist.
- Prisma migration metadata exists.
- Approved enum definitions exist.
- Approved sequences exist.
- Approved primary keys exist.
- Approved foreign keys exist.
- Approved check constraints exist.
- Approved unique constraints exist.
- Approved partial indexes exist.
- Approved search indexes exist.
- Approved database functions exist.
- Approved triggers exist.
- Object ownership is correct.
- Runtime privileges are correct.

# 162. Post-Seeding Verification

Following initial production system seeding, the verification process shall confirm:

- Exactly one protected Admin exists.
- Exactly one protected Head exists.
- Both permanent identities exist.
- Both live accounts are valid.
- Both account emails are distinct.
- Required credentials exist.
- Password hashes use the approved representation.
- Required synchronization revisions exist.
- No duplicate system accounts exist.
- No unauthorized demonstration information exists.

# 163. Business Integrity Verification

Database verification shall additionally evaluate:

- Live account and permanent identity consistency.
- Deleted identity restrictions.
- Active assignment relationship uniqueness.
- Current task participant consistency.
- Pending completion submission consistency.
- Accepted completion submission consistency.
- Private query relationship consistency.
- Query numbering uniqueness.
- Reply numbering uniqueness.
- Notification destination integrity.
- Email processing state integrity.
- Synchronization revision validity.
- Deletion reconciliation integrity.

# 164. Database Smoke Testing

Following deployment, smoke tests shall verify:

- API database connectivity.
- Worker database connectivity.
- Authorized system account authentication.
- Authorized dashboard retrieval.
- Authorized employee retrieval.
- Authorized task retrieval.
- Notification retrieval.
- Database transaction execution.
- Worker readiness.
- Database monitoring availability.

Production smoke tests shall avoid creating unnecessary permanent business records.

Mutation smoke tests shall primarily execute in staging.

# 165. Migration Monitoring

Migration execution shall be monitored for:

- Execution duration.
- Lock waiting.
- Database CPU utilization.
- Database memory utilization.
- Database storage utilization.
- Connection utilization.
- Transaction duration.
- Replication lag.
- Unexpected database errors.
- Application compatibility failures.

Monitoring shall follow Stage 13.7 confidentiality requirements.

# 166. Migration Execution Records

The project shall retain technical deployment records containing:

- Deployment identifier.
- Source repository revision.
- Target environment.
- Migration names.
- Execution start time.
- Execution completion time.
- Migration outcome.
- Verification outcome.
- Authorized deployment identity.

These records shall remain within deployment infrastructure or approved technical logging systems.

No employee-facing migration history module shall be introduced.

# 167. Database Baseline Strategy

Fresh installations shall execute the complete approved migration history.

Database baselining shall be used only when adopting an existing verified database structure.

A baseline shall require:

- Complete schema inspection.
- Existing data verification.
- Approved migration history representation.
- Custom SQL object verification.
- Explicit authorization.

An existing database shall not be marked as migrated merely because some tables already exist.

# 168. Migration History Consolidation

Migration history consolidation or squashing shall not occur routinely after production deployment.

If future consolidation becomes necessary, it shall require:

- Verified baseline creation.
- Compatibility with existing deployments.
- Archived migration history.
- Recovery procedure updates.
- Fresh installation testing.
- Existing database upgrade testing.

Applied production migration history shall not be casually rewritten.

# 169. Database Upgrade Availability

Database migrations shall be designed to minimize disruption to the approved 99.95% monthly availability target.

The architecture shall prefer:

- Compatible additive migrations.
- Short transactions.
- Concurrent index creation where appropriate.
- Controlled backfills.
- Rolling application deployments.
- Off-peak execution for risk-bearing operations.

The availability target shall remain subject to actual infrastructure and operational testing.

# 170. Maintenance Window Policy

A maintenance window may be required for migrations involving:

- Incompatible schema changes.
- Significant table rewrites.
- Large integrity validations.
- Major PostgreSQL upgrades.
- Extensive data transformations.
- Operations requiring prolonged exclusive locks.

Maintenance windows shall require client coordination and documented expected impact.

# 171. Migration Security Requirements

Migration and seed execution shall preserve:

- Private database connectivity.
- Verified TLS.
- Least-privilege database access.
- Restricted migration credentials.
- Secure secret management.
- Protected production information.
- Restricted technical logs.
- Environment isolation.
- Backup protection.

No migration shall weaken security controls without an approved replacement.

# 172. Migration Anti-Patterns

The following shall be prohibited:

1. Running production migrations from every API replica.
2. Running development migration commands against production.
3. Using db push as the production deployment mechanism.
4. Editing applied migration history.
5. Manually modifying migration checksums.
6. Blindly retrying failed migrations.
7. Assuming every migration is automatically transactional.
8. Automatically dropping existing business information.
9. Resetting production sequences.
10. Hardcoding production credentials.
11. Seeding production demonstration accounts.
12. Seeding production demonstration tasks.
13. Replacing existing system account passwords during reseeding.
14. Fabricating email verification timestamps.
15. Fabricating Google identities.
16. Disabling constraints to insert invalid records.
17. Ignoring custom SQL schema drift.
18. Running unrestricted production seed commands.
19. Using production as a shadow database.
20. Restoring a database without security reconciliation.
21. Marking migrations as applied without verifying actual database state.
22. Treating application rollback as automatic database rollback.
23. Allowing unreviewed destructive migrations.
24. Exposing migration credentials to frontend applications.
25. Allowing production test data to trigger uncontrolled email delivery.

# 173. Migration and Seeding Acceptance Testing

The following acceptance scenarios shall be implemented during Stage 13.10.

These scenarios are planned specifications and have not been executed.

# 174. Group A — Database Bootstrap

| Test ID | Test Scenario |
|---|---|
| MIG-001 | Verify PostgreSQL version compatibility |
| MIG-002 | Verify application database initialization |
| MIG-003 | Verify application schema creation |
| MIG-004 | Verify schema owner creation |
| MIG-005 | Verify migration role creation |
| MIG-006 | Verify API runtime role creation |
| MIG-007 | Verify worker runtime role creation |
| MIG-008 | Verify monitoring access |
| MIG-009 | Verify required extension initialization |
| MIG-010 | Verify secure search path configuration |
| MIG-011 | Verify restricted PUBLIC privileges |
| MIG-012 | Verify infrastructure bootstrap idempotency |

# 175. Group B — Migration Structure

| Test ID | Test Scenario |
|---|---|
| MIG-013 | Verify complete migration history execution |
| MIG-014 | Verify migration dependency ordering |
| MIG-015 | Verify all 25 application tables |
| MIG-016 | Verify Prisma migration metadata |
| MIG-017 | Verify approved enum definitions |
| MIG-018 | Verify UUIDv7 defaults |
| MIG-019 | Verify timestamp precision |
| MIG-020 | Verify primary key definitions |
| MIG-021 | Verify foreign key definitions |
| MIG-022 | Verify composite foreign keys |
| MIG-023 | Verify check constraints |
| MIG-024 | Verify unique constraints |
| MIG-025 | Verify partial unique indexes |
| MIG-026 | Verify mandatory performance indexes |
| MIG-027 | Verify custom database functions |
| MIG-028 | Verify immutable record triggers |
| MIG-029 | Verify deferred integrity triggers |
| MIG-030 | Verify final database object ownership |

# 176. Group C — Migration Execution

| Test ID | Test Scenario |
|---|---|
| MIG-031 | Verify development migration generation |
| MIG-032 | Verify create-only migration workflow |
| MIG-033 | Verify Prisma schema validation |
| MIG-034 | Verify Prisma Client generation |
| MIG-035 | Verify production migration deployment |
| MIG-036 | Verify migration status reporting |
| MIG-037 | Verify single migration executor |
| MIG-038 | Verify advisory lock behavior |
| MIG-039 | Verify migration lock timeout |
| MIG-040 | Verify migration statement timeout |
| MIG-041 | Verify transactional migration rollback |
| MIG-042 | Verify nontransactional migration execution |
| MIG-043 | Verify migration checksum protection |
| MIG-044 | Verify repeated deployment without pending migrations |
| MIG-045 | Verify prohibited production command protection |

# 177. Group D — Schema Evolution

| Test ID | Test Scenario |
|---|---|
| MIG-046 | Verify additive column migration |
| MIG-047 | Verify required column staged migration |
| MIG-048 | Verify safe column replacement |
| MIG-049 | Verify compatible data type migration |
| MIG-050 | Verify enum addition compatibility |
| MIG-051 | Verify unique constraint prevalidation |
| MIG-052 | Verify foreign key staged validation |
| MIG-053 | Verify check constraint staged validation |
| MIG-054 | Verify concurrent index creation |
| MIG-055 | Verify invalid index recovery |
| MIG-056 | Verify bounded data backfill |
| MIG-057 | Verify restartable backfill |
| MIG-058 | Verify concurrent backfill protection |
| MIG-059 | Verify expand-and-contract compatibility |
| MIG-060 | Verify destructive migration approval enforcement |

# 178. Group E — Migration Failure and Recovery

| Test ID | Test Scenario |
|---|---|
| MIG-061 | Verify invalid SQL failure handling |
| MIG-062 | Verify database connectivity failure handling |
| MIG-063 | Verify lock contention handling |
| MIG-064 | Verify existing data integrity failure handling |
| MIG-065 | Verify insufficient resource failure handling |
| MIG-066 | Verify partial migration state detection |
| MIG-067 | Verify migration metadata reconciliation |
| MIG-068 | Verify controlled rolled-back migration resolution |
| MIG-069 | Verify controlled applied migration resolution |
| MIG-070 | Verify corrective forward migration |
| MIG-071 | Verify compatible application rollback |
| MIG-072 | Verify pre-migration recovery availability |
| MIG-073 | Verify controlled database restoration |
| MIG-074 | Verify post-recovery database integrity |
| MIG-075 | Verify deployment remains blocked after unresolved migration failure |

# 179. Group F — Readable Identifier Management

| Test ID | Test Scenario |
|---|---|
| MIG-076 | Verify Task ID sequence initialization |
| MIG-077 | Verify Request ID sequence initialization |
| MIG-078 | Verify independent sequence allocation |
| MIG-079 | Verify minimum six-digit formatting |
| MIG-080 | Verify formatting beyond six digits |
| MIG-081 | Verify sequence noncycling behavior |
| MIG-082 | Verify concurrent identifier allocation |
| MIG-083 | Verify failed transaction identifier gaps |
| MIG-084 | Verify identifier non-reuse after deletion |
| MIG-085 | Verify seed execution does not reset sequences |
| MIG-086 | Verify durable range reservation |
| MIG-087 | Verify overlapping reservation prevention |
| MIG-088 | Verify reservation failure handling |
| MIG-089 | Verify allocation cannot exceed confirmed reservation |
| MIG-090 | Verify restored identifier high-water protection |

# 180. Group G — Production System Seeding

| Test ID | Test Scenario |
|---|---|
| MIG-091 | Verify protected Admin creation |
| MIG-092 | Verify protected Head creation |
| MIG-093 | Verify permanent identity creation |
| MIG-094 | Verify distinct system account emails |
| MIG-095 | Verify authorized email verification prerequisites |
| MIG-096 | Verify approved password policy |
| MIG-097 | Verify Argon2id credential storage |
| MIG-098 | Verify plaintext password exclusion |
| MIG-099 | Verify production default password prohibition |
| MIG-100 | Verify system account transaction atomicity |
| MIG-101 | Verify repeated seed execution |
| MIG-102 | Verify duplicate Admin prevention |
| MIG-103 | Verify duplicate Head prevention |
| MIG-104 | Verify existing password preservation |
| MIG-105 | Verify existing profile preservation |
| MIG-106 | Verify existing synchronization revision preservation |
| MIG-107 | Verify initial 18 synchronization revision records |
| MIG-108 | Verify partial system account state rejection |
| MIG-109 | Verify system account email collision handling |
| MIG-110 | Verify no fabricated registration or Google identity records |

# 181. Group H — Environment and Synthetic Seeding

| Test ID | Test Scenario |
|---|---|
| MIG-111 | Verify development seed environment restriction |
| MIG-112 | Verify testing seed environment restriction |
| MIG-113 | Verify performance seed environment restriction |
| MIG-114 | Verify production demonstration data prohibition |
| MIG-115 | Verify development employee dataset |
| MIG-116 | Verify development applicant dataset |
| MIG-117 | Verify development task dataset |
| MIG-118 | Verify completion fixture integrity |
| MIG-119 | Verify private query fixture integrity |
| MIG-120 | Verify notification fixture integrity |
| MIG-121 | Verify employee deletion fixture integrity |
| MIG-122 | Verify test fixture isolation |
| MIG-123 | Verify deterministic synthetic generation |
| MIG-124 | Verify performance dataset generation |
| MIG-125 | Verify external email delivery isolation |

# 182. Group I — Deployment and Verification

| Test ID | Test Scenario |
|---|---|
| MIG-126 | Verify fresh database CI migration testing |
| MIG-127 | Verify existing database upgrade testing |
| MIG-128 | Verify staging migration prerequisite |
| MIG-129 | Verify production deployment prechecks |
| MIG-130 | Verify database readiness checks |
| MIG-131 | Verify rolling deployment compatibility |
| MIG-132 | Verify schema drift detection |
| MIG-133 | Verify custom SQL object drift detection |
| MIG-134 | Verify runtime privilege configuration |
| MIG-135 | Verify migration metadata protection |
| MIG-136 | Verify post-migration business integrity |
| MIG-137 | Verify post-seeding system account integrity |
| MIG-138 | Verify database smoke testing |
| MIG-139 | Verify migration monitoring |
| MIG-140 | Verify sanitized migration and seed logs |

# 183. Acceptance Testing Summary

| Test Group | Scenarios |
|---|---:|
| Database bootstrap | 12 |
| Migration structure | 18 |
| Migration execution | 15 |
| Schema evolution | 15 |
| Migration failure and recovery | 15 |
| Readable identifier management | 15 |
| Production system seeding | 20 |
| Environment and synthetic seeding | 15 |
| Deployment and verification | 15 |
| Total | 140 |

# 184. Migration Acceptance Criteria

The migration architecture shall be considered acceptable when:

1. An empty database can be initialized reproducibly.
2. All approved application tables are created.
3. All required constraints are established.
4. All required indexes are established.
5. All required functions and triggers are established.
6. Runtime privileges follow the approved security architecture.
7. Migration history remains consistent.
8. Applied migrations remain immutable.
9. Existing database upgrades preserve business information.
10. Concurrent migration execution is prevented.
11. Migration failures are detected safely.
12. Partial migration states are recoverable.
13. Production destructive changes require approval.
14. Readable identifiers are not reused.
15. Production system accounts are securely provisioned.
16. Repeated system seeding preserves existing credentials.
17. Production demonstration data is prohibited.
18. Environment isolation is enforced.
19. Schema drift is detectable.
20. All applicable critical migration acceptance tests pass.

# 185. Requirements That Shall Remain Unchanged

Migration and seeding implementation shall not modify:

- Approved 25-table application architecture.
- Approved business roles.
- Approved task assignment hierarchy.
- Approved task lifecycle.
- Approved completion verification workflow.
- Approved private query restrictions.
- Approved registration and reapplication workflow.
- Approved employee deletion behavior.
- Approved notification event policies.
- Approved transaction architecture.
- Approved database security architecture.
- Approved data retention requirements.
- Approved synchronization architecture.
- Approved frontend pages.

No additional employee-facing functionality shall be introduced.

# 186. Stage 13.9 Implementation Dependencies

The next database design stage shall establish:

- Complete Prisma schema.
- Exact model definitions.
- Exact enum definitions.
- Exact PostgreSQL column mappings.
- Exact table relationships.
- Exact sequence definitions.
- Exact default values.
- Exact primary keys.
- Exact foreign keys.
- Exact composite constraints.
- Exact partial indexes.
- Exact search indexes.
- Exact database functions.
- Exact immutable record triggers.
- Exact deferred integrity triggers.
- Exact runtime grants.
- Executable migration ordering.
- System seed implementation.
- Environment-specific seed implementation.
- Database verification scripts.

# 187. Infrastructure Dependencies

Infrastructure design shall finalize:

- Managed PostgreSQL provider.
- Supported PostgreSQL minor release.
- Database network architecture.
- Database provisioning mechanism.
- Provider-specific role configuration.
- Migration connection configuration.
- Backup and recovery configuration.
- Independently durable sequence reservation mechanism.
- Independently durable deletion reconciliation mechanism.
- Secret management infrastructure.
- Deployment pipeline execution environment.
- Database monitoring infrastructure.

# 188. Client Dependencies

The client shall provide or confirm:

- Authorized Admin full name.
- Authorized Admin email.
- Authorized Head full name.
- Authorized Head email.
- Initial system account ownership.
- Authorized credential establishment procedure.
- Production deployment approval authority.
- Maintenance window requirements.
- Applicable data retention requirements.

No actual client account shall be created before the required information and authorization are available.

# 189. Design Limitations and Verification Status

The following limitations shall remain documented:

- The migration and seeding architecture is finalized at the design level.
- No executable Prisma schema has been generated in this stage.
- No SQL migration files have been executed.
- No production database has been provisioned.
- No database roles have been created.
- No system accounts have been created.
- No actual client credentials have been collected.
- Exact Prisma configuration syntax depends on the selected Prisma version.
- Exact migration boundaries require implementation verification.
- Migration timeout values require staging validation.
- Sequence reservation size requires operational validation.
- Independent sequence reservation requires a verified coordination mechanism.
- Cross-system deletion durability remains an infrastructure design dependency.
- Restored credential and authorization reconciliation remain security and recovery dependencies.
- No migration acceptance tests have been executed.
- No project source files have been modified.

# 190. Final Technical Decision Summary

| Decision | Finalized Selection |
|---|---|
| Migration framework | Prisma Migrate |
| Advanced database features | Custom version-controlled SQL |
| Application tables | 25 |
| ORM metadata | One Prisma migration table |
| Application schema | app |
| Initial migration groups | 15 logical groups |
| Migration ownership | Dedicated migration process |
| Migration concurrency | Serialized execution |
| Production migration command | prisma migrate deploy |
| Development migration command | prisma migrate dev |
| Production schema synchronization | Migration-driven |
| Schema evolution | Expand-and-contract |
| Migration recovery | Forward correction preferred |
| Database restoration | Controlled last-resort recovery |
| Initial system accounts | One Admin and one Head |
| Initial authentication | Securely provisioned local credentials |
| Initial synchronization records | 18 |
| Initial application records | 24 |
| Seed architecture | Environment-specific and idempotent |
| Development dataset | 50 active employees and 250 tasks |
| Production demonstration data | Prohibited |
| Sequence reservation size | Initially proposed 1,000 identifiers |
| Acceptance test specifications | 140 |
| Additional application tables | None |

# 191. Final Document Status

| Parameter | Status |
|---|---|
| Database bootstrap architecture | Defined |
| Migration framework | Defined |
| Migration repository organization | Defined |
| Initial migration dependency ordering | Defined |
| Migration execution strategy | Defined |
| Migration locking strategy | Defined |
| Schema evolution strategy | Defined |
| Migration failure handling | Defined |
| Migration recovery strategy | Defined |
| Production system seeding | Defined |
| Development seeding | Defined |
| Testing seeding | Defined |
| Performance seeding | Defined |
| Database verification | Defined |
| Acceptance testing specification | Defined |
| Executable implementation | Pending |
| Infrastructure configuration | Pending |
| Client system account details | Pending |
| Actual migration testing | Pending |
| Stage 13.8 | Completed at design level |

Document ID: DB-DES-008

Version: 1.0

Final Status: Finalized Design

Next Stage: 13.9 — Complete Prisma Schema and SQL Migrations

END OF DOCUMENT