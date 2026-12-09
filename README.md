# Tasky

Tasky is a documentation-driven pnpm workspace. CD-01 is in progress; the current applications are foundations, not a complete product. See [current task](docs/development/CURRENT_TASK.md).

## Local development database

The PostgreSQL 18 service in `compose.yaml` binds to localhost and keeps its data in a named Docker volume. Copy `.env.example` to `.env`, supply a unique strong password and a matching URL-encoded `DATABASE_URL`, and run `docker compose up -d postgres`. Use the values in your local `.env` with pgAdmin. Existing volumes retain their original database credentials when `.env` changes.

Do not commit `.env` or destroy the volume. Schema reconciliation is required before application migrations. Prisma configuration and least-privilege runtime roles remain future work.

## Workspace checks

Run `pnpm install --frozen-lockfile`, then `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and `pnpm build`. A passing foundation test is not application acceptance evidence.

The isolated database smoke test is `pnpm test:database` (requires Docker). For the placeholder browser smoke test, install the Playwright Chromium browser and run `pnpm test:e2e`. Neither test verifies business requirements.
