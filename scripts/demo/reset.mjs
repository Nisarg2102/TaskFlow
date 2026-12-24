import { connectDemo } from './guard.mjs';
import { clearDataInTransaction, confirmCleanup, showCounts, withDemoTransaction } from './clear.mjs';
import { loadDemoHashes } from './credentials.mjs';
import { seedDemo, verifyDemoData } from './seed.mjs';

const client = await connectDemo();
try {
  await showCounts(client);
  await confirmCleanup('RESET');
  const result = await withDemoTransaction(client, async (tx) => {
    await clearDataInTransaction(tx);
    const hashes = await loadDemoHashes(tx);
    const seeded = await seedDemo(tx, hashes);
    await tx.query('SET CONSTRAINTS ALL IMMEDIATE');
    await verifyDemoData(tx);
    return seeded;
  });
  console.log('Demo data reset and regenerated:', result);
} finally {
  await client.end();
}
