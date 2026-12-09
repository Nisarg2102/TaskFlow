# Repository and tool readiness

Read-only checks on 08 December 2026:

- No .git directory: no current branch, tracked/uncommitted change classification or Git history available. No git init performed.
- Node v24.15.0 and pnpm11.25.0 available; exact project version pin compatibility remains to be checked against technology specification.
- Docker command unavailable on PATH; no container engine started or installed.
- psql14.24 client available. pg_isready -h localhost -p5432 returned no response. This does not establish whether another configured server exists.
- No package.json, pnpm-workspace.yaml, pnpm-lock.yaml, .env or compose files found.
- Existing source consists of static Stitch HTML mockups, not a verified Next.js/NestJS implementation.

No installs, paid services, application scaffolding, migrations or database changes performed. Safe future foundation work requires CD-00 completion and the user's CD-01 approval.

## CD-01 setup checklist and downstream dependencies

All items are future setup work after CD-00 final report and owner approval; no installation or scaffolding performed here.

| Prerequisite | Required phase | Acceptance evidence |
|---|---|---|
| Initialize approved repository/workspace structure and preserve documentation | CD-01 | Branch/status available; documentation retained; private remote and collaborator policy decided before pushing |
| Select compatible exact Node/pnpm/package pins within approved stack | CD-01/02 | Version file, packageManager field and lockfile reproducibility; installed versions alone are not compatibility proof |
| Application manifests, workspace scripts and CI checks | CD-01/02 | Clean install/build/typecheck/lint with documented commands |
| PostgreSQL18 development/test server and role separation | CD-03 onward | Server version, connection and disposable-database privilege checks; existing psql14 client does not prove server18 |
| Docker-compatible engine for Testcontainers | Before CD-03 database acceptance tests | Disposable PostgreSQL18 container starts, tests run and container is removed; no production data involved |
| Executable test harnesses and synthetic fixtures | CD-01/02, feature suites later | Jest/Vitest/Supertest/Playwright harness evidence; schema/concurrency tests wait for CD-03 |
| Local secret/config placeholders and ignored secret files | CD-01/02 | Names from agreed config contract, no live values committed or requested in chat |
| Google client, email sender and blocklist configuration | CD-05/06/07/08 integration | Provider-specific tests separate from mocks; missing real credentials block those integration checks only |
| Independent journal, fencing and backup infrastructure | CD-25 release gate, contracts CD-04 | Real recovery/restore drills; doubles never satisfy production durability |

Docker absence and localhost PostgreSQL nonresponse are prerequisites, not unresolved business rules. Documentation analysis and contract planning can proceed without either. Tests and manifests are not inaccessible deliverables: they have not been implemented yet.

## Docker verification — 09 December 2026

Docker CLI 29.10.1 and Compose v5.8.1 are installed. The ordinary sandbox cannot connect to `/Users/mac/.docker/run/docker.sock` (permission denied). With the approved elevated permission, `docker info` succeeded against Docker Desktop server 29.10.1 and `docker run hello-world` exited successfully. Docker availability is no longer a blocker; subsequent sandboxed daemon access requires permission. Compose configuration validates with `docker compose config -q` using temporary example values. No PostgreSQL container was started and no database/schema was created. Actual PostgreSQL 18 connectivity, Testcontainers, schema and integration tests remain unverified.

## Local PostgreSQL 18 — 09 December 2026

Native installations: Homebrew PostgreSQL 14.24 and `/Library/PostgreSQL/18/bin/postgres` 18.4 exist. No PostgreSQL server was found listening on 5432 or 5433 before setup; a PostgreSQL-related pgAgent and PgBouncer process were present. Existing stopped `workspace-files-postgres-1` was left untouched.

Tasky Compose runs `postgres:18` as `tasky-dev-postgres-1`, healthy on 127.0.0.1:5433 with database/user `tasky_dev` and persistent named volume `tasky-dev_tasky_postgres`. Authentication over TCP succeeded using `psql` and reported PostgreSQL 18.7. `.env` is ignored by Git, mode 0600, and stores a randomly generated password and PostgreSQL DATABASE_URL; no credentials are recorded here. Compose includes health checks. The `docker compose up -d postgres` command creates the default development database/role but no application schema or migrations. `docker compose down -v` would destroy the persisted volume and must not be run without explicit authorization.

Docker CLI and Compose available; daemon access from this sandbox requires permission. A separate temporary PostgreSQL 18 container was successfully started and stopped using installed Testcontainers. This is a container startup check, not a database test suite. Prisma uses the standard PostgreSQL URL format in `.env`, but Prisma itself is not installed/configured or tested; full Prisma compatibility remains pending CD-03. Initial image bootstrap user has elevated database privileges and is for isolated local development only; separate least-privilege runtime/worker roles remain future design work.
