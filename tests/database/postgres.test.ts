import { execFile } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import {
  createManagedDatabaseClient,
  DATABASE_TABLES,
  type ManagedDatabaseClient,
} from '../../packages/database/src';
import { seedTestBaseline } from '../../packages/database/prisma/seed/test.seed';
import { GenericContainer, Wait } from 'testcontainers';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);

describe('PostgreSQL 18 schema, migrations, triggers, functions, and grants', () => {
  let container: Awaited<ReturnType<GenericContainer['start']>>;
  let databaseUrl: string;
  let db: ManagedDatabaseClient;

  beforeAll(async () => {
    const password = randomBytes(24).toString('hex');
    container = await new GenericContainer('postgres:18')
      .withEnvironment({
        POSTGRES_DB: 'tasky_test',
        POSTGRES_USER: 'postgres',
        POSTGRES_PASSWORD: password,
      })
      .withCommand([
        'postgres',
        '-c',
        'archive_mode=on',
        '-c',
        'archive_command=mkdir -p /tmp/tasky-test-wal && cp %p /tmp/tasky-test-wal/%f.tmp && mv /tmp/tasky-test-wal/%f.tmp /tmp/tasky-test-wal/%f',
      ])
      .withExposedPorts(5432)
      .withWaitStrategy(
        Wait.forLogMessage('database system is ready to accept connections', 2),
      )
      .start();

    const host = container.getHost();
    const port = container.getMappedPort(5432);
    databaseUrl = `postgresql://postgres:${password}@${host}:${port}/tasky_test`;

    const databasePkgDir = resolve(__dirname, '../../packages/database');
    await execFileAsync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      cwd: databasePkgDir,
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });

    db = createManagedDatabaseClient({ connectionString: databaseUrl });
  });

  afterAll(async () => {
    if (db) await db.disconnect();
    if (container) await container.stop();
  });

  it('runs PostgreSQL 18 and creates all 28 tables and canonical sequences', async () => {
    const versionRows = await db.prisma.$queryRaw<
      Array<{ server_version_num: string }>
    >`SHOW server_version_num`;
    expect(Number(versionRows[0].server_version_num)).toBeGreaterThanOrEqual(
      180000,
    );

    const tables = await db.prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'app' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `;
    expect(tables.map((r) => r.table_name)).toEqual(
      [...DATABASE_TABLES].sort(),
    );

    const sequences = await db.prisma.$queryRaw<
      Array<{ sequence_name: string }>
    >`
      SELECT sequence_name
      FROM information_schema.sequences
      WHERE sequence_schema = 'app'
      ORDER BY sequence_name
    `;
    expect(sequences.map((r) => r.sequence_name)).toEqual([
      'registration_readable_id_seq',
      'task_readable_id_seq',
    ]);
  });

  it('runs the operational recovery health checks on the migrated database', async () => {
    const sql = await readFile(
      resolve(__dirname, '../../scripts/ops/reconciliation-healthcheck.sql'),
      'utf8',
    );
    const result = await container.exec([
      'psql',
      '-X',
      '-v',
      'ON_ERROR_STOP=1',
      '-U',
      'postgres',
      '-d',
      'tasky_test',
      '-c',
      sql,
    ]);
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('unknown_outcome_email_attempts');
  });

  it('seeds protected system accounts idempotently with 24 baseline records', async () => {
    await seedTestBaseline(db.prisma);
    await seedTestBaseline(db.prisma);

    const accounts = await db.prisma.account.findMany({
      where: { isSystemAccount: true },
    });
    const revisions = await db.prisma.synchronizationRevision.count();
    expect(accounts).toHaveLength(2);
    expect(revisions).toBe(18);
  });

  it('allocates sequential readable identifiers via protected allocator', async () => {
    const firstTask = await db.prisma.$queryRaw<
      Array<{ allocate_readable_id: bigint }>
    >`SELECT app.allocate_readable_id('TASK')`;
    const firstReq = await db.prisma.$queryRaw<
      Array<{ allocate_readable_id: bigint }>
    >`SELECT app.allocate_readable_id('REQ')`;
    expect(firstTask[0].allocate_readable_id).toBe(1n);
    expect(firstReq[0].allocate_readable_id).toBe(1n);
  });

  it('enforces OTP 5-minute proof constraints and invalidation ordering', async () => {
    const scopeHash = randomBytes(16).toString('hex');
    await expect(
      db.prisma.$executeRaw`
        INSERT INTO app.otp_challenges (
          operation_scope_hash, purpose, destination_email, otp_digest,
          status, expires_at, consumed_at, proof_expires_at
        ) VALUES (
          ${scopeHash}, 'EMAIL_CHANGE'::app.otp_purpose, 'a@example.com', 'digest',
          'CONSUMED'::app.otp_status, now() + interval '5 minutes', now(), now() + interval '5 minutes'
        )
      `,
    ).rejects.toThrow();

    const validId = randomUUID();
    await db.prisma.$executeRaw`
      INSERT INTO app.otp_challenges (
        id, operation_scope_hash, purpose, destination_email, otp_digest,
        status, created_at, expires_at, consumed_at, proof_expires_at
      ) VALUES (
        ${validId}::uuid, ${scopeHash}, 'REGISTRATION'::app.otp_purpose, 'a@example.com', 'digest',
        'CONSUMED'::app.otp_status, now() - interval '1 minute', now() + interval '4 minutes',
        now(), now() + interval '5 minutes'
      )
    `;

    // Preserves consumed_at while allowing later invalidated_at
    await db.prisma.$executeRaw`
      UPDATE app.otp_challenges
      SET invalidated_at = now() + interval '1 second'
      WHERE id = ${validId}::uuid
    `;
  });

  it('enforces deferred assignment/completion triggers and completed-task immutability with narrow deletion exception', async () => {
    const admin = await db.prisma.account.findFirstOrThrow({
      where: { role: 'ADMIN', isSystemAccount: true },
    });

    // Create an active MEMBER employee
    const memberIdentity = await db.prisma.accountIdentity.create({ data: {} });
    await db.prisma.account.create({
      data: {
        id: memberIdentity.id,
        fullName: 'Alice Member',
        email: 'alice.member@tasky.local',
        normalizedEmail: 'alice.member@tasky.local',
        role: 'MEMBER',
        status: 'ACTIVE',
        activatedAt: new Date(),
        emailVerifiedAt: new Date(),
      },
    });

    // Deferred trigger rejects assigned task without active relationship
    await expect(
      db.prisma.$transaction(async (tx) => {
        await tx.task.create({
          data: {
            readableTaskId: 'TASK-000900',
            title: 'Unmatched task',
            entityName: 'ACME CORP',
            taskDate: new Date('2026-12-09'),
            description: 'Missing relationship',
            originalCreatorId: admin.id,
            currentAssignerId: admin.id,
            currentAssigneeId: memberIdentity.id,
            creatorNameSnapshot: admin.fullName,
            creatorRoleSnapshot: 'ADMIN',
          },
        });
      }),
    ).rejects.toThrow();

    // Create a valid task, relationship, and completed submission atomically
    const { taskId, relationshipId } = await db.prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const task = await tx.task.create({
          data: {
            readableTaskId: 'TASK-000901',
            title: 'Inspect Plant',
            entityName: 'ACME CORP',
            taskDate: new Date('2026-12-09'),
            description: 'Complete inspection',
            originalCreatorId: admin.id,
            currentAssignerId: admin.id,
            currentAssigneeId: memberIdentity.id,
            status: 'COMPLETED',
            createdAt: now,
            assignedAt: now,
            assignerResponsibilitySince: now,
            lastModifiedAt: now,
            updatedAt: now,
            creatorNameSnapshot: admin.fullName,
            creatorRoleSnapshot: 'ADMIN',
          },
        });

        const rel = await tx.assignmentRelationship.create({
          data: {
            taskId: task.id,
            assignerId: admin.id,
            employeeId: memberIdentity.id,
            createdAt: now,
            creationSource: 'INITIAL_ASSIGNMENT',
            assignerNameSnapshot: admin.fullName,
            assignerRoleSnapshot: 'ADMIN',
            employeeNameSnapshot: 'Alice Member',
            employeeRoleSnapshot: 'MEMBER',
          },
        });

        await tx.completionSubmission.create({
          data: {
            taskId: task.id,
            assignmentRelationshipId: rel.id,
            submittedById: memberIdentity.id,
            remarks: 'Completed inspection',
            status: 'ACCEPTED',
            submittedAt: now,
            reviewedById: admin.id,
            reviewedAt: now,
            completedEmployeeName: 'Alice Member',
            completedEmployeeRole: 'MEMBER',
            employeeSnapshotAt: now,
            employeeSnapshotSource: 'LIVE_AT_ACCEPTANCE',
            assignerNameSnapshot: admin.fullName,
            assignerRoleSnapshot: 'ADMIN',
            reviewerNameSnapshot: admin.fullName,
            reviewerRoleSnapshot: 'ADMIN',
          },
        });

        return { taskId: task.id, relationshipId: rel.id };
      },
    );

    // Completed task cannot be deleted or modified via ordinary updates
    await expect(
      db.prisma.task.delete({ where: { id: taskId } }),
    ).rejects.toThrow();
    await expect(
      db.prisma.task.update({
        where: { id: taskId },
        data: { title: 'Tampered title' },
      }),
    ).rejects.toThrow();
    await expect(
      db.prisma.completionSubmission.deleteMany({ where: { taskId } }),
    ).rejects.toThrow();

    // Narrow employee-deletion maintenance on completed task succeeds when live account is removed
    await db.prisma.$transaction(async (tx) => {
      const deletedAt = new Date();
      await tx.account.delete({ where: { id: memberIdentity.id } });
      await tx.accountIdentity.update({
        where: { id: memberIdentity.id },
        data: {
          deletedAt,
          historicalName: 'Alice Member',
          historicalRole: 'MEMBER',
          historicalCapturedAt: deletedAt,
        },
      });
      await tx.assignmentRelationship.update({
        where: { id: relationshipId },
        data: {
          closedAt: deletedAt,
          closureSource: 'COMPLETED_ASSIGNEE_DELETION',
        },
      });
      await tx.task.update({
        where: { id: taskId },
        data: {
          currentAssigneeId: null,
          version: { increment: 1 },
          updatedAt: deletedAt,
        },
      });
    });

    const updatedTask = await db.prisma.task.findUniqueOrThrow({
      where: { id: taskId },
    });
    expect(updatedTask.currentAssigneeId).toBeNull();
    expect(updatedTask.status).toBe('COMPLETED');
  });

  it('CR-006 delivers only eligible events once under concurrent polling and catches up safely', async () => {
    const p = db.prisma;
    const admin = await p.account.findFirstOrThrow({
      where: { role: 'ADMIN' },
    });
    const head = await p.account.findFirstOrThrow({ where: { role: 'HEAD' } });
    const due = new Date(Date.now() + 4 * 86400000);
    due.setUTCHours(11, 30, 0, 0);
    const task = await p.$transaction(async (tx) => {
      const row = await tx.task.create({
        data: {
          readableTaskId: 'TASK-000925',
          title: 'GST review',
          entityName: 'ABC',
          description: 'Inspection',
          taskDate: new Date(),
          originalCreatorId: admin.id,
          currentAssignerId: admin.id,
          currentAssigneeId: head.id,
          creatorNameSnapshot: admin.fullName,
          creatorRoleSnapshot: 'ADMIN',
          deadlineAt: due,
        },
      });
      await tx.assignmentRelationship.create({
        data: {
          taskId: row.id,
          assignerId: admin.id,
          employeeId: head.id,
          creationSource: 'INITIAL_ASSIGNMENT',
          assignerNameSnapshot: admin.fullName,
          assignerRoleSnapshot: 'ADMIN',
          employeeNameSnapshot: head.fullName,
          employeeRoleSnapshot: 'HEAD',
        },
      });
      return row;
    });
    // Only in this disposable container, compile a clock-controlled copy of the dispatcher.
    await p.$executeRaw`DO $test$ BEGIN EXECUTE replace(replace(replace(pg_get_functiondef('app.dispatch_due_deadlines()'::regprocedure),'dispatch_due_deadlines()', 'test_dispatch(test_time timestamptz)'),'statement_timestamp()','test_time'),'clock_timestamp()','test_time'); END $test$`;
    const run = (at: number) =>
      p.$queryRaw`SELECT app.test_dispatch(${new Date(at)}::timestamptz)`;
    const count = () =>
      p.notification.count({ where: { destinationTaskId: task.id } });
    expect(
      (
        await p.deadlineJob.findMany({
          where: { taskId: task.id },
          orderBy: { dueAt: 'asc' },
        })
      ).map((j) => +j.dueAt),
    ).toEqual([+due - 86400000, +due - 28800000, +due + 1, +due + 1]);
    await run(+due - 86400001);
    expect(await count()).toBe(0);
    await run(+due - 86400000);
    expect(await count()).toBe(1);
    await run(+due - 28800000);
    expect(await count()).toBe(2);
    await run(+due);
    expect(await count()).toBe(2);
    await Promise.all([run(+due + 1), run(+due + 1)]);
    await run(+due + 86400000);
    expect(await count()).toBe(4);
    expect(
      await p.notificationEventReceipt.count({
        where: { businessEventId: task.deadlineCycle! },
      }),
    ).toBe(4);
    await p.task.update({
      where: { id: task.id },
      data: { deadlineAt: new Date(+due + 86400000) },
    });
    await run(+due + 86400001);
    expect(await count()).toBe(6);
    await p.task.update({
      where: { id: task.id },
      data: { deadlineAt: new Date(+due + 172800000) },
    });
    await p.task.update({ where: { id: task.id }, data: { deadlineAt: null } });
    expect(await p.deadlineJob.count({ where: { taskId: task.id } })).toBe(0);
    await run(+due + 259200000);
    // Pending work cannot escape a transaction which owns the task lock.
    const next = new Date(+due + 345600000);
    await p.task.update({ where: { id: task.id }, data: { deadlineAt: next } });
    await p.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM app.tasks WHERE id=${task.id}::uuid FOR UPDATE`;
      await run(+next + 1);
      expect(await count()).toBe(6);
      await tx.task.update({
        where: { id: task.id },
        data: { deadlineAt: null },
      });
    });
    await run(+next + 1);
    expect(await count()).toBe(6);
    const near = new Date(Date.now() + 600000);
    await p.task.update({ where: { id: task.id }, data: { deadlineAt: near } });
    expect(
      await p.deadlineJob.count({
        where: { taskId: task.id, event: 'DEADLINE_ADVANCE' },
      }),
    ).toBe(0);
    const morning = new Date(+due + 432000000);
    morning.setUTCHours(2, 0, 0, 0);
    await p.task.update({
      where: { id: task.id },
      data: { deadlineAt: morning },
    });
    expect(
      await p.deadlineJob.count({
        where: { taskId: task.id, event: 'DEADLINE_TODAY' },
      }),
    ).toBe(0);
    const rel = await p.assignmentRelationship.findFirstOrThrow({
      where: { taskId: task.id },
    });
    await p.$transaction(async (tx) => {
      await tx.task.update({
        where: { id: task.id },
        data: { status: 'IN_PROGRESS' },
      });
      const evidence = await tx.completionSubmission.create({
        data: {
          taskId: task.id,
          assignmentRelationshipId: rel.id,
          submittedById: head.id,
          remarks: 'At boundary',
          submittedAt: morning,
        },
      });
      expect(evidence.deadlineTimeliness).toBe('ON_TIME');
      expect(evidence.deadlineAtSubmission).toEqual(morning);
      await tx.task.update({
        where: { id: task.id },
        data: { status: 'UNDER_REVIEW' },
      });
    });
    await run(+morning + 1000);
    expect(await count()).toBe(6);
    expect(await p.deadlineJob.count({ where: { taskId: task.id } })).toBe(0);
    const plan =
      await p.$queryRaw`EXPLAIN SELECT * FROM app.deadline_jobs WHERE due_at<=statement_timestamp() ORDER BY due_at LIMIT 20`;
    console.log('CR006 dispatch plan', JSON.stringify(plan));
    await p.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_worker');
      expect(
        await tx.$queryRaw`SELECT app.dispatch_due_deadlines() AS sent`,
      ).toEqual([{ sent: 0 }]);
    });

    expect(await count()).toBe(6);
  });
  it('verifies worker outbox claim, fencing, and least-privilege role grants', async () => {
    const [privs] = await db.prisma.$queryRaw<
      Array<{
        worker_can_read_passwords: boolean;
        worker_can_read_sessions: boolean;
        worker_can_read_queries: boolean;
        worker_can_claim_outbox: boolean;
        api_direct_sequence_usage: boolean;
        api_allocator_execute: boolean;
      }>
    >`
      SELECT
        has_table_privilege('app_worker', 'app.password_credentials', 'SELECT') AS worker_can_read_passwords,
        has_table_privilege('app_worker', 'app.sessions', 'SELECT') AS worker_can_read_sessions,
        has_table_privilege('app_worker', 'app.task_queries', 'SELECT') AS worker_can_read_queries,
        has_function_privilege('app_worker', 'app.claim_email_outbox_events(integer, text)', 'EXECUTE') AS worker_can_claim_outbox,
        has_sequence_privilege('app_api', 'app.task_readable_id_seq', 'USAGE') AS api_direct_sequence_usage,
        has_function_privilege('app_api', 'app.allocate_readable_id(text)', 'EXECUTE') AS api_allocator_execute
    `;
    expect(privs).toEqual({
      worker_can_read_passwords: false,
      worker_can_read_sessions: false,
      worker_can_read_queries: false,
      worker_can_claim_outbox: true,
      api_direct_sequence_usage: false,
      api_allocator_execute: true,
    });

    const outbox = await db.prisma.emailOutbox.create({
      data: {
        businessEventId: randomUUID(),
        eventType: 'PASSWORD_CHANGED',
        destinationEmail: 'notify@tasky.local',
        destinationFingerprint: 'fp-1',
        nextAttemptAt: new Date(0),
        payload: { kind: 'notice' },
      },
    });

    const claimed = await db.prisma.$queryRaw<
      Array<{ id: string; lease_token: string; attempt_count: number }>
    >`SELECT id, lease_token, attempt_count FROM app.claim_email_outbox_events(5, 'worker-1')`;
    expect(claimed).toHaveLength(1);
    expect(claimed[0].id).toBe(outbox.id);
    expect(claimed[0].attempt_count).toBe(0);

    const reserved = await db.prisma.$queryRaw<
      Array<{ attempt_id: string; attempt_number: number }>
    >`SELECT attempt_id, attempt_number FROM app.reserve_email_delivery_attempt(${outbox.id}::uuid, 'worker-1', ${claimed[0].lease_token}::uuid)`;
    expect(reserved).toHaveLength(1);
    expect(reserved[0].attempt_number).toBe(1);

    // Stale lease token cannot finalize
    const staleAccepted = await db.prisma.$queryRaw<
      Array<{ finalize_email_outbox_accepted: boolean }>
    >`SELECT app.finalize_email_outbox_accepted(${outbox.id}::uuid, 'worker-1', ${randomUUID()}::uuid, 'msg-1', 200, 12)`;
    expect(staleAccepted[0].finalize_email_outbox_accepted).toBe(false);

    // Valid lease token finalizes accepted
    const accepted = await db.prisma.$queryRaw<
      Array<{ finalize_email_outbox_accepted: boolean }>
    >`SELECT app.finalize_email_outbox_accepted(${outbox.id}::uuid, 'worker-1', ${claimed[0].lease_token}::uuid, 'msg-1', 200, 12)`;
    expect(accepted[0].finalize_email_outbox_accepted).toBe(true);
  });
  it('restores a physical backup and replays WAL to the requested named point', async () => {
    const script = await readFile(
      resolve(__dirname, 'restore-point.sh'),
      'utf8',
    );
    const result = await container.exec([
      'gosu',
      'postgres',
      'sh',
      '-c',
      script,
    ]);
    expect(result.exitCode, result.output).toBe(0);
    expect(result.output).toContain('Named restore point verified');
  });
});
