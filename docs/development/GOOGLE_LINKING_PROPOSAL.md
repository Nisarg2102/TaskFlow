# AUTH-004 — secure Google association contract

## AUTH-004 — Owner decision of 12 December 2026

Admin, HOD (Head), HOD and Member have equal eligibility to link their own Google identity under My Profile → Account Security → Sign-in Methods. This supersedes any role-only exclusion for protected accounts. No role can link another person's identity. Preserve the local password and allow either login method on the same account. Keep identity, permissions, role, protected status, registration history, tasks and all unrelated protected-account restrictions. Never provision a second Admin or Head, promote an applicant or bypass approval. Unlinking is outside scope.

Require explicit intent, successful local credential verification, a verified Google identity and explicit confirmation. Email equality alone grants no access. Bind to the authenticated account and session, enforce identity uniqueness, reject replay and apply the same security journal guarantees for every role. Preserve existing session scope. The owner approved the following contract and both notification channels.

## Approved technical contract

POST /api/v1/auth/google/link requires LINK intent. The existing Google callback validates the attempt without associating accounts. POST /api/v1/auth/google/link/confirm accepts attemptId and PREVIEW, CANCEL or CONFIRM. Only CSRF-protected CONFIRM writes the association. See API Documentation/v1.1/AUTH-004.openapi.json.

Require local password reauthentication within five minutes through confirmation. Bind the single-use attempt to session, account, version, proof, state, nonce and PKCE. Protect sensitive context with encryption. Validate signature, issuer, audience, expiry, nonce and matching verified email. Enforce provider subject and account uniqueness under transaction locks. Reject stale, revoked, replayed and restricted sessions.

Prepare the independent journal before mutation. Atomically associate the identity, advance account version, revoke prior sessions, issue a replacement within the original lifetime and scope, and queue one owner-only Account Security notification and one email via the outbox. Finalize after commit. For HTTP 202 use GET /api/v1/operations/{operationId} to reconcile the journal using the committed receipt without repeating association.

Owner approved GOOGLE_ACCOUNT_LINKED once per committed link. Use the title “Google account linked” and message “Google sign-in was added to your TaskFlow account. If this wasn’t you, contact your administrator.” Exclude identity details.

Migration 20261212164000_auth004_google_link adds google_link_attempts, a unique nullable link_operation_id on google_identities and GOOGLE_ACCOUNT_LINKED. Both local databases passed all seven migration checksum checks and retained identical digests for the 25 original tables across their existing columns.

Implemented and tested with an isolated Google adapter. Owner deferred live four-role Google verification. Stage 16 independent journal integration and a provider-backed recovery drill remain production gates.

## Historical proposal (superseded by the contract above)

Role eligibility is approved for Admin, Head, HOD and Member. Only the authenticated account may be targeted. Existing login and reauthentication remain separate from linking. POST /auth/google/link and POST /auth/google/link/confirm, callback continuation, database attempt storage, five-minute proof limit, matching-email restriction, session rotation and notification handling remain proposals. No additional route is approved or registered by this decision.

## Source and problem

Registration Exceptional Workflow §§15–16 requires an employee with an existing local account to prove ownership before linking an authenticated Google identity; email equality alone is insufficient. Technology Stack §8.4 includes secure linking. API-DES-001 v1.1 §§27,42 and45 define login, registration and reauthentication but do not specify a linking continuation. DB-DES-003 §§11–13 permits one local credential and one Google association on a live account, with uniqueness on account_id and (provider_issuer, provider_subject). TECH-REC-001 CONTRACT_COMPLETION, Security state changes, requires an independent journal intent for Google association changes.

## Recommended continuation for review

1. After a Google login collision, give a generic safe message directing the person to authenticate to the existing account using its local credential. Do not reveal whether an account exists to unauthenticated callers. Use its ordinary restricted applicant or employee scope as applicable; do not grant new business access.
2. Require explicit linking intent and recent successful local-credential verification for the same current account. Existing reauthentication freshness and rate limits apply. Confirm the user's selection before initiating a Google authorization with an intent bound to that session, account, authenticated context, CSRF state, nonce, PKCE verifier, expiration and a single-use attempt. Do not carry raw password or tokens to the browser or logs.
3. On callback, verify the OIDC issuer, audience, signature, expiration, nonce, verified email and session/intent bindings. Bind the verified (issuer, subject) to the already-authenticated account only when account eligibility and the existing email-collision policy remain satisfied. Email equality is a discovery signal, never proof of existing-account ownership. No redirect may promote a restricted applicant to employee.
4. Before the association mutation, create the prescribed PREPARED external security-journal intent with a digest of non-secret association identity and account version. Under canonical lock ordering, recheck the account, session, current local credential proof, prior provider binding and uniqueness. Insert the association and required effects atomically. Finalize the journal after local commit; if external finalization is unresolved, preserve the committed association, expose only the safe pending status and reconcile without rerunning. If PREPARED cannot be confirmed, fail before local mutation. Preserve account identity, status, role, registration history and tasks.
5. The exact route shape, additional CSRF-protected confirmation operation, attempt storage/replay mechanism, session rotation and notification event are not specified in current contracts. Do not invent a new notification recipient or treat an OAuth GET callback as authorization to mutate without a reviewed CSRF-safe interaction. Decide whether to extend the current OAuth routes with an explicit intent plus a POST completion or add dedicated routes, and reconcile the resulting operation count and OpenAPI. Document attempt lifetime using established security policy; no new duration is silently selected here.

## Failure and acceptance criteria

- Missing, expired, replayed or wrong-session state; wrong account, stale reauthentication, changed email/role/deleted account; invalid Google claims; cancellation; already-linked provider; and two concurrent claims all fail safely without an unauthorized association.
- A failure before local commit leaves no association or required local side effects. A lost response or pending journal finalization does not cause a second binding. The existing unique constraints and transaction must arbitrate races.
- Existing local account, requested/approved role, task history and registration records remain unchanged; a previously deleted employee receives no restored access through a new account.
- A provider-backed security-journal recovery drill is required before production; a local mock cannot prove durability. Live association and provider recovery tests remain pending. See TEST_REGISTER.md for separate prelinked login coverage.

## Options and authority

Recommended: complete and review the linking contract within the already documented business requirement. Alternative: defer linking by an explicit scope amendment; this reduces approved functionality and needs the owner’s decision. Detailed proof mechanism, route, state lifetime, session handling and any notification effects require a security/API review before the contract is approved. This proposal is not that approval.

## Contract for owner decision, 9 December 2026

The recommended implementation uses the existing local reauthentication endpoint to obtain a fresh, rotated local session. It then uses two additional authenticated operations and the existing Google callback.

| Step | Proposed behavior |
|---|---|
| Start | A CSRF-protected POST /auth/google/link starts an explicit link attempt. Bind the attempt to the current account, local session and account version. Return the Google authorization URL with PKCE, nonce and state. |
| Return from Google | The existing callback validates the link attempt and Google claims. Display the verified Google address for explicit confirmation in the same authenticated session. The callback alone creates no association. |
| Confirm | A CSRF-protected POST /auth/google/link/confirm requires a fresh local proof and single-use server-side attempt. Require the verified email to match the local account and enforce unique issuer/subject and account bindings. Recheck account version and session under transaction before consuming the attempt. |
| Completion | Bind a non-secret operation ID to the local association and journal intent. Preserve role and applicant/employee scope on session rotation. An uncertain journal finalization returns a safe pending operation status. |
| Abandonment | Cancellation or expiry discards the pending attempt. No credential, role or registration change occurs. Use the existing five-minute local proof window as the upper bound. |

The API inventory would increase from 89 to 91 operations. Approval is requested for the two new routes, single-use database-backed attempt, same-email restriction and post-link session rotation. Notification effects require reconciliation with the approved event registry before implementation.
