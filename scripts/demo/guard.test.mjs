import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { assertDemoClient } from './guard.mjs';

const validConnection = {
  host: '127.0.0.1',
  port: 5434,
  database: 'tasky_demo',
  user: 'tasky_demo',
};
const validIdentity = {
  name: 'tasky_demo',
  username: 'tasky_demo',
  version: 180000,
  marker_count: '1',
  matching_markers: '1',
};

test('rejects a development connection before querying it', async () => {
  process.env.TASKFLOW_DEMO = '1';
  let queried = false;
  await assert.rejects(
    assertDemoClient({
      connectionParameters: { ...validConnection, port: 5433, database: 'tasky_dev' },
      query: async () => { queried = true; },
    }),
    /Refusing access/,
  );
  assert.equal(queried, false);
});

test('rejects the correct connection when the demo marker is absent', async () => {
  process.env.TASKFLOW_DEMO = '1';
  await assert.rejects(
    assertDemoClient({
      connectionParameters: validConnection,
      query: async () => ({ rows: [{ ...validIdentity, matching_markers: '0' }] }),
    }),
    /identity does not match/,
  );
});

test('rejects access without explicit demonstration mode', async () => {
  delete process.env.TASKFLOW_DEMO;
  await assert.rejects(
    assertDemoClient({ connectionParameters: validConnection }),
    /Refusing access/,
  );
});

test('rolls back a failed cleanup transaction and releases its lock', async () => {
  const { withDemoTransaction } = await import('./clear.mjs');
  const queries = [];
  const client = {
    query: async (sql) => {
      queries.push(sql);
      return sql.startsWith('SELECT pg_try_advisory_lock')
        ? { rows: [{ acquired: true }] }
        : { rows: [] };
    },
  };
  await assert.rejects(
    withDemoTransaction(client, async () => { throw new Error('fixture failure'); }),
    /fixture failure/,
  );
  assert.equal(queries[1], 'BEGIN');
  assert.equal(queries[2], 'ROLLBACK');
  assert.match(queries[3], /pg_advisory_unlock/);
});

test('refuses cleanup while another demo process holds the lock', async () => {
  const { withDemoTransaction } = await import('./clear.mjs');
  let operationCalled = false;
  const client = { query: async () => ({ rows: [{ acquired: false }] }) };
  await assert.rejects(
    withDemoTransaction(client, async () => { operationCalled = true; }),
    /Demo is in use/,
  );
  assert.equal(operationCalled, false);
});
