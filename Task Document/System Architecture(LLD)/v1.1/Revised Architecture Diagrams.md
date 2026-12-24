# Revised architecture diagrams

These four replacement diagrams express the reconciled requirements. Mermaid source is editable; the diagrams do not certify implementation behavior. Original business-flow image files are unchanged.

## Transaction and notification boundary

```mermaid
flowchart TD
    A[Authenticate and validate input] --> B[Begin transaction and protect concurrent state]
    B --> C[Revalidate current authority and business conditions]
    C --> D[Persist business records, notifications, outbox, revisions and idempotency result]
    D --> E{All required writes succeed?}
    E -->|No| F[Roll back entire transaction]
    E -->|Yes| G[Commit]
    G --> H[Authorized readers see committed notifications]
    G --> I[Worker claims committed outbox event]
    I --> J[Check recipient, expiry, supersession and lease ownership]
    J --> K{Eligible?}
    K -->|No| L[Discard or suppress delivery]
    K -->|Yes| M[Call provider outside business transaction]
    M --> N{Delivery outcome}
    N -->|Success| O[Record success with lease fencing]
    N -->|Retryable| P[Bounded retry with jitter and expiry checks]
    N -->|Terminal| Q[Record failure and alert operations]
```

## Email change and OTP lifecycle

```mermaid
flowchart TD
    A[Initiator authenticates and recently reauthenticates] --> B[Validate authority, target and proposed email]
    B --> C[Begin initiation transaction and revalidate]
    C --> D[Supersede old request and challenge]
    D --> E[Create 24-hour request and initial five-minute OTP]
    E --> F[Persist required notification, OTP outbox, revisions and idempotency]
    F --> G[Commit initiation]
    G --> H[Worker checks request and challenge eligibility before delivery]
    H --> I[Affected employee submits OTP]
    G --> R[Controlled resend by affected employee]
    R --> S[Check ownership, request expiry, rate limits and 60-second cooldown]
    S --> T[Atomically invalidate old OTP and persist replacement plus outbox]
    T --> U[Commit without extending request expiry]
    U --> H
    I --> J[Begin verification transaction and protect concurrent state]
    J --> K[Validate ownership, purpose, attempts, both expiries and single use]
    K --> L[Revalidate initiator authority, target eligibility and email uniqueness]
    L --> M{All checks pass?}
    M -->|No| N[Reject; persist applicable failed-attempt accounting]
    M -->|Yes| O[Atomically update email, consume OTP, complete request and revoke target sessions]
    O --> P[Persist notifications, old and new address outbox events, revisions and idempotency]
    P --> Q[Commit; clear target cache and require fresh login]
    Q --> V[Worker delivers security alerts after commit]
```

Effective OTP expiry = minimum of challenge expiry and request expiry. Delivery delay does not extend either. The previous email remains authoritative until the verification transaction commits. Initiation or verification persistence failure rolls back its transaction. External delivery failure does not reverse a committed email change.

## Notification component architecture

```mermaid
flowchart TD
    A[Business workflow coordinator] --> B[Approved event registry]
    B --> C[Recipient and eligibility policies]
    C --> D[Authorized bulk aggregation and safe summary factory]
    D --> E[Event and recipient deduplication]
    E --> F[Notification repository and email outbox repository]
    F --> G[(PostgreSQL - shared business transaction)]
    G --> H[Authorized notification read service after commit]
    H --> I[Current visibility and redaction policies]
    I --> J[Controller - bell, notifications and unread counts]
    J --> K[Owned notification UI]
    K --> L[Destination request rechecks current authorization]
    G --> M[Worker claims committed outbox]
    M --> N[Eligibility, expiry, retry and fenced lease checks]
    N --> O[Resend adapter - outside business transaction]
```

Notification ownership never grants task or query access. Event types, channels, recipients, aggregation rules and non-events are specified in COR-010; this diagram does not add notification types.

## Frontend synchronization and cache invalidation

```mermaid
flowchart TD
    A[Business transaction updates affected authorization-scoped revisions] --> B[Commit]
    B --> C[Foreground business polling every five seconds]
    B --> D[Foreground notification polling every three seconds]
    C --> E[Scoped revision tracker]
    D --> E
    F[Confirmed local mutation] --> G[Typed mutation dependency registry]
    E --> G
    G --> H[Refetch active affected queries]
    G --> I[Mark inactive affected queries stale]
    G --> J[Remove newly restricted data and cancel stale requests]
    H --> K{Refresh succeeded for current scope and revision?}
    K -->|Yes| L[Advance applied revision]
    K -->|No| M[Keep pending invalidation and retry safely]
    N[New revision during refetch] --> M
    O[Focus or reconnect] --> P[Revalidate account and refresh scoped data]
    P --> E
    Q[Logout, revocation or account replacement] --> R[Stop polling, cancel requests and clear protected cache]
    R --> S[Discard late responses from the old account scope]
```

Pause polling while hidden. Scope private-query revisions to authorized participants; do not expose global private activity. Remote revocation is checked by the backend on every request; polling is not instantaneous removal from an offline screen. A revision discontinuity requires an authorized full refresh. Notification read-state optimism follows the limited per-operation rollback rules; business mutations remain confirmed updates.
