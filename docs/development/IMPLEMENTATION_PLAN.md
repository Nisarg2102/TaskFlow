# Dependency-ordered implementation plan checkpoint

Use DEV-PLAN-001 v2.1, DEPENDENCY_GATES.md and CD00_BACKLOG.md as the authoritative roadmap. No implementation tasks are authorized by this record. This initial phase map is not the final detailed backlog required by CD-00.

1. Finish CD00-01..09 inventory, authority, complete requirements, schema/API/security review, test mapping and owner baseline report.
2. CD01 repository/tooling and CD02 shared contracts after approval.
3. CD03 schema and CD04 transaction/event/revision/cache foundations; define recovery interfaces early.
4. CD05 authentication then CD06 OTP/worker; CD07 registration; CD08 profile; CD09 employee directory.
5. CD10 generation; CD11 retrieval; CD12 lifecycle; CD13 reassignment/recovery.
6. CD14 completion depends on already-installed historical protections; CD15 completed-history UI.
7. CD16 queries; CD17 roles; CD18 deletion with unresolved production durability explicitly gated.
8. CD19 notification UI/integration and CD20 synchronization complete, not postpone, earlier mandatory effects.
9. CD21 workload; CD22 role dashboards; CD23 accessibility/UI; CD24 security/performance/cleanup.
10. CD25 real infrastructure/recovery, CD26 integration, CD27 independent review, CD28 client acceptance.

The final backlog must split these into reviewable tasks with requirement IDs, predecessors, acceptance criteria, tests, approval scope and readiness. Independent source analysis and contract verification can proceed while Stage16 decisions are postponed; production durability cannot.

## Concrete remaining analysis slices

| Slice | Prerequisites | Scope and acceptance | Output / verification |
|---|---|---|---|
| CD00-LINK | Business/NFR/technology reading complete | Reconcile existing secure-linking requirement with OAuth initiation/callback, ownership proof, one-use state, identity uniqueness and error contract; preserve approved role/status/history; explicitly document any new policy choice | AUTH-004 in conflict register; exact API/schema/test mapping before affected CD-05/07 acceptance |
| CD00-SCHEMA | Current TECH-REC-001/002 and CR-001 contracts | Per-table type/FK/index/trigger/grant catalog for25 tables; trace proof, reply allocation, Completed protection and narrow maintenance exception; list missing executable specifications | DATABASE_SCHEMA_REGISTER, no migrations or database creation |
| CD00-API | Schema/authority baseline | All89 operations mapped to exact input/output/validation/error/auth/state/version/idempotency/effect contracts; distinguish unresolved wire schemas and feature gaps from inventory arithmetic | API_CONTRACT_REGISTER and planned tests; no endpoint creation |
| CD00-VISUAL | Current business corrections | Review every static design and remaining ERD/Mermaid, record exact screen/node conflicts and changes needed; keep Member analytics | DOCUMENT_INDEX + UI requirement/test mapping; no design publication |
| CD00-TESTS | Above mappings | Normalize IDs across source test registries, deduplicate by behavior/fixture/outcome, map NFR/manual/provider tests and distinguish all NOT_RUN | TEST_REGISTER + per-task acceptance IDs |
| CD00-REPORT | All preceding slices | Complete15 required control reports and detailed development backlog with paths/dependencies/tests, estimates with assumptions and explicit owner decisions | CD-00 final readiness report; G00 approval before CD-01 |

NFR verification cannot be deferred to visual approval: CD-23 includes nine viewport widths and manual accessibility, CD-24 representative large data and50/100/200 load scenarios, CD-25 independent recovery/failover, CD-28 measured usability and acceptance. Exact environment and performance protocol must be pinned before interpreting timings.

## Owner-approved progressive verification amendment

The former global CD-00 completion gate before CD-01 is superseded. CD-00 is PARTIALLY COMPLETED; CD-01 is authorized. Complete physical database verification before CD-03 migrations; verify API, UI, tests and requirements before each affected module; verify foundational security before infrastructure; define recovery dependencies before irreversible operations. A complete cross-module audit and production recovery/security verification remain release gates. Existing unresolved issues remain open; corrected stale documents do not automatically create new business decisions. See PROGRESSIVE_VERIFICATION_AMENDMENT.md.

CD-01 foundation completed under progressive verification on 09 December 2026. Next CD-02; retain all module-specific, CD-03 schema and production release gates. See SESSION_HANDOVER.md.

## Batch-based execution amendment — 09 December 2026

Owner authorized the seven-batch execution strategy, preserving existing work and all progressive verification, conflict, and release gates:

- **BATCH-01 — Complete Technical Foundation** (authorized, active): relevant outstanding CD-00 verification plus CD-01 through CD-04.
- **BATCH-02 — Complete Account and Employee System** (gated): CD-05 through CD-09.
- **BATCH-03 — Complete Task Management System** (gated): CD-10 through CD-16.
- **BATCH-04 — Advanced Employee and System Operations** (gated): CD-17 through CD-20.
- **BATCH-05 — Dashboards and Complete UI/UX** (gated): CD-21 through CD-23.
- **BATCH-06 — Security, Performance and Infrastructure** (gated): CD-24 through CD-25.
- **BATCH-07 — Final Verification and Client Acceptance** (gated): CD-26 through CD-28 and remaining comprehensive CD-00 verification.

CD-01 is complete for the authorized foundation scope. Development continues from CD-02 through CD-03 physical reconciliation/schema/migrations and CD-04 core infrastructure without stopping at internal CD boundaries. Do not start BATCH-02 until BATCH-01 is assessed and authorized.

## Current execution, 9 December 2026

Batches 01–06 are recorded as locally complete. The owner authorized BATCH-07. Follow the acceptance worksheet through CD-26 integration, CD-27 independent evidence review and CD-28 client scenarios. Keep the provider, durability and production release decisions open until verified.
