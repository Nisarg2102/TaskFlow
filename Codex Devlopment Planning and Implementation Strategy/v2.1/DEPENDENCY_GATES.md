# Development dependency and evidence gates

08 December 2026 · DEV-PLAN-001 v2.1. These gates refine sequencing without changing approved business scope.

| Gate | Required before | Evidence needed |
|---|---|---|
| G00 Document baseline | Substantial feature implementation | Complete inventory/coverage, authority decisions, conflict register, approved initial scope; CD-00 owner decision as required by the plan |
| G01 Shared contracts | Schema/repositories and API/frontend slices | Canonical enums, success/error envelopes, identifiers, version serialization, validation, pagination and current 89-operation registry mapped |
| G02 Database integrity | First committed business slice | Clean disposable migration run, relevant constraints/runtime grants, deterministic locks and rollback checks; completed history protections exist before acceptance |
| G03 Transactional effects | Registration and all later business mutations | Real receipt/event/outbox/revision persistence in the business transaction; rollback/replay/recipient privacy tests; no no-op adapter |
| G04 Client security state | Authenticated sensitive UI slices | Account-isolated cache keys, session/authorization-change clearing, stale-response rejection and each feature's invalidation tests |
| G05 Recovery contracts | Identifier, password/email/role, deletion and completion implementation | Version-pinned operation IDs, journal states, interfaces, fencing and fail-closed/acknowledgement tests; test doubles explicitly nonproduction |
| G06 Feature verification | Each feature Done | Slice-specific functionality, actual tests and review; required cross-module scenarios tracked pending until dependencies exist |
| G07 Integrated notification/sync | CD-19/CD-20 completion | Full notification UI, polling/focus/offline behavior and multi-session regression evidence across earlier slices |
| G08 Production recovery | Production enablement of affected operations and release | Real provider-backed durability, restoration/reconciliation and fencing tests; all four deletion/identifier/security-state/completed-history protections |
| G09 Release | Production deployment | Security/performance/accessibility/integration evidence, client acceptance and explicit deployment authorization |

CD-04 implements G03/G04 foundations and defines G05 interfaces. Earlier phases may specify contracts without external provider selection. Each feature implements its own recipient/invalidation/evidence details. CD-14 acceptance depends on completed protections from CD-03 and historical evidence contracts; CD-15 supplies history UI rather than retroactively supplying data protection. CD-18 verifies deletion and completion together. CD-19/20 integrate rather than postpone transactional correctness. CD-25 supplies G08, not retrospective permission to claim early production safety.

A slice can be implemented and locally verified while a release gate remains blocked, but a required unexecuted integration test cannot be labeled passed or Done. Continue unrelated safe work without converting missing evidence into completion.
