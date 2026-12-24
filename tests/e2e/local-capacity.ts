import type { ManagedDatabaseClient } from '../../packages/database/dist';
import {
  request,
  type Browser,
  type APIRequestContext,
} from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';

type Employee = {
  email: string;
  fullName: string;
  role: 'MEMBER' | 'HOD';
  password: string;
};
export async function runCapacity(
  baseURL: string,
  seed: (employee: Employee) => Promise<string>,
  db: ManagedDatabaseClient,
  webPid?: number,
  browser?: Browser,
) {
  if (
    !process.env.DATABASE_URL?.endsWith('/tasky_e2e_fullstack') ||
    !/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL)
  )
    throw Error('Disposable local test only');
  const soak = process.env.TASKFLOW_SOAK;
  const count = soak === 'trial' ? 5 : 100;
  const clients: APIRequestContext[] = [];
  const ids: string[] = [];
  const tokens: string[] = [];
  try {
    for (let i = 0; i < count; i++) {
      // Stay inside the real login limit of 20 per IP per minute.
      if (i && i % 20 === 0) await wait(61000);
      const email = 'capacity' + i + '@tasky.test',
        password = randomUUID();
      ids.push(
        await seed({
          fullName: 'Capacity user ' + i,
          email,
          password,
          role: i % 10 === 0 ? 'HOD' : 'MEMBER',
        }),
      );
      const api = await request.newContext({ baseURL });
      clients.push(api);
      const csrf = async () =>
        (await (await api.get('/api/v1/auth/csrf')).json()).data.csrfToken;
      const login = await api.post('/api/v1/auth/login', {
        headers: { 'x-csrf-token': await csrf() },
        data: { email, password },
      });
      if (!login.ok()) throw Error('Login status ' + login.status());
      if (soak) tokens.push(await csrf());
      if (i && !soak) {
        const due = new Date(Date.now() + 3 * 86400000).toISOString();
        const created = await api.post('/api/v1/tasks', {
          headers: {
            'x-csrf-token': await csrf(),
            'Idempotency-Key': randomUUID(),
          },
          data: {
            title: 'Review records',
            description: 'Review and reconcile the records',
            entityName: 'Capacity test',
            assigneeId: ids[i - 1],
            priority: 'NORMAL',
            taskDate: due.slice(0, 10),
            deadlineAt: due,
          },
        });
        if (!created.ok()) throw Error('Create status ' + created.status());
      }
      if ((i + 1) % 20 === 0) console.log('Capacity sessions', i + 1);
    }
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
    if ((await db.prisma.account.count()) !== 500)
      throw Error('Expected 500 accounts');
    console.log('Capacity accounts', 500);
    if (soak) {
      if (!webPid || !['trial', 'full'].includes(soak))
        throw Error('Invalid endurance mode');
      const { endurance } = await import('./endurance');
      return await endurance(clients, ids, db, webPid, tokens, soak === 'full');
    }
    const paths = [
      'tasks?deadline=UPCOMING',
      'tasks/my?deadline=UPCOMING',
      'dashboard/overview',
      'synchronization',
    ];
    const timings = paths.map(() => [] as number[]);
    const rendering = process.env.TASKFLOW_RENDER_LOAD === '1';
    if (rendering && !browser) throw Error('Chromium required');
    // Compare the same proxy routes without accumulating Playwright request
    // steps in the process that also hosts the API. Never follow redirects.
    const native = rendering && process.env.TASKFLOW_NATIVE_READS === '1';
    const sessions = native
      ? await Promise.all(
          clients.map(async (client) => {
            const session = (await client.storageState()).cookies.find(
              (c) => c.name === 'tasky_session' && c.domain === '127.0.0.1',
            );
            if (!session) throw Error('Missing local session');
            return session.value;
          }),
        )
      : [];
    if (native && new Set(sessions).size !== count)
      throw Error('Expected unique sessions');
    const render =
      rendering && browser
        ? await (
            await import('./render-capacity')
          ).renderCapacity(browser, baseURL, clients.slice(0, 4))
        : undefined;
    const end = performance.now() + (render ? 300000 : 120000);
    await Promise.all([
      render?.(end),
      ...clients.slice(render ? 4 : 0).map(async (api, i) => {
        await wait(i * 10);
        let j = i;
        while (performance.now() < end) {
          const k = j++ % paths.length;
          const start = performance.now();
          if (native) {
            const response = await fetch(baseURL + '/api/v1/' + paths[k], {
              headers: { cookie: 'tasky_session=' + sessions[i + 4] },
              redirect: 'error',
              signal: AbortSignal.timeout(30000),
            });
            const body = await response.json();
            timings[k].push(performance.now() - start);
            if (!response.ok || !body.data)
              throw Error(
                'Invalid response ' + k + ' status ' + response.status,
              );
            await wait(1000);
            continue;
          }
          const res = await api.get('/api/v1/' + paths[k], { maxRedirects: 0 });
          timings[k].push(performance.now() - start);
          if (!res.ok() || !(await res.json()).data)
            throw Error('Invalid response ' + k + ' status ' + res.status());
          await res.dispose();
          await wait(1000);
        }
      }),
    ]);
    let passed = true;
    timings.forEach((values, k) => {
      const p95 = values.sort((a, b) => a - b)[
        Math.ceil(values.length * 0.95) - 1
      ];
      console.log('Capacity result', paths[k], values.length, p95);
      if (!(p95 < (k === 2 ? 1000 : 500))) passed = false;
    });
    if (!passed) throw Error('Capacity p95 exceeded target');
  } finally {
    await Promise.all(clients.map((c) => c.dispose()));
  }
}
