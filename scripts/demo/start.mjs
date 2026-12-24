import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { connectDemo, DEMO_LOCK_KEY } from './guard.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const client = await connectDemo();
const children = [];
let stopping = false;

async function stop(exitCode) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
  }
  await Promise.all(children.map((child) => new Promise((resolve) => {
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once('exit', resolve);
  })));
  await client.end();
  process.exitCode = exitCode;
}

try {
  const locked = await client.query('SELECT pg_try_advisory_lock($1) AS acquired', [DEMO_LOCK_KEY]);
  if (!locked.rows[0].acquired) throw new Error('Demo database is busy. Stop the other demo process and retry.');
  const schema = await client.query("SELECT to_regclass('app.accounts') AS accounts");
  if (!schema.rows[0].accounts) throw new Error('Demo application schema is missing. Run the guarded demo migration first.');

  const runtimePath = new URL('../../.env.demo-runtime', import.meta.url);
  try {
    await writeFile(runtimePath, `SESSION_SECRET=${randomBytes(32).toString('hex')}\nOUTBOX_ENCRYPTION_KEY=${randomBytes(32).toString('hex')}\n`, { mode: 0o600, flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const runtime = await readFile(runtimePath, 'utf8');
  const fields = Object.fromEntries(runtime.trim().split(/\r?\n/).map((line) => line.split('=')));
  if (!/^[a-f0-9]{64}$/.test(fields.SESSION_SECRET ?? '') || !/^[a-f0-9]{64}$/.test(fields.OUTBOX_ENCRYPTION_KEY ?? '')) {
    throw new Error('Demo runtime credentials are invalid.');
  }
  const databaseUrl = new URL('postgresql://tasky_demo@127.0.0.1:5434/tasky_demo');
  databaseUrl.password = client.connectionParameters.password;
  databaseUrl.searchParams.set('schema', 'app');

  // Deliberately whitelist the parent environment. In particular, neither the
  // normal DATABASE_URL nor external email credentials enter demo processes.
  const baseEnv = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR,
    NODE_ENV: 'development',
    DATABASE_URL: databaseUrl.toString(),
    SESSION_SECRET: fields.SESSION_SECRET,
    OUTBOX_ENCRYPTION_KEY: fields.OUTBOX_ENCRYPTION_KEY,
    TASKFLOW_DEMO: '1',
    CHAT_DATABASE_URL: process.env.DEMO_CHAT_DATABASE_URL ?? '',
    EMAIL_PROVIDER: 'development',
    APP_ORIGIN: 'http://127.0.0.1:3010',
    NEXT_TELEMETRY_DISABLED: '1',
  };
  console.log('Building demo application dependencies, API and worker.');
  const build = spawnSync('pnpm', [
    '--recursive', '--filter', '@tasky/config', '--filter', '@tasky/utils',
    '--filter', '@tasky/contracts', '--filter', '@tasky/database',
    '--filter', '@tasky/email-delivery', '--filter', '@tasky/api', '--filter', '@tasky/worker', '--if-present', 'build',
  ], { cwd: root, env: baseEnv, stdio: 'inherit' });
  if (build.error || build.status !== 0) {
    throw build.error ?? new Error('Demo application build failed.');
  }

  // Compile before opening the demo so first navigation never waits for webpack.
  // Keep the demo API and worker in development mode with the local mail sink.
  const next = `${root}/node_modules/next/dist/bin/next`;
  const webEnv = {
    NODE_ENV: 'production',
    APP_INTERNAL_API_ORIGIN: 'http://127.0.0.1:3011',
    NEXT_PUBLIC_TASKFLOW_DEMO: 'true',
  };
  const webBuild = spawnSync(process.execPath, [next, 'build', '--webpack'], {
    cwd: `${root}/apps/web`,
    env: { ...baseEnv, ...webEnv },
    stdio: 'inherit',
  });
  if (webBuild.error || webBuild.status !== 0) {
    throw webBuild.error ?? new Error('Demo web build failed.');
  }

  const programs = [
    { name: 'API', cwd: `${root}/apps/api`, args: ['dist/main.js'], env: { PORT: '3011', HOST: '127.0.0.1' } },
    { name: 'worker', cwd: `${root}/apps/worker`, args: ['dist/main.js'], env: { PORT:'3012', HOST:'127.0.0.1', WORKER_ID: 'taskflow-demo-worker' } },
    { name: 'web', cwd: `${root}/apps/web`, args: [next, 'start', '-H', '127.0.0.1', '-p', '3010'], env: webEnv },
  ];

  for (const program of programs) {
    const child = spawn(process.execPath, program.args, {
      cwd: program.cwd,
      env: { ...baseEnv, ...program.env },
      stdio: 'inherit',
    });
    children.push(child);
    child.once('error', (error) => {
      console.error(`Demo ${program.name} could not start: ${error.message}`);
      void stop(1);
    });
    child.once('exit', (code, signal) => {
      if (!stopping) {
        console.error(`Demo ${program.name} stopped (${signal ?? code}).`);
        void stop(1);
      }
    });
  }
  process.once('SIGINT', () => void stop(0));
  process.once('SIGTERM', () => void stop(0));
  client.once('error', () => {
    console.error('Demo database safety lock was lost. Stopping demo services.');
    void stop(1);
  });
  console.log('Demo services starting at http://127.0.0.1:3010. Email uses the local development sink.');
} catch (error) {
  await client.end().catch(() => {});
  throw error;
}
