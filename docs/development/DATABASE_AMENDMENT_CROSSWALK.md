# Database amendment crosswalk

Scope: targeted comparison of the original logical dictionary inventory with TECH-REC-001 schema amendments and TECH-REC-002 historical task contracts. This is not a complete 25-table physical/Prisma/index/grant verification or an executable schema. Original fields remain subject to their source specifications unless expressly amended.

| Tables | Reconciled change or constraint | Source and verification still needed |
|---|---|---|
| otp_challenges | Add nullable proof_expires_at and proof_consumed_at TIMESTAMPTZ(3); purpose, state, timing and invalidation conditions apply. | TECH-REC-001, Verification proof fields; check actual SQL and null-safe CHECKs. |
| otp_challenges, email_outbox, email_change_requests, notifications | Optional security references and six destination FKs use RESTRICT; narrowly authorized detachment or destination invalidation precedes cleanup. | TECH-REC-001, Optional security references; verify individual FKs, terminal-state and lease guards. |
| assignment_relationships, completion_submissions, task_queries | Preserve unique (id, task_id, employee_id) and composite participant FKs; deferred integrity checks and parent task lock protect relationships. | TECH-REC-001, Relationship integrity; verify FK column order and trigger bodies. |
| tasks | company_name becomes entity_name; add assigner_responsibility_since and immutable creator name/role snapshots. | TECH-REC-002, Physical dictionary delta; verify types, normalization, lifecycle and rename. |
| account_identities | Add nullable historical_name, historical_role, historical_captured_at, populated under restricted deletion conditions. | TECH-REC-002, Physical dictionary delta; verify restricted capture and retention. |
| assignment_relationships | Add immutable assigner and employee name/role snapshots at relationship creation. | TECH-REC-002, Physical dictionary delta. |
| completion_submissions | Add completing employee, assigner and reviewer snapshots with status-dependent nullability and evidence rules. | TECH-REC-002, Physical dictionary delta; verify null-safe constraints and coordinated cross-table validation. |
| task_queries, query_replies | Add immutable author name and role snapshots. | TECH-REC-002, Physical dictionary delta; independently enforce private-query authorization. |
| tasks, completion_submissions, history children | Completed tasks and historical children are protected; unique accepted submission plus deferred final-state checks; narrow authorized employee-deletion maintenance exception. | TECH-REC-002, Foreign keys and protection; verify privilege separation, lock ordering and both allowed and forbidden operations. |
| notifications, email_delivery_attempts, email_outbox | Canonical fields recipient_account_id, outbox_id, lease_token; accepted outbox status ACCEPTED. | TECH-REC-001, Exact canonical names; validate against current physical and worker contracts. |
| task_queries | No reply_counter column: reply numbering uses the approved parent-locking contract. | TECH-REC-001, introductory schema delta; check current transaction specification. |

Current historical authorization is scoped to authenticated active accounts and accepted-submission relationships, with additional original-participant restrictions on private queries; see TECH-REC-002 Authorization. Historical snapshots do not create a historical employee directory. Indexes and query plans are specified but not measured. Trigger bodies, channel-specific enums, event mappings, catalog manifest and grant SQL remain deliverables, as the amendment explicitly states. No schema or migration has been applied and no database test has been executed.

Sources: `Database design/13 Technical Reconciliation/SCHEMA_CONTRACT_AMENDMENTS.md`; `Database design/15 Stage 15B Reconciliation/v1.1/HISTORICAL_TASK_CONTRACTS.md`; `Database design/04 Physical Design and Constraints/CURRENT_CORRECTIONS.md`.
