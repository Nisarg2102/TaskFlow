# TaskFlow

This branch contains the original TaskFlow application only. Development and the isolated demonstration environment remain on `Master`. Historical reports mentioning demonstration tools apply to that branch. For future promotions, review the original-only changes before merging. A full merge of `Master` would reintroduce the demonstration environment.

See the [Stage 16 runbook](docs/operations/STAGE_16_RUNBOOK.md) for the separate release gates. A push to this branch does not authorize deployment.

## Local development database

The PostgreSQL 18 service in `compose.yaml` binds to localhost and keeps its data in a named Docker volume. Copy `.env.example` to `.env`, supply a unique strong password and a matching URL-encoded `DATABASE_URL`, and run `docker compose up -d postgres`. Use the values in your local `.env` with pgAdmin. Existing volumes retain their original database credentials when `.env` changes.

Do not commit `.env` or destroy the volume. Use the versioned migrations and separate restricted runtime roles.

## Workspace checks

Run `pnpm install --frozen-lockfile`, then `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and `pnpm build`. A passing foundation test is not application acceptance evidence.

The isolated database smoke test is `pnpm test:database` (requires Docker). For the browser suite, install the Playwright Chromium browser and run `pnpm test:e2e`. Use isolated test data only.
