import { expect, type Browser } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import type { StartedTestContainer } from 'testcontainers';
import {
  ChatStore,
  createManagedDatabaseClient,
  type ManagedDatabaseClient,
} from '../../packages/database/dist';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync } from 'node:fs';
export async function runChatChecks(
  browser: Browser,
  baseURL: string,
  db: ManagedDatabaseClient,
  container: StartedTestContainer,
  passwords: string[],
) {
  const handles = ['admin', 'head', 'hod', 'member2', 'member1', 'peer'];
  const users = await Promise.all(
    handles.map(async (handle, i) => {
      const email = handle + '.e2e@tasky.test';
      const person = await db.prisma.account.findUniqueOrThrow({
        where: { normalizedEmail: email },
      });
      const ctx = await browser.newContext({
        baseURL,
        viewport: { width: 1440, height: 900 },
      });
      const page = await ctx.newPage();
      const api = ctx.request;
      const csrf = async () => ({
        'x-csrf-token': (await (await api.get('/api/v1/auth/csrf')).json()).data
          .csrfToken,
      });
      expect(
        (
          await api.post('/api/v1/auth/login', {
            data: { email, password: passwords[i] },
            headers: await csrf(),
          })
        ).ok(),
      ).toBeTruthy();
      const headers = await csrf();
      const post = (endpoint: string, data: unknown) =>
        api.post('/api/v1/chat/' + endpoint, { headers, data });
      const get = (endpoint: string) => api.get('/api/v1/chat/' + endpoint);
      await page.goto('/chat');
      await expect(
        page.getByRole('link', { name: 'Chat', exact: true }),
      ).toBeVisible();
      return { ctx, page, post, get, person, headers };
    }),
  );
  const [admin, head, hod, member] = users;
  const a = admin.page,
    m = member.page;
  await a.getByLabel('Search employees').fill('Second Member');
  await a.getByRole('button', { name: /Second Member/ }).click();
  const input = a.getByRole('textbox', { name: 'Message', exact: true });
  await input.fill('   ');
  await expect(a.getByRole('button', { name: 'Send' })).toBeDisabled();
  await input.fill('a'.repeat(2001));
  await expect(a.getByRole('button', { name: 'Send' })).toBeDisabled();
  await input.fill('Please check the GST figures.');
  await input.press('Shift+Enter');
  await input.pressSequentially('Can we review them today?');
  await input.press('Enter');
  await expect(a.getByText(/Can we review them today/).last()).toBeVisible();
  await expect(m.getByRole('link', { name: /Chat.*unread/ })).toBeVisible({
    timeout: 10000,
  });
  expect(
    (await (await member.get('messages?peer=' + admin.person.id)).json()).data
      .messages[0].seen,
  ).toBeNull();
  await m.goto('/notifications');
  await m
    .getByRole('link', { name: /New message from E2E System Admin/ })
    .click();
  await expect(m.getByText(/Can we review them today/).last()).toBeVisible();
  await expect(a.getByText(/· Read/).first()).toBeVisible({ timeout: 10000 });
  await m
    .getByLabel('Message', { exact: true })
    .fill('Yes, the report is ready.');
  await m.getByLabel('Message', { exact: true }).press('Enter');
  await expect(a.getByText('Yes, the report is ready.').last()).toBeVisible({
    timeout: 8000,
  });
  mkdirSync('test-results/chat', { recursive: true });
  await expect(
    a.getByRole('button', { name: /Second Member.*Yes, the report/ }),
  ).toBeVisible({ timeout: 8000 });
  await a.screenshot({ path: 'test-results/chat/desktop.png' });
  await m.setViewportSize({ width: 390, height: 844 });
  await m.screenshot({ path: 'test-results/chat/mobile.png' });
  expect(
    await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
  await m.getByRole('button', { name: 'Back to conversations' }).click();
  await m.reload();
  await expect(m.getByText('E2E System Admin').first()).toBeVisible();
  const axe = await new AxeBuilder({ page: a })
    .include('section[aria-label="Employee chat"]')
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await a.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    });
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await member.post('messages', {
    peer: admin.person.id,
    text: 'Hidden tab check',
    retry: randomUUID(),
  });
  await a.waitForTimeout(2300);
  expect(
    (await (await member.get('messages?peer=' + admin.person.id)).json()).data
      .messages[0].seen,
  ).toBeNull();
  await a.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    Reflect.deleteProperty(document, 'visibilityState');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect
    .poll(
      async () =>
        (await (await member.get('messages?peer=' + admin.person.id)).json())
          .data.messages[0].seen,
      { timeout: 10000 },
    )
    .not.toBeNull();
  await admin.ctx.setOffline(true);
  await expect(a.getByText(/Network unavailable/)).toBeVisible();
  await expect(
    a.getByRole('button', { name: 'Send', exact: true }),
  ).toBeDisabled();
  await admin.ctx.setOffline(false);
  await expect(a.getByText(/Network unavailable/)).toHaveCount(0);
  const tab = await admin.ctx.newPage();
  await tab.goto('/chat');
  await expect(tab.getByText('Second Member').first()).toBeVisible();
  await tab.close();
  expect(
    (
      await admin.ctx.request.get('/api/v1/chat/unread', {
        headers: { 'x-chat-account': head.person.id },
      })
    ).status(),
  ).toBe(403);
  // Each isolated role sends through the actual composer across role boundaries.
  for (const [i, j] of [
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 2],
    [1, 3],
    [2, 0],
    [2, 1],
    [2, 3],
    [2, 5],
    [3, 0],
    [3, 1],
    [3, 2],
    [3, 4],
  ]) {
    const page = users[i].page;
    const target = users[j].person;
    await page.goto('/chat');
    await page.getByLabel('Search employees').fill(target.fullName);
    await page
      .getByRole('button', { name: new RegExp(target.fullName) })
      .click();
    const message = 'Review ' + i + ' to ' + j;
    const field = page.getByLabel('Message', { exact: true });
    await field.fill(message);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(
      page.getByRole('region', { name: 'Message history' }).getByText(message),
    ).toBeVisible();
    expect(
      await (await users[j].get('messages?peer=' + users[i].person.id)).text(),
    ).toContain(message);
  }
  const simultaneous = {
    peer: head.person.id,
    text: 'Parallel retry',
    retry: randomUUID(),
  };
  const replies = await Promise.all([
    admin.post('messages', simultaneous),
    admin.post('messages', simultaneous),
  ]);
  expect(replies.map((r) => r.status())).toEqual([200, 200]);
  expect(
    (
      await (await head.get('messages?peer=' + admin.person.id)).json()
    ).data.messages.filter(
      (m: { text: string }) => m.text === 'Parallel retry',
    ),
  ).toHaveLength(1);
  const marker = 'fixture-' + randomUUID();
  for (const u of users) {
    const directory = (await (await u.get('employees')).json()).data;
    expect(directory).toHaveLength(5);
    expect(Object.keys(directory[0]).sort()).toEqual([
      'fullName',
      'id',
      'role',
    ]);
    for (const v of users) {
      const body = { peer: v.person.id, text: marker, retry: randomUUID() };
      const res = await u.post('messages', body);
      expect(res.status()).toBe(u === v ? 404 : 200);
      if (u === v) continue;
      expect((await u.post('messages', body)).status()).toBe(200);
      expect(
        (await u.post('messages', { ...body, text: 'different' })).status(),
      ).toBe(409);
      const result = await v.get('messages?peer=' + u.person.id);
      expect(result.headers()['cache-control']).toContain('no-store');
      const messages = (await result.json()).data.messages;
      expect(
        messages.filter(
          (x: { sender: string; text: string }) =>
            x.sender === u.person.id && x.text === marker,
        ),
      ).toHaveLength(1);
    }
  }
  const privateMessage = {
    peer: member.person.id,
    text: '<script>personal</script>',
    retry: randomUUID(),
  };
  expect((await hod.post('messages', privateMessage)).ok()).toBe(true);
  const msg = (
    await (await member.get('messages?peer=' + hod.person.id)).json()
  ).data.messages[0];
  for (const stranger of [admin, head, users[4], users[5]]) {
    expect(
      await (await stranger.get('messages?peer=' + hod.person.id)).text(),
    ).not.toContain(msg.id);
    expect(
      (
        await stranger.post('read', { ids: [msg.id], peer: hod.person.id })
      ).status(),
    ).toBe(404);
  }
  expect(
    (await (await member.get('messages?peer=' + hod.person.id)).json()).data
      .messages[0].seen,
  ).toBeNull();
  for (const bad of [
    { sender: head.person.id },
    { attachment: true },
    { text: ' ' },
    { text: 'x'.repeat(2001) },
  ])
    expect(
      (await hod.post('messages', { ...privateMessage, ...bad })).status(),
    ).toBe(422);
  expect(
    (
      await hod.ctx.request.post('/api/v1/chat/messages', {
        data: privateMessage,
      })
    ).status(),
  ).toBe(403);
  const anon = await browser.newContext({ baseURL });
  expect((await anon.request.get('/api/v1/chat/unread')).status()).toBe(401);
  await anon.close();
  await member.page.goto('/chat');
  await member.page.getByLabel('Search employees').fill('HOD Reviewer');
  await member.page.getByRole('button', { name: /HOD Reviewer/ }).click();
  await expect(
    member.page.getByText(privateMessage.text, { exact: true }).last(),
  ).toBeVisible();
  await expect(
    member.page.locator('section[aria-label="Conversation"] script'),
  ).toHaveCount(0);
  for (const u of users) await u.page.close();
  const dump = await container.exec([
    'pg_dump',
    '-U',
    'postgres',
    'tasky_e2e_fullstack',
  ]);
  expect(dump.exitCode).toBe(0);
  expect(dump.output.includes(marker)).toBe(false);
  const restore = await container.exec([
    'sh',
    '-ec',
    `createdb -U postgres restored && pg_dump -U postgres tasky_e2e_fullstack | psql -q -U postgres -v ON_ERROR_STOP=1 restored >/dev/null && psql -U postgres -At restored -c "select count(*),to_regclass('public.chat_message') is null from app.accounts"`,
  ]);
  expect(restore.exitCode).toBe(0);
  expect(restore.output).toContain('6|t');
  const tmp = createManagedDatabaseClient({
    connectionString: process.env.CHAT_DATABASE_URL!,
  });
  const store = new ChatStore();
  try {
    const pool = tmp.pool;
    // Isolated server-side clock fixtures without changing the machine clock.
    const short = 'Short lifetime fixture';
    const key = randomUUID();
    await pool.query(
      "insert into chat_message(sender,recipient,retry,body,sent,expires) values($1,$2,$3,$4,statement_timestamp()-interval '24 hours'+interval '7 seconds',statement_timestamp()+interval '7 seconds')",
      [admin.person.id, member.person.id, key, short],
    );
    const mobile = await member.ctx.newPage();
    await mobile.goto('/chat#' + admin.person.id);
    const region = mobile.getByRole('region', { name: 'Message history' });
    await expect(region.getByText(short)).toBeVisible();
    await member.ctx.setOffline(true);
    await expect(region.getByText(short)).toHaveCount(0, { timeout: 11000 });
    await expect(region.getByText(/Can we review them today/)).toBeVisible();
    await member.ctx.setOffline(false);
    await mobile.close();
    expect(
      (
        await (await member.get('messages?peer=' + admin.person.id)).text()
      ).includes(short),
    ).toBe(false);
    await store.cleanup();
    expect(
      (
        await pool.query(
          'select count(*)::int as n from chat_message where retry=$1',
          [key],
        )
      ).rows[0].n,
    ).toBe(0);
    await db.prisma.account.update({
      where: { id: users[5].person.id },
      data: { role: 'MEMBER' },
    });
    const newRole = (await (await admin.get('employees?search=Peer')).json())
      .data;
    expect(newRole[0].role).toBe('MEMBER');
    expect(
      await (await admin.get('messages?peer=' + users[5].person.id)).text(),
    ).toContain(marker);
    await store.purge(users[5].person.id);
    expect(await store.participants()).not.toContain(users[5].person.id);
    const missing = randomUUID();
    expect(
      (
        await admin.post('messages', {
          peer: missing,
          retry: randomUUID(),
          text: 'No target',
        })
      ).status(),
    ).toBe(404);
    await store.send(
      admin.person.id,
      missing,
      'Orphaned test data',
      randomUUID(),
    );

    expect(
      (
        await pool.query(
          "select count(*)::int n from chat_message where expires-sent<>interval '24 hours'",
        )
      ).rows[0].n,
    ).toBe(0);
    await pool.query(
      "update chat_message set sent=statement_timestamp()-interval '24 hours',expires=statement_timestamp(),seen=null where id=$1",
      [msg.id],
    );
    expect(
      await (await member.get('messages?peer=' + hod.person.id)).text(),
    ).not.toContain(msg.id);
    expect(
      (
        await member.post('read', { peer: hod.person.id, ids: [msg.id] })
      ).status(),
    ).toBe(404);
    expect(await store.backlog()).toBe(1);
    await Promise.all([store.cleanup(), store.cleanup()]);
    expect(await store.backlog()).toBe(0);
    await pool.query(
      "insert into chat_message(sender,recipient,retry,body,sent,expires) select $1,$2,uuidv7(),'expired',statement_timestamp()-interval '25 hours',statement_timestamp()-interval '1 hour' from generate_series(1,5000)",
      [hod.person.id, head.person.id],
    );
    const start = performance.now();
    const { ChatCleanup } =
      await import('../../apps/worker/dist/jobs/chat-cleanup.js');
    const { WorkerDatabaseService } =
      await import('../../apps/worker/dist/infrastructure/database/worker-database.service.js');
    const workerDb = new WorkerDatabaseService(process.env.DATABASE_URL);
    const one = new ChatCleanup(store, workerDb),
      two = new ChatCleanup(store, workerDb);
    try {
      one.onModuleInit();
      await two.run();
      await expect.poll(() => store.backlog()).toBe(0);
      await expect
        .poll(async () => (await store.participants()).includes(missing))
        .toBe(false);
      console.log('CHAT_CLEANUP_MS', Math.round(performance.now() - start));
    } finally {
      one.onModuleDestroy();
      two.onModuleDestroy();
      await workerDb.onModuleDestroy();
    }
  } finally {
    await store.onModuleDestroy();
    await tmp.disconnect();
  }
  await db.prisma.session.updateMany({
    where: { accountId: head.person.id },
    data: { revokedAt: new Date() },
  });
  expect((await head.get('unread')).status()).toBe(401);
  const session = admin.ctx.request;
  expect(
    (
      await session.post('/api/v1/auth/logout', { headers: admin.headers })
    ).status(),
  ).toBe(204);
  expect((await admin.get('unread')).status()).toBe(401);
  const loginPage = await admin.ctx.newPage();
  await loginPage.goto('/login');
  await loginPage.getByLabel('Email address').fill('admin.e2e@tasky.test');
  await loginPage.locator('input[name=password]').fill(passwords[0]);
  await loginPage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(loginPage).toHaveURL(/dashboard/);
  await loginPage.goto('/chat');
  await expect(
    loginPage.getByRole('button', { name: /Second Member/ }),
  ).toBeVisible();
  await expect(
    loginPage.getByRole('button', {
      name: /attach|upload|call|delete|forward|edit message/i,
    }),
  ).toHaveCount(0);
  for (const u of users) await u.ctx.close();
}
