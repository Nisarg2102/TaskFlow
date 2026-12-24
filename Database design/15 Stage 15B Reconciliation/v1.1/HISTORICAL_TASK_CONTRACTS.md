# Historical task contracts

Version 1.1 · 08 December 2026 · CR-001 v2.0 · TECH-REC-002 v1.1.
These are selected technical resolutions made under the user's instruction to fulfill the approved requirements. They define the current design, not evidence of implementation. Unrelated TECH-REC-001 v1.1 contracts remain in force.

## CR-002 approved amendment — 11 December 2026

CR-002 supersedes the earlier participant-only query-read rule below. Authorized task viewers may read existing and future task queries and replies. Query creation and interaction remain subject to the current participant and lifecycle rules. A Member who reviewed a completed task retains task-specific historical access under CR-002. Existing management relationships survive role changes. Direct eligible assignee transfer under CR-003 retains the current assigner and resets the task to Assigned. Deletion of a manager requires an explicitly selected eligible successor. Earlier statements below remain historical where they conflict with this amendment.


## Authorization

Require an active authenticated account for every request. For a COMPLETED task, select its unique ACCEPTED submission s and original assignment relationship r. Let self mean viewer.id = s.submitted_by_id; managed mean viewer.id = s.reviewed_by_id (the authorized current assigner at acceptance); member_history mean s.completed_employee_role = MEMBER. Allow task read exactly when:

- Current viewer role is ADMIN; or
- self, for any current employee role; or
- Current viewer role is HEAD or HOD and (member_history or managed).

HEAD denotes the existing HOD (Head) role, not a new enum. Use the existing schema's enum literal when implementing. Management access to historical HOD/Head tasks is limited to the actual completion-time manager; this does not grant a generic HOD access to Head tasks. Role changes recalculate these predicates. A demoted manager who did not personally complete the task loses management access. An employee promoted from Member retains self access; a demoted completing HOD also retains self access. A newly appointed manager gains Member-history visibility under their current role but does not inherit management access to HOD/Head history. Former assignment, creator identity and previous review of a rejected submission alone do not grant access. Deleted identities cannot authenticate. Protected Admin/Head deletion remains prohibited by existing rules; legacy deleted Head history uses the same predicate if encountered in a verified migration.

Historical classification is the submitting employee's role at acceptance while live. If deleted before acceptance, use their final verified role captured immediately before deletion, explicitly tagged as deletion evidence. Never treat a replacement employee's role as the submitter's role. Existing role modification requires zero personally assigned unfinished tasks, so a pending submitter cannot change role through that workflow.

Private query reads require BOTH the task predicate and original query relationship participation. Admin has no override. Completed queries/replies are read-only. Query participants cannot gain task access just because they participated previously. Apply task authorization before results, pagination, filter options, counts and notification destinations.

## Completion identity and display

completedEmployee is s.submitted_by_id; reviewer is s.reviewed_by_id; historicalAssigner is r.assigner_id. The historicalAssigner filter means this original relationship assigner, not the reviewer after inherited responsibility. Show both labels when they differ. Completion Date is s.reviewed_at. Original creator is tasks.original_creator_id. UUIDs are authoritative; duplicate names are not merged. deleted indicators are derived from account_identities.deleted_at and never imply access denial.

Assignment participant snapshots describe relationship creation. Completion employee snapshots describe acceptance or the tagged deletion fallback. Assigner snapshots in an accepted submission copy the original relationship snapshots; reviewer snapshots describe the review event. These event meanings are intentionally distinct and must be exposed consistently in details and filter labels.

## Physical dictionary delta

All additions below are design specifications. No SQL has been applied. Use existing employee-role enum and TIMESTAMPTZ(3) for every added timestamp. Text names use VARCHAR(100), nonempty after trim, and never contain credentials. No new application tables are introduced.

| Table | Added or revised columns | Nullability and lifecycle |
|---|---|---|
| tasks | company_name renamed entity_name VARCHAR(150) | NOT NULL; trim, collapse whitespace, uppercase, reject empty; nonunique; mutable only under existing unfinished-task edit permissions |
| tasks | assigner_responsibility_since TIMESTAMPTZ(3) | NOT NULL; generation time initially; update only on actual current-assigner change; freeze on completion |
| tasks | creator_name_snapshot VARCHAR(100), creator_role_snapshot existing role enum | NOT NULL; capture from original creator at generation; immutable |
| account_identities | historical_name VARCHAR(100), historical_role existing role enum, historical_captured_at TIMESTAMPTZ(3) | NULL while live; set atomically immediately before deletion only when required retained task history exists; immutable once set; capture time equals deleted_at |
| assignment_relationships | assigner_name_snapshot, employee_name_snapshot VARCHAR(100); assigner_role_snapshot, employee_role_snapshot existing role enum | NOT NULL on new relationships; capture at creation; immutable; permanent IDs remain authoritative |
| completion_submissions | completed_employee_name VARCHAR(100), completed_employee_role existing role enum, employee_snapshot_at TIMESTAMPTZ(3), employee_snapshot_source TEXT | All NULL except ACCEPTED; all required when ACCEPTED; source is LIVE_AT_ACCEPTANCE or DELETION_SNAPSHOT; immutable after acceptance |
| completion_submissions | assigner_name_snapshot VARCHAR(100), assigner_role_snapshot existing role enum | Required only for ACCEPTED; copy original relationship evidence; NULL otherwise; immutable after acceptance |
| completion_submissions | reviewer_name_snapshot VARCHAR(100), reviewer_role_snapshot existing role enum | Required for ACCEPTED and REJECTED; NULL for PENDING/SUPERSEDED; capture from reviewed_by_id at reviewed_at; freeze after review |
| task_queries | author_name_snapshot VARCHAR(100), author_role_snapshot existing role enum | NOT NULL; capture from created_by_id at query creation; immutable |
| query_replies | author_name_snapshot VARCHAR(100), author_role_snapshot existing role enum | NOT NULL; capture from reply author at reply creation; immutable |

No defaults fabricate historical names, roles or times. Completion snapshot conditions are explicit null/non-null constraints, not comparisons that permit NULL. LIVE_AT_ACCEPTANCE requires employee_snapshot_at = reviewed_at and a live submitter at transaction validation. DELETION_SNAPSHOT requires evidence matching the deleted permanent identity and employee_snapshot_at = historical_captured_at <= reviewed_at. Enforce cross-table bindings through the coordinated transaction and deferred integrity checks; a CHECK alone cannot validate another row.

Permanent identity historical fields are retained only when a retained task dependency needs them; they supply deletion-before-acceptance fallback and missing live identification, not a global employee directory. Creator/query/reply event snapshots avoid depending on this fallback for normal historical display. API exposure is always through authorized tasks; do not add an unrestricted historical-identity endpoint.

## Foreign keys and protection

Keep historical identity FKs to account_identities with ON DELETE RESTRICT and ON UPDATE RESTRICT. Never point retained task history at the removable live accounts row. Retain UNIQUE(id, task_id, employee_id) on assignment_relationships and composite completion/query participant FKs from TECH-REC-001 v1.1. Existing task/relationship CASCADE actions remain usable only for eligible unfinished-task deletion; child protection must reject cascade deletion whenever the parent task is completed. Use the same parent task lock for every dependent mutation, including cleanup.

A partial unique constraint/index on completion_submissions(task_id) WHERE status = ACCEPTED enforces at most one accepted submission. Deferred checks on task and submission changes enforce exactly one accepted and zero pending for COMPLETED, and the existing status/submission matrix for unfinished tasks. Accepted submissions cannot be independently inserted without the matching completed final task state. Expected-version checks and canonical lock order apply to both rows.

When OLD task status is COMPLETED, reject DELETE and every UPDATE except the narrowly defined employee-deletion maintenance below. Prohibit updates/deletes of every submission (including rejected and superseded ones), reassignment-history row, query and reply belonging to a completed task. Relationships prohibit participant/snapshot mutation and deletion; only the closure exception below is allowed. Original task/participant identity, task UUID, readable ID and completion facts never change.

Completed employee-deletion maintenance is a restricted coordinator operation: clear current_assignee_id only if it equals the identity being permanently deleted; close that employee's still-open assignment relationship once with the existing permanent-deletion closure reason and deletion timestamp. It may increment task version and updated_at once. It cannot change current_assigner_id, assigned_at, assigner_responsibility_since, creator, business fields or any accepted/historical snapshot. If the deleted person is only the completed task's assigner, leave the permanent reference unchanged and do not transfer responsibility. Already-closed relationships remain unchanged. Deferred checks must permit this completed linkage exception while retaining accepted submission/relationship binding.

The maintenance function validates the deletion operation, identity deletion and eligible field differences in the same transaction. Runtime clients cannot self-authorize via a writable session flag. Grant narrowly scoped EXECUTE to the established deletion coordinator, revoke PUBLIC, use a fixed safe search path and separately controlled owner. Runtime/cleanup roles lack trigger-disable, table ownership, TRUNCATE and unrestricted history-write privileges. Trigger bodies, grants and migrations are future implementation artifacts that must satisfy this contract.

## Completion and employee deletion transactions

Retain TECH-REC-001 v1.1 canonical global lock order beginning with idempotency and identities/accounts before tasks; sort multiple IDs deterministically. Discover affected rows then lock and revalidate. Acceptance requires eligible current assigner, UNDER_REVIEW task, matching pending submission and expected versions. It is allowed for an unassigned pending submission whose submitter was deleted. Acquire immutable deletion evidence instead of requiring a live submitter account. Persist snapshots, ACCEPTED state, COMPLETED task, notifications, receipts, revisions and idempotent result in one commit. If live, capture the employee role/name under the account lock and use the same transaction timestamp as review. If deleted, use the validated fallback above. Missing evidence fails with HISTORY_EVIDENCE_MISSING and no partial acceptance.

Deletion captures final identity name/role before removing the live account. Preserve all pending submissions on no-transfer paths, then unassign unfinished tasks under existing rules. Transferred pending submissions become superseded and do not become completed history. Completed tasks undergo only the maintenance exception; remove credentials/sessions and revoke access in the same established deletion flow. External deletion journal durability remains governed by TECH-REC-001 v1.1.

If acceptance commits first, later deletion preserves completed history. If employee deletion commits first without transfer, subsequent acceptance uses deletion evidence. If eligible unfinished task deletion commits first, acceptance fails because the task is gone. An accepted task can never be deleted by the losing race. Duplicate acceptance returns the idempotent result without new history or counter effects.

## Recent task ordering

Keep tasks.assigned_at as the latest actual employee-assignment timestamp. Generation, reassignment to a different assignee and recovery set it; unassignment and assigner-only transfer do not. Keep assigner_responsibility_since independent: generation initializes it; assigner transfer updates it; assignee-only reassignment does not.

Assigned-to-me: current_assignee_id equals viewer; active status; existing active-task authorization. Order by assigned_at DESC, id DESC. Assigned-by-me: current_assigner_id equals viewer; active status; existing authorization, including eligible unassigned tasks. Order by GREATEST(assigned_at, assigner_responsibility_since) DESC, id DESC. Unassignment alone does not make a task newly assigned; the prior latest assignment/responsibility event remains its sort key. Limit five by default. Return that effective timestamp in the response. Completed tasks are excluded. Admin has no assigned-to-me scope.

## Query and index contracts

Dashboard repositories first apply existing active-task authorization and status IN (ASSIGNED, IN_PROGRESS, UNDER_REVIEW, REOPENED), then aggregate. Do not independently decrement counts. Keep Member dashboard semantics. No completed-count, completion-rate or completion-trend fields are returned for management dashboards. Task creation trends may remain.

History starts with tasks joined to its unique accepted submission, then applies the completed authorization predicate. Use EXISTS for extra historical relationships rather than multiplying task rows. Select filter options only from that authorized result scope. Filter by original accepted relationship assigner ID, accepted submitted_by_id, task date, accepted reviewed_at and priority. Search normalized entity_name, title and readable task_id with parameterized and consistently escaped patterns.

Index specifications to implement and measure: tasks(current_assignee_id, assigned_at DESC, id DESC) WHERE status IN active statuses; tasks(current_assigner_id, GREATEST(assigned_at, assigner_responsibility_since) DESC, id DESC) with the same predicate; completion_submissions(reviewed_at DESC, task_id DESC) WHERE status=ACCEPTED; corresponding accepted partial indexes (submitted_by_id, reviewed_at DESC, task_id DESC), (reviewed_by_id, reviewed_at DESC, task_id DESC), and (completed_employee_role, reviewed_at DESC, task_id DESC). Add assignment_relationships(assigner_id,id) for the historical assigner join if not covered. Preserve the accepted-per-task unique index. Use matching lower(entity_name) and lower(title) trigram GIN expressions for case-insensitive contains queries; task_id retains its unique lookup index. Avoid duplicate existing equivalent indexes. Verify joins, OR authorization plans and deep cursor scans with representative data; do not claim measured performance before EXPLAIN testing.

## API and pagination

GET /api/v1/tasks uses view=active by default or completed; limit integer 1..100, default 25. Completed view supports search, entityName, historicalAssignerId, completedEmployeeId, taskDateFrom/To, completedFrom/To and priority. Reject historical-only filters in active view. Treat entityName as normalized exact filter and search as contains over the three approved searchable fields. Dates are ISO dates for taskDate with inclusive date bounds; completion datetime bounds require RFC3339 offsets, normalize to UTC and use from-inclusive/to-exclusive. UI date-range selection converts start-of-first-day to start-of-day-after-last in the Asia/Kolkata business timezone and sends explicit offsets.

History order is reviewed_at DESC then tasks.id DESC. Cursor keyset comparison uses that pair. Preserve API-DES-001 success envelope: {success:true,data:[items],meta:{requestId,pagination:{limit,nextCursor,hasMore}}}; fetch limit+1 after authorization. No historical total is needed. Cursor is an authenticated opaque token binding version, viewer ID, normalized filter digest, ordering and last pair, expiring after 15 minutes. Invalid, expired or mismatched cursor returns 400 INVALID_CURSOR; do not return decoded secrets. Re-evaluate current authorization each page; role change resets the UI list. No cursor grants access or guarantees a frozen snapshot across requests.

Task details expose authorized original creator, historical assigner, completing employee, reviewer, completion timestamp, remarks, rejection history and deleted indicators with immutable IDs and event snapshots. Query content stays on separately authorized query contracts. Invisible task access returns existing 404 policy. Prohibited mutation on a visible completed task returns 409 TASK_COMPLETED_IMMUTABLE; actors lacking operation permissions remain denied under the existing policy. Do not reveal invisible state via error distinctions.

Recent-tasks scopes are assigned-to-me and assigned-by-me for Head/HOD, with existing general scope where authorized. Management completions endpoint returns pending verification information only. Replace /dashboard/companies with /dashboard/entities; management distributions remain active-only. Preserve the v1.1 GET /api/v1/operations/{operationId} recovery status contract. The full API-DES-001 source is available in API Documentation/API Documentation.rtf: 88 original operations; the companies-to-entities rename preserves that count, and OPS-03 recovery status makes 89. See API Documentation/v1.1/ENDPOINT_REGISTRY.json.

## Synchronization

Acceptance increments TASKS, WORKLOAD, COMPLETIONS and approved NOTIFICATIONS revisions for all affected authorized scopes: submitter if live, current assigner, Admin, and managers with applicable active or historical visibility. Broad existing scope revisions may safely over-invalidate; they must not carry unauthorized record counts/content. Invalidate Active Task Log, Completed Tasks, My Tasks, Managed by Me, dashboard overview/status/priority/workload and both recent lists. Never emit completed analytics for management roles.

Deletion updates authorization/employee domains and authorized task/history/filter projections; it does not blanket-hide completed tasks. Role changes update the viewer's authorization revisions and clear protected task/query/filter caches before refetch under the new role. Revalidate private queries independently even when completed task visibility remains. Revoked/deleted sessions cannot poll.

## Migration and recovery

Initial schema uses entity_name and these fields directly. An existing applied schema uses a new migration, never edited migration history: rename field, add nullable snapshot columns, backfill only from reliable event evidence, reconcile missing evidence, validate constraints, then enforce new writes and activate history access. Do not label current roles as historical. If trustworthy role/name evidence is absent, record the affected IDs and block release of the affected history feature until evidence is resolved; do not silently reintroduce blanket deleted-employee hiding or fabricate snapshots. Constraints requiring complete history cannot be marked validated with unresolved rows.

Completed tasks and all required dependencies are indefinite; operational cleanup remains as v1.1. Database backups and independently durable recovery evidence must cover acknowledged completed records and dependency data before production approval. Stage 16 must prove this protocol and restoration, not merely name an RPO. Restore may not resume user access with known missing acknowledged history. Preserve all v1.1 deletion, credential, role and identifier recovery safeguards.

## Full-folder source reconciliation

API-DES-001 §§14–18 and 139–144 confirm internal UUID paths, decimal-string version/revision fields, standard success/error envelopes, Asia/Kolkata display/date boundaries and cursor metadata under meta.pagination. Preserve existing active-view filters and offset pagination; completed view selects the new cursor contract. Validation failures use 422 VALIDATION_FAILED; malformed identifiers/cursors use the existing 400 codes. The initial standalone items envelope is superseded. Source recheck: 08 December 2026.
