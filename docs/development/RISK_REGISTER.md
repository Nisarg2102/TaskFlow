# Initial risk register

| ID | Risk | Priority | Control / evidence gate |
|---|---|---|---|
| R01 | Legacy diagrams/mockups override corrected access or status rules | High | Complete source/visual coverage and explicit authority mapping |
| R02 | Prose schema treated as executable/complete | High | Full catalog and constraint/grant coverage before migration implementation |
| R03 | Historical access implemented from current live role alone | High | Current requester predicate plus immutable completion/deletion evidence |
| R04 | Local journal mock called production durability | Critical | Independent provider/fencing and restore proof before release |
| R05 | Required notification/revisions implemented late | High | DEV-PLAN v2.1 G03/G04 before dependent slice Done |
| R06 | Partial reading reported as full CD-00 | High | Per-file/section coverage with pending comparisons, no premature approval request |

| R07 | Required secure Google linking silently omitted or implemented as email-only merge | High | AUTH-004 complete proof/intent/session/unique-binding contract before CD-05/07 acceptance |
| R08 | Simplified history flow interpreted as assignment restoration or nontransactional rejection | High | VIS-001 resolved by API§95/current transaction contracts; negative unassigned rejection tests |

## CR-004 · 17 December 2026

A volatile database restart can lose all unexpired messages. Physical erasure is not proven. CPU, memory, swap, provider backup, high-volume polling and sustained cleanup must be verified on the deployment environment. Failed post-commit purge is retried by the worker while identity checks deny access.


## CR-005 · Personal task reminders · 18 December 2026

DR-CR005 remains open for production. Receipt deduplication covers only the authoritative timeline. A persistent first-batch database failure can delay later reminders. Monitor reminders.dispatch.failed and verify backlog recovery and worker uptime on target hosting.


## CR-005 · 18 December 2026

The extreme simultaneous burst exceeded the earlier 500 ms API benchmark on several paths. Do not infer a pass at 100 concurrent clients from the five-second notification observation. Profile pool queueing and transactions on the target host before release. Isolate worker resource measurements and retest with a real outage.


## CR-006 v1.1 · 21 December 2026

Restoring an earlier database may lose changes and delivery receipts. Keep dispatch paused before restoring and reconcile independently. Local tests do not certify the 30-day retention, one-hour RPO, four-hour RTO or client-host continuous workers. Check performance on deployment hardware.

## Stage 8 endurance · 22 December 2026

Both web builds passed the isolated fixed-rate test with 500 accounts, 100 authenticated clients, 108,000 successful writes over 10,810 seconds each. [Measurements](endurance-results.json) and [scope](TEST_REGISTER.md#endurance-method-and-limitations). No production deployment, migration or use of real accounts. No new requirements conflict. Earlier variable-rate latency failure remains distinct. No certification of spike capacity or production hosting.

## 22 December 2026 · Variable-rate endurance retest

Both isolated builds passed with 100 concurrent authenticated users each. Each processed 108,000 writes and verified 13,500 completed tasks. Highest operation p95 was 108.44 ms on original and 105.07 ms on demo against 500 ms. [Measurements](variable-rate-results.json). See [scope](TEST_REGISTER.md#22-december-2026--variable-rate-endurance-retest). Local HTTP measurements exclude browser rendering and production hosting.

## Stage 16 · Local infrastructure verification

Free service suspension may prevent scheduled processing. Local operation receipts roll back with Neon. No independent recovery or commercial hosting assurance. [Runbook](../operations/STAGE_16_RUNBOOK.md)


### CR-007 · Application availability and automatic recovery

CR-007 two-service 31-day estimates with ten minutes after window close per day are 785.33 and 847.33 hours. The 750-hour workspace limit can still interrupt service. Forecast uses a manually supplied dashboard reading. Probes cannot repair provider outages. After-hours visitors can increase usage.

### CR-008 · Office-hour reliability

Allowing 15 idle minutes after closing, 27 working days use an estimated 675 combined hours, leaving 75 of 750 before other traffic or services. Free hosting and schedule forecasts cannot guarantee availability. Check provider usage independently.
