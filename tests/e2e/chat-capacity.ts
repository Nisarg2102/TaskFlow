import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { INestApplication } from '@nestjs/common';
import type { ManagedDatabaseClient } from '../../packages/database/dist';

export async function chatCapacity(
  db: ManagedDatabaseClient,
  app: INestApplication,
) {
  if (
    process.env.TASKFLOW_CHAT_TEST !== '1' ||
    !process.env.DATABASE_URL?.endsWith('/tasky_e2e_fullstack')
  )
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
  const clients = await Promise.all(
    records.slice(0, 100).map(async ({ id }, i) => {
      const issued = await tx.run((ctx) =>
        sessions.issueSessionInTransaction(ctx, {
          accountId: id,
          scope: 'EMPLOYEE',
          authenticationMethod: 'LOCAL',
        }),
      );
      const peer = records[(i + 1) % 100].id;
      return async (path: string, times: number[]) => {
        const start = performance.now();
        const send = path === 'chat/messages';
        const result = await fetch(
          base + path + (path.endsWith('?peer=') ? peer : ''),
          {
            headers: {
              cookie: 'tasky_session=' + issued.rawToken,
              'x-csrf-token': issued.csrfToken,
              'content-type': 'application/json',
            },
            method: send ? 'POST' : 'GET',
            body: send
              ? JSON.stringify({
                  peer,
                  text: 'Temporary load fixture',
                  retry: randomUUID(),
                })
              : undefined,
          },
        );
        await result.arrayBuffer();
        if (!result.ok) throw Error(path + ' returned ' + result.status);
        times.push(performance.now() - start);
      };
    }),
  );
  const times: number[] = [],
    baseline: number[] = [],
    during: number[] = [];
  const p95 = (values: number[]) =>
    Math.round(
      values.sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1],
    );
  const business = [
    'notifications/summary',
    'dashboard/overview',
    'tasks',
    'auth/session',
  ];
  await Promise.all(clients.map((run, i) => run(business[i % 4], baseline)));
  const start = performance.now();
  await Promise.all(
    clients.map(async (run, i) => {
      await new Promise((r) => setTimeout(r, i * 10));
      await run('chat/messages', times);
      for (let t = 0; t < 10; t++) {
        const jobs = [];
        if (t % 2 === 0) jobs.push(run('chat/messages?peer=', times));
        if (t % 5 === 0)
          jobs.push(
            run('chat/unread', times),
            run('chat/conversations', times),
            run(business[i % 4], during),
          );
        await Promise.all(jobs);
        await new Promise((r) =>
          setTimeout(
            r,
            Math.max(0, start + (t + 1) * 1000 + i * 10 - performance.now()),
          ),
        );
      }
    }),
  );
  console.log(
    'CHAT_CAPACITY',
    JSON.stringify({
      chat: times.length,
      business: during.length,
      chatP95: p95(times),
      businessP95: p95(during),
      baselineP95: p95(baseline),
    }),
  );
}
