# Business workflow coverage

This is a design-level synchronization review, not runtime test results. “Aligned” means the supplied model and workflow descriptions express the expected behavior. Detailed proof remains subject to implementation and acceptance testing.

| Workflow | Expected synchronized behavior | Database support | Assessment |
|---|---|---|---|
| Registration and reapplication | Rejected applicant reuses permanent identity but creates a new immutable request; one pending request | Identities, live restricted account, registration history, partial uniqueness | Aligned in DB001–004, DB006 §§31–35, DB009 §19 |
| Deleted employee registers again | New identity; no revival of historical access | Permanent deletion marker and separate live accounts | Aligned at design level |
| Task generation | Eligible actor and employee, no self-assignment, Assigned status, creator fixed | Tasks, initial relationship, account locks, idempotency, notification and revisions | Aligned in DB006 §§36–38 |
| Task opening | Deliberate authorized action may transition status; GET/list/prefetch does not | Task lock and state/version checks | Aligned in DB006 §39 |
| Edit, ordinary reassignment and deletion | Assigned, In Progress or Reopened only; current assigner authority | Task state, version, relationship/history records | Aligned in DB006 §§40–43 |
| Ordinary reassignment | Close old relationship, create new relationship, reset Assigned, preserve history | Immutable relationships and reassignment history | Aligned |
| Repeated reassignment to previous participants | New relationship each time; old queries never become writable again | New relationship UUID, irreversible closure | Aligned in DB002 and DB009 §§21–25 |
| Private queries | Original participants plus current task visibility; no Admin override; historical access read-only | Relationship-bound query/reply records and backend policy | Aligned; reply allocation documentation needs DBR003 |
| Awaiting reply | Open query, active relationship, eligible assigned task, last actual author is other participant | Derived from query metadata; resolve/reopen does not replace author | Aligned in DB005 §67 |
| Completion submission and decision | Exactly one pending under review or one accepted when completed; resubmission adds history | Completion records, partial uniqueness, deferred consistency | Aligned; complete trigger implementation pending |
| Unassigned Under Review accepted | Current assigner verifies retained submission; Completed becomes hidden if submitter deleted | Accepted submitter identity supplies visibility decision | Aligned |
| Unassigned Under Review rejected | Remains unassigned with Reopened status, then eligible for ordinary recovery | Null assignee and preserved historical submission | Aligned |
| Employee deletion with selected transfer | Transfer selected unfinished tasks, reset Assigned, supersede pending submissions | Atomic account/task workflow, new relationships and history | Aligned in DB006 §§61–67 |
| Unselected unfinished tasks at deletion | Null assignee, preserve status and pending review, close relationship | Same deletion transaction | Aligned |
| HOD deletion or demotion | Unfinished current-assigner responsibilities transfer to Head; status and pending review preserved | Current assigner update, old relationship closure and new relationship where assigned | Aligned; no ordinary reassignment-history row |
| Role modification | Personally assigned unfinished work blocks transition; managed work does not independently block it | Account lock and authoritative task checks | Aligned in DB006 §59 |
| Restricted HOD counts | Head receives only permitted aggregate during deletion/role workflow | Dedicated aggregate, not broad task access | Aligned in DB005 §51 |
| Completed employee deletion | Preserve internally; exclude all roles, search, dashboards and visible counts | Accepted submission plus deleted permanent identity; not null-assignee alone | Aligned in DB005 §52 and DB009 §72 |
| Creator deletion with another active employee completing | Do not hide solely because creator is deleted | Creator distinct from accepted submitter | Aligned |
| Required notifications and revisions | Persist before commit; persistence failure rolls back; delivery failure after commit does not reverse business change | Receipts, notifications, outbox, account/domain revisions | Aligned conceptually; names, worker protocol and cleanup need reconciliation |
| Clear notifications and replay | Personal clear does not delete deduplication receipts; new notifications beyond cutoff survive | Separate receipts and recipient coordination | Intent aligned; exact cutoff protocol still pending |
| Password and session changes | Protected credential storage; session invalidation follows security operation | Credentials, sessions, atomic security transaction | Architecture aligned; expiry/reauthentication values remain open |
| Manager email change | Initial challenge and outbox at initiation; target verifies later | Request/challenge/outbox capable of this, but narrative and test expect later issuance | Conflict DBR001 |
| Permanent task deletion | Remove task, relationships, completion/query bodies; preserve only minimal accountability | Cascades and explicit destination invalidation | Aligned intent; complete FK/cascade/privilege verification pending |
| Restore after deletion or security changes | No deleted access resurrection, unsafe old credentials, repeated readable IDs or blind email replay | External reconciliation and reservations plus isolated restore | Incomplete protocol DBR006 |

## Design invariants to carry into implementation

Use task status and accepted/pending submissions together. An assigned task has exactly one matching active relationship; an unassigned task has none. A Completed task may retain its final relationship, but status still prohibits communication. A pending submission may reference an older relationship after assigner transfer; verification must use the current assigner without granting historical query access.

Private query ownership, task monitoring, completion verification authority and current assigner responsibility are separate permissions. A foreign key proves a structural reference, not authorization.
