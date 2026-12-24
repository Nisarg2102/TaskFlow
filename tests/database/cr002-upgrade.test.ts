import { readFile } from 'node:fs/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { GenericContainer, Wait } from 'testcontainers';
import { expect, it } from 'vitest';
import { createManagedDatabaseClient } from '../../packages/database/src';
import { seedTestBaseline } from '../../packages/database/prisma/seed/test.seed';

it('preserves existing protected accounts and credentials through CR-002 migrations', async () => {
  const password = randomBytes(24).toString('hex');
  const container = await new GenericContainer('postgres:18')
    .withEnvironment({
      POSTGRES_DB: 'upgrade_test',
      POSTGRES_USER: 'postgres',
      POSTGRES_PASSWORD: password,
    })
    .withExposedPorts(5432)
    .withWaitStrategy(
      Wait.forLogMessage('database system is ready to accept connections', 2),
    )
    .start();
  const db = createManagedDatabaseClient({
    connectionString: `postgresql://postgres:${password}@${container.getHost()}:${container.getMappedPort(5432)}/upgrade_test`,
  });
  const runSql = async (directory: string) => {
    const sql = await readFile(
      resolve(
        __dirname,
        '../../packages/database/prisma/migrations',
        directory,
        'migration.sql',
      ),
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
      'upgrade_test',
      '-c',
      sql,
    ]);
    expect(result.exitCode, result.output).toBe(0);
  };
  try {
    for (const migration of [
      '20261209143000_0001_initial_schema',
      '20261209143100_0002_constraints_sequences_indexes',
      '20261209143200_0003_triggers_and_functions',
      '20261209143300_0004_roles_and_permissions',
    ])
      await runSql(migration);
    await seedTestBaseline(db.prisma);
    const admin = await db.prisma.account.findFirstOrThrow({
      where: { role: 'ADMIN' },
    });
    const head = await db.prisma.account.findFirstOrThrow({
      where: { role: 'HEAD' },
    });
    const taskId = randomUUID();
    const relationshipId = randomUUID();
    await db.prisma.$transaction(async (tx) => {
      await tx.task.create({
        select: { id: true },
        data: {
          id: taskId,
          readableTaskId: 'TASK-000001',
          title: 'Existing task',
          entityName: 'EXISTING',
          taskDate: new Date('2026-01-01'),
          description: 'Preserve history',
          originalCreatorId: admin.id,
          currentAssignerId: admin.id,
          currentAssigneeId: head.id,
          status: 'UNDER_REVIEW',
          creatorNameSnapshot: admin.fullName,
          creatorRoleSnapshot: 'ADMIN',
        },
      });
      await tx.assignmentRelationship.create({
        data: {
          id: relationshipId,
          taskId,
          assignerId: admin.id,
          employeeId: head.id,
          creationSource: 'INITIAL_ASSIGNMENT',
          assignerNameSnapshot: admin.fullName,
          assignerRoleSnapshot: 'ADMIN',
          employeeNameSnapshot: head.fullName,
          employeeRoleSnapshot: 'HEAD',
        },
      });
      const existingQuery = await tx.taskQuery.create({
        data: {
          taskId,
          assignmentRelationshipId: relationshipId,
          queryNumber: 1,
          createdById: head.id,
          message: 'Existing confidential query',
          lastMessageAuthorId: head.id,
          authorNameSnapshot: head.fullName,
          authorRoleSnapshot: 'HEAD',
        },
      });
      await tx.queryReply.create({
        data: {
          queryId: existingQuery.id,
          authorId: admin.id,
          replyNumber: 1,
          message: 'Existing reply',
          authorNameSnapshot: admin.fullName,
          authorRoleSnapshot: 'ADMIN',
        },
      });
      await tx.completionSubmission.create({
        select: { id: true },
        data: {
          taskId,
          assignmentRelationshipId: relationshipId,
          submittedById: head.id,
          remarks: 'Existing submission',
          status: 'PENDING',
        },
      });
      await tx.notification.create({
        data: {
          recipientAccountId: head.id,
          businessEventId: randomUUID(),
          eventType: 'TASK_ASSIGNED',
          category: 'TASK_MANAGEMENT',
          title: 'Existing notice',
          summary: 'Existing task',
          destinationType: 'TASK',
          destinationTaskId: taskId,
        },
      });
    });
    await db.prisma.$transaction(async (tx) => {
      const now = new Date();
      const completed = await tx.task.create({
        select: { id: true },
        data: {
          readableTaskId: 'TASK-000002',
          title: 'Completed task',
          entityName: 'EXISTING',
          taskDate: now,
          description: 'Preserve completed history',
          originalCreatorId: admin.id,
          currentAssignerId: admin.id,
          currentAssigneeId: head.id,
          status: 'COMPLETED',
          creatorNameSnapshot: admin.fullName,
          creatorRoleSnapshot: 'ADMIN',
        },
      });
      const rel = await tx.assignmentRelationship.create({
        data: {
          taskId: completed.id,
          assignerId: admin.id,
          employeeId: head.id,
          creationSource: 'INITIAL_ASSIGNMENT',
          assignerNameSnapshot: admin.fullName,
          assignerRoleSnapshot: 'ADMIN',
          employeeNameSnapshot: head.fullName,
          employeeRoleSnapshot: 'HEAD',
        },
      });
      await tx.completionSubmission.create({
        select: { id: true },
        data: {
          taskId: completed.id,
          assignmentRelationshipId: rel.id,
          submittedById: head.id,
          remarks: 'Accepted work',
          status: 'ACCEPTED',
          submittedAt: now,
          reviewedById: admin.id,
          reviewedAt: now,
          completedEmployeeName: head.fullName,
          completedEmployeeRole: 'HEAD',
          employeeSnapshotAt: now,
          employeeSnapshotSource: 'LIVE_AT_ACCEPTANCE',
          assignerNameSnapshot: admin.fullName,
          assignerRoleSnapshot: 'ADMIN',
          reviewerNameSnapshot: admin.fullName,
          reviewerRoleSnapshot: 'ADMIN',
        },
      });
    });
    const legacyHistoryId = randomUUID();
    await db.prisma.$executeRaw`
      INSERT INTO app.task_reassignment_history
        (id, task_id, previous_employee_id, replacement_employee_id, performed_by_id, previous_status, source)
      VALUES (${legacyHistoryId}::uuid, ${taskId}::uuid, ${admin.id}::uuid, ${head.id}::uuid,
        ${admin.id}::uuid, 'ASSIGNED', 'ORDINARY_REASSIGNMENT')
    `;
    const legacyHistory = () => db.prisma.$queryRaw`
      SELECT id, task_id, previous_employee_id, replacement_employee_id, performed_by_id,
        previous_status, source, created_at FROM app.task_reassignment_history WHERE id = ${legacyHistoryId}::uuid
    `;
    const beforeHistory = await legacyHistory();
    const businessSnapshot = () =>
      db.prisma.$queryRawUnsafe(`
      SELECT
        (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM app.tasks t) AS tasks,
        (SELECT jsonb_agg(to_jsonb(r) ORDER BY id) FROM app.assignment_relationships r) AS relationships,
        (SELECT jsonb_agg(to_jsonb(q) ORDER BY id) FROM app.task_queries q) AS queries,
        (SELECT jsonb_agg(to_jsonb(c) ORDER BY id) FROM app.completion_submissions c) AS completions,
        (SELECT jsonb_agg(to_jsonb(rp) ORDER BY id) FROM app.query_replies rp) AS replies,
        (SELECT jsonb_agg(to_jsonb(n) ORDER BY id) FROM app.notifications n) AS notifications
    `);
    const beforeBusiness = await businessSnapshot();
    const before = await db.prisma.$queryRawUnsafe(
      'SELECT a.id, a.role, a.normalized_email, p.password_hash FROM app.accounts a JOIN app.password_credentials p ON p.account_id = a.id ORDER BY a.id',
    );
    await runSql('20261211180000_cr002_member_transfer');
    await runSql('20261211180100_cr002_transfer_integrity');
    await runSql('20261215150000_cr003_transfer_roles');
    const after = await db.prisma.$queryRawUnsafe(
      'SELECT a.id, a.role, a.normalized_email, p.password_hash FROM app.accounts a JOIN app.password_credentials p ON p.account_id = a.id ORDER BY a.id',
    );
    expect(after).toEqual(before);
    expect(await legacyHistory()).toEqual(beforeHistory);
    expect(await businessSnapshot()).toEqual(beforeBusiness);
    expect((after as unknown[]).length).toBe(2);
    await runSql('20261212164000_auth004_google_link');
    await runSql('20261218120000_cr005_personal_reminders');
    await runSql('20261219020000_cr006_deadlines');
    expect(
      await db.prisma.task.count({
        where: { deadlineAt: null, deadlineRevision: 0 },
      }),
    ).toBe(2);
    expect(
      await db.prisma.completionSubmission.count({
        where: {
          deadlineAtSubmission: null,
          deadlineTimeliness: 'NOT_APPLICABLE',
        },
      }),
    ).toBe(2);
    expect(await businessSnapshot()).toMatchObject(beforeBusiness as object);
    expect(await legacyHistory()).toEqual(beforeHistory);
  } finally {
    await db.disconnect();
    await container.stop();
  }
});
