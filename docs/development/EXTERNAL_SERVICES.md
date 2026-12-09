# External services and credentials

Only workspace file metadata was inspected; no secret values were printed. No .env/configured application files exist. Credential availability outside this workspace is UNKNOWN, not proven absent. Do not ask for secrets in chat or create services during analysis.

| Service | Purpose / credential class | Permissions and environment boundary | Local verification / blocker |
|---|---|---|---|
| Google OAuth/OIDC | Client ID and client secret; exact project env names to confirm | Approved redirect origins, identity scopes only; separate dev/stage/prod configuration | Protocol mocks possible; real login/reauth needs configured OAuth client and callback |
| Resend | Scoped API key and verified sender/domain | Sending scope only; isolate test sender and production credentials | Outbox tests use adapter doubles; real delivery/domain verification unverified |
| PostgreSQL | Role-scoped connection strings, not a third-party API key | Migration owner separate from runtime/worker/recovery; TLS outside isolated local setup | psql14 client exists; localhost5432 no response; PostgreSQL18 server not established |
| Monitoring | Provider DSN/token where chosen | Minimal write scope; no sensitive payloads; production provider postponed | Local structured logs possible; actual alerts/retention need configuration |
| CI/deployment | Repository/deploy identity | Least privilege environment separation; no production authorization inferred | No Git repository or CI config yet |
| Independent recovery storage | Conditional-write/fencing credential | Separate recovery identity; mail worker excluded | Provider postponed; doubles cannot prove independent durability |
| Password blocklist | Approved remote privacy-preserving source or local dataset | Never transmit plaintext passwords | Availability/currentness and fallback must be checked |

Internally generated secrets: session-token protection keys, OTP HMAC keys, CSRF context secrets where required, proof signing keys, payload-encryption keys, idempotency/fingerprint keys and key-version metadata. They are distinct from external API credentials. Actual variable names must be taken from the approved environment contract before configuration; no live values collected here.

## BATCH-07 local verification, 9 December 2026

The root .env now exists and is gitignored. Both API and worker environment parsers accepted its configuration. The local provider compatibility test exercised Google authorization URL construction, PKCE, the cancellation redirect and Resend adapter selection. A completed provider login and delivery to a real recipient still need separate evidence. The full workflow uses disposable PostgreSQL 18 and the development email sink.

## Live Resend delivery, 9 December 2026

One authorized test message was sent using the application Resend provider. Resend returned HTTP 200. The owner confirmed receipt in the intended inbox. The separate status lookup returned HTTP 401. No resend was performed.

The owner supplied a screenshot showing “TaskFlow BATCH-07 delivery check” with the Inbox label at 18:50. This corroborates live email receipt.

Live Google callback, 2026-12-09T15:05:55.719Z: verified identity reached registration on the empty fixture.
