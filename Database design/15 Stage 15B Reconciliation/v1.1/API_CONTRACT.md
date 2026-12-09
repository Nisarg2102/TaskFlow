# CR-001 affected API contracts

Revision 1.1 · CR-001 v2.0 · TECH-REC-002 v1.1 · 08 December 2026.
This is the affected-operation inventory, an affected-operation companion to the complete API-DES-001 revision in API Documentation/v1.1. The detailed payload, access, pagination and error semantics are normative in HISTORICAL_TASK_CONTRACTS.md. Every operation retains existing authentication, CSRF where applicable, rate limits and write idempotency/version requirements.

| Method | Path | Current contract |
|---|---|---|
| POST | /api/v1/tasks | entityName required; title/taskDate/description/assigneeId required; priority defaults NORMAL. Existing assignment eligibility and date rules apply. |
| GET | /api/v1/tasks | active default or completed view; authorized search/filters; completed keyset response using success/data/meta.pagination, including nextCursor/hasMore. |
| GET | /api/v1/tasks/{taskId} | Authorized details with event-specific historical identities; 404 when invisible; no query content without separate query authorization. |
| DELETE | /api/v1/tasks/{taskId} | Reject visible COMPLETED tasks with 409 TASK_COMPLETED_IMMUTABLE after actor permission checks; retain existing eligible unfinished deletion rules. |
| GET | /api/v1/dashboard/overview | Admin/Head/HOD active totals only; no completed analytics fields; Member behavior unchanged. |
| GET | /api/v1/dashboard/distributions | Authorized management active status, priority and entity distributions; Member behavior unchanged. |
| GET | /api/v1/dashboard/trends | Management task-generation trends permitted, completion trends absent; Member behavior unchanged. |
| GET | /api/v1/dashboard/completions | Management pending verification only; no completed-count/rate/history analytics; Member behavior unchanged. |
| GET | /api/v1/dashboard/recent-tasks | Head/HOD assigned-to-me or assigned-by-me; existing general scope where authorized; default five. |
| GET | /api/v1/dashboard/entities | Replaces companies endpoint; authorized entity-based aggregation; management scope active-only. |
| GET | /api/v1/operations/{operationId} | Preserve v1.1 recovery status contract, original authorized actor and safe pending/result response. |

There are 11 distinct method/path pairs in this affected inventory. The task-details path is the selected read counterpart to the supplied task deletion path. For this reconciled contract, path parameter taskId is the internal task UUID, validated as UUID; the readable TASK-000001 value is returned as taskId in the response and searched through the list contract. Document this path-versus-response distinction in OpenAPI; never guess between the two formats. The original registry is verified at 88 operations; the complete reconciled registry has 89 after adding OPS-03. See API Documentation/v1.1/ENDPOINT_REGISTRY.json. Every other task mutation path, regardless of method/path spelling, must share the completed-state guard; absence from this affected list does not authorize editing completed tasks.

Completed list item shape: id (UUID), taskId (readable string), entityName, title, taskDate (ISO date), priority, status=COMPLETED, createdAt, completedAt (RFC3339 UTC), historicalAssigner, completedEmployee, completionReviewer. Each person is {id,name,role,deleted}; names/roles use the documented event snapshot, not current profile values. completedEmployee additionally includes snapshotSource and snapshotAt to distinguish deleted-submitter fallback. Details add description, completionRemarks, originalCreator and authorized relationship/reassignment/rejection history. Query/reply contents remain separate.

Filter choices are generated within the same historical task authorization predicate. For one identity with multiple event names, return distinct identity-plus-label options or an ID option with event labels; do not substitute an unverified current or global historical name. Filtering always uses identity ID. Current viewer permissions govern every request and every page.

Completion response is observable only after the transaction commits. Repeated acceptance returns the stored idempotent result; it never creates a duplicate task. Schema validation rejects removed companyName in the new canonical request rather than silently accepting two conflicting names. Existing applied deployments must coordinate API/frontend/schema version rollout before removing the old contract; no deployment is performed here.

## Confirmed source conventions

Use API-DES-001 v1.1 for all 89 operations. Preserve {success,data,meta}; completed collection data is an array and pagination metadata lives under meta.pagination with limit/nextCursor/hasMore. Versions/revisions remain decimal strings. UUID paths are confirmed by source §14. Asia/Kolkata is the UI business timezone. Active-list ownership, assignment-state, date, sort and offset filters are retained.
