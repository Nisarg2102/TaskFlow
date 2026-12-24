# CR-004 — Internal Employee Chat System

## 1. Owner-approved change request

Introduce an Internal Employee Chat System into TaskFlow.

The purpose of this functionality is temporary communication and information sharing between employees across all four roles.

This is not a permanent messaging platform, document-sharing system, task management system or communication archive.

All chat messages shall expire individually after 24 hours from their successful creation.

No permanent chat history or chat message backup is required.

Implement this change as CR-004 while preserving all existing approved requirements, including CR-001, CR-002, CR-003 and AUTH-004.

## 2. Existing architecture review

Before implementation, inspect the existing repository, architecture, database schema, API contracts, authorization policies, notification system, frontend components, synchronization mechanisms, background worker and backup/recovery contracts.

Identify the existing components that can be reused.

Update the existing development control records.

Do not restart the project, recreate existing functionality or introduce unnecessary architectural changes.

## 3. Approved functional requirements

Implement:

- Personal one-to-one employee chat.
- Cross-role messaging.
- Employee directory.
- Employee search.
- Plain-text messages.
- Maximum message length of 2,000 characters.
- Message timestamps.
- Read receipts.
- Unread message counts.
- Recent conversations.
- Sidebar Chat navigation.
- Sidebar unread message indicator.
- In-app chat notifications.
- Polling-based synchronization.
- Automatic message expiration after 24 hours.
- Permanent logical deletion from live storage.
- Exclusion of chat content from permanent backups.

## 4. Explicitly excluded functionality

Do not implement:

- Group chats.
- Self-messaging.
- Document uploads.
- File attachments.
- Image uploads.
- Video uploads.
- Audio messages.
- Voice calls.
- Video calls.
- Screen sharing.
- Online/offline indicators.
- Last-seen indicators.
- Typing indicators.
- Message editing.
- Manual message deletion.
- Delete for me.
- Delete for everyone.
- Message forwarding.
- Message export.
- Message archiving.
- Email notifications for chat.
- Browser push notifications.
- Permanent chat history.
- Administrative conversation monitoring.
- AI-generated replies.
- Message recovery functionality.

Do not add unapproved messaging features.

## 5. Role eligibility

Chat shall be accessible to:

- Admin.
- HOD (Head).
- HOD.
- Member.

Every active, approved employee may communicate with any other active, approved employee, regardless of organizational hierarchy.

Admin may communicate with HOD (Head), HODs and Members.

HOD (Head) may communicate with Admin, HODs and Members.

HODs may communicate with Admin, HOD (Head), other HODs and Members.

Members may communicate with Admin, HOD (Head), HODs and other Members.

Self-messaging is prohibited.

Pending registration applicants, rejected applicants, deleted employees and unauthenticated users must not access chat.

## 6. Chat privacy and authorization

Only the sender and receiver of a personal conversation may access its messages.

No organizational role grants unrestricted chat visibility.

Admin and HOD (Head) must not be able to access conversations between other employees.

Existing task visibility, task management permissions and Task Query permissions must not grant chat access.

Enforce participant-based authorization on every relevant backend operation.

Do not rely on frontend action visibility as an authorization mechanism.

Prevent IDOR, manipulated conversation identifiers, manipulated employee identifiers, unauthorized message retrieval and unauthorized read-receipt updates.

Do not introduce administrative message inspection, impersonation or chat monitoring functionality.

## 7. Sidebar navigation

Add a Chat navigation item to the existing sidebar for all four roles.

Use the existing Lucide icon system and a suitable MessageCircle or MessagesSquare icon.

Display the total number of unexpired unread incoming messages beside the Chat navigation item.

Hide the unread badge when the count is zero.

Preserve all existing navigation items and role-specific pages.

The proposed route is /chat, subject to existing route conventions.

Do not create separate chat implementations for individual roles.

## 8. Chat page design

Use the existing TaskFlow white and maroon design system.

Implement a responsive two-panel chat interface within the existing application layout.

The left panel shall contain:

- Messages heading.
- Employee search.
- New conversation initiation.
- Recent conversations.
- Employee name.
- Employee role.
- Initial-based avatar using existing components.
- Latest unexpired message preview.
- Latest message timestamp.
- Unread message count.
- Selected conversation highlighting.

The right panel shall contain:

- Selected employee name.
- Selected employee role.
- Initial-based avatar.
- Temporary message retention notice.
- Conversation message history.
- Incoming message bubbles.
- Outgoing message bubbles.
- Message timestamps.
- Read receipts.
- Plain-text message input.
- Send button.

Display a clear notice:

"Messages automatically disappear after 24 hours."

Do not display attachment, upload, microphone, call, video, edit, forward or manual deletion controls.

## 9. Employee directory

Provide access to all active, approved employees across all four roles.

Exclude the currently authenticated employee from recipient selection.

Allow searching by employee name and role.

Display only the employee information required for chat identification.

Do not expose email addresses, private profile information, authentication information or unrelated employee data through the chat directory.

Reuse existing employee identity and authorization services.

Do not create duplicate employee accounts or a separate chat identity system.

## 10. Conversation creation

A personal conversation represents one unique pair of employees.

Ensure that both participants access the same conversation.

Prevent duplicate conversations when both employees initiate communication simultaneously.

Opening an employee from the directory must allow immediate message composition.

Do not require recipient approval or conversation acceptance.

Avoid permanently storing empty conversation records.

Create or reuse temporary conversation metadata as required when the first message is successfully sent.

When all messages in a conversation expire, remove its empty conversation metadata and recent-conversation entry.

The employee must remain available through the directory for starting another conversation.

## 11. Message composition and validation

Support plain-text messages only.

The maximum message length is 2,000 characters.

Apply equivalent frontend and backend validation.

Reject:

- Empty messages.
- Whitespace-only messages.
- Messages exceeding 2,000 characters.
- Invalid recipients.
- Self-messaging.
- Unauthorized conversation identifiers.
- File and attachment payloads.

Preserve legitimate multiline text.

Render all message content as safe plain text.

Never execute HTML, JavaScript or embedded markup supplied in a message.

Do not generate external URL previews or retrieve external content from messages.

Use Enter to send and Shift+Enter for a new line, with accessible alternatives.

Prevent accidental duplicate submissions.

Do not clear the message input permanently until successful submission is confirmed or the existing safe optimistic-update mechanism can recover failed input.

## 12. Message sending

When an employee sends a message:

1. Authenticate the current session.
2. Validate the sender's eligibility.
3. Validate the recipient's eligibility.
4. Validate participant authorization.
5. Validate message content.
6. Resolve or create the unique personal conversation.
7. Generate the server-authoritative message identifier.
8. Generate the server-authoritative sent timestamp.
9. Calculate the expiration timestamp as sent timestamp plus exactly 24 hours.
10. Persist the message in temporary chat storage.
11. Update temporary conversation information.
12. Make the message available to the recipient.
13. Update unread indicators.
14. Make the temporary in-app notification available.

Use transactional consistency wherever the storage architecture permits.

Use a retry-safe message identifier or equivalent idempotency mechanism.

Do not create duplicate messages when a request is retried after a network failure.

Any chat-specific idempotency record must not outlive the associated message.

## 13. Message timestamps

Use server-authoritative UTC timestamps for storage and expiration calculations.

Display timestamps using the existing TaskFlow timezone policy.

Do not trust client-supplied timestamps for retention decisions.

Message expiration must be calculated from successful server-side creation.

Reading a message, reopening a conversation, logging out, restarting the application or sending another message must not extend its lifetime.

## 14. Read receipts

Support sent and read indicators for outgoing messages.

A message is considered sent only after successful server persistence.

A message is considered read when the authorized recipient opens the relevant conversation and the message is displayed within the active, visible conversation.

Do not mark messages as read merely because background polling retrieved them.

Do not mark messages as read when the browser tab is hidden.

Only the intended recipient may mark incoming messages as read.

Read operations must be idempotent.

Do not introduce permanent read-receipt history.

Read receipts must expire and be deleted with their associated messages.

## 15. Unread message counts

Calculate unread counts using unexpired incoming messages that have not been read.

Provide:

- Total sidebar unread count.
- Individual conversation unread counts.

Do not include outgoing messages.

Do not include expired messages.

Update counts after:

- Receiving a message.
- Reading a message.
- Message expiration.
- Employee eligibility changes.
- Session changes.

Unread counters must not become negative or remain stale after expiration.

## 16. In-app chat notifications

Support sidebar unread indicators and temporary in-app notifications.

Notify only the intended recipient.

Do not notify unrelated management accounts or other employees.

Use the existing notification interface where appropriate, but do not persist chat notifications in the permanently backed-up business notification storage.

Chat notifications may be presented through a temporary notification source merged into the existing notification interface.

Use a safe generic notification such as:

"New message from [Employee Name]"

Do not include message content in permanent notification records, email payloads, application logs or analytics.

Clicking a chat notification must open the corresponding authorized conversation.

Revalidate authorization and message expiration before displaying the destination.

If the associated message has expired, do not display or restore its content.

Chat notifications must expire no later than their associated messages.

Reading a chat message must reconcile its corresponding notification state.

Preserve all existing business notification behaviour.

Do not send chat emails or browser push notifications.

Reconcile the new temporary chat event with the existing notification event registry.

## 17. Message retention

Every message has an independent lifetime of exactly 24 hours from its successful creation.

Example:

Message A sent at 10:00 AM expires at 10:00 AM the following day.

Message B sent at 11:00 AM expires at 11:00 AM the following day.

Message B must not extend the lifetime of Message A.

Expiration applies regardless of whether the message has been read.

At expiration, the message must become inaccessible through every frontend and backend operation.

All message retrieval, conversation preview, unread count, read receipt and notification operations must enforce the expiration timestamp.

Do not depend solely on scheduled physical deletion to enforce accessibility.

## 18. Automatic cleanup

Reuse the existing background worker architecture.

Implement a dedicated chat expiration cleanup operation.

Recommended initial cleanup interval: 60 seconds.

Delete expired message rows in bounded batches using indexed expiration timestamps.

Remove associated:

- Message content.
- Message-specific metadata.
- Read receipts.
- Temporary notifications.
- Chat-specific idempotency records.
- Other message-specific temporary state.

Remove empty conversation records when no unexpired messages remain.

Ensure cleanup is safe when multiple worker instances execute concurrently.

Ensure cleanup is idempotent and recoverable after interruption.

Perform startup catch-up cleanup after worker downtime.

Monitor cleanup health and expiration backlog without logging message content.

Expired messages must remain inaccessible even when the cleanup worker is temporarily unavailable.

Document the distinction between exact 24-hour accessibility expiration and the bounded physical deletion interval.

## 19. Backup and recovery exclusion

The owner does not require chat backups or permanent message history.

Chat content and message-specific history must not be included in the ordinary 30-day TaskFlow backup policy.

Preserve all existing backup, PITR and recovery requirements for the main application database.

Evaluate an isolated temporary PostgreSQL storage configuration or another compatible isolated ephemeral storage mechanism.

Verify actual hosting-provider backup behaviour, including:

- Logical database backups.
- Physical PostgreSQL backups.
- WAL archives.
- Point-in-time recovery.
- Server snapshots.
- Automated cPanel backups.
- Replication retention.
- Disaster recovery copies.

Do not assume that a separate database or schema automatically excludes chat data from physical backups.

Do not silently weaken the main application database durability or recovery requirements.

Do not introduce a new paid infrastructure service or change the finalized technology stack without owner approval.

If the existing hosting infrastructure cannot satisfy the approved chat retention and backup exclusion requirements, record the exact infrastructure blocker and propose compatible alternatives.

Do not claim that chat data is permanently unrecoverable after 24 hours unless the storage and recovery architecture actually supports that guarantee.

Ordinary SQL deletion alone does not prove physical erasure from disk, WAL or storage snapshots.

If temporary chat storage is lost during a failure, do not restore expired messages or reconstruct chat history from another application module.

Any exceptional recovery process must purge expired chat data before enabling access.

## 20. No permanent message traces

Do not retain expired chat content or message-specific history in:

- Main business tables.
- Permanent notification records.
- Application logs.
- Security logs.
- Analytics systems.
- Error monitoring payloads.
- Request body logs.
- Search indexes.
- Persistent browser storage.
- Service worker caches.
- CDN caches.
- Database backups.
- Export files.
- Permanent audit history.
- Permanent idempotency records.

Operational metrics may contain non-content aggregate counts, latency, cleanup health and error statistics, subject to the existing monitoring policy.

Do not retain message-specific identities, content or conversation history in permanent operational metrics.

Preserve required existing authentication and security monitoring without recording message bodies.

## 21. Database design

Reuse the existing employee identity model.

Propose the minimum required temporary chat entities.

A suitable logical model includes:

ChatConversation:

- Internal UUID identifier.
- Canonically ordered participant identifiers.
- Temporary creation timestamp.

ChatMessage:

- Internal UUID identifier.
- Conversation identifier.
- Sender identifier.
- Plain-text content.
- Sent timestamp.
- Expiration timestamp.
- Nullable read timestamp.
- Retry-safe client message identifier where required.

Temporary chat notifications may be derived from message state or stored in the same temporary retention boundary.

Avoid unnecessary permanent metadata.

Enforce unique employee pairs.

Enforce participant integrity and sender eligibility.

Index conversation retrieval, unread message retrieval and expiration cleanup.

Where separate storage prevents ordinary cross-database foreign keys, define explicit application-level identity validation and deletion reconciliation.

Use non-destructive migrations.

Do not reset, reseed or delete existing business data.

Update the database schema register and relevant design documentation.

## 22. API design

Create a dedicated Chat module in the existing NestJS modular monolith.

Define the minimum API operations required for:

- Employee directory retrieval.
- Conversation list retrieval.
- Authorized conversation message retrieval.
- Message sending.
- Marking messages as read.
- Unread count retrieval.

Reuse existing synchronization and notification interfaces where suitable.

Exact endpoint paths must follow existing API conventions.

Avoid unnecessary duplicate operations.

Do not create message edit, manual deletion, export, archive or administrative inspection endpoints.

Use pagination or cursor-based incremental retrieval for message history.

Apply authentication, authorization, CSRF protection, request validation, rate limiting and no-store response policies.

Update OpenAPI and reconcile the actual API operation inventory.

## 23. Polling and synchronization

Use the existing TanStack Query architecture.

Do not introduce WebSockets, Redis or additional real-time infrastructure for this change.

Recommended initial polling configuration:

- Active conversation: every 2 seconds.
- Conversation list: every 5 seconds.
- Sidebar unread counts: every 5 seconds.
- In-app chat notifications: integrate with the existing notification synchronization without unnecessary duplicate polling.

Pause unnecessary polling when the browser tab is hidden or offline.

Refresh relevant chat state on focus and reconnection.

Invalidate relevant queries after successful message sending and read operations.

Use incremental message retrieval where possible.

Prevent stale responses from restoring expired messages.

Remove expired messages from visible client state based on server-authoritative expiration information.

Do not store chat content in localStorage, sessionStorage or persistent query caches.

Clear chat caches on logout, session replacement or account changes.

Preserve existing account-scoped cache isolation.

Validate polling load against the existing 100-concurrent-user performance target.

## 24. Employee deletion and role changes

When an employee is deleted:

- Revoke their chat access immediately.
- Remove them from the eligible employee directory.
- Prevent new messages to or from the deleted employee.
- Prevent deleted-account sessions from accessing chat.
- Reconcile temporary chat records without restoring deleted identities.

Existing role changes between HOD and Member must not unnecessarily remove chat access because all four roles have equal messaging eligibility.

Preserve the same employee identity across role changes.

Update displayed role information accordingly.

Do not allow a newly registered account using a previously deleted employee's email to inherit that employee's chat history.

Use stable account or employee identifiers rather than email addresses for chat identity.

The recommended deletion policy is to remove conversations and associated temporary messages involving a deleted employee immediately. Reconcile this exceptional early-deletion policy with the existing employee deletion contract before implementation.

## 25. Security requirements

Apply existing TaskFlow security standards.

Protect against:

- Unauthorized conversation access.
- IDOR.
- Cross-account data leakage.
- Stored XSS.
- CSRF.
- SQL injection.
- Message flooding.
- Automated spam.
- Duplicate submissions.
- Session misuse.
- Deleted employee access.
- Stale authorization.
- Expired message retrieval.
- Sensitive data leakage through logs.
- Persistent browser caching.
- Unauthorized notification destinations.

Apply reasonable chat-specific rate limiting consistent with existing security policies.

Use HTTPS and existing secure session handling.

Do not claim end-to-end encryption unless it is separately designed, implemented and approved.

Do not introduce message content monitoring or moderation functionality without approval.

## 26. Responsive design and accessibility

Maintain the existing TaskFlow white and maroon theme.

Desktop:

- Employee/conversation panel on the left.
- Active conversation on the right.
- Independently scrollable message history.
- Message composer fixed within the chat layout.

Mobile:

- Conversation list as the initial view.
- Selected conversation as a dedicated view.
- Accessible back navigation.
- Message composer usable with the mobile keyboard.

Support existing light/dark theme behaviour where applicable.

Preserve WCAG 2.2 AA requirements.

Provide keyboard navigation, accessible labels, visible focus indicators, sufficient contrast and accessible message status indicators.

## 27. Empty, loading and error states

Implement:

- No conversation selected.
- No recent conversations.
- No matching employees.
- No unexpired messages.
- Loading conversations.
- Loading messages.
- Sending message.
- Message send failure.
- Network unavailable.
- Recipient no longer eligible.
- Session expired.
- Conversation no longer available.
- Expired notification destination.

Use the existing shared UI components.

Do not expose internal exceptions, database errors or sensitive identifiers to users.

## 28. Functional testing

Perform actual live browser tests using separate authenticated browser contexts for Admin, HOD (Head), multiple HODs and multiple Members.

Verify every permitted cross-role messaging combination.

Verify:

- Sidebar Chat access for all four roles.
- Employee search.
- Conversation creation.
- Sending and receiving messages.
- Multiline messages.
- Character limit enforcement.
- Empty message rejection.
- Read receipts.
- Unread counts.
- In-app notifications.
- Notification redirects.
- Multiple simultaneous conversations.
- Conversation ordering.
- Duplicate conversation prevention.
- Retry-safe message sending.
- Browser refresh.
- Logout and login.
- Multiple browser tabs.
- Network interruption and reconnection.
- Responsive layout.
- Keyboard accessibility.

Verify that excluded functionality is not exposed.

## 29. Authorization testing

Test unauthorized access through both browser and direct API requests.

Include:

- Admin attempting to read two other employees' conversations.
- HOD (Head) attempting unauthorized conversation access.
- HOD attempting unauthorized conversation access.
- Member attempting unauthorized conversation access.
- Manipulated conversation identifiers.
- Manipulated sender identifiers.
- Manipulated recipient identifiers.
- Unauthorized read-receipt updates.
- Self-messaging.
- Pending applicant access.
- Rejected applicant access.
- Deleted employee access.
- Unauthenticated access.
- Stale sessions.
- Role changes during active conversations.

All unauthorized operations must fail safely.

## 30. Retention and cleanup testing

Test using controlled server time in isolated test environments.

Verify:

- Message availability before expiration.
- Message inaccessibility exactly at the expiration boundary.
- Physical deletion within the configured cleanup interval under healthy operation.
- Unread message expiration.
- Read message expiration.
- Independent expiration of multiple messages.
- No expiration extension after new messages.
- Removal of read receipts.
- Removal of chat notifications.
- Removal of message-specific idempotency records.
- Removal of conversation previews.
- Removal of empty conversations.
- Removal of expired frontend cache entries.
- Expired message rejection through direct API access.
- Worker restart and catch-up cleanup.
- Concurrent cleanup workers.
- Cleanup interruption and retry.
- Application restart.
- Server clock and timezone handling.

Do not modify the production system clock.

Use controlled test fixtures and isolated test data.

## 31. Backup and recovery testing

Verify the actual backup exclusion boundary.

Confirm that chat content is not present in ordinary TaskFlow logical backups.

Verify provider-level physical backup, WAL, snapshot and recovery behaviour.

Test recovery procedures in an isolated environment.

Confirm that expired chat messages cannot reappear in the software after restoration.

Confirm that existing task, employee, authentication and business notification recovery requirements remain intact.

Do not represent mocked backup tests as evidence of actual hosting-provider backup exclusion.

Record infrastructure limitations and unresolved physical-erasure guarantees explicitly.

## 32. Performance testing

Validate the feature against the existing capacity requirements:

- 500 registered employees.
- 100 peak concurrent users.

Test:

- Concurrent message sending.
- Concurrent conversation polling.
- Unread count polling.
- In-app notification synchronization.
- Message history retrieval.
- Cleanup of large expired-message batches.
- Database resource usage.
- API latency.
- Background worker health.

Ensure chat does not significantly degrade existing dashboard, task, authentication or notification performance.

Tune polling, indexing and cleanup batch sizes using measured results.

Do not claim production capacity without actual test evidence.

## 33. Regression protection

Preserve all existing functionality, including:

- Authentication.
- Google account linking.
- Registration approval.
- Protected accounts.
- Employee management.
- Task generation.
- Task reassignment.
- Task transfer.
- Task completion and verification.
- Task Queries.
- Task Log.
- Dashboard analytics.
- Existing notifications.
- CR-001.
- CR-002.
- CR-003.
- AUTH-004.

Do not combine Chat with Task Queries.

Do not change existing task permissions or workflows.

Execute relevant regression tests.

## 34. Documentation

Update existing authoritative documentation and development control records.

Include:

- CR-004 owner-approved requirements.
- Functional requirements.
- Role permission matrix.
- Chat workflows.
- HLD.
- LLD.
- Database design.
- API contracts.
- OpenAPI.
- Notification event registry.
- Security requirements.
- Data retention policy.
- Backup and recovery policy.
- Requirements traceability.
- Implementation plan.
- Decision log.
- Test register.
- Security register.
- Risk register.
- Blockers.
- Development status.
- Changelog.
- Session handover.

Reuse existing documentation structures rather than creating unnecessary duplicate documents.

## 35. Implementation execution

Execute CR-004 in the following implementation batches:

Batch CR004-01: Requirements reconciliation, architecture, database, API, notification and retention contracts.

Batch CR004-02: Temporary storage, backend APIs, authorization, read receipts, notifications and cleanup worker.

Batch CR004-03: Sidebar, chat interface, employee directory, polling, synchronization and responsive design.

Batch CR004-04: Live functional testing, security testing, retention testing, performance testing, backup verification and regression testing.

Continue through approved and technically compatible implementation work without repeatedly requesting approval for already finalized business decisions.

If a genuine infrastructure limitation or unresolved business conflict exists, record it and continue unaffected work.

Do not silently substitute permanent backed-up storage for the approved temporary chat retention model.

Do not stop after producing an implementation plan.

Implement the approved feature and execute actual tests.

## 36. Final acceptance criteria

CR-004 is functionally complete when:

- All four roles can communicate privately with eligible employees.
- Only conversation participants can access messages.
- Text-only messaging works.
- The 2,000-character limit is enforced.
- Read receipts work.
- Sidebar unread counts work.
- Temporary in-app notifications work.
- Messages become inaccessible exactly 24 hours after creation.
- Expired messages and associated temporary metadata are automatically deleted.
- No permanent message history is retained.
- Chat content is excluded from ordinary permanent backups.
- Existing application functionality remains unaffected.
- Required functional, authorization, retention and regression tests pass.

Production readiness additionally requires verified hosting compatibility, backup exclusion evidence, cleanup reliability and performance evidence.

## 37. Final implementation report

Provide:

- Implemented functionalities.
- Files created and modified.
- Database changes.
- API changes.
- Updated operation count.
- Notification changes.
- Retention implementation.
- Backup exclusion architecture.
- Security controls.
- Actual test results.
- Live browser screenshots.
- Performance results.
- Regression results.
- Unresolved blockers.
- Remaining infrastructure requirements.

Do not invent implementation evidence or claim production readiness when required verification remains incomplete.