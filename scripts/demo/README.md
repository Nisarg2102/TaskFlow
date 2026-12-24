# TaskFlow isolated client demonstration

The demo uses a dedicated PostgreSQL 18 container and volume on 127.0.0.1:5434. Normal development uses its existing database. Demo web and API listen on 127.0.0.1:3010 and 127.0.0.1:3011. Use localhost for the normal app and 127.0.0.1 for the demo because browser cookies are shared by hostname across ports.

On a new local installation, create the private, ignored database configuration once:

```sh
node -e "const f=require('node:fs');const c=require('node:crypto');f.writeFileSync('.env.demo','DEMO_POSTGRES_PASSWORD='+c.randomBytes(32).toString('hex')+'\n',{mode:0o600,flag:'wx'})"
docker compose --env-file .env.demo -f compose.demo.yaml up -d
pnpm demo:migrate
pnpm demo:seed
pnpm dev:demo
```

Wait for PostgreSQL health before migration. Open http://127.0.0.1:3010. The demo worker uses the development email sink and does not use the normal Resend credentials. The first seed creates gitignored mode-0600 .env.demo-accounts. Read it locally to obtain the four role passwords. Demo login addresses are admin@taskflow.demo.invalid, head@taskflow.demo.invalid, hod1@taskflow.demo.invalid and member1@taskflow.demo.invalid.

Stop the demo app with Ctrl+C before running management commands:

```sh
pnpm demo:status
pnpm demo:seed
pnpm demo:clear
pnpm demo:reset
```

Clear and reset display counts and require the exact interactive confirmation shown. They verify the isolated database and its marker, acquire an exclusive lock, reject other clients and unexpected records, preserve the schema and protected Admin and Head accounts, and leave normal databases untouched. The owner approved a demo-only cleanup exception that uses transactional TRUNCATE to bypass row-level deletion triggers on this verified isolated database. Reset clears and seeds in one transaction. Do not reuse demo credentials elsewhere.

The demo launcher builds the optimized web app in apps/web/.next-demo before serving port 3010. Wait for the API and web server to start. Restart pnpm dev:demo after source changes. The API and worker retain development settings and the isolated email sink.
