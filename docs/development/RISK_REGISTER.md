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
