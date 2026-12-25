import { expect, type Browser } from '@playwright/test';
import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import type { ManagedDatabaseClient } from '../../packages/database/dist';
import AxeBuilder from '@axe-core/playwright';
export async function runReminders(
  browser: Browser,
  baseURL: string,
  db: ManagedDatabaseClient,
  app: INestApplication,
  passwords: string[],
) {
  if (!process.env.DATABASE_URL?.endsWith('/tasky_e2e_fullstack'))
    throw Error('Disposable fixture required');
  const sql = db.prisma;
  const users = await Promise.all(
    ['admin', 'head', 'hod', 'member2'].map(async (handle, i) => {
      const email = handle + '.e2e@tasky.test';
      const { id } = await sql.account.findUniqueOrThrow({
        where: { normalizedEmail: email },
      });
      const ctx = await browser.newContext({
        baseURL,
        viewport:
          i === 3 ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(9000);
      const api = ctx.request;
      const csrf = async () => ({
        'x-csrf-token': (await (await api.get('/api/v1/auth/csrf')).json()).data
          .csrfToken,
      });
      expect(
        (
          await api.post('/api/v1/auth/login', {
            headers: await csrf(),
            data: { email, password: passwords[i] },
          })
        ).ok(),
      ).toBeTruthy();
      const headers = await csrf();
      const post = (
        path: string,
        data: unknown,
        method = 'POST',
        key = randomUUID(),
      ) =>
        api.fetch('/api/v1/' + path, {
          data,
          method,
          headers: { ...headers, 'Idempotency-Key': key },
        });
      const get = (path: string) => api.get('/api/v1/' + path);
      const remove = (id: string, version: number) =>
        api.delete('/api/v1/tasks/' + id, {
          headers: {
            ...headers,
            'Idempotency-Key': randomUUID(),
            'If-Match': '"' + version + '"',
          },
        });
      return { post, get, ctx, page, id, handle, remove };
    }),
  );
  const [admin, head, hod, member] = users;
  const tasks = await Promise.all(
    users.slice(1).map(async (u) => {
      const res = await admin.post('tasks', {
        title: 'GST reconciliation',
        entityName: 'ABC Industries',
        taskDate: '2026-12-18',
        description: 'Reconcile purchase records',
        assigneeId: u.id,
        priority: 'URGENT',
      });
      expect(res.status()).toBe(201);
      return (await res.json()).data.id as string;
    }),
  );
  const dispatch = () => sql.$queryRaw`SELECT app.dispatch_due_reminders()`;
  const pending = (taskId: string) =>
    sql.personalTaskReminder.findFirst({
      where: { taskId, triggeredAt: null },
    });
  const due = (taskId: string) =>
    sql.personalTaskReminder.updateMany({
      where: { taskId, triggeredAt: null },
      data: { remindAt: new Date(Date.now() - 60000) },
    });
  const list = (id: string) => 'reminders?tasks=' + id;
  const shots = 'docs/development/cr005';
  mkdirSync(shots, { recursive: true });
  await admin.page.goto('/tasks/' + tasks[2]);
  await expect(
    admin.page.getByText('GST reconciliation', { exact: false }).first(),
  ).toBeVisible();
  await expect(
    admin.page.getByRole('button', { name: 'Set Reminder' }),
  ).toHaveCount(0);
  expect((await admin.get(list(tasks[2]))).status()).toBe(403);
  expect((await (await hod.get(list(tasks[2]))).json()).data.items).toEqual([]);
  for (const [i, u] of users.slice(1).entries()) {
    const { page } = u;
    await page.goto(i === 1 ? '/tasks/' + tasks[i] : '/my-tasks');
    await page
      .getByRole('button', { name: 'Set Reminder', exact: true })
      .first()
      .click({ timeout: 10000 });
    const dialog = page.getByRole('dialog', { name: 'Personal Reminder' });
    await expect(dialog).toBeVisible();
    await dialog
      .getByLabel(['In 15 minutes', 'In 30 minutes', 'In 1 hour'][i])
      .check();
    await page.waitForTimeout(1900);
    await page.screenshot({ path: shots + '/' + u.handle + '.png' });
    const violations = (
      await new AxeBuilder({ page })
        .include('dialog[open]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations;
    expect(violations.map((v) => v.id)).toEqual([]);
    await dialog.getByRole('button', { name: 'Set Reminder' }).click();
    await expect(
      page.getByRole('button', { name: 'Edit Reminder' }).first(),
    ).toBeVisible();
    expect(
      (await sql.task.findUniqueOrThrow({ where: { id: tasks[i] } })).status,
    ).toBe('ASSIGNED');
    expect(
      Math.round(
        ((await pending(tasks[i]))!.remindAt.valueOf() - Date.now()) / 60000,
      ),
    ).toBe([15, 30, 60][i]);
  }
  const { page, post, get } = member;
  const id = tasks[2];
  const binding = (await (await get(list(id))).json()).data.items[0];
  const create = {
    taskId: id,
    relationshipId: binding.relationshipId,
    schedule: { option: 'M15' },
  };
  expect((await admin.post('reminders', create)).status()).toBe(403);
  expect((await head.post('reminders', create)).status()).toBe(404);
  expect(
    (await post('reminders', { ...create, employeeId: hod.id })).status(),
  ).toBe(422);
  expect((await post('reminders', create)).status()).toBe(409);
  const dialog = page.getByRole('dialog', { name: 'Personal Reminder' });
  for (const option of [
    'In 3 hours',
    'Tomorrow at 9:00 AM IST',
    'Custom date and time',
  ]) {
    await page.getByRole('button', { name: 'Edit Reminder' }).first().click();
    await dialog.getByLabel(option).check();
    if (option.startsWith('Custom')) {
      const save = dialog.getByRole('button', { name: 'Save Changes' });
      await save.click();
      await expect(dialog.locator(':invalid').first()).toBeVisible();
      await dialog.locator('[type=date]').fill('2020-01-01');
      await save.click();
      await expect(dialog.locator('[type=time]:invalid')).toBeVisible();
      await dialog.locator('[type=time]').fill('09:30');
      await save.click();
      await expect(dialog.getByRole('alert')).toBeVisible();
      await dialog.locator('[type=date]').fill('2099-01-01');
    }
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog).toHaveCount(0);
  }
  expect((await pending(id))!.remindAt.toISOString()).toBe(
    '2099-01-01T04:00:00.000Z',
  );
  const latest = await pending(id);
  await page.getByRole('button', { name: 'Cancel Reminder' }).first().click();
  const cancellation = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname === '/api/v1/reminders/cancel',
  );
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Cancel Reminder' })
    .click();
  const cancelled = await cancellation;
  expect(cancelled.request().postDataJSON()).toMatchObject({
    taskId: id,
    reminderId: latest!.id,
    version: latest!.version,
  });
  expect(cancelled.status()).toBe(200);
  await expect.poll(() => pending(id)).toBeNull();
  const key = randomUUID();
  const replay = () => post('reminders', create, 'POST', key);
  expect(
    (await Promise.all([replay(), replay()])).map((r) => r.status()),
  ).toEqual([200, 200]);
  const original = await pending(id);
  const change = {
    taskId: id,
    relationshipId: create.relationshipId,
    reminderId: original!.id,
    version: 1,
  };
  expect(
    (
      await Promise.all(
        [1, 2].map(() =>
          post('reminders', { ...change, schedule: create.schedule }, 'PATCH'),
        ),
      )
    )
      .map((r) => r.status())
      .sort(),
  ).toEqual([200, 409]);
  await dispatch();
  expect(await pending(id)).toBeTruthy();
  await due(id);
  await expect(
    sql.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT app.dispatch_due_reminders()`;
      throw Error('rollback');
    }),
  ).rejects.toThrow('rollback');
  expect(await pending(id)).toBeTruthy();
  await Promise.all([dispatch(), dispatch()]);
  expect(await pending(id)).toBeNull();
  expect(
    (await post('reminders/cancel', { ...change, version: 2 })).status(),
  ).toBe(409);
  expect(
    await sql.notification.count({ where: { businessEventId: original!.id } }),
  ).toBe(1);
  expect((await replay()).status()).toBe(200);
  expect(await pending(id)).toBeNull();
  await page
    .getByRole('button', { name: 'Latest notifications' })
    .first()
    .click();
  await expect(page.getByText('Personal Task Reminder').first()).toBeVisible();
  await page.goto('/notifications');
  await page
    .getByRole('button', { name: 'View Task' })
    .first()
    .click({ timeout: 10000 });
  await expect(page).toHaveURL(new RegExp('/tasks/' + id));
  expect(
    (
      await sql.notification.findFirstOrThrow({
        where: { businessEventId: original!.id },
      })
    ).readAt,
  ).toBeTruthy();
  expect((await post('notifications/clear', undefined)).ok()).toBeTruthy();
  expect(
    await sql.personalTaskReminder.findUnique({ where: { id: original!.id } }),
  ).toBeNull();
  expect(
    (await Promise.all([1, 2].map(() => post('reminders', create))))
      .map((r) => r.status())
      .sort(),
  ).toEqual([200, 409]);
  const version = async (taskId: string) =>
    (await sql.task.findUniqueOrThrow({ where: { id: taskId } })).version;
  const schedule = async (u: typeof head, taskId: string) => {
    const b = (await (await u.get(list(taskId))).json()).data.items[0];
    return u.post('reminders', {
      taskId,
      relationshipId: b.relationshipId,
      schedule: { option: 'M15' },
    });
  };
  const race = await pending(id);
  const cancelRace = () =>
    post('reminders/cancel', {
      taskId: id,
      relationshipId: race!.relationshipId,
      version: race!.version,
      reminderId: race!.id,
    });
  expect(
    (await Promise.all([cancelRace(), cancelRace()])).map((r) => r.status()),
  ).toEqual([200, 200]);
  expect(await pending(id)).toBeNull();
  expect((await schedule(member, id)).ok()).toBeTruthy();
  const headTask = tasks[0];
  const old = await pending(headTask);
  await sql.task.update({
    where: { id: headTask },
    data: {
      title: 'Updated',
      entityName: 'NEW ENTITY',
      description: 'Revised',
      priority: 'NORMAL',
      taskDate: new Date(),
    },
  });
  expect((await pending(headTask))!.remindAt).toEqual(old!.remindAt);
  // Whichever operation wins, no later dispatch may redeliver the old assignment.
  async function raceDispatch(
    taskId: string,
    operation: () => Promise<import('@playwright/test').APIResponse>,
  ) {
    const scheduled = await pending(taskId);
    if (!scheduled) return operation();
    await due(taskId);
    const [response] = await Promise.all([operation(), dispatch()]);
    const count = () =>
      sql.notification.count({ where: { businessEventId: scheduled.id } });
    const after = await count();
    expect(after).toBeLessThanOrEqual(1);
    await dispatch();
    expect(await count()).toBe(after);
    expect(await pending(taskId)).toBeNull();
    return response;
  }
  for (const [sender, target] of [
    [head, hod],
    [hod, head],
  ]) {
    expect(
      (
        await raceDispatch(headTask, async () =>
          sender.post('tasks/' + headTask + '/transfer', {
            replacementEmployeeId: target.id,
            expectedVersion: await version(headTask),
          }),
        )
      ).status(),
    ).toBe(200);
    expect(await pending(headTask)).toBeNull();
  }
  expect(
    (
      await head.post('reminders', {
        ...create,
        taskId: headTask,
        relationshipId: old!.relationshipId,
      })
    ).status(),
  ).toBe(404);
  expect((await schedule(head, headTask)).ok()).toBeTruthy();
  expect(
    (
      await raceDispatch(headTask, async () =>
        admin.post('tasks/' + headTask + '/reassign', {
          replacementEmployeeId: member.id,
          expectedVersion: await version(headTask),
        }),
      )
    ).status(),
  ).toBe(200);
  expect(await pending(headTask)).toBeNull();
  expect((await schedule(member, headTask)).ok()).toBeTruthy();
  expect(
    await sql.personalTaskReminder.count({
      where: { employeeId: member.id, triggeredAt: null },
    }),
  ).toBe(2);
  await sql.$transaction([
    sql.assignmentRelationship.updateMany({
      where: { taskId: headTask, closedAt: null },
      data: {
        closedAt: new Date(),
        closureSource: 'EMPLOYEE_DELETION_UNASSIGNMENT',
      },
    }),
    sql.task.update({
      where: { id: headTask },
      data: { currentAssigneeId: null },
    }),
  ]);
  expect(await pending(headTask)).toBeNull();
  expect((await (await get(list(headTask))).json()).data.items).toEqual([]);
  for (const decision of ['reject', 'accept']) {
    const path = 'tasks/' + id;
    expect(
      (await post(path + '/open', { expectedVersion: await version(id) })).ok(),
    ).toBeTruthy();
    expect(await pending(id)).toBeTruthy();
    await due(id);
    const res = await raceDispatch(id, async () =>
      post(path + '/completions', {
        expectedVersion: await version(id),
        remarks: 'Complete',
      }),
    );
    expect(res.status()).toBe(201);
    await dispatch();
    expect(await pending(id)).toBeNull();
    expect((await post('reminders', create)).status()).toBe(404);
    const submission = (await (await admin.get(path + '/completions')).json())
      .data.items[0];
    expect(
      (
        await admin.post(
          path + '/completions/' + submission.id + '/' + decision,
          {
            expectedTaskVersion: await version(id),
            expectedSubmissionVersion: submission.version,
            ...(decision === 'reject'
              ? { instructions: 'Reconcile invoices' }
              : {}),
          },
        )
      ).ok(),
    ).toBeTruthy();
    expect(await pending(id)).toBeNull();
    if (decision === 'reject')
      expect((await post('reminders', create)).ok()).toBeTruthy();
    else expect((await post('reminders', create)).status()).toBe(404);
  }
  const target = tasks[1];
  await hod.page.bringToFront();
  await hod.page.goto('/my-tasks');
  await expect(
    hod.page.getByRole('button', { name: 'Edit Reminder' }).first(),
  ).toBeVisible();
  const before = (await (await hod.get('notifications/summary')).json()).data
    .unreadCount;
  const { PersonalReminders } =
    await import('../../apps/worker/dist/jobs/personal-reminders.js');
  const { WorkerDatabaseService } =
    await import('../../apps/worker/dist/infrastructure/database/worker-database.service.js');
  const service = new WorkerDatabaseService(process.env.DATABASE_URL);
  const job = new PersonalReminders(service);
  const selected = Date.now() + 1200;
  await sql.personalTaskReminder.updateMany({
    where: { taskId: target },
    data: { remindAt: new Date(selected) },
  });
  try {
    job.onModuleInit();
    await expect.poll(() => pending(target), { intervals: [50] }).toBeNull();
    const persisted = Date.now() - selected;
    await expect(
      hod.page
        .getByRole('link', {
          name: new RegExp('Notifications.*' + (before + 1) + ' unread'),
        })
        .first(),
    ).toBeVisible({ timeout: 10000 });
    console.log('CR005 visibility', persisted, Date.now() - selected);
  } finally {
    job.onModuleDestroy();
    await service.onModuleDestroy();
  }
  expect((await schedule(hod, target)).ok()).toBeTruthy();
  const doomed = (
    await (
      await admin.post('tasks', {
        title: 'Disposable task',
        entityName: 'Sample',
        description: 'Testing deletion',
        priority: 'NORMAL',
        assigneeId: head.id,
        taskDate: '2026-12-18',
      })
    ).json()
  ).data;
  expect((await schedule(head, doomed.id)).ok()).toBeTruthy();
  await due(doomed.id);
  const doomedReminder = await pending(doomed.id);
  const [deleted] = await Promise.all([
    admin.remove(doomed.id, Number(doomed.version)),
    dispatch(),
  ]);
  expect(deleted.status()).toBe(204);
  expect(await pending(doomed.id)).toBeNull();
  const notices = await sql.notification.findMany({
    where: { businessEventId: doomedReminder!.id },
  });
  expect(notices.length).toBeLessThanOrEqual(1);
  if (notices.length) expect(notices[0].destinationTaskId).toBeNull();
  expect((await (await head.get(list(doomed.id))).json()).data.items).toEqual(
    [],
  );
  const extra = await admin.post('tasks', {
    title: 'For deletion',
    entityName: 'Sample',
    description: 'Disposable',
    priority: 'NORMAL',
    assigneeId: member.id,
    taskDate: '2026-12-18',
  });
  const extraId = (await extra.json()).data.id;
  expect((await schedule(member, extraId)).ok()).toBeTruthy();
  const timing = await pending(extraId);
  for (const role of ['HOD', 'MEMBER'] as const) {
    await sql.account.update({ where: { id: member.id }, data: { role } });
    expect(await pending(extraId)).toEqual(timing);
  }
  await due(extraId);
  await sql
    .$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM app.tasks WHERE id=${extraId}::uuid FOR UPDATE`;
      await dispatch();
      expect(await pending(extraId)).toBeTruthy();
      throw Error('release');
    })
    .catch((e) => {
      expect(e.message).toBe('release');
    });
  const preview = (
    await (
      await admin.get('employees/' + member.id + '/deletion-preview')
    ).json()
  ).data;
  const removal = await admin.post('employees/' + member.id + '/delete', {
    mode: 'WITHOUT_TRANSFER',
    expectedVersion: preview.employeeVersion,
    previewToken: preview.previewToken,
    transfers: [],
  });
  expect(removal.status()).toBe(200);
  expect(await pending(extraId)).toBeNull();
  await dispatch();
  expect(
    await sql.notification.count({ where: { businessEventId: timing!.id } }),
  ).toBe(0);
  expect((await hod.post('auth/logout', undefined)).ok()).toBeTruthy();
  for (const u of users) await u.ctx.close();
  await due(target);
  // Stop the API with an overdue schedule and exercise worker-only recovery.
  await app.close();
  await sql.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET LOCAL ROLE app_worker');
    await tx.$queryRaw`SELECT app.dispatch_due_reminders()`;
  });
  expect(await pending(target)).toBeNull();
  const { reminderCapacity } = await import('./reminder-capacity');
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('../../apps/api/dist/app.module.js');
  const { configureApiApp } = await import('../../apps/api/dist/app.setup.js');
  const restarted = await NestFactory.create(AppModule, { logger: false });
  try {
    configureApiApp(restarted);
    await restarted.listen(0, '127.0.0.1');
    await reminderCapacity(db, restarted);
  } finally {
    await restarted.close();
  }
}
