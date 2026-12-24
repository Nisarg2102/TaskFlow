import { randomUUID } from 'node:crypto';

const firstNames = ['Aarav', 'Aditi', 'Akash', 'Ananya', 'Anil', 'Bhavna', 'Deepak', 'Divya', 'Harish', 'Isha', 'Jai', 'Kavita', 'Kiran', 'Komal', 'Manish', 'Meera', 'Nandini', 'Neha', 'Nikhil', 'Pooja', 'Pranav', 'Priya', 'Rahul', 'Raj', 'Ravi', 'Ritu', 'Rohan', 'Sanjay', 'Sanya', 'Shalini', 'Shreya', 'Sneha', 'Sonia', 'Suresh', 'Tanvi', 'Varun', 'Veena', 'Vikas', 'Vinay', 'Yash', 'Zoya', 'Arjun', 'Kriti', 'Dev'];
const surnames = ['Shah', 'Mehta', 'Patel', 'Desai', 'Joshi', 'Gupta', 'Sharma', 'Rao', 'Iyer', 'Kapoor', 'Nair'];
const entities = [
  'AAROHAN PRECISION MANUFACTURING PRIVATE LIMITED', 'AKSHAYA TEXTILE TRADERS', 'AMBER RETAIL SOLUTIONS', 'ANVAYA SOFTWARE SYSTEMS',
  'ARANYA REALTY DEVELOPERS', 'AVANI LOGISTICS SERVICES', 'BANYAN PHARMACEUTICALS', 'BHARAT FINANCIAL ADVISORS',
  'BLUELOTUS RENEWABLE ENERGY', 'CHANDRA PROFESSIONAL SERVICES', 'DAKSH ENGINEERING WORKS', 'DEEPAM WHOLESALE TRADERS',
  'DHARA CONSUMER RETAIL', 'DIVYAM INFORMATION TECHNOLOGY', 'EASTWIND PROPERTY VENTURES', 'EKA FREIGHT SOLUTIONS',
  'GANGA LIFE SCIENCES', 'GREENLEAF CAPITAL SERVICES', 'HARMONY SOLAR POWER', 'INDIGO CONSULTING PARTNERS',
  'JAGRITI AUTO COMPONENTS', 'KAVERI AGRI TRADING', 'KIRAN RETAIL MARKETS', 'LOTUS CLOUD TECHNOLOGIES',
  'MAITRI INFRASTRUCTURE', 'NAVYA CARGO NETWORK', 'NEELKANTH HEALTHCARE PRODUCTS', 'NIRVAAN INVESTMENT ADVISORS',
  'OMKAR WIND ENERGY', 'PRAGATI CORPORATE SERVICES', 'SAHYADRI INDUSTRIAL PRODUCTS', 'SAMARTH ELECTRONICS TRADING',
  'SARITA URBAN RETAIL', 'TARA DATA SYSTEMS', 'UDAY CONSTRUCTION VENTURES',
];
const activities = [
  'GST return preparation', 'GSTR-1 filing review', 'GSTR-3B preparation', 'GST reconciliation',
  'Input tax credit verification', 'TDS return preparation', 'Income tax return preparation',
  'Advance tax computation', 'Financial statement preparation', 'Bank reconciliation',
  'Statutory audit documentation', 'Internal audit documentation', 'Tax audit preparation',
  'ROC annual filing', 'Company compliance verification', 'Payroll verification',
  'Invoice verification', 'Ledger scrutiny', 'Accounts payable reconciliation',
  'Accounts receivable reconciliation', 'Client documentation verification',
];
const domains = ['TASKS', 'WORKLOAD', 'COMPLETIONS', 'EMPLOYEES', 'REGISTRATIONS', 'PRIVATE_QUERIES', 'AUTHORIZATION', 'PROFILE', 'NOTIFICATIONS'];

async function createAccount(client, { name, email, role, status = 'ACTIVE', hash, system = false, created }) {
  const { rows: [{ id }] } = await client.query('INSERT INTO app.account_identities (created_at) VALUES ($1) RETURNING id', [created]);
  await client.query(`INSERT INTO app.accounts
    (id, full_name, email, normalized_email, role, status, email_verified_at, is_system_account, created_at, updated_at, activated_at)
    VALUES ($1,$2,$3,$3,$4,$5,$6,$7,$8,$8,CASE WHEN $5::app.account_status = 'ACTIVE' THEN $8::timestamptz ELSE NULL END)`,
  [id, name, email, status === 'ACTIVE' ? role : null, status, created, system, created]);
  if (hash) {
    await client.query('INSERT INTO app.password_credentials (account_id, password_hash, created_at, password_changed_at) VALUES ($1,$2,$3,$3)', [id, hash, created]);
  }
  for (const domain of domains) {
    await client.query('INSERT INTO app.synchronization_revisions (account_id, domain, revision, updated_at) VALUES ($1,$2,0,$3)', [id, domain, created]);
  }
  return { id, name, email, role };
}

async function notification(client, recipient, taskId, created, title, summary) {
  await client.query(`INSERT INTO app.notifications
    (recipient_account_id, business_event_id, event_type, category, title, summary, destination_type, destination_task_id, created_at)
    VALUES ($1,$2,'TASK_ASSIGNED','TASK_MANAGEMENT',$3,$4,'TASK',$5,$6)`,
  [recipient.id, randomUUID(), title, summary, taskId, created]);
}

/**
 * Populates a verified, isolated demo database using the caller's transaction and lock.
 * The caller must verify database identity and ensure no API or worker writes are running.
 * Repeated calls are harmless when the exact complete dataset is present.
 */
export async function seedDemo(client, hashes) {
  if (process.env.TASKFLOW_DEMO !== '1') throw new Error('Explicit demo mode is required.');
  const identity = await client.query(`SELECT current_database() AS name, current_user AS username,
    current_setting('server_version_num')::integer AS version,
    (SELECT count(*)::int FROM public.taskflow_demo_marker) AS markers,
    (SELECT count(*)::int FROM public.taskflow_demo_marker WHERE marker = 'taskflow-isolated-demo-v1') AS matching`);
  const target = identity.rows[0];
  if (target.name !== 'tasky_demo' || target.username !== 'tasky_demo' ||
      target.version < 180000 || target.version >= 190000 || target.markers !== 1 || target.matching !== 1) {
    throw new Error('Demo database identity could not be verified.');
  }
  for (const role of ['ADMIN', 'HEAD', 'HOD', 'MEMBER']) {
    if (!hashes?.[role]?.startsWith('$argon2id$')) throw new Error(`Missing Argon2id hash for ${role}`);
  }
  await client.query('ALTER TABLE public.taskflow_demo_marker ADD COLUMN IF NOT EXISTS seeded_at timestamptz');
  const existing = await client.query(`SELECT
    (SELECT count(*)::int FROM app.tasks) AS tasks,
    (SELECT count(*)::int FROM app.accounts) AS accounts,
    (SELECT count(*)::int FROM app.registration_requests) AS registrations`);
  if (existing.rows[0].tasks === 400 && existing.rows[0].accounts === 58 && existing.rows[0].registrations === 8) {
    const outsider = await client.query("SELECT 1 FROM app.accounts WHERE email NOT LIKE '%@taskflow.demo.invalid' LIMIT 1");
    if (outsider.rowCount) throw new Error('Unexpected account found in demonstration database.');
    await verifyDemoData(client);
    return { alreadySeeded: true };
  }
  if (existing.rows[0].tasks || existing.rows[0].registrations) {
    throw new Error('Database contains records; clear the demo dataset before seeding.');
  }
  const present = await client.query('SELECT id, full_name, email, role FROM app.accounts');
  if (present.rows.some((a) => !['admin@taskflow.demo.invalid', 'head@taskflow.demo.invalid'].includes(a.email))) {
    throw new Error('Unexpected accounts present; refusing to seed.');
  }
  const now = Date.now();
  const base = new Date(now - 100 * 86400000);
  const accounts = [];
  for (const [role, name, email] of [
    ['ADMIN', 'Aarav Mehta', 'admin@taskflow.demo.invalid'],
    ['HEAD', 'Ananya Shah', 'head@taskflow.demo.invalid'],
  ]) {
    const previous = present.rows.find((row) => row.email === email && row.role === role);
    accounts.push(previous ? { id: previous.id, name: previous.full_name, email, role } :
      await createAccount(client, { role, name, email, system: true, hash: hashes[role], created: base }));
  }
  const [admin, head] = accounts;
  for (let i = 0; i < 4; i++) {
    accounts.push(await createAccount(client, { name: `${['Kavita', 'Rohan', 'Neha', 'Vikram'][i]} ${['Desai', 'Patel', 'Iyer', 'Gupta'][i]}`, email: `hod${i + 1}@taskflow.demo.invalid`, role: 'HOD', hash: hashes.HOD, created: base }));
  }
  for (let i = 0; i < 44; i++) {
    accounts.push(await createAccount(client, { name: `${firstNames[i]} ${surnames[i % surnames.length]}`, email: `member${i + 1}@taskflow.demo.invalid`, role: 'MEMBER', hash: hashes.MEMBER, created: base }));
  }
  const members = accounts.slice(6);
  const managers = [admin, head, ...accounts.slice(2, 6)];
  const deletedAt = new Date(now);
  const deletedIdentity = (await client.query(
    `INSERT INTO app.account_identities (created_at, deleted_at, historical_name, historical_role, historical_captured_at)
     VALUES ($1,$2,'Former Employee','MEMBER',$2) RETURNING id`, [base, deletedAt]
  )).rows[0];
  const formerEmployee = { id: deletedIdentity.id, name: 'Former Employee', role: 'MEMBER' };
  await client.query(
    `INSERT INTO app.employee_deletion_records
     (deleted_identity_id, employee_name, employee_role, deleted_by_id, transferred_task_count, unassigned_task_count, assigner_transfer_count, deleted_at)
     VALUES ($1,$2,'MEMBER',$3,0,8,0,$4)`, [formerEmployee.id, formerEmployee.name, admin.id, deletedAt]
  );
  const statusGroups = [
    ...Array(52).fill(['ASSIGNED', 'NORMAL']), ...Array(20).fill(['ASSIGNED', 'URGENT']),
    ...Array(66).fill(['IN_PROGRESS', 'NORMAL']), ...Array(30).fill(['IN_PROGRESS', 'URGENT']),
    ...Array(34).fill(['UNDER_REVIEW', 'NORMAL']), ...Array(14).fill(['UNDER_REVIEW', 'URGENT']),
    ...Array(16).fill(['REOPENED', 'NORMAL']), ...Array(8).fill(['REOPENED', 'URGENT']),
    ...Array(160).fill(['COMPLETED', 'NORMAL']),
  ];
  for (let i = 0; i < statusGroups.length; i++) {
    const [status, priority] = statusGroups[i];
    const age = i < 60 ? i % 3 : i < 132 ? 3 + i % 5 : i < 192 ? 8 + i % 8 : i < 224 ? 16 + i % 15 : i < 240 ? 31 + i % 45 : 4 + ((i * 7) % 84) + (i % 3);
    const kolkataTimeOfDay = (now + 19800000) % 86400000;
    const offsetWithinDay = Math.min(3600000, Math.floor(kolkataTimeOfDay / 2));
    const created = new Date(now - age * 86400000 - offsetWithinDay);
    const eventTime = new Date(Math.min(now - 1000, created.getTime() + 1800000));
    const unassigned = i < 8;
    const assigner = managers[i % managers.length];
    let employee = members[(i * 7 + Math.floor(i / 10)) % 39];
    if (assigner === admin && i % 30 === 0 && !unassigned) employee = head;
    if (assigner === admin && i % 42 === 0 && !unassigned) employee = accounts[2 + i % 4];
    if (unassigned) employee = formerEmployee;
    const isReassigned = i >= 30 && i < 42;
    const hasQuery = i >= 8 && i < 30;
    const entitySlot = (i * 77) % 240;
    const entityIndex = entitySlot < 120 ? Math.floor(entitySlot / 24)
      : entitySlot < 200 ? 5 + Math.floor((entitySlot - 120) / 8)
        : 15 + Math.floor((entitySlot - 200) / 2);
    const entity = entities[entityIndex];
    const title = activities[(i * 11 + Math.floor(i / 5)) % activities.length];
    const seq = (await client.query("SELECT nextval('app.task_readable_id_seq') AS n")).rows[0].n;
    const task = (await client.query(`INSERT INTO app.tasks
      (task_id,title,entity_name,task_date,description,original_creator_id,current_assigner_id,current_assignee_id,priority,status,created_at,assigned_at,assigner_responsibility_since,last_modified_at,updated_at,creator_name_snapshot,creator_role_snapshot,query_counter)
      VALUES ($1,$2,$3,($4::timestamptz AT TIME ZONE 'Asia/Kolkata')::date,$5,$6,$6,$7,$8,$9,$4,$4,$4,$4,$4,$10,$11,$12) RETURNING id`,
    [`TASK-${String(seq).padStart(6, '0')}`, title, entity, created, `Review the supporting records for ${title.toLowerCase()}, reconcile discrepancies with the client and document the final working papers.`, assigner.id, unassigned ? null : employee.id, priority, status, assigner.name, assigner.role, hasQuery ? 1 : 0])).rows[0];
    if (isReassigned) {
      const previous = members[(members.indexOf(employee) + 1) % members.length];
      await client.query(`INSERT INTO app.assignment_relationships
        (task_id,assigner_id,employee_id,created_at,closed_at,creation_source,closure_source,assigner_name_snapshot,assigner_role_snapshot,employee_name_snapshot,employee_role_snapshot)
        VALUES ($1,$2,$3,$4,$5,'INITIAL_ASSIGNMENT','ORDINARY_REASSIGNMENT',$6,$7,$8,$9)`,
      [task.id, assigner.id, previous.id, created, eventTime, assigner.name, assigner.role, previous.name, previous.role]);
      await client.query(`INSERT INTO app.task_reassignment_history
        (task_id,previous_employee_id,replacement_employee_id,performed_by_id,previous_status,source,created_at)
        VALUES ($1,$2,$3,$4,'ASSIGNED','ORDINARY_REASSIGNMENT',$5)`,
      [task.id, previous.id, employee.id, assigner.id, eventTime]);
    }
    const rel = (await client.query(`INSERT INTO app.assignment_relationships
      (task_id,assigner_id,employee_id,created_at,closed_at,creation_source,closure_source,assigner_name_snapshot,assigner_role_snapshot,employee_name_snapshot,employee_role_snapshot)
      VALUES ($1,$2,$3,$4,$5,$11,$6,$7,$8,$9,$10) RETURNING id`,
    [task.id, assigner.id, employee.id, isReassigned ? eventTime : created, unassigned ? deletedAt : null, unassigned ? 'EMPLOYEE_DELETION_UNASSIGNMENT' : null, assigner.name, assigner.role, employee.name, employee.role, isReassigned ? 'ORDINARY_REASSIGNMENT' : 'INITIAL_ASSIGNMENT'])).rows[0];
    if (status === 'UNDER_REVIEW' || status === 'COMPLETED' || status === 'REOPENED') {
      const submissionStatus = status === 'UNDER_REVIEW' ? 'PENDING' : status === 'COMPLETED' ? 'ACCEPTED' : 'REJECTED';
      if ((status === 'UNDER_REVIEW' || status === 'COMPLETED') && i % 4 === 0) {
        const earlier = new Date(created.getTime() + Math.max(1, (eventTime.getTime() - created.getTime()) / 2));
        await client.query(`INSERT INTO app.completion_submissions
          (task_id,assignment_relationship_id,submitted_by_id,remarks,status,submitted_at,reviewed_by_id,reviewed_at,rejection_instructions,reviewer_name_snapshot,reviewer_role_snapshot)
          VALUES ($1,$2,$3,'Initial working papers submitted for review.','REJECTED',$4,$5,$4,'Please correct the reconciliation and resubmit.',$6,$7)`,
        [task.id, rel.id, employee.id, earlier, assigner.id, assigner.name, assigner.role]);
      }
      await client.query(`INSERT INTO app.completion_submissions
        (task_id,assignment_relationship_id,submitted_by_id,remarks,status,submitted_at,reviewed_by_id,reviewed_at,rejection_instructions,
         completed_employee_name,completed_employee_role,employee_snapshot_at,employee_snapshot_source,assigner_name_snapshot,assigner_role_snapshot,reviewer_name_snapshot,reviewer_role_snapshot)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [task.id, rel.id, employee.id, 'Working papers and supporting records prepared for review.', submissionStatus, eventTime,
        submissionStatus === 'PENDING' ? null : assigner.id, submissionStatus === 'PENDING' ? null : eventTime,
        submissionStatus === 'REJECTED' ? 'Please reconcile the variance and update the supporting schedule.' : null,
        submissionStatus === 'ACCEPTED' ? employee.name : null, submissionStatus === 'ACCEPTED' ? employee.role : null,
        submissionStatus === 'ACCEPTED' ? eventTime : null, submissionStatus === 'ACCEPTED' ? 'LIVE_AT_ACCEPTANCE' : null,
        submissionStatus === 'ACCEPTED' ? assigner.name : null, submissionStatus === 'ACCEPTED' ? assigner.role : null,
        submissionStatus === 'PENDING' ? null : assigner.name, submissionStatus === 'PENDING' ? null : assigner.role]);
    }
    if (hasQuery) {
      const resolved = i % 3 === 0;
      const reopened = i % 3 === 1;
      const hasReply = i % 2 !== 0 || resolved || reopened;
      const query = (await client.query(`INSERT INTO app.task_queries
        (task_id,assignment_relationship_id,query_number,created_by_id,message,status,last_message_author_id,last_message_at,last_resolved_by_id,last_resolved_at,last_reopened_by_id,last_reopened_at,created_at,updated_at,author_name_snapshot,author_role_snapshot)
        VALUES ($1,$2,1,$3,$4,$5,$6,$7,$8,$9,$10,$11,$7,$7,$12,$13) RETURNING id`,
      [task.id, rel.id, employee.id, 'Could you confirm the supporting documents required for this engagement?', resolved ? 'RESOLVED' : 'OPEN',
        hasReply ? assigner.id : employee.id, eventTime, resolved || reopened ? assigner.id : null, resolved || reopened ? eventTime : null,
        reopened ? employee.id : null, reopened ? eventTime : null, employee.name, employee.role])).rows[0];
      if (hasReply) await client.query(`INSERT INTO app.query_replies
        (query_id,author_id,reply_number,message,created_at,author_name_snapshot,author_role_snapshot)
        VALUES ($1,$2,1,$3,$4,$5,$6)`,
      [query.id, assigner.id, 'Please use the client records available in the current engagement file.', eventTime, assigner.name, assigner.role]);
    }
    if (i >= 8 && i < 50) {
      await notification(client, employee, task.id, created, 'Task assigned', `${assigner.name} assigned you a task.`);
    }
  }
  for (let i = 0; i < 8; i++) {
    const status = i < 5 ? 'PENDING' : 'REJECTED';
    const created = new Date(now - (i + 2) * 86400000);
    const name = `${['Asha', 'Bhavesh', 'Charu', 'Dhruv', 'Esha', 'Farhan', 'Gauri', 'Hemant'][i]} Joshi`;
    const email = `applicant${i + 1}@taskflow.demo.invalid`;
    const applicant = await createAccount(client, { name, email, role: 'MEMBER', status, hash: hashes.MEMBER, created });
    const seq = (await client.query("SELECT nextval('app.registration_readable_id_seq') AS n")).rows[0].n;
    await client.query(`INSERT INTO app.registration_requests
      (request_id,applicant_identity_id,full_name,email,requested_role,status,reviewed_by_id,rejection_reason,created_at,reviewed_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [`REQ-${String(seq).padStart(6, '0')}`, applicant.id, name, email, i === 0 ? 'HOD' : 'MEMBER', status,
      status === 'REJECTED' ? head.id : null, status === 'REJECTED' ? 'Please provide complete onboarding details before applying again.' : null,
      created, status === 'REJECTED' ? new Date(created.getTime() + 3600000) : null]);
  }
  await client.query('UPDATE public.taskflow_demo_marker SET seeded_at = CURRENT_TIMESTAMP');
  return { alreadySeeded: false, employees: 50, tasks: 400, active: 240, completed: 160, unassigned: 8, registrations: 8 };
}

/** Check key accounting invariants against records in the current transaction. */
export async function verifyDemoData(client) {
  const { rows: [row] } = await client.query(`
    SELECT
      count(*)::int AS total,
      count(*) FILTER (WHERE status <> 'COMPLETED')::int AS active,
      count(*) FILTER (WHERE status = 'COMPLETED')::int AS completed,
      count(*) FILTER (WHERE status <> 'COMPLETED' AND current_assignee_id IS NULL)::int AS unassigned,
      count(*) FILTER (WHERE status <> 'COMPLETED' AND priority = 'URGENT')::int AS urgent,
      count(DISTINCT entity_name) FILTER (WHERE status <> 'COMPLETED')::int AS entities,
      count(*) FILTER (WHERE status <> 'COMPLETED' AND (now() AT TIME ZONE 'Asia/Kolkata')::date - (created_at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN 0 AND 2)::int AS age_0_2,
      count(*) FILTER (WHERE status <> 'COMPLETED' AND (now() AT TIME ZONE 'Asia/Kolkata')::date - (created_at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN 3 AND 7)::int AS age_3_7,
      count(*) FILTER (WHERE status <> 'COMPLETED' AND (now() AT TIME ZONE 'Asia/Kolkata')::date - (created_at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN 8 AND 15)::int AS age_8_15,
      count(*) FILTER (WHERE status <> 'COMPLETED' AND (now() AT TIME ZONE 'Asia/Kolkata')::date - (created_at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN 16 AND 30)::int AS age_16_30,
      count(*) FILTER (WHERE status <> 'COMPLETED' AND (now() AT TIME ZONE 'Asia/Kolkata')::date - (created_at AT TIME ZONE 'Asia/Kolkata')::date > 30)::int AS age_over_30
    FROM app.tasks`);
  const expected = { total: 400, active: 240, completed: 160, unassigned: 8, urgent: 72, entities: 35,
    age_0_2: 60, age_3_7: 72, age_8_15: 60, age_16_30: 32, age_over_30: 16 };
  for (const [key, value] of Object.entries(expected)) {
    if (row[key] !== value) throw new Error(`Demo data verification failed for ${key}: expected ${value}, received ${row[key]}`);
  }
  return row;
}
