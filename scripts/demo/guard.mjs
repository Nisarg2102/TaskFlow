import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../packages/database/package.json', import.meta.url));
const { Client } = require('pg');

export const DEMO_LOCK_KEY = 896214001;

/**
 * Demo processes connect exclusively with the locally generated demo credential.
 * Never accept DATABASE_URL or a hostname supplied by the caller.
 */
export async function assertDemoClient(client) {
  const connection = client.connectionParameters;
  if (
    process.env.TASKFLOW_DEMO !== '1' ||
    connection?.host !== '127.0.0.1' ||
    Number(connection?.port) !== 5434 ||
    connection?.database !== 'tasky_demo' ||
    connection?.user !== 'tasky_demo'
  ) {
    throw new Error('Refusing access outside the dedicated demo database.');
  }
  const { rows: [row] } = await client.query(`
    SELECT current_database() AS name, current_user AS username,
           current_setting('server_version_num')::integer AS version,
           (SELECT count(*) FROM public.taskflow_demo_marker) AS marker_count,
           (SELECT count(*) FROM public.taskflow_demo_marker
            WHERE marker = 'taskflow-isolated-demo-v1') AS matching_markers
  `);
  if (row.name !== 'tasky_demo' || row.username !== 'tasky_demo' ||
      row.version < 180000 || row.version >= 190000 ||
      row.marker_count !== '1' || row.matching_markers !== '1') {
    throw new Error('Connected database identity does not match the isolated demo environment.');
  }
}

export async function connectDemo() {
  if (process.env.TASKFLOW_DEMO !== '1') {
    throw new Error('TASKFLOW_DEMO=1 is required for demo database access.');
  }

  const config = await readFile(new URL('../../.env.demo', import.meta.url), 'utf8');
  const passwordLines = config.split(/\r?\n/).filter((line) =>
    line.startsWith('DEMO_POSTGRES_PASSWORD='),
  );
  const password = passwordLines.length === 1
    ? passwordLines[0].slice('DEMO_POSTGRES_PASSWORD='.length)
    : '';
  if (!/^[a-f0-9]{64}$/.test(password)) {
    throw new Error('The dedicated demo database credential is missing or invalid.');
  }

  const client = new Client({
    host: '127.0.0.1',
    port: 5434,
    database: 'tasky_demo',
    user: 'tasky_demo',
    password,
    connectionTimeoutMillis: 5000,
    application_name: 'taskflow_demo_management',
  });

  try {
    await client.connect();
    await assertDemoClient(client);
    return client;
  } catch (error) {
    await client.end().catch(() => {});
    throw error;
  }
}
