# Initial analysis backlog

08 December 2026 · DEV-PLAN-001 v2.1. All tasks below are BACKLOG until their entry conditions are checked. Previous partial reviews are evidence to reuse, not proof that full CD-00 is complete. This is an analysis backlog, not authorization to build the application.

| ID | Prerequisites | Source | Deliverable and acceptance |
|---|---|---|---|
| CD00-01 | None | §§12–15,84 | Reinventory all Tasky folders, current source hashes, Git/instructions and existing code; classify actual review coverage and approval status; account for new files |
| CD00-02 | CD00-01 | §§16–25,31 | Pin CR-001/technical/API/security/project versions, map superseded sections and record unresolved substantive conflicts with exact source evidence |
| CD00-03 | CD00-01,02 | §§19,30,33 | Requirement matrix covering roles, workflows, exceptional cases, UI, NFR and amendments, with source sections and tests; inspect outstanding diagrams and unread document content |
| CD00-04 | CD00-02,03 | §§34,41,68–71 | Complete schema/FK/index/trigger/grant contract register; distinguish prose decisions from executable artifacts; verify reply/proof/history invariants |
| CD00-05 | CD00-02,03 | §§19,30,34 | Map all 89 API method/path pairs to contracts, permissions, idempotency, validation and expected tests; preserve standard response envelopes |
| CD00-06 | CD00-02,03 | §§34,88,89 | Security/recovery readiness report, including coordinator isolation, four recovery contracts, retention and pending Stage 16 prerequisites |
| CD00-07 | CD00-03,04,05,06 | §§64,74–78 | Deduplicate planned test registries, retain IDs and NOT_RUN status, identify test environments and missing cross-module cases |
| CD00-08 | CD00-03..07 | §§35,37–38,64,100 | Dependency-linked first implementation tasks with scope, paths, contracts, fixtures, acceptance tests and G00..G09 gates; estimates with assumptions, no invented delivery guarantee |
| CD00-09 | CD00-01..08 | §§26–32,35–36,107 | Reuse/create approved development control records and handover; present inspected/uninspected sources, conflicts, risks and exact proposed authorized scope for owner baseline decision |

No approval is requested by this correction task. The future G00 decision is the gate already specified by DEV-PLAN-001 §§36 and107 for substantial implementation. Existing approvals must be carried forward with their actual scope. Ordinary corrections that restore approved requirements do not reopen settled decisions.
