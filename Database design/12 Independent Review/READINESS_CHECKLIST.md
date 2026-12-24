# Database readiness checklist

Status: not ready for final design sign-off or production. This checklist separates design decisions from implementation and operational evidence.

## Design freeze

- [ ] DBR001 corrected in every affected narrative, event mapping and acceptance case.
- [ ] DBR002–DBR004 reconciled into one canonical physical naming and lifecycle contract.
- [ ] All 25 tables have exact fields, defaults, nullability, enums, key definitions and deletion actions.
- [ ] Mandatory and conditional indexes are distinguished, with matching query expressions.
- [ ] Deferred assignment/completion trigger contracts cover mutations to both parent and dependent records, including deletion.
- [ ] Event, recipient, destination, safe-preview and synchronization revision matrices are complete.
- [ ] Notification cutoff and worker claim/attempt/lease protocols are explicit.
- [ ] Retention, optional FKs, immutable fields and restricted-role cleanup agree.
- [ ] OTP proof, normalized email, session expiry, recent reauthentication, rate limits and secret rotation contracts are resolved in the applicable security design.
- [ ] Deletion acknowledgment and crash-recovery guarantees are precise.
- [ ] External deletion manifest preserves necessary transfer decisions without deleted private content.
- [ ] Independent sequence reservation and protected allocation protocol are complete.
- [ ] Restored credentials, email ownership and role changes have a safe reconciliation protocol.
- [ ] Requirement/invariant IDs map unambiguously to design enforcement and acceptance cases.

## Implementation acceptance

These steps belong to a later implementation stage, not this document organization task.

- [ ] Pin and verify PostgreSQL, Prisma, driver and provider compatibility.
- [ ] Supply all 25 valid Prisma models, complete migrations, custom constraints and trigger functions.
- [ ] Verify fresh installation and populated upgrade paths.
- [ ] Verify whole cascade graph and optional-reference cleanup.
- [ ] Verify runtime grants as API/worker roles, not only as schema owner.
- [ ] Verify provisioning creates exactly one protected Admin and Head, preserves existing credentials on rerun and does not seed production demonstrations.
- [ ] Execute transactional failure and concurrent mutation cases.
- [ ] Execute authorization and metadata-leakage cases for search, counts, notifications, private queries and hidden Completed tasks.
- [ ] Execute OTP issuance, expiry, resend, consumption and failed-attempt cases against corrected expectations.
- [ ] Execute worker crash, lost-lease, unknown-outcome and maximum-attempt cases.
- [ ] Execute retention and deduplication cases under actual cleanup privileges.
- [ ] Record versioned results for the 360 consolidated cases and mapped earlier cases; do not substitute scenario counts for evidence.

## Production acceptance

- [ ] Confirm actual infrastructure, secrets, TLS, backup access and monitoring configuration.
- [ ] Confirm organizational retention choices left open in DB-DES-007.
- [ ] Measure API, search, workload, dashboard and polling performance using representative datasets and concurrency.
- [ ] Verify the total connection budget including deployment overlap and provider reservations.
- [ ] Demonstrate independent deletion durability and sequence high-water recovery with failure injection.
- [ ] Perform an isolated restore drill covering transfer/unassignment effects, sessions, OTPs, credentials, roles and outbox replay.
- [ ] Demonstrate the one-hour RPO and four-hour RTO targets; measure availability independently.
- [ ] Resolve release-blocking defects and retain migration, test and recovery evidence.

No box is checked merely because a source document describes the expected behavior or labels its design approved.
