import { connectDemo, DEMO_LOCK_KEY } from './guard.mjs';
import { loadDemoHashes } from './credentials.mjs';
import { seedDemo, verifyDemoData } from './seed.mjs';

const dryRun = process.argv.includes('--dry-run');
if (process.argv.slice(2).some((arg) => arg !== '--dry-run')) {
  throw new Error('Usage: TASKFLOW_DEMO=1 node scripts/demo/seed-cli.mjs [--dry-run]');
}
const client = await connectDemo();
try {
  const lock = await client.query('SELECT pg_try_advisory_lock($1) AS acquired', [DEMO_LOCK_KEY]);
  if (!lock.rows[0].acquired) throw new Error('Demo application or another management operation is running. Stop it before seeding.');
  await client.query('BEGIN');
  try {
    const hashes = await loadDemoHashes(client, { dryRun });
    const result = await seedDemo(client, hashes);
    await client.query('SET CONSTRAINTS ALL IMMEDIATE');
    await verifyDemoData(client);
    await client.query(dryRun ? 'ROLLBACK' : 'COMMIT');
    console.log(JSON.stringify({ database: 'tasky_demo', dryRun, ...result }));
    if (!dryRun) console.log('Demo credentials are stored in the private .env.demo-accounts file.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
} finally {
  await client.end();
}
