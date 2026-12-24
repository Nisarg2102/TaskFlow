import { connectDemo } from './guard.mjs';

const client = await connectDemo();
try {
  const result = await client.query(`
    SELECT to_regclass('app.accounts') IS NOT NULL AS schema_present,
           (SELECT created_at FROM public.taskflow_demo_marker
            WHERE marker = 'taskflow-isolated-demo-v1') AS database_initialized_at
  `);
  const { schema_present: schemaPresent, database_initialized_at: initializedAt } = result.rows[0];
  console.log('Environment: isolated demo');
  console.log('Database: tasky_demo (127.0.0.1:5434)');
  console.log('Identity verification: passed');
  console.log('Database initialized:', initializedAt.toISOString());

  const seedTimestampColumn = await client.query(`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'taskflow_demo_marker'
        AND column_name = 'seeded_at'
    ) AS present
  `);
  if (seedTimestampColumn.rows[0].present) {
    const seedTimestamp = await client.query('SELECT seeded_at FROM public.taskflow_demo_marker');
    console.log('Dataset generated:', seedTimestamp.rows[0].seeded_at?.toISOString() ?? 'not yet generated');
  } else {
    console.log('Dataset generated: unavailable');
  }

  if (!schemaPresent) {
    console.log('Application schema has not been migrated.');
  } else {
    const counts = await client.query(`
      SELECT
        (SELECT count(*) FROM app.accounts WHERE status = 'ACTIVE' AND role IS NOT NULL) AS employees,
        (SELECT count(DISTINCT entity_name) FROM app.tasks) AS entities,
        (SELECT count(DISTINCT entity_name) FROM app.tasks WHERE status <> 'COMPLETED') AS active_entities,
        (SELECT count(*) FROM app.tasks WHERE status <> 'COMPLETED') AS active_tasks,
        (SELECT count(*) FROM app.tasks WHERE status = 'COMPLETED') AS completed_tasks,
        (SELECT count(*) FROM app.registration_requests) AS registrations,
        (SELECT count(*) FROM app.notifications) AS notifications
    `);
    const row = counts.rows[0];
    console.log('Active employees:', row.employees);
    console.log('Entities:', row.entities);
    console.log('Entities with active tasks:', row.active_entities);
    console.log('Active tasks:', row.active_tasks);
    console.log('Completed tasks:', row.completed_tasks);
    console.log('Registration requests:', row.registrations);
    console.log('Notifications:', row.notifications);
  }
} finally {
  await client.end();
}
