# DATABASE SECURITY AND DATA RETENTION DESIGN

## Document Information

| Parameter | Details |
|---|---|
| Document ID | DB-DES-007 |
| Document Name | Database Security and Data Retention Design |
| Version | 1.0 |
| Development Stage | 13.7 |
| Document Status | Finalized Design |
| Database | PostgreSQL 18.x |
| ORM | Prisma |
| Backend | NestJS |
| Architecture | Modular Monolith |
| Total Database Tables | 25 |
| Previous Stage | Transaction and Concurrency Design |
| Next Stage | Migration and Seeding Strategy |

---

# 1. Introduction

This document defines the database security, sensitive information protection, database access control, encryption, credential protection, data retention, permanent deletion, backup security and recovery-related security architecture of the software.

The database shall protect business information against unauthorized access, accidental modification, credential compromise, information leakage, inappropriate data retention and unauthorized restoration.

Security shall be implemented through multiple complementary protection layers rather than relying exclusively on frontend restrictions or application authentication.

# 2. Objectives

The objectives of database security and data retention design are:

- Prevent unauthorized database access.
- Protect employee personal information.
- Protect authentication credentials.
- Protect session information.
- Protect OTP challenges.
- Protect Google identity associations.
- Maintain role-based information confidentiality.
- Protect private queries and replies.
- Protect completion remarks and rejection instructions.
- Prevent SQL injection.
- Prevent unauthorized database modifications.
- Enforce database least-privilege access.
- Protect database connection credentials.
- Protect sensitive email payloads.
- Prevent sensitive information leakage through logs.
- Establish data retention policies.
- Establish secure technical record cleanup.
- Preserve required historical business information.
- Prevent deleted employee account restoration.
- Prevent deleted task restoration.
- Protect database backups.
- Establish secure database recovery procedures.
- Support security monitoring.
- Establish database security acceptance criteria.

# 3. Finalized Technical Decisions

| Component | Selected Architecture |
|---|---|
| Database security model | Defense in depth |
| Database authorization | Least privilege |
| Database network access | Private network |
| Database public accessibility | Disabled in production |
| Connection encryption | TLS 1.2 minimum; TLS 1.3 preferred |
| Storage encryption | AES-256 or equivalent provider-managed encryption |
| Sensitive application encryption | AES-256-GCM |
| Password hashing | Argon2id |
| Password salt | Unique cryptographically secure salt |
| OTP protection | HMAC-SHA-256 with protected secret |
| Session token generation | 256-bit cryptographically secure randomness |
| Session token storage | SHA-256 digest |
| Sensitive fingerprints | HMAC-SHA-256 |
| Secret management | Managed secret storage |
| Encryption key management | Managed KMS or equivalent |
| Database access | Prisma and controlled parameterized SQL |
| Business authorization | Centralized backend policies |
| PostgreSQL RLS | Not introduced initially |
| Backup retention | 30 days |
| Backup recovery | Point-in-time recovery |
| Idempotency retention | 24 hours |
| Permanent deletion | Hard deletion with minimal accountability |
| Historical identity preservation | Minimal permanent identity |
| Technical cleanup | Scheduled PostgreSQL-backed cleanup worker |
| Security monitoring | Restricted technical monitoring |
| Additional database tables | None |

# 4. Defense-in-Depth Architecture

Database security shall consist of the following protection layers:

1. Infrastructure network security.
2. Database connection authentication.
3. Database connection encryption.
4. PostgreSQL role-based privileges.
5. Application authentication.
6. Application authorization.
7. Business lifecycle validation.
8. Database integrity constraints.
9. Sensitive information encryption.
10. Secure secret management.
11. Technical monitoring.
12. Data retention enforcement.
13. Backup protection.
14. Secure recovery reconciliation.

Failure of one protection layer shall not automatically grant unrestricted access to protected information.

# 5. Database Information Classification

All database information shall be classified according to its sensitivity.

| Classification | Description |
|---|---|
| Internal | Ordinary operational information |
| Confidential | Employee and business information |
| Restricted | Private communication and security-related information |
| Highly Restricted | Authentication credentials, secrets and protected security payloads |

# 6. Table-Level Information Classification

| Database Table | Classification |
|---|---|
| account_identities | Confidential |
| accounts | Confidential |
| password_credentials | Highly Restricted |
| google_identities | Restricted |
| sessions | Highly Restricted |
| otp_challenges | Highly Restricted |
| email_change_requests | Restricted |
| registration_requests | Confidential |
| tasks | Confidential |
| assignment_relationships | Confidential |
| task_reassignment_history | Confidential |
| completion_submissions | Restricted |
| task_queries | Restricted |
| query_replies | Restricted |
| notifications | Confidential |
| notification_effect_tasks | Confidential |
| notification_event_receipts | Restricted |
| email_outbox | Highly Restricted |
| email_delivery_attempts | Restricted |
| synchronization_revisions | Restricted |
| idempotency_records | Restricted |
| rate_limit_counters | Restricted |
| employee_deletion_records | Restricted |
| task_deletion_records | Restricted |
| deletion_reconciliation_records | Restricted |

Classification shall determine access privileges, logging restrictions, retention policies and applicable encryption requirements.

# 7. Database Network Security

The production PostgreSQL database shall not be directly accessible from the public internet.

Database connections shall originate only from authorized infrastructure components.

Permitted connection sources shall include:

- Backend API instances.
- Background worker instances.
- Authorized migration processes.
- Restricted administrative connections.
- Approved monitoring services.
- Approved backup and recovery services.

Frontend applications and employee browsers shall never connect directly to PostgreSQL.

# 8. Database Network Isolation

Production database infrastructure shall use:

- Private networking.
- Restricted network access rules.
- Authorized application identities.
- Controlled administrative access.
- Restricted inbound database connections.
- Appropriate firewall or security group configuration.

Database port 5432 shall not be publicly exposed.

Administrative access shall use a secured private connection, managed access gateway or equivalent controlled mechanism.

# 9. Environment Isolation

The software shall maintain separate database environments.

| Environment | Purpose |
|---|---|
| Development | Local development and experimentation |
| Testing | Automated integration and security testing |
| Staging | Production-like validation |
| Production | Actual client operations |

Each environment shall have independent:

- Database credentials.
- Database access privileges.
- Encryption keys.
- Session secrets.
- OTP protection secrets.
- Email provider credentials.
- Backup configuration.
- Monitoring configuration.

Production secrets shall not be reused in development or testing environments.

# 10. Production Data Isolation

Production database information shall not be copied directly into development environments.

Testing shall primarily use synthetic data.

Where production-derived information is exceptionally required, it shall undergo authorized sanitization and removal of sensitive information.

The following shall never be transferred into ordinary development datasets:

- Password hashes.
- Active session token digests.
- OTP digests.
- Sensitive email payloads.
- Production encryption keys.
- Production authentication secrets.
- Private query messages.
- Private query replies.
- Protected completion remarks.
- Employee personal information without authorization.

# 11. Database Connection Encryption

All production database connections shall use encrypted transport.

Minimum requirements:

- TLS 1.2 or higher.
- TLS 1.3 preferred where supported.
- Trusted server certificate verification.
- Database hostname verification.
- Rejection of invalid certificates.
- No insecure certificate bypass in production.

Encryption without server identity verification shall not be considered sufficient.

# 12. Database Storage Encryption

Production database storage shall use provider-managed encryption at rest.

The selected infrastructure shall protect:

- Primary database storage.
- Standby database storage.
- Database snapshots.
- Database backups.
- Write-ahead logs.
- Temporary storage where supported.
- Recovery storage.

AES-256 or an equivalent approved encryption mechanism shall be required.

Storage encryption shall not replace database authorization or application-level sensitive field protection.

# 13. Application-Level Encryption

Application-level encryption shall be applied selectively to sensitive information that must remain recoverable.

AES-256-GCM shall be the recommended authenticated encryption mechanism.

Encrypted information shall include the necessary:

- Ciphertext.
- Unique nonce.
- Authentication tag.
- Encryption key identifier.
- Encryption format version.

Encryption metadata may be stored within the approved protected binary payload format.

No additional encryption metadata table shall be introduced.

# 14. Encryption Scope

Application-level encryption shall primarily protect recoverable sensitive email payloads.

Password hashes, OTP digests and session token digests shall not be replaced with reversible encryption.

Ordinary task descriptions, employee names, company names and searchable business information shall initially rely on:

- Storage encryption.
- Transport encryption.
- Database privileges.
- Backend authorization.
- Restricted logging.
- Backup protection.

Blanket field-level encryption shall not be introduced initially because it would complicate authorized search, indexing and aggregation.

Private query and completion information shall remain protected through the approved access-control architecture.

This decision means that a sufficiently privileged database operator could technically access unencrypted business fields. Such access shall be strictly restricted and monitored.

# 15. Encryption Key Management

Production encryption keys shall be maintained using a managed Key Management Service or equivalent secure key management system.

Encryption keys shall not be stored directly in:

- Database tables.
- Source code.
- Git repositories.
- Frontend environment variables.
- Application logs.
- Database backups alongside their protected data.
- Public configuration files.

Application components shall receive only the key access necessary for their responsibilities.

# 16. Encryption Key Rotation

Encryption key rotation shall support versioned encryption keys.

The recommended initial rotation policy shall be:

| Key Type | Rotation Policy |
|---|---|
| Application encryption keys | Every 12 months or following suspected compromise |
| OTP protection secrets | Every 12 months or following suspected compromise |
| Idempotency fingerprint secrets | Every 12 months or following suspected compromise |
| Rate-limit fingerprint secrets | Every 12 months or following suspected compromise |
| Database credentials | Every 90 days where static credentials are required |
| Infrastructure credentials | Provider-managed rotation where supported |

Emergency rotation shall take precedence over scheduled rotation.

Previous keys shall remain available only while required for authorized decryption, verification or recovery.

Rotation shall not silently invalidate required business information.

# 17. Database Role Architecture

PostgreSQL infrastructure roles shall remain separate from the software's business roles.

Business roles:

- Admin.
- Head.
- HOD.
- Member.

Database roles:

- Schema owner.
- Migration role.
- API runtime role.
- Worker runtime role.
- Monitoring role.
- Backup and recovery role.
- Emergency administrative role.

An employee assigned the software's Admin role shall not automatically receive PostgreSQL administrative access.

# 18. Schema Owner Role

Recommended role name:

`app_schema_owner`

Responsibilities:

- Own the application schema.
- Own application tables.
- Own application sequences.
- Own database functions.
- Own database triggers.
- Own applicable database objects.

The schema owner shall normally be a NOLOGIN role.

Ordinary application processes shall not operate using the schema owner identity.

# 19. Migration Role

Recommended role name:

`app_migrator`

Responsibilities:

- Execute approved Prisma migrations.
- Execute approved custom SQL migrations.
- Create or modify approved database objects.
- Manage approved constraints.
- Manage approved indexes.
- Manage approved database triggers.
- Manage approved database functions.

Migration credentials shall be available only to authorized deployment processes.

The migration role shall not be used by ordinary API or worker processes.

# 20. API Runtime Role

Recommended role name:

`app_api`

Responsibilities:

- Execute authorized business queries.
- Create approved business records.
- Update approved mutable records.
- Delete records according to approved business workflows.
- Allocate approved readable identifiers.
- Persist notifications.
- Persist email outbox events.
- Update synchronization revisions.
- Persist idempotency results.

The API runtime role shall not possess:

- PostgreSQL superuser privileges.
- Database creation privileges.
- Role creation privileges.
- Unrestricted schema modification privileges.
- Replication privileges.
- Unrestricted extension installation privileges.
- Database ownership.

# 21. Worker Runtime Role

Recommended role name:

`app_worker`

Responsibilities:

- Claim eligible email outbox events.
- Establish processing leases.
- Renew processing leases.
- Allocate delivery attempts.
- Update email delivery outcomes.
- Perform approved technical cleanup.
- Process deletion reconciliation events.
- Read the minimum information required for delivery eligibility validation.

The worker shall not receive unrestricted access to ordinary business modules.

Worker access to OTP and email change records shall be limited to required eligibility information.

# 22. Monitoring Role

Recommended role name:

`app_monitor`

Responsibilities:

- Retrieve database performance statistics.
- Observe connection utilization.
- Observe lock contention.
- Observe transaction durations.
- Observe database resource utilization.
- Retrieve approved technical health metrics.

The monitoring role shall not receive ordinary employee information or unrestricted business table access.

Query statistics and diagnostic information shall remain restricted because they may contain sensitive operational metadata.

# 23. Backup and Recovery Role

Recommended logical role name:

`app_backup`

Responsibilities:

- Execute approved backup operations.
- Access authorized recovery information.
- Perform controlled restoration where applicable.
- Support approved backup verification procedures.

The exact role implementation shall depend on the selected managed PostgreSQL provider.

Backup access shall not be available to ordinary application runtime processes.

# 24. Emergency Administrative Access

Emergency administrative access shall be restricted to authorized technical personnel.

The emergency access architecture shall require:

- Strong authentication.
- Controlled credential access.
- Time-limited access where supported.
- Recorded access events.
- Documented operational justification.
- Credential rotation following suspected compromise.

Emergency access shall not be used for routine employee management or ordinary software operations.

# 25. Database Privilege Matrix

| Capability | Schema Owner | Migrator | API | Worker | Monitor |
|---|---|---|---|---|---|
| Own application objects | Yes | Through controlled ownership access | No | No | No |
| Modify schema | Controlled | Yes | No | No | No |
| Create indexes | Controlled | Yes | No | No | No |
| Read business information | Controlled | Restricted operational use | Required scope | Minimal scope | No |
| Create business records | Controlled | Migration only | Yes | No |
| Modify business records | Controlled | Migration only | Yes | Technical scope only | No |
| Delete business records | Controlled | Migration only | Approved workflows | Technical cleanup only | No |
| Process email outbox | Controlled | No routine use | Create events | Yes | No |
| Read performance statistics | Controlled | As required | Limited | Limited | Yes |
| Manage database roles | No routine use | No | No | No | No |
| Superuser access | No | No | No | No | No |

The exact grants shall be implemented and verified during Stage 13.9.

# 26. Table-Level Runtime Privileges

| Table | API Runtime | Worker Runtime |
|---|---|---|
| account_identities | Required read/write | Limited read where necessary |
| accounts | Required read/write/delete | Limited eligibility read |
| password_credentials | Required credential operations | No access |
| google_identities | Required identity operations | No access |
| sessions | Required session operations | Approved expired-session cleanup |
| otp_challenges | Required security operations | Limited eligibility and cleanup |
| email_change_requests | Required security operations | Limited eligibility and cleanup |
| registration_requests | Required business operations | No routine access |
| tasks | Required business operations | No routine access |
| assignment_relationships | Required business operations | No routine access |
| task_reassignment_history | Read and insert | No access |
| completion_submissions | Required lifecycle operations | No access |
| task_queries | Required authorized operations | No access |
| query_replies | Read and insert | No access |
| notifications | Required personal operations | No routine access |
| notification_effect_tasks | Required operations | No routine access |
| notification_event_receipts | Read and insert | No routine access |
| email_outbox | Insert and approved invalidation | Required processing operations |
| email_delivery_attempts | No routine access | Required processing operations |
| synchronization_revisions | Required read/write | No routine access |
| idempotency_records | Required operation persistence | Expired-record cleanup |
| rate_limit_counters | Required security operations | Expired-record cleanup |
| employee_deletion_records | Read and insert | Restricted reconciliation access |
| task_deletion_records | Read and insert | Restricted reconciliation access |
| deletion_reconciliation_records | Required creation and status retrieval | Required reconciliation operations |

Required operations shall not imply unrestricted permission to modify immutable columns.

Column-level privileges, restricted database functions and integrity triggers shall be used where appropriate.

# 27. Default PostgreSQL Security Configuration

The production database shall enforce:

- Restricted database connection permissions.
- Restricted application schema usage.
- Restricted schema creation permissions.
- Explicit runtime privileges.
- Restricted sequence privileges.
- Restricted function execution privileges.
- Controlled default privileges for newly created objects.
- Secure application search paths.
- Restricted extension management.

Unnecessary privileges granted to PUBLIC shall be revoked where applicable.

# 28. PostgreSQL Search Path Security

Database roles shall use explicitly controlled search paths.

Application SQL shall resolve objects only from trusted schemas.

Untrusted users shall not be permitted to create database objects within schemas used by privileged functions.

Custom database functions shall use explicitly secured object resolution.

SECURITY DEFINER functions shall be introduced only where justified and shall receive dedicated security review.

# 29. Business Authorization Architecture

Business authorization shall remain centralized within the NestJS backend.

Every protected operation shall validate:

1. Current authenticated account.
2. Current account status.
3. Current business role.
4. Resource visibility.
5. Resource ownership or participation.
6. Current task lifecycle.
7. Current assignment relationship.
8. Applicable operation-specific permissions.

Database connectivity shall not be interpreted as authorization to expose every database record through an API.

# 30. PostgreSQL Row-Level Security Decision

PostgreSQL Row-Level Security shall not be introduced during the initial implementation.

The selected architecture shall use:

- Centralized backend authorization policies.
- Authorization-aware repositories.
- Explicit resource visibility predicates.
- Database least-privilege runtime roles.
- Database constraints.
- Transactional authorization revalidation.
- Comprehensive authorization tests.

This decision avoids duplicating complex task visibility, historical relationships and lifecycle authorization rules across multiple policy implementations.

RLS may be evaluated later if justified by security requirements or architectural changes.

The absence of RLS means backend authorization defects could expose records accessible to the API database role. Authorization testing shall therefore remain a critical release requirement.

# 31. SQL Injection Prevention

All database operations shall use:

- Prisma query APIs.
- Parameterized SQL.
- Validated query parameters.
- Approved sorting field mappings.
- Approved filtering field mappings.
- Controlled database function execution.

User-provided values shall not be directly concatenated into SQL statements.

Unsafe raw SQL execution shall be prohibited for ordinary application requests.

# 32. Dynamic SQL Restrictions

Dynamic SQL shall be permitted only where technically justified.

Dynamic identifiers shall originate from explicitly approved internal mappings.

For example, a requested sort field shall be mapped to a predefined database column.

The backend shall not accept arbitrary:

- Database table names.
- Database column names.
- SQL expressions.
- SQL operators.
- ORDER BY clauses.
- SQL fragments.

All search and filter values shall remain parameterized.

# 33. Password Security Requirements

The approved password policy shall remain:

| Parameter | Requirement |
|---|---|
| Minimum password length | 15 characters |
| Maximum password length | 128 characters |
| Mandatory uppercase characters | No |
| Mandatory lowercase characters | No |
| Mandatory numeric characters | No |
| Mandatory special characters | No |
| Passphrases | Supported |
| Spaces | Supported |
| Unicode | Supported |
| Password manager compatibility | Required |
| Password pasting | Permitted |
| Common password screening | Required |
| Compromised password screening | Required |
| Forced periodic password change | Not required |

Passwords shall not be silently trimmed, truncated or converted to a different case.

Unicode handling shall be consistent across registration, login, password change and recovery.

# 34. Password Hashing Architecture

Passwords shall be hashed using Argon2id.

Passwords shall never be stored in plaintext.

Passwords shall never be stored using reversible encryption.

The recommended initial Argon2id configuration shall be:

| Parameter | Initial Configuration |
|---|---|
| Algorithm | Argon2id |
| Memory cost | 65,536 KiB |
| Iterations | 3 |
| Parallelism | 1 |
| Salt length | 16 bytes |
| Hash output length | 32 bytes |

The final production parameters shall be benchmarked on the selected backend infrastructure.

Hashing shall be sufficiently expensive to resist offline password guessing while remaining compatible with approved authentication performance and resource limits.

# 35. Password Salt Protection

Each password hash shall use an independently generated cryptographically secure random salt.

The salt shall be included in the encoded Argon2id hash representation.

Identical passwords belonging to different accounts shall not produce identical stored password hashes.

A shared fixed salt shall not be used.

# 36. Password Hash Storage

The password_credentials table shall store the encoded Argon2id hash representation.

The encoded representation shall include the applicable algorithm and hashing parameters.

The table shall not store:

- Plaintext passwords.
- Reversible encrypted passwords.
- Password hints.
- Password confirmation values.
- Previous plaintext passwords.

Password hash information shall never be returned through ordinary employee-facing API responses.

# 37. Password Hash Upgrades

The authentication service shall support controlled password hash upgrades.

When an existing valid password hash uses outdated parameters:

1. Verify the submitted password.
2. Determine whether rehashing is required.
3. Generate the upgraded password hash.
4. Revalidate the current credential state.
5. Replace the hash safely.

A concurrent password change shall not be overwritten by a stale automatic rehash operation.

Automatic rehashing shall not be treated as a user-initiated password change.

# 38. Compromised Password Protection

Newly established passwords shall be checked against an approved common and compromised password screening mechanism.

The recommended architecture shall use:

- A locally available common password blocklist.
- A privacy-preserving compromised password checking service where applicable.

Plaintext passwords shall not be transmitted to an external screening provider.

A failed external screening request shall not silently bypass the approved password policy.

If no sufficiently current local screening mechanism is available, password establishment shall return a controlled temporary failure until screening can be completed.

Existing password verification during login shall not depend on an external password screening service.

# 39. Password Resource Protection

Argon2id hashing shall be protected against excessive concurrent execution.

The backend shall apply:

- Authentication rate limiting.
- Bounded password hashing concurrency.
- Controlled request body sizes.
- Appropriate application resource limits.
- Monitoring of authentication-related CPU and memory usage.

Expensive password hashing shall occur outside long-running database transactions.

Credential state shall be revalidated before committing security-sensitive changes.

# 40. Session Token Architecture

The software shall use server-side database-backed sessions.

Session tokens shall be generated using at least 256 bits of cryptographically secure randomness.

Raw session tokens shall be treated as highly restricted authentication credentials.

The raw token shall be returned only through the approved secure session cookie mechanism.

# 41. Session Token Storage

The sessions table shall store a SHA-256 digest of the session token.

The database shall not store the raw session token.

Because session tokens contain high-entropy random values, a cryptographic digest is appropriate for database lookup and token protection.

A database disclosure shall not directly expose usable raw session tokens.

# 42. Session Cookie Security

Production session cookies shall use:

- HttpOnly.
- Secure.
- SameSite=Lax unless an approved authentication flow requires a justified adjustment.
- Restricted cookie path.
- Host-only scope where possible.
- No unnecessary cross-subdomain sharing.

The frontend shall not store session tokens in:

- localStorage.
- sessionStorage.
- IndexedDB.
- Ordinary application state.
- Client-side logs.

# 43. Session Lifecycle Protection

Session validation shall verify:

- Token digest.
- Session expiration.
- Session revocation state.
- Current live account existence.
- Current account status.
- Current session scope.
- Applicable authentication requirements.

Restricted applicant sessions shall not receive employee access.

Exact session idle and absolute expiration durations shall be finalized during application security design.

# 44. Session Revocation

All applicable sessions shall be revoked following:

- Successful password change.
- Successful password recovery.
- Successful email change.
- Employee deletion.
- Registration approval requiring fresh authentication.
- Security-related administrative revocation where operationally required.

Logout shall revoke the current session.

Role changes shall immediately affect backend authorization regardless of any previously cached frontend role information.

# 45. Session Activity Write Optimization

Session activity updates shall not unnecessarily modify the database on every request.

The recommended initial activity update interval shall be 60 seconds.

Activity updates shall use conditional atomic updates.

This optimization shall not extend expired sessions or bypass approved idle expiration rules.

Session validity shall continue to be checked against authoritative database state.

# 46. Google Identity Protection

Google authentication shall use verified provider issuer and subject information.

The google_identities table shall preserve the approved unique provider identity association.

The software shall not:

- Trust unverified frontend identity claims.
- Automatically merge accounts solely by matching email addresses.
- Store unnecessary Google access tokens.
- Store unnecessary Google refresh tokens.
- Require local passwords for Google-only accounts.

Google identity verification shall occur through the approved OAuth 2.0 and OpenID Connect architecture.

# 47. OTP Security Architecture

The approved OTP configuration shall remain:

| Parameter | Requirement |
|---|---|
| OTP length | 6 digits |
| Validity | 5 minutes |
| Resend cooldown | 60 seconds |
| Maximum failed attempts | 5 per challenge |
| Active challenge limit | One per secure operation scope and purpose |
| Parent email change request validity | 24 hours |
| OTP consumption | Atomic and single-use |

OTP values shall be generated using cryptographically secure random generation.

Ordinary pseudo-random functions shall not be used.

# 48. OTP Digest Protection

OTP values shall be protected using HMAC-SHA-256 with a server-controlled secret.

A plain unsalted SHA-256 hash shall not be used for six-digit OTP protection because the possible OTP values can be enumerated easily.

The protected OTP digest shall bind the value to its applicable:

- Challenge identifier.
- Operation scope.
- Purpose.
- Destination email.
- Account identity where applicable.
- Parent email change request where applicable.

The HMAC secret shall remain outside the database.

# 49. OTP Verification Security

OTP verification shall:

- Validate the current challenge.
- Validate the operation scope.
- Validate the purpose.
- Validate the applicable identity.
- Validate expiration.
- Validate parent request state.
- Validate remaining attempts.
- Compare digests using constant-time comparison.
- Consume the challenge atomically upon successful authorized completion.

Failed verification attempts shall remain durably recorded according to Stage 13.6.

# 50. Pre-Registration OTP Protection

Pre-registration OTP challenges may exist before a permanent account identity is created.

These challenges shall use a secure identity-independent operation scope.

The scope shall not be derived solely from an untrusted email address or arbitrary frontend identifier.

A successful pre-registration verification shall be bound to the intended registration operation and verified email.

The exact short-lived verification proof mechanism shall be finalized during application security and API design.

# 51. OTP Secret Rotation

OTP protection secret rotation shall use version-aware verification.

The implementation may maintain the current and immediately previous authorized secret versions during a controlled transition.

Because OTP challenges have a five-minute lifetime, previous verification secrets shall not remain available longer than necessary.

Emergency secret rotation may invalidate affected active challenges.

# 52. Email Change Security

Email change requests shall preserve the approved 24-hour pending validity.

Manager-initiated email changes shall require:

- Authorized manager.
- Recent manager reauthentication.
- Eligible target employee.
- Pending request creation.
- In-app notification to the affected employee.
- Subsequent OTP request by the affected employee.

The existing verified email shall remain authoritative until successful completion.

The initiating manager shall not be permitted to verify the OTP on behalf of the affected employee.

# 53. Sensitive Email Payload Protection

Email events containing OTP values or other recoverable security-sensitive information shall use the approved protected_payload field.

The field shall use encrypted binary storage.

Ordinary JSON payloads shall not contain raw OTP values.

The protected payload shall be decrypted only by an authorized delivery process when required.

The payload shall be cleared when it is no longer required for authorized delivery.

# 54. Protected Email Payload Format

The encrypted payload format shall contain:

- Format version.
- Encryption key identifier.
- Unique nonce.
- Authentication tag.
- Ciphertext.

AES-256-GCM shall use a fresh unique nonce for each encryption under the same key.

Associated authenticated data shall bind the encrypted payload to its applicable outbox event identity and event type.

Invalid authentication tags shall cause controlled processing failure.

# 55. Email Payload Minimization

Email payloads shall contain only information required for the approved email event.

Email payloads shall not contain:

- Passwords.
- Raw session tokens.
- Private query messages.
- Private query replies.
- Full task descriptions.
- Completion remarks.
- Registration rejection reasons.
- Unnecessary employee profile information.

Registration rejection emails shall communicate the decision without exposing the protected rejection reason.

# 56. Email Destination Protection

Email destinations shall be retained only as required for legitimate email delivery and approved technical retention.

Email destinations shall not be included in unrestricted technical logs.

Destination fingerprints used for deduplication shall use a protected keyed fingerprint mechanism where appropriate.

The software shall not use a publicly predictable email hash as the sole privacy protection mechanism.

# 57. Email Worker Security

The email worker shall:

- Use dedicated database credentials.
- Use restricted database privileges.
- Validate processing ownership.
- Validate fencing tokens.
- Validate lease expiration.
- Validate current event eligibility.
- Validate applicable OTP state.
- Decrypt sensitive payloads only when necessary.
- Avoid logging decrypted information.
- Clear sensitive payloads after terminal processing.
- Preserve required delivery attempt metadata.

The worker shall not receive unrestricted access to password credentials or private communication tables.

# 58. Idempotency Security

Idempotency records shall preserve only the minimum information required for safe operation replay.

The following shall not be stored:

- Plaintext passwords.
- Raw OTP values.
- Raw session tokens.
- Complete authentication requests.
- Complete sensitive API responses.
- Unnecessary private query content.

The safe_result field shall contain only approved replay-safe information.

Replay shall require current authorization.

# 59. Idempotency Fingerprint Protection

Sensitive request fingerprints shall use HMAC-SHA-256 with a protected secret.

Fingerprint generation shall use canonical request representations.

The fingerprint mechanism shall distinguish different requests without exposing their sensitive values.

Low-entropy security inputs shall not be protected solely using publicly computable hashes.

Secret rotation shall account for the approved 24-hour idempotency window.

# 60. Rate-Limit Fingerprint Protection

Rate-limit scope identifiers may include:

- Account identity.
- Email address.
- IP address.
- Secure operation scope.
- Global operation scope.

Sensitive identifiers shall use protected fingerprints where appropriate.

Raw IP addresses and email addresses shall not be unnecessarily retained in rate-limit counter records.

The fingerprint mechanism shall support consistent rate-limit enforcement across application replicas.

# 61. Rate-Limit Architecture

Rate-limit counters shall remain PostgreSQL-backed during the initial implementation.

Atomic database operations shall prevent lost counter increments.

Rate limiting shall protect:

- Login.
- Registration.
- OTP issuance.
- OTP resend.
- OTP verification.
- Password recovery.
- Email change verification.
- Sensitive authentication operations.
- Excessive API requests.

Exact operation-specific thresholds shall be finalized during application security design.

# 62. Employee Personal Information Protection

Employee personal information shall be limited to the approved business requirements.

The software shall not collect additional personal information merely because the database can support it.

Employee information shall remain accessible only according to the approved role and visibility rules.

Permanent account identities shall not become general employee profile archives.

# 63. Permanent Identity Protection

The account_identities table shall preserve the minimal permanent identity required for historical integrity.

The permanent identity shall contain only the approved:

- Internal UUID.
- Creation timestamp.
- Deletion timestamp where applicable.

Permanent identities shall not contain:

- Passwords.
- Session information.
- Google credentials.
- Current email addresses.
- Current profile information.
- Additional personal information.

Historical business records may preserve explicitly approved snapshots.

# 64. Registration Information Protection

Registration request records shall preserve approved historical application information.

Access shall remain limited to:

- Authorized Admin and Head reviewers.
- The applicant's permitted current registration information.

Rejected applicants shall not receive access to employee modules.

Historical rejection reasons shall remain protected.

Registration request snapshots shall not be modified following a completed decision.

# 65. Task Information Protection

Task information shall remain accessible according to the approved visibility rules.

Database queries shall not return unauthorized task records and rely solely on frontend filtering.

Task retrieval, search, counts, workload aggregation and dashboard queries shall apply authorization-aware predicates.

Hidden Completed tasks shall remain excluded from every ordinary employee-facing retrieval operation.

# 66. Private Query Information Protection

Private query information shall remain restricted to the approved original assignment relationship participants.

The software shall not grant private query access merely because an employee:

- Has the Admin role.
- Has the Head role.
- Can monitor the task.
- Is the new current assigner.
- Is the replacement assigned employee.
- Has access to task completion verification.

Private query authorization shall be enforced for:

- Query retrieval.
- Reply retrieval.
- Search.
- Counts.
- Dashboard summaries.
- Notification destinations.
- Direct API requests.
- Historical relationship retrieval.

Unauthorized users shall not receive private query existence or activity metadata.

# 67. Completion Information Protection

Completion remarks and rejection instructions shall be accessible only through the approved business visibility and verification rules.

The software shall not include protected completion content in:

- General notification previews.
- Ordinary technical logs.
- Email payloads.
- Unauthorized dashboard information.
- Error responses.

Completion information shall remain subject to task visibility and hidden Completed task restrictions.

# 68. Notification Information Protection

Notifications shall remain recipient-specific.

Admin and Head shall not receive unrestricted access to other employees' notifications.

Notification content shall use approved safe summaries.

Notification destinations shall be revalidated against current authorization.

Previously authorized notification information shall not become a mechanism for accessing deleted or currently inaccessible records.

# 69. Notification Metadata Protection

Notification retrieval shall prevent unauthorized disclosure of:

- Protected task identifiers.
- Private query identifiers.
- Private query existence.
- Protected completion content.
- Inaccessible employee information.
- Unauthorized affected task counts.
- Deleted resource details.

When access changes, the software shall return the approved safe informational representation.

Notification search shall apply the same confidentiality requirements as notification retrieval.

# 70. Immutable Record Protection

The approved immutable records and immutable fields shall be protected using:

- Database triggers.
- Database privileges.
- Backend policies.
- Transactional validation.

Protected information shall include applicable:

- Original task creator.
- Readable Task ID.
- Readable Request ID.
- Historical registration snapshots.
- Historical assignment participants.
- Reassignment history.
- Private query replies.
- Notification event receipts.
- Employee deletion accountability.
- Task deletion accountability.

Authorized lifecycle updates shall remain permitted where explicitly approved.

Immutability protection shall not prevent approved parent-record cascade deletion or controlled recovery procedures.

# 71. Data Retention Principles

Data retention shall follow these principles:

1. Retain only information required for approved business operations.
2. Preserve required historical business integrity.
3. Remove expired technical records.
4. Remove sensitive payloads as soon as they are no longer required.
5. Preserve approved deletion accountability.
6. Prevent deleted account resurrection.
7. Prevent deleted task resurrection.
8. Protect retained backups.
9. Avoid indefinite retention of unnecessary authentication information.
10. Support authorized recovery without restoring invalid access.

# 72. Retention Categories

| Category | Retention Principle |
|---|---|
| Active business information | Retained while required |
| Historical business information | Retained according to approved historical rules |
| Authentication information | Retained only while operationally required |
| OTP information | Short-term technical retention |
| Idempotency information | 24-hour operational retention |
| Email delivery information | Limited technical retention |
| Notification information | Retained until approved deletion |
| Deletion accountability | Preserved for accountability and recovery |
| Backup information | 30-day retention |
| Technical logs | Limited operational retention |

# 73. Complete Database Retention Matrix

| Table | Selected Retention Policy |
|---|---|
| account_identities | Retained while required by historical references or deletion reconciliation |
| accounts | Until approved permanent employee deletion; restricted applicant retention subject to approved policy |
| password_credentials | Until replacement or account deletion |
| google_identities | Until account deletion or an explicitly approved identity lifecycle operation |
| sessions | Active lifetime; expired or revoked records removed within 7 days |
| otp_challenges | Terminal or expired records retained for up to 7 days |
| email_change_requests | Pending for 24 hours; terminal records retained for up to 30 days |
| registration_requests | Retained as approved registration history |
| tasks | Retained until authorized permanent task deletion |
| assignment_relationships | Retained with parent task |
| task_reassignment_history | Retained with parent task |
| completion_submissions | Retained with parent task |
| task_queries | Retained with parent task |
| query_replies | Retained with parent query and task |
| notifications | Until personal deletion, clear-all or account deletion |
| notification_effect_tasks | Until parent notification or associated task deletion |
| notification_event_receipts | Minimum 30 days and longer while replay or deduplication remains necessary |
| email_outbox | Terminal metadata retained for up to 30 days, subject to unresolved processing requirements |
| email_delivery_attempts | Retained with parent outbox event, normally up to 30 days after terminal processing |
| synchronization_revisions | Until live account deletion |
| idempotency_records | 24-hour validity; expired records removed by scheduled cleanup |
| rate_limit_counters | Up to 7 days after applicable window and blocking period end |
| employee_deletion_records | Indefinite pending client-approved retention policy |
| task_deletion_records | Indefinite pending client-approved retention policy |
| deletion_reconciliation_records | Retained while required for recovery and accountability |

Business history shall not be automatically removed through technical cleanup.

Retention periods involving personal information shall remain subject to applicable legal, contractual and client-approved requirements.

# 74. Active Employee Information Retention

Active employee accounts shall remain available while the employee is authorized to use the software.

The software shall not automatically delete active accounts because of:

- Inactivity.
- Lack of assigned tasks.
- Lack of recent login.
- Lack of generated tasks.
- Lack of completed tasks.

No new automatic employee deactivation or suspension functionality shall be introduced.

# 75. Restricted Applicant Retention

Pending and rejected applicant information shall remain available according to the approved registration and reapplication workflow.

Rejected applicants shall retain the ability to reapply.

Automatic deletion of rejected applicant accounts shall not be introduced without an explicitly approved retention policy.

The client shall determine any future maximum retention period for abandoned or inactive applications.

# 76. Historical Business Retention

The following historical information shall remain preserved while its approved parent business record exists:

- Assignment relationships.
- Reassignment history.
- Completion submissions.
- Private queries.
- Private query replies.
- Registration request history.

Historical information shall not be automatically removed merely because it is old.

# 77. Completed Task Retention

Completed tasks shall remain retained internally.

The software shall not automatically delete Completed tasks.

Completed tasks associated with permanently deleted completed employees shall remain hidden from all employee-facing roles.

Technical retention shall not create a new historical Completed task access interface.

# 78. Notification Retention

Personal notifications shall remain available until:

- Individual notification deletion.
- Clear-all operation.
- Applicable employee account deletion.

No automatic notification expiration shall be introduced initially.

Independent notification event receipts shall remain available for the required deduplication period.

# 79. Notification Event Receipt Retention

Notification event receipts shall be retained for a minimum of 30 days.

A receipt shall not be deleted while its originating event can still be replayed or regenerated through an unresolved recovery process.

Receipt cleanup shall account for:

- Idempotency validity.
- Outbox processing state.
- Deletion reconciliation state.
- Recovery replay requirements.
- Independently durable event information where applicable.

Receipt retention shall not cause personally deleted notifications to reappear.

# 80. OTP Retention

Expired, consumed, superseded, invalidated and attempts-exhausted OTP challenges shall be eligible for cleanup.

The recommended maximum technical retention shall be seven days after expiration or terminal processing, subject to applicable unresolved dependencies.

Raw OTP values shall not remain available through ordinary database records.

Associated encrypted delivery payloads shall be removed earlier when no longer needed.

# 81. Session Retention

Expired or revoked sessions shall become unusable immediately according to the authoritative session validation rules.

Their physical database records shall be eligible for removal within seven days.

Session cleanup shall not delete active valid sessions.

Employee deletion shall remove applicable live session records through the approved deletion transaction.

# 82. Email Change Request Retention

Pending email change requests shall remain valid for 24 hours.

Completed, superseded, invalidated and expired requests shall be eligible for cleanup after 30 days.

Cleanup shall account for:

- Associated OTP challenges.
- Pending delivery events.
- Notification destinations.
- Required security reconciliation.
- Foreign key relationships.

Old and proposed email addresses shall not remain indefinitely in unnecessary technical records.

# 83. Idempotency Record Retention

Idempotency records shall remain valid for 24 hours.

Expired records shall be removed through scheduled cleanup.

Cleanup shall not occur before the approved validity period ends.

An expired operation key shall not be treated as proof that an earlier uncertain mutation did not commit.

# 84. Rate-Limit Record Retention

Rate-limit records shall be eligible for removal seven days after the applicable window and blocking period have ended.

Records with an active blocking period shall not be removed.

Cleanup shall not reset an active security restriction.

# 85. Email Outbox Retention

Pending, processing and retry-scheduled email events shall remain available while eligible for processing.

Terminal outbox metadata shall normally be retained for 30 days.

Terminal states shall include the approved:

- ACCEPTED.
- FAILED.
- CANCELLED.

Unresolved delivery or recovery dependencies shall be considered before cleanup.

Provider acceptance shall not be represented as confirmed inbox delivery.

# 86. Sensitive Email Payload Retention

Sensitive encrypted payloads shall be removed as soon as they are no longer required.

Payload clearing shall occur following:

- Successful provider acceptance.
- Permanent failure.
- Cancellation.
- OTP expiration.
- OTP supersession.
- OTP consumption.
- Applicable email change request invalidation.
- Maximum attempt exhaustion.

Technical metadata may remain after the sensitive payload is removed.

Backup copies containing previously retained encrypted payloads shall remain protected until backup expiration.

# 87. Email Delivery Attempt Retention

Email delivery attempt records shall remain associated with their parent outbox event.

Attempt metadata shall normally be retained for 30 days following terminal event processing.

Attempt records shall not contain:

- Raw email payloads.
- Raw OTP values.
- Complete provider response bodies containing personal information.
- Authentication credentials.

OUTCOME_UNKNOWN records shall not be removed while required reconciliation remains unresolved.

# 88. Deletion Accountability Retention

Minimal employee and task deletion accountability records shall remain preserved.

The initial policy shall retain these records indefinitely, pending client approval of a formal retention period.

Deletion accountability shall not become a general-purpose audit history.

Only previously approved accountability information shall be retained.

# 89. Technical Cleanup Architecture

Technical cleanup shall be performed through a controlled background worker.

No additional database table shall be introduced for cleanup scheduling.

The worker shall use approved database queries, indexes and transactional deletion rules.

Cleanup shall not perform unauthorized business deletion.

# 90. Cleanup Schedule

| Cleanup Operation | Recommended Frequency |
|---|---|
| Expired idempotency records | Every hour |
| Expired OTP lifecycle processing | Every minute |
| Expired or invalid sensitive email payloads | Every minute |
| Expired email change lifecycle processing | Every 5 minutes |
| Expired and revoked sessions | Daily |
| Terminal OTP record cleanup | Daily |
| Terminal email change request cleanup | Daily |
| Expired rate-limit records | Daily |
| Terminal email outbox records | Daily |
| Eligible email delivery attempts | Daily |
| Eligible notification event receipts | Daily |
| Reconciliation dependency review | Daily |

Lifecycle processing and physical record deletion shall remain separate operations where necessary.

# 91. Cleanup Batch Configuration

| Parameter | Initial Configuration |
|---|---|
| Maximum records per batch | 500 |
| Cleanup transaction timeout | 5 seconds |
| Lock waiting timeout | 2 seconds |
| Concurrent cleanup execution | One active execution per cleanup operation |
| Retry behavior | Controlled transient retry |
| Business table deletion | Prohibited except approved workflows |

Cleanup batch sizes shall be adjusted based on database performance testing.

Large cleanup operations shall be divided into short transactions.

# 92. Concurrent Cleanup Protection

Multiple worker replicas shall not perform conflicting cleanup operations.

The recommended architecture shall use transaction-scoped PostgreSQL advisory locks for cleanup coordination.

Each cleanup operation shall have a stable internal lock identifier.

A worker that cannot acquire the required cleanup lock shall skip that execution.

Advisory locks shall not replace ordinary row-level locking or lifecycle validation.

# 93. Cleanup Eligibility Validation

Before deleting a technical record, the cleanup worker shall validate:

- Applicable retention deadline.
- Current lifecycle state.
- Active processing ownership.
- Applicable blocking period.
- Foreign key dependencies.
- Recovery dependencies.
- Required deduplication state.
- Applicable security requirements.

Cleanup shall not remove a record solely because its creation timestamp is old.

# 94. Database Maintenance

PostgreSQL maintenance shall support:

- Autovacuum.
- Automatic statistics collection.
- Dead tuple cleanup.
- Transaction ID wraparound prevention.
- Index health monitoring.
- Table growth monitoring.
- Query performance monitoring.

Autovacuum shall remain enabled.

Cleanup processes shall be designed to avoid excessive table bloat and prolonged database locking.

VACUUM shall not be interpreted as guaranteed physical secure erasure of every previous data copy.

# 95. Permanent Employee Deletion Security

Permanent employee deletion shall follow the approved atomic business workflow.

The deletion transaction shall remove applicable live:

- Account information.
- Password credentials.
- Google identity association.
- Sessions.
- Personal notifications.
- Synchronization revisions.

Applicable security operations shall be invalidated.

Historical business relationships and approved minimal permanent identities shall remain preserved.

# 96. Employee Deletion Security Dependencies

Employee deletion shall additionally ensure:

- No new session can be established for the deleted account.
- Existing sessions become unusable.
- Pending OTP operations cannot reactivate the account.
- Pending email changes cannot modify the deleted account.
- Unsent obsolete security emails are cancelled where required.
- Unnecessary sensitive payloads are removed.
- Historical private communication cannot be inherited.
- Deleted employees do not appear in active assignment lists.
- Hidden Completed tasks remain inaccessible.

# 97. Permanent Task Deletion Security

Authorized permanent task deletion shall remove:

- Task record.
- Assignment relationships.
- Reassignment history.
- Completion submissions.
- Private queries.
- Private query replies.
- Applicable notification task associations.

The approved minimal task deletion accountability record shall remain preserved.

Deleted task descriptions, completion remarks and private query content shall not be copied into deletion accountability records.

# 98. Hard Deletion Architecture

The software shall use actual database record deletion for approved permanent deletion operations.

A general-purpose soft-delete architecture shall not be introduced.

Permanent account identities and approved deletion accountability records are historical integrity mechanisms, not restorable employee accounts.

No employee-facing recycle bin or restore functionality shall be introduced.

# 99. Historical Personal Information

Permanent deletion of an employee account shall not automatically erase every approved historical reference.

The following may remain where explicitly required:

- Permanent identity UUID.
- Historical registration snapshots.
- Approved employee deletion name and role snapshot.
- Historical assignment participant identity.
- Historical completion participant identity.
- Historical reviewer identity.
- Historical deletion actor identity.

These records shall remain subject to their approved access restrictions and applicable retention requirements.

# 100. Physical Erasure Limitations

Hard deletion from the live PostgreSQL database shall not be interpreted as immediate physical removal from:

- Existing backups.
- Existing database snapshots.
- Write-ahead logs.
- Replicated storage.
- Dead database tuples.
- Provider-managed recovery storage.

The software shall distinguish live application deletion from physical storage expiration.

Backup retention, storage encryption and recovery reconciliation shall protect deleted information during the remaining retention period.

# 101. Independent Durable Deletion Reconciliation

Deletion reconciliation information shall be preserved independently of the primary PostgreSQL failure domain.

The selected architecture shall use:

- Independently durable object storage or equivalent durable storage.
- Stable deletion event identifiers.
- Encrypted reconciliation records.
- Restricted write and read permissions.
- Idempotent external persistence.
- Controlled retention.
- Recovery verification.

The independently durable storage shall not be exposed to employee-facing application access.

# 102. Independent Reconciliation Record Content

Independent reconciliation records shall contain only the minimum information required to prevent restoration of deleted resources.

Applicable information shall include:

- Stable business event identifier.
- Deletion type.
- Deleted permanent employee identity or task UUID.
- Readable Task ID where applicable.
- Deletion timestamp.
- Record format version.
- Integrity verification information.

Recovery may require a minimal authorized representation of task transfer and unassignment decisions.

The external record shall not contain unnecessary:

- Password information.
- Employee email addresses.
- Task descriptions.
- Private query messages.
- Completion remarks.
- Notification content.

The final recovery manifest format shall be defined during infrastructure and recovery design.

# 103. Deletion Persistence Protocol

The selected protocol shall use a local transactional reconciliation record followed by independently durable persistence.

The workflow shall:

1. Execute the approved local deletion transaction.
2. Persist the local deletion reconciliation record.
3. Commit the local database transaction.
4. Process the reconciliation event.
5. Persist the independent deletion record using its stable event identifier.
6. Verify external persistence.
7. Update local reconciliation status.
8. Acknowledge fully durable deletion only after the required independent persistence succeeds.

External persistence shall occur outside the local database transaction.

# 104. Deletion Reconciliation Failure

If independent persistence fails after local deletion commits:

- The local deletion shall remain committed.
- The deleted account or task shall not be recreated.
- The reconciliation record shall remain eligible for retry.
- The software shall not falsely report full recovery durability.
- Technical monitoring shall identify the unresolved event.
- Repeated processing shall use the same stable deletion event identity.

A crash occurring after external persistence but before local acknowledgment shall be resolved through idempotent external verification.

# 105. Independent Reconciliation Limitation

The local-first reconciliation protocol contains a period between local database commit and independent external persistence.

If the primary database is irrecoverably lost during this period, an unacknowledged deletion event may not be available in independent storage.

The infrastructure and recovery architecture shall address this residual risk.

The system shall not claim that the local-first protocol provides atomic cross-system deletion durability.

A stronger write-ahead intent or equivalent recovery-safe protocol shall be evaluated if the client requires protection for every locally committed deletion, including unacknowledged operations.

# 106. Readable Identifier Recovery Protection

Readable Task IDs and Request IDs shall not be reused following database restoration.

The recovery architecture shall preserve independently durable sequence high-water information.

The recommended mechanism shall reserve sequence ranges durably before making their values available for allocation.

Unused reserved identifiers may produce gaps.

The system shall never reduce a restored sequence below the applicable independently durable high-water boundary.

The exact range allocation size, synchronization mechanism and multi-replica protocol shall be finalized during migration and infrastructure design.

# 107. Database Backup Architecture

The approved backup architecture shall include:

- Automated daily backups.
- Continuous recovery log preservation.
- Point-in-time recovery.
- Thirty-day backup retention.
- Encrypted backup storage.
- Restricted backup access.
- Independent recovery information.
- Monthly restoration testing.

Backups shall support the approved:

- Recovery Point Objective of one hour.
- Recovery Time Objective of four hours.

Actual recovery capability shall be verified against the selected infrastructure.

# 108. Backup Encryption

All production database backups shall be encrypted.

Encryption shall protect:

- Automated backups.
- Manual approved snapshots.
- Recovery logs.
- Exported recovery information.
- Independent reconciliation records.

Backup encryption keys shall remain separately protected.

Backup storage access shall not automatically grant encryption key access.

# 109. Backup Access Control

Backup access shall be limited to authorized technical personnel and approved infrastructure services.

Ordinary API and worker processes shall not receive unrestricted backup access.

Employee-facing Admin and Head roles shall not receive database backup access.

Backup downloads and restoration operations shall require controlled technical authorization.

# 110. Backup Retention Enforcement

Production backups shall remain retained for 30 days according to the approved NFR.

Expired backups shall be removed through the selected infrastructure's controlled retention mechanism.

Manual snapshots shall not bypass the retention policy indefinitely.

Any exceptional longer retention shall require explicit operational and client authorization.

# 111. Secure Database Restoration

Database restoration shall occur within an isolated recovery environment before production access is restored.

The recovery workflow shall:

1. Restore the selected recovery point.
2. Prevent ordinary employee access.
3. Validate database integrity.
4. Retrieve independently durable deletion reconciliation records.
5. Reconcile deleted employees.
6. Reconcile deleted tasks.
7. Reconcile task transfer and unassignment effects.
8. Reconcile readable identifier high-water information.
9. Invalidate restored sessions.
10. Invalidate restored active OTP challenges.
11. Review pending email change requests.
12. Reconcile restored email outbox events.
13. Revalidate current authorization.
14. Validate critical business invariants.
15. Complete security and recovery verification.
16. Restore production access only after approval.

# 112. Restored Session Protection

All restored sessions shall be invalidated before production access resumes.

Employees shall authenticate again.

A restored session record shall not automatically become valid because it existed at the selected recovery point.

# 113. Restored OTP Protection

Restored OTP challenges shall not become usable automatically.

Active restored challenges shall be invalidated.

Associated pending OTP delivery events shall be cancelled or reconciled.

Affected users shall request new authorized verification challenges.

# 114. Restored Credential Protection

Database restoration may restore an older password hash or account security state.

The recovery process shall identify security-sensitive account changes occurring after the selected recovery point where independently available information permits.

Affected accounts shall undergo controlled security reconciliation or fresh credential establishment where required.

Session invalidation alone shall not be considered sufficient to prevent an older restored password from becoming valid.

The exact independently durable credential-change recovery mechanism shall be finalized during application security and infrastructure design.

# 115. Restored Email Outbox Protection

Restored email events shall not be blindly dispatched.

The recovery process shall validate:

- Current event eligibility.
- Current OTP state.
- Current email change request state.
- Known provider acceptance.
- Applicable event deduplication.
- Existing independent recovery information.
- Current recipient eligibility.

Previously accepted emails shall not intentionally be resent merely because an older database recovery point contains a pending event.

Where provider outcomes cannot be established, controlled reconciliation shall be required.

# 116. Restored Authorization Protection

The recovery process shall verify:

- Deleted accounts remain deleted.
- Deleted tasks remain deleted.
- Current role assignments are valid.
- Protected system accounts remain protected.
- Historical relationships remain historical.
- Hidden Completed tasks remain hidden.
- Private query permissions remain restricted.
- Invalid restored sessions remain unusable.

Recovery shall not create unauthorized access to information that was inaccessible before the failure.

# 117. Database Secret Management

The following production secrets shall use managed secret storage:

- Database connection credentials.
- Application encryption credentials.
- OTP HMAC secrets.
- Idempotency fingerprint secrets.
- Rate-limit fingerprint secrets.
- Google OAuth client secrets.
- Email provider API keys.
- Infrastructure access credentials.

Secrets shall be injected into authorized runtime processes through controlled mechanisms.

# 118. Environment Variable Security

Server-side environment variables shall remain restricted to server processes.

Sensitive values shall not use frontend-public environment variable prefixes.

The following shall never be exposed to frontend bundles:

- Database connection strings.
- Database passwords.
- OTP protection secrets.
- Encryption keys.
- Google OAuth client secrets.
- Email provider API keys.
- Infrastructure credentials.

# 119. Source Control Security

Source repositories shall not contain production secrets.

The repository shall include:

- Appropriate .gitignore rules.
- Environment configuration examples without real credentials.
- Secret scanning.
- Controlled repository access.
- Protected deployment configuration.

Accidentally committed secrets shall be treated as compromised and rotated.

Deleting a secret from the latest Git commit alone shall not be considered sufficient remediation.

# 120. Database Logging Security

Database and application logs shall not expose:

- Plaintext passwords.
- Password hashes.
- OTP values.
- OTP digests.
- Raw session tokens.
- Session token digests.
- Private query messages.
- Private query replies.
- Protected completion remarks.
- Protected rejection instructions.
- Sensitive email payloads.
- Database connection strings.
- Encryption keys.

Production query logging shall avoid unnecessary bound parameter exposure.

# 121. Technical Log Retention

| Log Category | Initial Retention |
|---|---|
| Application operational logs | 30 days |
| Database operational logs | 30 days |
| Worker operational logs | 30 days |
| Security-related technical logs | 90 days |
| Infrastructure access logs | 90 days |
| Performance metrics | 30 days at detailed resolution |

Longer retention shall require operational justification and applicable client approval.

Technical logs shall remain outside ordinary employee-facing software functionality.

# 122. Security Monitoring

The security monitoring architecture shall observe:

- Repeated failed authentication.
- Excessive OTP requests.
- Excessive OTP verification failures.
- Database connection failures.
- Unexpected database privilege errors.
- Unexpected integrity violations.
- Suspicious runtime access patterns.
- Database credential failures.
- Unusual connection growth.
- Unexpected database schema changes.
- Encryption and decryption failures.
- Backup failures.
- Reconciliation failures.
- Technical cleanup failures.

Monitoring shall not expose protected business content.

# 123. Security Alerting

Technical alerts shall be generated for significant security and database operational failures.

Applicable alert categories shall include:

- Suspected credential compromise.
- Repeated unexpected authorization failures.
- Unexpected schema modification.
- Backup failure.
- Recovery failure.
- Encryption key access failure.
- Independent deletion reconciliation backlog.
- Persistent sensitive payload cleanup failure.
- Unexpected database accessibility changes.

Technical alerts shall be delivered to authorized operational personnel.

They shall not introduce a new employee-facing notification category.

# 124. Security Incident Response

When a database-related security incident is suspected, authorized technical personnel shall:

1. Identify the affected components.
2. Restrict compromised access.
3. Preserve appropriate technical evidence.
4. Rotate affected credentials.
5. Revoke affected sessions.
6. Invalidate affected OTP challenges.
7. Review affected encryption keys.
8. Review database integrity.
9. Review unauthorized access exposure.
10. Restore authorized operation safely.
11. Complete applicable client and legal reporting requirements.

The incident response process shall not rely on ordinary employee management functionality.

# 125. Database Security Updates

The production database shall use PostgreSQL 18.x with a supported minor release.

Security updates shall be evaluated and applied through controlled deployment procedures.

The software shall monitor relevant security updates affecting:

- PostgreSQL.
- Prisma.
- Node.js.
- NestJS.
- Authentication libraries.
- Cryptographic libraries.
- Database drivers.
- Infrastructure components.

Critical security updates shall receive prioritized assessment.

# 126. Security Dependency Management

The project shall use automated dependency vulnerability scanning.

Recommended mechanisms shall include:

- Dependabot or equivalent.
- Package dependency security scanning.
- Container image scanning.
- Secret scanning.
- Static application security analysis.
- Dynamic application security testing.

No unresolved critical security vulnerability shall remain at production release.

High-severity vulnerabilities shall require remediation or explicit documented risk assessment before release.

# 127. Database Security Anti-Patterns

The following shall be prohibited:

1. Publicly accessible production PostgreSQL.
2. Application execution using database superuser credentials.
3. Shared production and development credentials.
4. Plaintext password storage.
5. Reversible password encryption.
6. Unprotected OTP storage.
7. Raw session token storage.
8. Sensitive information in application logs.
9. Sensitive information in frontend environment variables.
10. Direct frontend database connections.
11. Unparameterized user-controlled SQL.
12. Unrestricted worker database privileges.
13. Unrestricted backup access.
14. Production data copying into ordinary test environments.
15. Blind restoration of active sessions.
16. Blind restoration of active OTP challenges.
17. Blind replay of restored email events.
18. Automatic restoration of deleted employee accounts.
19. Automatic restoration of deleted tasks.
20. Unauthorized retention of sensitive email payloads.
21. Automatic deletion of required business history.
22. Cleanup of active security restrictions.
23. Hardcoded encryption keys.
24. Unverified production TLS connections.
25. Frontend-only business authorization.
26. Treating database storage encryption as complete application security.
27. Treating live hard deletion as immediate erasure of every backup copy.

# 128. Database Security Acceptance Testing

The following acceptance testing scope shall be established for Stage 13.10.

The scenarios are planned requirements and have not been executed.

# 129. Group A — Network and Infrastructure Security

| Test ID | Test Scenario |
|---|---|
| SEC-DB-001 | Verify production database is not publicly accessible |
| SEC-DB-002 | Verify unauthorized network connections are rejected |
| SEC-DB-003 | Verify authorized backend connectivity |
| SEC-DB-004 | Verify authorized worker connectivity |
| SEC-DB-005 | Verify TLS connection encryption |
| SEC-DB-006 | Verify invalid database certificate rejection |
| SEC-DB-007 | Verify database hostname verification |
| SEC-DB-008 | Verify production storage encryption |
| SEC-DB-009 | Verify environment network isolation |
| SEC-DB-010 | Verify frontend cannot directly access PostgreSQL |

# 130. Group B — Database Privileges

| Test ID | Test Scenario |
|---|---|
| SEC-DB-011 | Verify schema owner has no ordinary login |
| SEC-DB-012 | Verify migration role permissions |
| SEC-DB-013 | Verify API runtime role cannot modify schema |
| SEC-DB-014 | Verify API runtime role has no superuser privileges |
| SEC-DB-015 | Verify worker runtime restrictions |
| SEC-DB-016 | Verify worker cannot access password credentials |
| SEC-DB-017 | Verify worker cannot access private query content |
| SEC-DB-018 | Verify monitoring role restrictions |
| SEC-DB-019 | Verify backup role restrictions |
| SEC-DB-020 | Verify restricted PUBLIC privileges |
| SEC-DB-021 | Verify default privilege configuration |
| SEC-DB-022 | Verify sequence access restrictions |
| SEC-DB-023 | Verify controlled database function privileges |
| SEC-DB-024 | Verify secure search path configuration |
| SEC-DB-025 | Verify employee Admin role does not grant database administration |

# 131. Group C — SQL Injection Protection

| Test ID | Test Scenario |
|---|---|
| SEC-DB-026 | Verify parameterized search |
| SEC-DB-027 | Verify parameterized filters |
| SEC-DB-028 | Verify sorting field allowlist |
| SEC-DB-029 | Verify malicious SQL input is treated as data |
| SEC-DB-030 | Verify raw SQL restrictions |
| SEC-DB-031 | Verify dynamic identifier validation |
| SEC-DB-032 | Verify database errors do not expose SQL |
| SEC-DB-033 | Verify malicious input cannot bypass authorization |

# 132. Group D — Password Security

| Test ID | Test Scenario |
|---|---|
| SEC-DB-034 | Verify Argon2id password hashing |
| SEC-DB-035 | Verify minimum password length |
| SEC-DB-036 | Verify maximum password length |
| SEC-DB-037 | Verify passphrase support |
| SEC-DB-038 | Verify password spaces remain preserved |
| SEC-DB-039 | Verify consistent Unicode handling |
| SEC-DB-040 | Verify unique password salts |
| SEC-DB-041 | Verify identical passwords produce different stored hashes |
| SEC-DB-042 | Verify plaintext passwords are never stored |
| SEC-DB-043 | Verify password hash API exclusion |
| SEC-DB-044 | Verify common password rejection |
| SEC-DB-045 | Verify compromised password screening |
| SEC-DB-046 | Verify screening failure handling |
| SEC-DB-047 | Verify controlled hash upgrades |
| SEC-DB-048 | Verify concurrent password changes cannot be overwritten by rehashing |

# 133. Group E — Session Security

| Test ID | Test Scenario |
|---|---|
| SEC-DB-049 | Verify cryptographically secure session token generation |
| SEC-DB-050 | Verify digest-only session token storage |
| SEC-DB-051 | Verify secure cookie configuration |
| SEC-DB-052 | Verify expired session rejection |
| SEC-DB-053 | Verify revoked session rejection |
| SEC-DB-054 | Verify deleted employee session rejection |
| SEC-DB-055 | Verify password change revokes applicable sessions |
| SEC-DB-056 | Verify password recovery revokes applicable sessions |
| SEC-DB-057 | Verify email change revokes applicable sessions |
| SEC-DB-058 | Verify restricted applicant session scope |
| SEC-DB-059 | Verify restored session invalidation |
| SEC-DB-060 | Verify expired session cleanup |

# 134. Group F — OTP Security

| Test ID | Test Scenario |
|---|---|
| SEC-DB-061 | Verify secure OTP generation |
| SEC-DB-062 | Verify HMAC-based OTP storage |
| SEC-DB-063 | Verify raw OTP exclusion from ordinary records |
| SEC-DB-064 | Verify OTP purpose binding |
| SEC-DB-065 | Verify OTP operation scope binding |
| SEC-DB-066 | Verify OTP destination binding |
| SEC-DB-067 | Verify OTP expiration |
| SEC-DB-068 | Verify OTP resend cooldown |
| SEC-DB-069 | Verify superseded OTP rejection |
| SEC-DB-070 | Verify consumed OTP rejection |
| SEC-DB-071 | Verify failed verification attempt enforcement |
| SEC-DB-072 | Verify atomic OTP consumption |
| SEC-DB-073 | Verify pre-registration scope isolation |
| SEC-DB-074 | Verify OTP secret rotation |
| SEC-DB-075 | Verify restored OTP invalidation |

# 135. Group G — Encryption and Secret Protection

| Test ID | Test Scenario |
|---|---|
| SEC-DB-076 | Verify AES-256-GCM protected payload encryption |
| SEC-DB-077 | Verify unique encryption nonces |
| SEC-DB-078 | Verify authentication tag validation |
| SEC-DB-079 | Verify encrypted payload event binding |
| SEC-DB-080 | Verify unauthorized decryption rejection |
| SEC-DB-081 | Verify encryption key rotation |
| SEC-DB-082 | Verify secrets are absent from database records |
| SEC-DB-083 | Verify secrets are absent from frontend bundles |
| SEC-DB-084 | Verify production and development secret isolation |
| SEC-DB-085 | Verify source repository secret scanning |
| SEC-DB-086 | Verify protected payload cleanup |
| SEC-DB-087 | Verify protected fingerprint generation |

# 136. Group H — Business Information Confidentiality

| Test ID | Test Scenario |
|---|---|
| SEC-DB-088 | Verify authorized employee information retrieval |
| SEC-DB-089 | Verify unauthorized employee information rejection |
| SEC-DB-090 | Verify authorized task visibility |
| SEC-DB-091 | Verify hidden Completed task exclusion |
| SEC-DB-092 | Verify private query participant authorization |
| SEC-DB-093 | Verify Admin cannot bypass private query restrictions |
| SEC-DB-094 | Verify new assigner cannot inherit private queries |
| SEC-DB-095 | Verify replacement employee cannot inherit private queries |
| SEC-DB-096 | Verify private query metadata confidentiality |
| SEC-DB-097 | Verify completion content protection |
| SEC-DB-098 | Verify registration rejection reason protection |
| SEC-DB-099 | Verify notification ownership |
| SEC-DB-100 | Verify inaccessible notification destination protection |
| SEC-DB-101 | Verify authorized dashboard aggregation |
| SEC-DB-102 | Verify authorized search and count results |

# 137. Group I — Data Retention and Cleanup

| Test ID | Test Scenario |
|---|---|
| SEC-DB-103 | Verify idempotency records remain valid for 24 hours |
| SEC-DB-104 | Verify expired idempotency cleanup |
| SEC-DB-105 | Verify expired OTP cleanup |
| SEC-DB-106 | Verify active OTP records are not incorrectly removed |
| SEC-DB-107 | Verify expired email change request processing |
| SEC-DB-108 | Verify terminal email change request cleanup |
| SEC-DB-109 | Verify terminal outbox cleanup |
| SEC-DB-110 | Verify unresolved email delivery records remain preserved |
| SEC-DB-111 | Verify rate-limit record cleanup |
| SEC-DB-112 | Verify active blocking periods remain enforced |
| SEC-DB-113 | Verify notification retention |
| SEC-DB-114 | Verify notification receipt deduplication retention |
| SEC-DB-115 | Verify historical business records are preserved |
| SEC-DB-116 | Verify cleanup batch limits |
| SEC-DB-117 | Verify concurrent cleanup worker coordination |

# 138. Group J — Permanent Deletion Security

| Test ID | Test Scenario |
|---|---|
| SEC-DB-118 | Verify permanent employee account deletion |
| SEC-DB-119 | Verify credential deletion |
| SEC-DB-120 | Verify Google identity association deletion |
| SEC-DB-121 | Verify session deletion |
| SEC-DB-122 | Verify personal notification deletion |
| SEC-DB-123 | Verify permanent identity preservation |
| SEC-DB-124 | Verify historical business integrity |
| SEC-DB-125 | Verify permanent task deletion |
| SEC-DB-126 | Verify dependent private query deletion |
| SEC-DB-127 | Verify dependent completion submission deletion |
| SEC-DB-128 | Verify minimal deletion accountability |
| SEC-DB-129 | Verify independent deletion persistence |
| SEC-DB-130 | Verify reconciliation retry idempotency |
| SEC-DB-131 | Verify obsolete security operation invalidation |
| SEC-DB-132 | Verify deleted accounts cannot be restored through ordinary operations |

# 139. Group K — Backup and Recovery Security

| Test ID | Test Scenario |
|---|---|
| SEC-DB-133 | Verify encrypted database backups |
| SEC-DB-134 | Verify backup access restrictions |
| SEC-DB-135 | Verify 30-day backup retention |
| SEC-DB-136 | Verify point-in-time recovery |
| SEC-DB-137 | Verify isolated restoration environment |
| SEC-DB-138 | Verify restored employee deletion reconciliation |
| SEC-DB-139 | Verify restored task deletion reconciliation |
| SEC-DB-140 | Verify restored session invalidation |
| SEC-DB-141 | Verify restored OTP invalidation |
| SEC-DB-142 | Verify restored credential security reconciliation |
| SEC-DB-143 | Verify restored email outbox reconciliation |
| SEC-DB-144 | Verify readable identifier non-reuse |
| SEC-DB-145 | Verify restored authorization correctness |
| SEC-DB-146 | Verify one-hour RPO target |
| SEC-DB-147 | Verify four-hour RTO target |

# 140. Group L — Logging and Security Monitoring

| Test ID | Test Scenario |
|---|---|
| SEC-DB-148 | Verify password exclusion from logs |
| SEC-DB-149 | Verify OTP exclusion from logs |
| SEC-DB-150 | Verify session token exclusion from logs |
| SEC-DB-151 | Verify private query content exclusion from logs |
| SEC-DB-152 | Verify sensitive email payload exclusion from logs |
| SEC-DB-153 | Verify database credential exclusion from logs |
| SEC-DB-154 | Verify technical log retention |
| SEC-DB-155 | Verify repeated authentication failure monitoring |
| SEC-DB-156 | Verify unexpected privilege error monitoring |
| SEC-DB-157 | Verify backup failure alerting |
| SEC-DB-158 | Verify reconciliation failure alerting |
| SEC-DB-159 | Verify encryption failure monitoring |
| SEC-DB-160 | Verify technical cleanup failure monitoring |

# 141. Acceptance Testing Summary

| Test Group | Scenarios |
|---|---:|
| Network and infrastructure security | 10 |
| Database privileges | 15 |
| SQL injection protection | 8 |
| Password security | 15 |
| Session security | 12 |
| OTP security | 15 |
| Encryption and secret protection | 12 |
| Business information confidentiality | 15 |
| Data retention and cleanup | 15 |
| Permanent deletion security | 15 |
| Backup and recovery security | 15 |
| Logging and security monitoring | 13 |
| Total | 160 |

# 142. Database Security Acceptance Criteria

The database security implementation shall be considered acceptable when:

1. Production database network access is restricted.
2. Database connections use verified encrypted transport.
3. Database storage and backups are encrypted.
4. Runtime database privileges follow least privilege.
5. Runtime processes cannot modify the database schema.
6. Passwords are protected using Argon2id.
7. Raw passwords are never persisted.
8. OTP values use protected keyed digests.
9. Raw session tokens are not stored.
10. Sensitive email payloads use authenticated encryption.
11. Secrets remain outside ordinary database records.
12. SQL injection protection is enforced.
13. Business authorization is consistently enforced.
14. Private query confidentiality is preserved.
15. Notification ownership is preserved.
16. Hidden Completed tasks remain inaccessible.
17. Technical retention policies are enforced.
18. Active security records are not incorrectly removed.
19. Required historical information remains preserved.
20. Employee deletion removes applicable live access.
21. Task deletion removes applicable dependent information.
22. Independent deletion reconciliation is operational.
23. Backup access remains restricted.
24. Recovery does not restore unauthorized sessions.
25. Recovery does not restore usable obsolete OTP challenges.
26. Recovery does not restore deleted accounts or tasks.
27. Readable identifiers are not reused after restoration.
28. Security monitoring is operational.
29. No unresolved critical database security defect remains.
30. All applicable critical security acceptance tests pass.

# 143. Database Schema Impact

The database architecture shall continue to contain 25 tables.

No additional database table is introduced by this document.

Security-related implementation requirements shall include:

- Database roles.
- Database privileges.
- Restricted default privileges.
- Secure database functions where required.
- Protected binary email payloads.
- Version-aware encrypted payload formats.
- Protected OTP digests.
- Session token digests.
- Protected request fingerprints.
- Protected rate-limit fingerprints.
- Technical cleanup queries.
- Database advisory locks for cleanup coordination.
- Immutable record protection triggers.
- Independently durable reconciliation storage.

The reply counter approved during Stage 13.6 shall be incorporated into the final schema without adding another table.

# 144. Requirements That Shall Remain Unchanged

Database security implementation shall not modify:

- Approved employee roles.
- Role hierarchy.
- Task assignment permissions.
- Task lifecycle statuses.
- Task modification permissions.
- Current assigner authority.
- Original creator immutability.
- Employee deletion permissions.
- Employee role modification rules.
- Completion verification rules.
- Private query participation.
- Historical relationship restrictions.
- Registration approval and reapplication.
- Approved password length policy.
- Approved OTP configuration.
- Approved email change workflow.
- Notification categories.
- Notification event policies.
- Synchronization polling architecture.
- Transaction isolation architecture.
- Database indexing architecture.
- Approved business pages.
- Approved frontend functionality.

No new employee-facing security administration, audit history, backup management or database monitoring module shall be introduced.

# 145. Stage 13.8 Implementation Dependencies

The Migration and Seeding Strategy shall define:

- Database role creation order.
- Application schema creation.
- Initial privilege configuration.
- Default system account seeding.
- Secure initial credential establishment.
- Database extension installation.
- Migration transaction boundaries.
- Migration locking.
- Sequence initialization.
- Migration rollback procedures.
- Migration failure handling.
- Environment-specific seed configuration.
- Secure staging and production deployment procedures.

# 146. Stage 13.9 Implementation Dependencies

The Complete Prisma Schema and SQL Migrations stage shall implement:

- Exact PostgreSQL table definitions.
- Exact column definitions.
- Approved enum definitions.
- Database roles and grants.
- Database constraints.
- Composite foreign keys.
- Partial unique indexes.
- Immutable record triggers.
- Limited deferred constraint triggers.
- Approved reply counter.
- Protected payload mappings.
- Sequence definitions.
- Cleanup-supporting indexes.
- Secure database functions.
- Exact runtime privilege mappings.

# 147. Application Security Design Dependencies

The subsequent application security design shall finalize:

- Session idle expiration.
- Session absolute expiration.
- Recent reauthentication validity.
- CSRF protection.
- Operation-specific rate limits.
- Registration verification proof mechanism.
- Password screening integration.
- Unicode password normalization policy.
- Security-related API error behavior.
- Authentication resource limits.
- Security incident response procedures.
- Credential recovery following database restoration.

# 148. Infrastructure Design Dependencies

Infrastructure design shall finalize:

- Managed PostgreSQL provider.
- Private network architecture.
- Database certificate configuration.
- Managed encryption services.
- Key Management Service.
- Managed secret storage.
- Database backup configuration.
- Independent reconciliation storage.
- Recovery manifest format.
- Independent sequence range reservation.
- Cross-system deletion durability protocol.
- Database restoration procedures.
- Security monitoring infrastructure.
- Infrastructure access controls.
- Actual operational costs.

# 149. Client and Legal Retention Dependencies

The client shall confirm the final organizational and legal retention requirements for:

- Historical registration requests.
- Abandoned applicant accounts.
- Rejected applicant information.
- Completed tasks.
- Historical private queries.
- Employee deletion accountability.
- Task deletion accountability.
- Independently durable deletion records.
- Technical security logs.

The initial retention policies in this document shall not be represented as a verified legal compliance determination.

Any legally required retention or erasure adjustment shall be incorporated through controlled requirement changes.

# 150. Design Limitations and Verification Status

The following limitations shall remain documented:

- Database security architecture has been finalized at the design level.
- No database security configuration has been deployed.
- No database roles or grants have been created.
- No encryption keys have been generated.
- No production infrastructure provider has been selected.
- Argon2id parameters require infrastructure benchmarking.
- Exact database privileges require executable schema verification.
- Technical retention periods require client and legal confirmation where applicable.
- The initial architecture does not include PostgreSQL Row-Level Security.
- Ordinary business fields are not individually encrypted.
- Local-first deletion reconciliation does not provide atomic cross-system durability.
- Independent readable identifier range reservation requires implementation design.
- Restored credential reconciliation requires further security design.
- Session expiration values remain pending application security design.
- Backup and recovery targets have not been tested.
- None of the 160 security acceptance scenarios have been executed.
- No project source files have been modified.
- No database records have been modified.

# 151. Final Technical Decision Summary

| Decision | Finalized Selection |
|---|---|
| Database security model | Defense in depth |
| Network architecture | Private database access |
| Database transport | Verified TLS |
| Database storage | Provider-managed encryption |
| Sensitive payload encryption | AES-256-GCM |
| Password protection | Argon2id |
| OTP protection | HMAC-SHA-256 |
| Session protection | High-entropy tokens with SHA-256 digests |
| Sensitive fingerprints | HMAC-SHA-256 |
| Database authorization | Least-privilege PostgreSQL roles |
| Business authorization | Centralized backend policies |
| PostgreSQL RLS | Deferred |
| Secret management | Managed secret storage |
| Encryption key management | Managed KMS |
| Data retention | Table-specific retention policies |
| Technical cleanup | Scheduled background worker |
| Cleanup coordination | PostgreSQL advisory locks |
| Permanent deletion | Hard deletion with minimal accountability |
| Deletion recovery | Independently durable reconciliation |
| Identifier recovery | Independently durable sequence range reservation |
| Backup retention | 30 days |
| Recovery architecture | Isolated restoration and security reconciliation |
| Security monitoring | Restricted technical monitoring |
| Security acceptance scenarios | 160 planned scenarios |
| Additional database tables | None |

# 152. Final Document Status

| Parameter | Status |
|---|---|
| Database security architecture | Finalized design |
| Database network security | Defined |
| Database privilege architecture | Defined |
| Password security | Defined |
| OTP security | Defined |
| Session security | Defined |
| Sensitive payload encryption | Defined |
| Secret management | Defined |
| Business information protection | Defined |
| Data retention architecture | Defined |
| Technical cleanup architecture | Defined |
| Permanent deletion security | Defined |
| Backup security | Defined |
| Recovery security | Defined with outstanding dependencies |
| Security monitoring | Defined |
| Security acceptance specification | Defined |
| Client retention confirmation | Pending |
| Executable implementation | Pending |
| Actual security testing | Pending |
| Stage 13.7 | Completed at design level |

Document ID: DB-DES-007

Version: 1.0

Final Status: Finalized Design

Next Stage: 13.8 — Migration and Seeding Strategy

END OF DOCUMENT