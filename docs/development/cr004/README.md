# CR-004 implementation and verification

Use different browser profiles for participants. On the local Mac open [original](http://localhost:3000/chat) or [demo](http://127.0.0.1:3010/chat). Use the same environment for both participants. The environments have separate employee directories and temporary clusters.

## Workflow

1. An active employee opens Chat, searches a name or role and selects another employee. No conversation is stored by opening the composer.
2. Enter sends and Shift+Enter inserts a newline. Both layers validate the same 2,000-code-point maximum. A failed send retains its draft and retry key until the user changes the text or leaves the conversation.
3. A successful insert creates the conversation implicitly. The canonical unordered UUID pair identifies it. A repeated sender/key with different text or peer conflicts. Messages are server-timed. Receipts use a separate idempotent write.
4. Only the recipient sees a grouped notification and unread count. A notification opens a peer selection and fetches the current live history. Expired content cannot be recovered from the notification. A visible incoming message in a visible document triggers its receipt. Account changes invalidate protected caches.
5. SQL predicates and frontend timers independently remove access at expiry. Worker cleanup runs at startup and every 60 seconds in bounded batches. Account deletion requests an immediate bilateral purge after commit with worker reconciliation on failure. No chat-specific state is copied into the business journal.

## Files added

- Storage and setup in `compose.chat.yaml`, `scripts/ops/chat-env.mjs`, `packages/database/chat/init.sql` and `packages/database/src/chat.ts`.
- Contracts in `packages/contracts/src/chat.ts` and `packages/contracts/src/chat.test.ts`.
- API in `apps/api/src/modules/chat/chat.module.ts`, `apps/api/src/modules/chat/chat.service.ts` and `apps/api/test/cr004-chat.spec.ts`.
- Cleanup in `apps/worker/src/jobs/chat-cleanup.ts` and `apps/worker/src/jobs/chat-cleanup.test.ts`.
- Web route in `apps/web/app/(protected)/chat/page.tsx`. Components in `apps/web/src/features/chat/` include `chat-state.tsx`, `chat-view.tsx`, `identity.tsx` and `thread.tsx`.
- Test helpers in `tests/e2e/chat-storage.ts`, `tests/e2e/chat-checks.ts` and `tests/e2e/chat-capacity.ts`.
- [Owner specification](<../../../Task Document/CR-004 Internal Employee Chat.md>), [OpenAPI](<../../../API Documentation/v1.1/CR-004.openapi.json>), this report and [desktop](desktop.png) and [mobile](mobile.png) Chromium captures. All captured message content is synthetic.
- Local ignored configuration `.env.chat` generated with random secrets. Never commit it.

## Existing files updated

| Area | Paths relative to repository root |
|---|---|
| Launchers and exports | `package.json`, `apps/api/package.json`, `apps/worker/package.json`, `scripts/demo/start.mjs`, `packages/database/src/index.ts`, `packages/contracts/src/index.ts` |
| Services | `apps/api/src/app.module.ts`, `apps/api/src/infrastructure/database/database.module.ts`, `apps/api/src/infrastructure/logging/request-logging.interceptor.ts`, `apps/api/src/modules/auth/session-resolver.middleware.ts`, `apps/api/src/workflows/employee-deletion.coordinator.ts`, `apps/worker/src/worker.module.ts` |
| UI | `apps/web/src/components/layout/protected-route-shell.tsx`, `apps/web/src/components/navigation/role-navigation.tsx`, `apps/web/src/features/notifications/notification-bell.tsx`, `apps/web/src/features/notifications/notifications-view.tsx` |
| Regression | `apps/web/src/components/foundation.test.tsx`, `apps/api/test/cr002-deletion-gate.spec.ts`, `tests/e2e/auth004.spec.ts`, `tests/e2e/batch07-fullstack-integration.spec.ts` |
| Design | `CURRENT_REQUIREMENTS.md` in Task Document, API Documentation, System Architecture(HLD), System Architecture(LLD), Security Architecture and Design, and Non functional Requirements. Also `Database design/README.md`, `API Documentation/v1.1/API_DES_001_REVISED_v1.1.md`, `API Documentation/v1.1/ENDPOINT_REGISTRY.json` and `docs/operations/BACKUP_AND_DISASTER_RECOVERY.md` |
| Development records | Under `docs/development` the document index, requirements matrix, conflict, API, database, test, security and risk registers, decision log, implementation plan, blockers, development status, current task, changelog and session handover |

## Local evidence

- The [operation registry](<../../../API Documentation/v1.1/ENDPOINT_REGISTRY.json>) matches all 101 Nest method/path pairs. Six new operations. No persistent business notification or schema changes.
- A PostgreSQL 18 Testcontainers fixture ran a business pg_dump while synthetic messages were present, checked for a unique text marker and restored into a separate database. The six accounts returned and the chat table was absent. Local inspection confirmed tmpfs, unlogged storage, minimal WAL, no senders and archiving off. No physical erasure claim.
- The separate capacity run used 500 accounts and 100 authenticated sessions. Across a short staggered workload each session sent once, requested history five times, and requested unread and conversation lists twice each. Chat p95 was 168 ms for 1,000 requests. Business p95 was 145 ms for 200 simultaneous business requests and 243 ms for a 100-request baseline burst. Different arrival patterns preclude a speedup claim. Two worker jobs cleared 5,000 expired fixtures and reconciled an orphan in 59 ms. See [test register](../TEST_REGISTER.md).
- Production gate CHAT-INFRA-004 remains open. Local Node/Playwright load exercises are short samples. A sustained hosted load and resource study, infrastructure exclusions, and independently witnessed recovery remain outstanding. Real devices and screen readers have not been certified. [Recovery instructions](../../operations/BACKUP_AND_DISASTER_RECOVERY.md).
