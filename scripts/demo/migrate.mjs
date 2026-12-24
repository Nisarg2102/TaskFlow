import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { connectDemo, DEMO_LOCK_KEY } from './guard.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const client = await connectDemo();
try {
  const lock = await client.query('SELECT pg_try_advisory_lock($1) AS acquired', [DEMO_LOCK_KEY]);
  if (!lock.rows[0].acquired) {
    throw new Error('Demo is in use. Stop the demo application before applying migrations.');
  }
  const url = new URL('postgresql://tasky_demo@127.0.0.1:5434/tasky_demo?schema=app');
  url.password = client.connectionParameters.password;
  console.log('Verified isolated database tasky_demo on localhost:5434. Applying versioned migrations.');
  const result = spawnSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    cwd: `${root}/packages/database`,
    env: { ...process.env, DATABASE_URL: url.toString() },
    stdio: 'inherit',
  });
  if (result.error || result.status !== 0) {
    throw result.error ?? new Error('Demo migration failed.');
  }
} finally {
  await client.end();
}
