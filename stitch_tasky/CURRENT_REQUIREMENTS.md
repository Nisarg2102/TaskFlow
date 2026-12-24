# Current requirements and source precedence

Updated 08 December 2026 after checking all Tasky folders.

CR-001 v2.0 governs Entity Name, active-only management dashboards, permanent read-only completed history and authorized history after employee deletion. TECH-REC-002 v1.1 and its historical contracts define the selected implementation design. TECH-REC-001 v1.1 and its companions govern unrelated corrections, including initial manager OTP, five-minute split-verification proof, parent-locked reply numbering without a stored counter, and controlled email retry jitter. The owner-approved 11 December 2026 password policy is 8–128 characters, without mandatory composition rules.

The original RTF/DOCX/PNG files remain preserved evidence and are not current where they conflict with these corrections. Required local notification/outbox/revision persistence is atomic; only external post-commit delivery failure is retried without reversing a committed business operation. Current Assigner controls operations; creator identity is historical. Ordinary Under Review edits, deletion, reassignment and recovery remain prohibited. CR-001 authorized completed details expose historical creator information without granting operational authority.

Read [full-folder findings](</Users/mac/Desktop/Tasky/Document Reconciliation/FULL_FOLDER_RECHECK.md>) and the current corrected documents below.

- [Current CR-001 contracts](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>)
- [Corrected API specification](</Users/mac/Desktop/Tasky/API Documentation/v1.1/API_DES_001_REVISED_v1.1.md>)
- [Complete endpoint registry](</Users/mac/Desktop/Tasky/API Documentation/v1.1/ENDPOINT_REGISTRY.json>)
- [Corrected LLD sections](</Users/mac/Desktop/Tasky/Task Document/System Architecture(LLD)/v1.2/CR-001 Reconciled LLD.md>)

## CR-002 current visual references

These references show the implemented screens using synthetic data from the isolated browser acceptance journey. Desktop is 1440 × 900, tablet is 768 × 1024 and mobile is 390 × 844. Earlier HTML and image files preserve the original designs. Use the matching row below for features changed by CR-002. Captures include the full page.

| Screen | Desktop | Tablet | Mobile |
|---|---|---|---|
| Admin dashboard | [Desktop](../docs/development/cr002-mockups/admin-desktop.png) | [Tablet](../docs/development/cr002-mockups/admin-tablet.png) | [Mobile](../docs/development/cr002-mockups/admin-mobile.png) |
| Head dashboard | [Desktop](../docs/development/cr002-mockups/head-desktop.png) | [Tablet](../docs/development/cr002-mockups/head-tablet.png) | [Mobile](../docs/development/cr002-mockups/head-mobile.png) |
| HOD dashboard | [Desktop](../docs/development/cr002-mockups/hod-desktop.png) | [Tablet](../docs/development/cr002-mockups/hod-tablet.png) | [Mobile](../docs/development/cr002-mockups/hod-mobile.png) |
| Member dashboard | [Desktop](../docs/development/cr002-mockups/member-desktop.png) | [Tablet](../docs/development/cr002-mockups/member-tablet.png) | [Mobile](../docs/development/cr002-mockups/member-mobile.png) |
| Generate Task | [Desktop](../docs/development/cr002-mockups/generate-task-desktop.png) | [Tablet](../docs/development/cr002-mockups/generate-task-tablet.png) | [Mobile](../docs/development/cr002-mockups/generate-task-mobile.png) |
| Task Log | [Desktop](../docs/development/cr002-mockups/task-log-desktop.png) | [Tablet](../docs/development/cr002-mockups/task-log-tablet.png) | [Mobile](../docs/development/cr002-mockups/task-log-mobile.png) |
| Task detail and assignment history | [Desktop](../docs/development/cr002-mockups/task-detail-desktop.png) | [Tablet](../docs/development/cr002-mockups/task-detail-tablet.png) | [Mobile](../docs/development/cr002-mockups/task-detail-mobile.png) |
| Shared query | [Desktop](../docs/development/cr002-mockups/shared-query-desktop.png) | [Tablet](../docs/development/cr002-mockups/shared-query-tablet.png) | [Mobile](../docs/development/cr002-mockups/shared-query-mobile.png) |
| Member transfer | [Desktop](../docs/development/cr002-mockups/transfer-desktop.png) | [Tablet](../docs/development/cr002-mockups/transfer-tablet.png) | [Mobile](../docs/development/cr002-mockups/transfer-mobile.png) |
| Employee deletion and successor selection | [Desktop](../docs/development/cr002-mockups/successor-desktop.png) | [Tablet](../docs/development/cr002-mockups/successor-tablet.png) | [Mobile](../docs/development/cr002-mockups/successor-mobile.png) |
| Notifications | [Desktop](../docs/development/cr002-mockups/notifications-desktop.png) | [Tablet](../docs/development/cr002-mockups/notifications-tablet.png) | [Mobile](../docs/development/cr002-mockups/notifications-mobile.png) |
| Shared query viewed by HOD | [Desktop](../docs/development/cr002-mockups/query-viewer-desktop.png) | [Tablet](../docs/development/cr002-mockups/query-viewer-tablet.png) | [Mobile](../docs/development/cr002-mockups/query-viewer-mobile.png) |
| History seen by the receiving Member | [Desktop](../docs/development/cr002-mockups/transfer-history-desktop.png) | [Tablet](../docs/development/cr002-mockups/transfer-history-tablet.png) | [Mobile](../docs/development/cr002-mockups/transfer-history-mobile.png) |
