# Current requirements and source precedence

Updated 08 December 2026 after checking all Tasky folders.

CR-001 v2.0 governs Entity Name, active-only management dashboards, permanent read-only completed history and authorized history after employee deletion. TECH-REC-002 v1.1 and its historical contracts define the selected implementation design. TECH-REC-001 v1.1 and its companions govern unrelated corrections, including initial manager OTP, five-minute split-verification proof, parent-locked reply numbering without a stored counter, and controlled email retry jitter. Later corrected password policy is 15–128 characters, without mandatory composition rules.

The original RTF/DOCX/PNG files remain preserved evidence and are not current where they conflict with these corrections. Required local notification/outbox/revision persistence is atomic; only external post-commit delivery failure is retried without reversing a committed business operation. Current Assigner controls operations; creator identity is historical. Ordinary Under Review edits, deletion, reassignment and recovery remain prohibited. CR-001 authorized completed details expose historical creator information without granting operational authority.

Read [full-folder findings](</Users/mac/Desktop/Tasky/Document Reconciliation/FULL_FOLDER_RECHECK.md>) and the current corrected documents below.

- [Current CR-001 contracts](</Users/mac/Desktop/Tasky/Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md>)
- [Corrected API specification](</Users/mac/Desktop/Tasky/API Documentation/v1.1/API_DES_001_REVISED_v1.1.md>)
- [Complete endpoint registry](</Users/mac/Desktop/Tasky/API Documentation/v1.1/ENDPOINT_REGISTRY.json>)
- [Corrected LLD sections](</Users/mac/Desktop/Tasky/Task Document/System Architecture(LLD)/v1.2/CR-001 Reconciled LLD.md>)

Static mockups remain unchanged and require visual revision against the current requirements.
