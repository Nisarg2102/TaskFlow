import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { INestApplication } from '@nestjs/common';
import type { ManagedDatabaseClient } from '../../packages/database/dist';

export async function reminderCapacity(
  db: ManagedDatabaseClient,
  app: INestApplication,
) {
  if (!process.env.DATABASE_URL?.endsWith('/tasky_e2e_fullstack'))
    throw Error('Disposable fixture required');
  const { SessionService } =
    await import('../../apps/api/dist/modules/auth/session.service.js');
  const { TransactionCoordinator } =
    await import('../../apps/api/dist/infrastructure/transactions/transaction-coordinator.js');
  const sessions = app.get(SessionService);
  const tx = app.get(TransactionCoordinator);
  const records = Array.from(
    { length: 500 - (await db.prisma.account.count()) },
    () => ({ id: randomUUID() }),
  );
  await db.prisma.accountIdentity.createMany({ data: records });
  await db.prisma.account.createMany({
    data: records.map(({ id }, i) => ({
      id,
      fullName: 'Fixture ' + i,
      email: id + '@tasky.test',
      normalizedEmail: id + '@tasky.test',
      role: 'MEMBER' as const,
      status: 'ACTIVE' as const,
      emailVerifiedAt: new Date(),
      activatedAt: new Date(),
      version: 1,
    })),
  });
  expect(await db.prisma.account.count()).toBe(500);
  const base = (await app.getUrl()) + '/api/v1/';
  const admin = await db.prisma.account.findFirstOrThrow({
    where: { role: 'ADMIN' },
  });
  const rows = Array.from({ length: 1000 }, (_, i) => ({
    id: randomUUID(),
    employeeId: records[i % 100].id,
    taskId: randomUUID(),
  }));
  await db.prisma.$transaction([
    db.prisma.task.createMany({
      data: rows.map(({ taskId, employeeId }, i) => ({
        id: taskId,
        readableTaskId: 'TASK-' + (500000 + i),
        title: 'Capacity test',
        entityName: 'DEMO',
        description: 'Fixture',
        taskDate: new Date(),
        currentAssigneeId: employeeId,
        originalCreatorId: admin.id,
        currentAssignerId: admin.id,
        creatorNameSnapshot: admin.fullName,
        creatorRoleSnapshot: 'ADMIN' as const,
      })),
    }),
    db.prisma.assignmentRelationship.createMany({
      data: rows.map((r) => ({
        ...r,
        assignerId: admin.id,
        creationSource: 'INITIAL_ASSIGNMENT' as const,
        assignerNameSnapshot: admin.fullName,
        assignerRoleSnapshot: 'ADMIN' as const,
        employeeNameSnapshot: 'Fixture',
        employeeRoleSnapshot: 'MEMBER' as const,
      })),
    }),
  ]);
  await db.prisma.personalTaskReminder.createMany({
    data: rows.slice(100).map(({ id, employeeId, taskId }) => ({
      relationshipId: id,
      employeeId,
      taskId,
      remindAt: new Date(Date.now() + 600000),
    })),
  });
  const samples: Record<string, number[]> = {};
  const clients = await Promise.all(
    records.slice(0, 100).map(async ({ id }, i) => {
      const issued = await tx.run((ctx) =>
        sessions.issueSessionInTransaction(ctx, {
          accountId: id,
          scope: 'EMPLOYEE',
          authenticationMethod: 'LOCAL',
        }),
      );
      const binding = { taskId: rows[i].taskId, relationshipId: rows[i].id };
      const call = async (
        label: string,
        path: string,
        method = 'GET',
        payload?: unknown,
      ) => {
        const start = performance.now();
        const res = await fetch(base + path, {
          headers: {
            cookie: 'tasky_session=' + issued.rawToken,
            'x-csrf-token': issued.csrfToken,
            'content-type': 'application/json',
            'idempotency-key': randomUUID(),
          },
          method,
          body: JSON.stringify(payload),
        });
        const body = await res.json();
        if (!res.ok)
          throw Error(label + ' ' + res.status + ' ' + body.error?.code);
        (samples[label] ??= []).push(performance.now() - start);
        return body.data;
      };
      return async () => {
        const result = await call('create', 'reminders', 'POST', {
          ...binding,
          schedule: { option: 'M30' },
        });
        const reminder = result.items[0].reminder;
        await call('edit', 'reminders', 'PATCH', {
          ...binding,
          reminderId: reminder.id,
          version: 1,
          schedule: { option: 'M15' },
        });
        await call('myTasks', 'tasks/my');
        await call('detail', 'tasks/' + binding.taskId);
        await call('summary', 'notifications/summary');
      };
    }),
  );
  await Promise.all(clients.map((run) => run()));
  await db.prisma.personalTaskReminder.updateMany({
    where: { employeeId: { in: records.map((r) => r.id) } },
    data: { remindAt: new Date(Date.now() - 30000) },
  });
  await db.prisma.$executeRaw`ANALYZE app.personal_task_reminders`;
  const plan = await db.prisma
    .$queryRaw`EXPLAIN SELECT * FROM app.personal_task_reminders WHERE triggered_at IS NULL AND remind_at<=statement_timestamp() ORDER BY remind_at,id LIMIT 20`;
  expect(JSON.stringify(plan)).toContain('due_reminders');
  const { PersonalReminders } =
    await import('../../apps/worker/dist/jobs/personal-reminders.js');
  const { WorkerDatabaseService } =
    await import('../../apps/worker/dist/infrastructure/database/worker-database.service.js');
  const service = new WorkerDatabaseService(process.env.DATABASE_URL);
  const job = new PersonalReminders(service);
  const start = performance.now();
  const cpu = process.cpuUsage();
  const rss = process.memoryUsage().rss;
  try {
    job.onModuleInit();
    await expect
      .poll(
        () =>
          db.prisma.personalTaskReminder.count({
            where: {
              employeeId: { in: records.map((r) => r.id) },
              triggeredAt: null,
            },
          }),
        { timeout: 20000, intervals: [100] },
      )
      .toBe(0);
    expect(
      await db.prisma.notification.count({
        where: {
          eventType: 'PERSONAL_TASK_REMINDER',
          recipientAccountId: { in: records.map((r) => r.id) },
        },
      }),
    ).toBe(1000);
    console.log(
      'CR005 capacity',
      JSON.stringify({
        p95ms: Object.fromEntries(
          Object.entries(samples).map(([k, v]) => [
            k,
            Math.round(v.sort((a, b) => a - b)[94]),
          ]),
        ),
        backlogMs: Math.round(performance.now() - start),
        sharedCpuUs: process.cpuUsage(cpu),
        sharedRssDelta: process.memoryUsage().rss - rss,
      }),
    );
  } finally {
    job.onModuleDestroy();
    await service.onModuleDestroy();
  }
}
