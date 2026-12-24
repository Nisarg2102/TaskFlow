# Database table source crosswalk

Automated exact-name locators only; prose may describe fields without exact names. Not a schema reconciliation, a completeness assessment, or evidence of database execution. Original sources contain provisions superseded by TECH-REC-001 and TECH-REC-002.

| Table | Logical dictionary | Physical section | Index name occurrences | Prisma name occurrences |
|---|---|---|---|---|
| `account_identities` | 242–289 | 616 | 299 | 100, 110, 423, 456, 1099, 2385 |
| `accounts` | 290–366 | 641 | 320, 351, 2600, 2621 | 111, 448, 452, 471, 473, 475, 484, 494 … |
| `password_credentials` | 367–419 | 694 | 355 | 112, 480 |
| `google_identities` | 420–465 | 720 | 375 | 113, 499, 1219, 1220 |
| `sessions` | 466–530 | 744 | 397, 2163 | 114, 518, 1221 |
| `otp_challenges` | 531–613 | 772 | 424 | 115, 544, 1199, 1282 |
| `email_change_requests` | 614–683 | 820 | 454 | 116, 576, 1195 |
| `registration_requests` | 684–776 | 862 | 480 | 117, 604, 1187, 1191, 1222 |
| `tasks` | 777–924 | 918 | 165, 166, 517, 519, 539, 541, 542, 655 … | 118, 633, 670, 695, 857, 1103, 1111, 1223 … |
| `assignment_relationships` | 925–1000 | 1008 | 570, 1020 | 119, 675, 1105, 1143, 1147, 1158, 1175, 1350 … |
| `task_reassignment_history` | 1001–1055 | 1069 | 598 | 120, 700 |
| `completion_submissions` | 1056–1155 | 1108 | 620, 1040 | 121, 723, 1151, 1179, 1183, 1375, 2358 |
| `task_queries` | 1156–1259 | 1183 | 657 | 122, 753, 1107, 1224, 1274, 1814 |
| `query_replies` | 1260–1323 | 1251 | 686, 1866 | 123, 788, 1225, 1278, 1823 |
| `notifications` | 1324–1452 | 1286 | 164, 708, 725, 1028, 1328, 1369, 1908, 1920 … | 124, 383, 811, 857, 1111, 1572, 1579, 1876 … |
| `notification_effect_tasks` | 1453–1490 | 1328 | 742, 1956 | 125, 844 |
| `notification_event_receipts` | 1491–1537 | 1359 | 761 | 126, 863, 1226 |
| `email_outbox` | 1538–1644 | 1391 | 782, 1051, 1065, 2112 | 127, 881, 1109, 1227, 1286, 1587, 1594, 1911 |
| `email_delivery_attempts` | 1645–1720 | 1443 | 810 | 128, 917, 1228, 1290 |
| `synchronization_revisions` | 1721–1788 | 1485 | 833, 1990 | 129, 946, 1294, 1856, 1866 |
| `idempotency_records` | 1789–1858 | 1526 | 853 | 130, 965, 1229 |
| `rate_limit_counters` | 1859–1924 | 1569 | 875 | 131, 996, 1230, 1298 |
| `employee_deletion_records` | 1925–1977 | 1598 | 897 | 132, 1018, 1231 |
| `task_deletion_records` | 1978–2032 | 1636 | 917 | 133, 1040, 1232, 1233 |
| `deletion_reconciliation_records` | 2033–2108 | 1676 | 940 | 134, 1066, 1234, 1235, 1236, 1419 |

Sources:
- physical: `Database design/04 Physical Design and Constraints/PHYSICAL_DESIGN.md`
- indexes: `Database design/05 Indexing and Optimization/INDEXING_STRATEGY.md`
- prisma: `Database design/09 Prisma and SQL Specification/PRISMA_SQL_SPECIFICATION.md`

Apply current amendment overlays before making any migration. Per-column type/default/FK/constraint comparison remains outstanding.
