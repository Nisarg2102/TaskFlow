import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';
import { assertDemoClient, connectDemo, DEMO_LOCK_KEY } from './guard.mjs';

const TABLES = [
  'account_identities', 'accounts', 'password_credentials', 'google_identities', 'google_link_attempts',
  'sessions', 'otp_challenges', 'email_change_requests', 'registration_requests',
  'tasks', 'deadline_jobs', 'personal_task_reminders', 'assignment_relationships', 'task_reassignment_history',
  'completion_submissions', 'task_queries', 'query_replies', 'notifications',
  'notification_effect_tasks', 'notification_event_receipts', 'email_outbox',
  'email_delivery_attempts', 'synchronization_revisions', 'idempotency_records',
  'rate_limit_counters', 'employee_deletion_records', 'task_deletion_records',
  'deletion_reconciliation_records',
];
const tableSql = TABLES.map((table) => `app."${table}"`).join(', ');

export async function showCounts(client) {
  const counts = await client.query(`
    SELECT (SELECT count(*) FROM app.accounts) AS accounts,
           (SELECT count(*) FROM app.tasks) AS tasks,
           (SELECT count(*) FROM app.registration_requests) AS registrations,
           (SELECT count(*) FROM app.notifications) AS notifications
  `);
  console.log('Target: isolated tasky_demo at 127.0.0.1:5434');
  console.log('Current record counts:', counts.rows[0]);
}

export async function confirmCleanup(verb) {
  if (!stdin.isTTY || !stdout.isTTY) throw new Error('Interactive confirmation is required.');
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    const answer = await prompt.question(`Type ${verb} tasky_demo to proceed: `);
    if (answer !== `${verb} tasky_demo`) throw new Error('Operation cancelled.');
  } finally {
    prompt.close();
  }
}

/** Caller must hold the demo advisory lock and transaction. */
export async function clearDataInTransaction(client) {
  await assertDemoClient(client);
  await client.query("SET LOCAL lock_timeout = '5s'");
  const tables = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'app' ORDER BY tablename");
  const actual = tables.rows.map((row) => row.tablename).sort();
  if (JSON.stringify(actual) !== JSON.stringify([...TABLES, '_prisma_migrations'].sort())) {
    throw new Error('Unexpected application tables found. Cleanup stopped.');
  }
  await client.query(`LOCK TABLE ${tableSql} IN ACCESS EXCLUSIVE MODE`);
  const others = await client.query(`
    SELECT count(*) AS count FROM pg_stat_activity
    WHERE datname = current_database() AND pid <> pg_backend_pid()
      AND backend_type = 'client backend'
  `);
  if (others.rows[0].count !== '0') {
    throw new Error('Other clients are connected. Stop demo services before cleanup.');
  }
  const foreign = await client.query(`
    SELECT
      (SELECT count(*) FROM app.accounts
       WHERE lower(email) NOT LIKE '%@taskflow.demo.invalid') AS accounts,
      (SELECT count(*) FROM app.registration_requests
       WHERE lower(email) NOT LIKE '%@taskflow.demo.invalid') AS registrations,
      (SELECT count(*) FROM app.email_outbox
       WHERE lower(destination_email) NOT LIKE '%@taskflow.demo.invalid') AS emails,
      (SELECT count(*) FROM app.email_change_requests
       WHERE lower(previous_email) NOT LIKE '%@taskflow.demo.invalid'
          OR lower(proposed_email) NOT LIKE '%@taskflow.demo.invalid') AS email_changes,
      (SELECT count(*) FROM app.account_identities i
       WHERE NOT EXISTS (SELECT 1 FROM app.accounts a WHERE a.id = i.id)
         AND NOT EXISTS (SELECT 1 FROM app.employee_deletion_records d
           JOIN app.accounts actor ON actor.id = d.deleted_by_id
           WHERE d.deleted_identity_id = i.id
             AND lower(actor.email) LIKE '%@taskflow.demo.invalid')) AS untraceable_identities
  `);
  if (Object.values(foreign.rows[0]).some((count) => count !== '0')) {
    throw new Error('Non-demo or untraceable data found. Cleanup stopped.');
  }
  const systems = await client.query(`
    SELECT role, email FROM app.accounts WHERE is_system_account ORDER BY role
  `);
  if (systems.rows.length !== 2 ||
      systems.rows[0].role !== 'ADMIN' || systems.rows[0].email !== 'admin@taskflow.demo.invalid' ||
      systems.rows[1].role !== 'HEAD' || systems.rows[1].email !== 'head@taskflow.demo.invalid') {
    throw new Error('Demo Admin and Head accounts are missing or unexpected. Cleanup stopped.');
  }

  await client.query(`
    CREATE TEMP TABLE demo_keep_identities ON COMMIT DROP AS
      SELECT i.* FROM app.account_identities i JOIN app.accounts a ON a.id = i.id
      WHERE a.is_system_account;
    CREATE TEMP TABLE demo_keep_accounts ON COMMIT DROP AS
      SELECT * FROM app.accounts WHERE is_system_account;
    CREATE TEMP TABLE demo_keep_passwords ON COMMIT DROP AS
      SELECT p.* FROM app.password_credentials p JOIN demo_keep_accounts a ON a.id = p.account_id;
    CREATE TEMP TABLE demo_keep_revisions ON COMMIT DROP AS
      SELECT s.* FROM app.synchronization_revisions s JOIN demo_keep_accounts a ON a.id = s.account_id;
  `);
  // Owner-approved exception: only inside the verified, isolated demo database.
  // TRUNCATE bypasses row-level DELETE triggers but leaves every trigger and schema intact.
  const markerColumn = await client.query(`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'taskflow_demo_marker'
        AND column_name = 'seeded_at'
    ) AS present
  `);
  if (markerColumn.rows[0].present) {
    await client.query('UPDATE public.taskflow_demo_marker SET seeded_at = NULL');
  }
  await client.query(`TRUNCATE TABLE ${tableSql}`);
  await client.query(`
    INSERT INTO app.account_identities SELECT * FROM demo_keep_identities;
    INSERT INTO app.accounts SELECT * FROM demo_keep_accounts;
    INSERT INTO app.password_credentials SELECT * FROM demo_keep_passwords;
    INSERT INTO app.synchronization_revisions SELECT * FROM demo_keep_revisions;
  `);
}

export async function withDemoTransaction(client, operation) {
  const lock = await client.query('SELECT pg_try_advisory_lock($1) AS acquired', [DEMO_LOCK_KEY]);
  if (!lock.rows[0].acquired) throw new Error('Demo is in use. Stop the demo application first.');
  try {
    await client.query('BEGIN');
    try {
      const result = await operation(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [DEMO_LOCK_KEY]);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const client = await connectDemo();
  try {
    await showCounts(client);
    await confirmCleanup('CLEAR');
    await withDemoTransaction(client, clearDataInTransaction);
    console.log('Demo records cleared. Protected Admin and Head accounts retained.');
  } finally {
    await client.end();
  }
}
