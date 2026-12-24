# TaskFlow functional validation · 12 December 2026

**Testing in progress.** Chromium used the guarded PostgreSQL demo on port 5434 and an independent disposable PostgreSQL stack for account and deletion tests. QA-prefixed tasks remain in the demo. The demo worker uses a local delivery sink.

[Scenario coverage by role, route and action](coverage.md) · [Detailed register](register.json) · [Assignment evidence](assignment-matrix.json) · [Workflow screenshots](../cr002-mockups/)

Each account has a results file and a separate inventory of visible controls by state. The register covers enumerated checks only. A navigation pass confirms the stated route or tab assertion. It gives no credit for actions inside the destination.

## Defect register

| ID | Reproduction and impact | Action and retest |
|---|---|---|
| QA-01 High | Generate a task as Admin and open as Head. Task Detail returned HTTP 500 for new and seeded records. PostgreSQL lacked previous_relationship_id. | Stopped demo, ran pnpm demo:migrate for the two pending CR-002 migrations and restarted. Head loaded the new task and Open Task action. See assignment evidence. |
| QA-02 Medium | At 390 × 844 the Member role badge exceeded the viewport by 6 px with the demo banner. | Shortened the mobile environment label. See Member resize records. |
| QA-03 High | Reply to a query then resolve immediately. The previous version could still be submitted during refresh. | Disable conflicting actions during reply, transition and list refresh. Browser displayed Reopen Query after resolution and Resolve Query after reopening. |
| QA-04 Low | A background login tab rendered different pause attributes during hydration. | Use the same initial visibility on server and browser and synchronize on mount. Chromium with simulated hidden document at startup paused the figure, resumed on visibility change and logged zero hydration warnings. |

## Regression evidence

The initial run passed 21 Playwright tests using TASKFLOW_E2E_PRODUCTION=1 pnpm test:e2e --workers=1 and 30 database tests using pnpm test:database --no-file-parallelism. After the changes pnpm test passed 168 tests and the Next webpack production build passed. The original browser count predates the expanded integration test.

## Coverage gaps

External Google verification requires the account owner. Another real email delivery lacks authorization. These two checks are BLOCKED. Local worker tests exercise a test transport. Full control-level reconciliation, all filter and pagination combinations, simultaneous decisions, interruption and recovery, profile email change, all chart interactions and simultaneous multi-device operations remain outside the verified totals. Production sign-off requires separate recovery, infrastructure and acceptance evidence.

## Post-fix results

All 286 checks in the [register](register.json) passed on their latest attempts. The nine-account run passed eight accounts and timed out opening Notifications as Admin. The separate Admin rerun passed. The matrix includes 11 recipient detail confirmations and five exclusions in the UI. Self-assignment was checked separately in the option lists.

The final production-build Playwright run passed 21 of 21 including the expanded full-stack scenario. It exercised task editing, query reply and status changes, completion rejection and acceptance, transfer cancellation and submission, recovery through the local OTP transport, old session revocation, login with the replacement password, role change, employee deletion and successor review. The earlier standalone run timed out after the recovery reset response. It used an exact password label and the cause of the timeout was inconclusive. The passing test targets the named password input.

Six additional dashboard scenarios passed. PostgreSQL showed 253 active tasks including 85 urgent before the test. The dashboard matched both totals and updated to 254 in a separate open page after creation. The four account-control scenarios passed for Admin, Head, HOD and Member including password visibility and matching, current email and empty notification search. Non-Admin accounts also tested My Tasks empty search. See [demo screenshots](../demo-screenshots/) and [test results](execution.txt).

No new business-rule conflict identified. No application API changes. Two existing migrations were deployed only to the guarded demo. Test data remains available.
