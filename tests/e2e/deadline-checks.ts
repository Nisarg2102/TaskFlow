import { expect, type Browser } from '@playwright/test';

import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import type { ManagedDatabaseClient } from '../../packages/database/dist';
import AxeBuilder from '@axe-core/playwright';
export async function checkDeadlines(
  browser: Browser,
  baseURL: string,
  db: ManagedDatabaseClient,

  passwords: string[],
) {
  if (!process.env.DATABASE_URL?.endsWith('/tasky_e2e_fullstack'))
    throw Error('Disposable fixture required');
  const sql = db.prisma;
  await sql.$executeRawUnsafe('CREATE EXTENSION pg_stat_statements');
  const calls = async () =>
    Number(
      (
        await sql.$queryRaw<
          { calls: bigint }[]
        >`SELECT sum(calls)::bigint AS calls FROM pg_stat_statements WHERE dbid=(SELECT oid FROM pg_database WHERE datname=current_database()) AND query NOT LIKE '%pg_stat_statements%'`
      )[0].calls,
    );
  const users = await Promise.all(
    ['admin', 'head', 'hod', 'member2', 'member1', 'peer'].map(
      async (handle, i) => {
        const email = handle + '.e2e@tasky.test';
        const { id } = await sql.account.findUniqueOrThrow({
          where: { normalizedEmail: email },
        });
        const ctx = await browser.newContext({
          baseURL,
          viewport:
            i === 3
              ? { width: 390, height: 844 }
              : { width: 1440, height: 900 },
        });
        const page = await ctx.newPage();
        page.setDefaultTimeout(9000);
        const api = ctx.request;
        const csrf = async () => ({
          'x-csrf-token': (await (await api.get('/api/v1/auth/csrf')).json())
            .data.csrfToken,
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
      },
    ),
  );
  const [admin, head, hod, a, b, peer] = users;
  const dir = 'docs/development/cr006';
  mkdirSync(dir, { recursive: true });
  const due = new Date(Date.now() + 3 * 86400000);
  due.setUTCHours(11, 30, 0, 0);
  const date = due.toISOString().slice(0, 10);
  const fill = async (page: typeof a.page, time: string) => {
    await page.getByLabel('Deadline date (IST)').fill(date);
    await page.getByLabel('Deadline time (IST)').fill(time);
  };
  const timings: Record<string, number> = {};
  try {
    for (const u of users) {
      const { page } = u;
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/generate-task');
      await page
        .getByLabel(/Task Title/i)
        .fill('GST reconciliation ' + u.handle);
      await page.getByLabel(/Entity Name/i).fill('ABC Industries');
      await page
        .getByLabel(/Task Description/i)
        .fill('Reconcile purchase records');
      await page.getByLabel(/Assign To/i).selectOption(u === a ? b.id : a.id);
      await page.getByLabel('Set task deadline').check();
      await fill(page, '17:00');
      if (u === a || u === admin) {
        await expect(
          page.getByText('Clarity in every task.', { exact: true }),
        ).toBeHidden();
        await page.screenshot({
          path: dir + '/generate-' + u.handle + '.png',
          fullPage: true,
        });
      }
      const response = page.waitForResponse(
        (r) =>
          r.url().endsWith('/api/v1/tasks') && r.request().method() === 'POST',
      );
      const start = Date.now();
      await page.getByRole('button', { name: 'Generate Task' }).click();
      const res = await response;
      timings[u.handle] = Date.now() - start;
      expect(res.status()).toBe(201);
      const task = (await res.json()).data;
      expect(task.deadlineAt).toBe(due.toISOString());
      await page.goto('/tasks/' + task.id);
      await expect(page.getByText('Upcoming').first()).toBeVisible();
      await page
        .getByRole('button', { name: 'Edit Task', exact: true })
        .click();
      await expect(
        page.getByRole('option', { name: 'Remove deadline' }),
      ).toBeAttached();
      await expect(
        page.getByText('Clarity in every task.', { exact: true }),
      ).toBeHidden();
      await page.screenshot({
        path: dir + '/' + u.handle + '.png',
        fullPage: true,
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (u === hod) {
        const results = await new AxeBuilder({ page })
          .include('fieldset')
          .analyze();
        expect(results.violations.map((v) => v.id)).toEqual([]);
        await page.locator('fieldset select').selectOption('set');
        await fill(page, '18:00');
        await page.getByRole('button', { name: 'Save Changes' }).click();
        await expect(page.getByText('Task details saved.')).toBeVisible();
        for (const mode of ['remove', 'set']) {
          const check = () =>
            sql.task.findUniqueOrThrow({ where: { id: task.id } });
          await expect
            .poll(async () => (await check()).deadlineRevision)
            .toBe(mode === 'remove' ? 2 : 3);
          await page.reload();
          await page
            .getByRole('button', { name: 'Edit Task', exact: true })
            .click();
          await page.locator('fieldset select').selectOption(mode);
          if (mode === 'remove')
            page.once('dialog', (dialog) => dialog.accept());
          else await fill(page, '17:00');
          await page.getByRole('button', { name: 'Save Changes' }).click();
          await expect(page.getByText('Task details saved.')).toBeVisible();
          expect((await check()).deadlineAt).toEqual(
            mode === 'remove' ? null : due,
          );
        }
      }
    }
    console.log('CR006 browser ms', timings);
    const input = {
      title: 'Deadline test',
      entityName: 'ABC Industries',
      description: 'Check',
      priority: 'NORMAL',
      assigneeId: a.id,
      taskDate: date,
    };
    for (const deadlineAt of [
      '2026-02-30T12:00:00Z',
      new Date(Date.now() - 10000).toISOString(),
      'invalid',
      date,
    ]) {
      expect((await hod.post('tasks', { ...input, deadlineAt })).ok()).toBe(
        false,
      );
    }
    const noDeadlineStart = Date.now();
    const task = (await (await hod.post('tasks', input)).json()).data;
    console.log('No deadline API ms', Date.now() - noDeadlineStart);
    const path = 'tasks/' + task.id;
    for (const filter of ['NONE', 'HAS']) {
      const list = await a.get('tasks/my?deadline=' + filter);
      expect(
        (await list.json()).data.items.some(
          (row: { id: string }) => row.id === task.id,
        ),
      ).toBe(filter === 'NONE');
    }
    const current = () =>
      sql.task.findUniqueOrThrow({ where: { id: task.id } });
    for (const user of [admin, head, a, b, peer]) {
      const res = await user.post(
        path,
        { expectedVersion: 1, deadlineAt: due.toISOString() },
        'PATCH',
      );
      expect([403, 404]).toContain(res.status());
    }
    const patch = (deadlineAt: string | null, expectedVersion: number) =>
      hod.post(path, { deadlineAt, expectedVersion }, 'PATCH');
    const race = await Promise.all([
      patch(due.toISOString(), 1),
      patch(due.toISOString(), 1),
    ]);
    expect(race.filter((r) => r.ok())).toHaveLength(1);
    expect((await patch(due.toISOString(), 2)).ok()).toBeTruthy();
    expect((await current()).deadlineRevision).toBe(1);
    expect((await patch(null, 2)).ok()).toBeTruthy();
    expect((await current()).deadlineAction).toBe('REMOVED');
    expect((await patch(due.toISOString(), 3)).ok()).toBeTruthy();
    const before = await current();
    await a.page.goto('/' + path);
    await expect(
      a.page.getByRole('button', { name: 'Transfer Task' }),
    ).toBeVisible();
    await expect(a.page.getByRole('button', { name: 'Edit Task' })).toHaveCount(
      0,
    );
    await a.page.getByRole('button', { name: 'Transfer Task' }).click();
    await expect(
      a.page.getByText(/deadline will remain unchanged/),
    ).toBeVisible();
    await a.page.screenshot({ path: dir + '/transfer.png', fullPage: true });
    await expect(
      a.page
        .getByRole('region', { name: 'Transfer Task' })
        .locator('input[type=date],input[type=time]'),
    ).toHaveCount(0);
    const transfer = {
      replacementEmployeeId: b.id,
      expectedVersion: before.version,
    };
    for (const extra of [
      { deadlineAt: null },
      { deadlineAt: due.toISOString() },
      { deadlineRevision: 8 },
      { deadlineAction: 'ADDED' },
    ]) {
      expect([400, 422]).toContain(
        (await a.post(path + '/transfer', { ...transfer, ...extra })).status(),
      );
    }
    expect(await current()).toEqual(before);
    expect((await a.post(path + '/transfer', transfer)).ok()).toBeTruthy();
    const after = await current();
    expect(after.deadlineCycle).toBe(before.deadlineCycle);
    expect(after.deadlineAt).toEqual(before.deadlineAt);
    expect(
      await sql.deadlineJob.count({
        where: { taskId: task.id, recipient: a.id },
      }),
    ).toBe(0);
    expect(
      await sql.deadlineJob.count({
        where: { taskId: task.id, recipient: b.id },
      }),
    ).toBe(3);
    expect(
      (
        await hod.post(path + '/reassign', {
          expectedVersion: after.version,
          replacementEmployeeId: a.id,
          deadlineAt: new Date(+due + 3600000).toISOString(),
        })
      ).ok(),
    ).toBeTruthy();
    expect((await current()).deadlineRevision).toBe(4);
    for (const list of ['tasks/my', 'tasks']) {
      const prior = await calls();
      const start = Date.now();
      const res = await a.get(list + '?deadline=UPCOMING');
      expect(
        (await res.json()).data.items.some(
          (x: { id: string }) => x.id === task.id,
        ),
      ).toBeTruthy();
      console.log(
        list,
        'ms',
        Date.now() - start,
        'fixture SQL calls',
        (await calls()) - prior,
      );
    }
    await hod.page.goto('/' + path);
    await hod.page.getByRole('button', { name: 'Reassign Task' }).click();
    await expect(
      hod.page.getByRole('option', { name: 'Set new deadline' }),
    ).toBeAttached();
    await hod.page.screenshot({
      path: dir + '/reassignment.png',
      fullPage: true,
    });
    for (const [url, label] of [
      ['/my-tasks', 'My Tasks filters'],
      ['/task-log', 'Task Log filters'],
    ]) {
      await a.page.goto(url);
      await a.page.getByRole('button', { name: /^Filters/ }).click();
      await expect(a.page.getByLabel(label, { exact: true })).toBeVisible();
      await a.page.getByLabel('Deadline filter').selectOption('UPCOMING');
      await expect(
        a.page.getByText('Deadline test', { exact: true }).first(),
      ).toBeVisible();
      await a.page.screenshot({ path: dir + url + '.png', fullPage: true });
    }
    const { TaskDeadlines } =
      await import('../../apps/worker/dist/jobs/task-deadlines.js');
    const { WorkerDatabaseService } =
      await import('../../apps/worker/dist/infrastructure/database/worker-database.service.js');
    const svc = new WorkerDatabaseService(process.env.DATABASE_URL);
    const job = new TaskDeadlines(svc);
    await a.page.bringToFront();
    await a.page.goto('/' + path);
    await expect(
      a.page.getByRole('button', { name: 'Latest notifications' }),
    ).toBeVisible();
    const start = Date.now();
    const short = start + 3000;
    const cpu = process.cpuUsage();
    expect(
      (
        await patch(new Date(short).toISOString(), (await current()).version)
      ).ok(),
    ).toBeTruthy();
    console.log('deadline patch ms', Date.now() - start);
    try {
      job.onModuleInit();
      await expect
        .poll(
          () =>
            sql.notification.count({
              where: {
                destinationTaskId: task.id,
                eventType: 'DEADLINE_OVERDUE',
              },
            }),
          { timeout: 9000, intervals: [50] },
        )
        .toBe(2);
      console.log(
        'deadline dispatch ms',
        Date.now() - short,
        'shared process CPU us',
        process.cpuUsage(cpu),
        'RSS',
        process.memoryUsage().rss,
      );
      await a.page
        .getByRole('button', { name: 'Latest notifications' })
        .click();
      await expect(
        a.page.getByText('Task overdue', { exact: true }).first(),
      ).toBeVisible({ timeout: 10000 });
      console.log('deadline bell ms', Date.now() - short);
      await a.page.screenshot({ path: dir + '/bell.png', fullPage: true });
      await a.page.goto('/notifications');
      await expect(
        a.page.getByText('Task overdue', { exact: true }).first(),
      ).toBeVisible();
      await a.page.screenshot({
        path: dir + '/notifications.png',
        fullPage: true,
      });
    } finally {
      job.onModuleDestroy();
      await svc.onModuleDestroy();
    }
    const dispatch = () => sql.$queryRaw`SELECT app.dispatch_due_deadlines()`;
    for (const [sender, recipient] of [
      [a, b],
      [b, a],
    ]) {
      const prev = await current();
      expect(
        (
          await sender.post(path + '/transfer', {
            replacementEmployeeId: recipient.id,
            expectedVersion: prev.version,
          })
        ).ok(),
      ).toBeTruthy();
      expect((await current()).deadlineAt).toEqual(prev.deadlineAt);
      await dispatch();
    }
    expect(
      await sql.notification.count({
        where: { destinationTaskId: task.id, eventType: 'DEADLINE_OVERDUE' },
      }),
    ).toBe(3);
    const submit = async () => {
      expect(
        (
          await a.post(path + '/open', {
            expectedVersion: (await current()).version,
          })
        ).ok(),
      ).toBeTruthy();
      const r = await a.post(path + '/completions', {
        remarks: 'GST checked',
        expectedVersion: (await current()).version,
      });
      expect(r.ok()).toBeTruthy();
      return (await r.json()).data;
    };
    const late = await submit();
    expect(late.deadlineTimeliness).toBe('LATE');
    expect(await sql.deadlineJob.count({ where: { taskId: task.id } })).toBe(0);
    const reject = path + '/completions/' + late.submissionId + '/reject';
    const data = {
      instructions: 'Check supporting records',
      expectedTaskVersion: (await current()).version,
      expectedSubmissionVersion: 1,
    };
    expect((await hod.post(reject, data)).ok()).toBe(false);
    expect((await current()).status).toBe('UNDER_REVIEW');
    await hod.page.bringToFront();
    await hod.page.goto('/' + path);
    await hod.page
      .getByLabel(/Reject & Reopen with Mandatory/)
      .fill(data.instructions);
    const button = hod.page.getByRole('button', {
      name: 'Reject & Reopen',
      exact: true,
    });
    await expect(button).toBeDisabled();
    await fill(hod.page, '17:00');
    await hod.page.screenshot({ path: dir + '/rejection.png', fullPage: true });
    await button.click();
    await expect.poll(async () => (await current()).status).toBe('REOPENED');
    const early = await submit();
    expect(early.deadlineTimeliness).toBe('ON_TIME');
    expect(
      (
        await hod.post(
          path + '/completions/' + early.submissionId + '/accept',
          {
            expectedTaskVersion: (await current()).version,
            expectedSubmissionVersion: 1,
          },
        )
      ).ok(),
    ).toBeTruthy();
    expect((await current()).status).toBe('COMPLETED');
    expect((await patch(null, (await current()).version)).ok()).toBe(false);
    expect(await sql.deadlineJob.count({ where: { taskId: task.id } })).toBe(0);
    const history = await sql.completionSubmission.findMany({
      where: { taskId: task.id },
      orderBy: { submittedAt: 'asc' },
    });
    expect(history.map((s) => s.deadlineTimeliness)).toEqual([
      'LATE',
      'ON_TIME',
    ]);
    expect(
      (
        await (await hod.get('tasks?view=completed&deadline=ON_TIME')).json()
      ).data.some((v: { id: string }) => v.id === task.id),
    ).toBeTruthy();
    if (process.env.CR006_LOAD === '1') {
      const { deadlineLoad } = await import('./deadline-load');
      await deadlineLoad(
        baseURL,
        users.slice(1).map((user) => user.ctx),
      );
    }
    // Allow the reviewer to open the dialog before expiry and keep the typed instructions.
    const deadlineAt = new Date(Date.now() + 5500).toISOString();
    const boundary = (
      await (
        await head.post('tasks', {
          ...input,
          title: 'Expiry check',
          deadlineAt,
        })
      ).json()
    ).data;
    const boundaryPath = 'tasks/' + boundary.id;
    expect(
      (await a.post(boundaryPath + '/open', { expectedVersion: 1 })).ok(),
    ).toBe(true);
    const onTime = (
      await (
        await a.post(boundaryPath + '/completions', {
          remarks: 'Initial',
          expectedVersion: 2,
        })
      ).json()
    ).data;
    expect(onTime.deadlineTimeliness).toBe('ON_TIME');
    await head.page.bringToFront();
    await head.page.goto('/' + boundaryPath);
    const reason = head.page.getByLabel(/Reject & Reopen with Mandatory/);
    await reason.fill('Please review totals');
    const newDate = head.page.getByLabel('Deadline date (IST)');
    await expect(newDate).toHaveCount(0);
    await expect(newDate).toBeVisible({ timeout: 9000 });
    await expect(reason).toHaveValue('Please review totals');
    await dispatch();
    expect(
      await sql.notification.count({
        where: {
          destinationTaskId: boundary.id,
          eventType: 'DEADLINE_OVERDUE',
        },
      }),
    ).toBe(0);
    expect(
      (
        await head.post(
          boundaryPath + '/completions/' + onTime.submissionId + '/accept',
          { expectedTaskVersion: 3, expectedSubmissionVersion: 1 },
        )
      ).ok(),
    ).toBeTruthy();
    const lateTask = (
      await (
        await head.post('tasks', {
          ...input,
          title: 'Late case',
          deadlineAt: new Date(Date.now() + 1400).toISOString(),
        })
      ).json()
    ).data;
    const latePath = 'tasks/' + lateTask.id;
    expect(
      (await a.post(latePath + '/open', { expectedVersion: 1 })).ok(),
    ).toBeTruthy();
    await expect
      .poll(async () =>
        (
          await (
            await a.get('tasks/my?deadline=OVERDUE&priority=NORMAL&pageSize=10')
          ).json()
        ).data.items.some((x: { id: string }) => x.id === lateTask.id),
      )
      .toBe(true);
    const delayed = (
      await (
        await a.post(latePath + '/completions', {
          remarks: 'After deadline',
          expectedVersion: 2,
        })
      ).json()
    ).data;
    expect(delayed.deadlineTimeliness).toBe('LATE');
    await dispatch();
    await dispatch();
    const recipients = await sql.notification.findMany({
      where: { destinationTaskId: lateTask.id, eventType: 'DEADLINE_OVERDUE' },
      select: { recipientAccountId: true },
    });
    expect(recipients).toEqual([{ recipientAccountId: head.id }]);
    expect(
      (
        await head.post(
          latePath + '/completions/' + delayed.submissionId + '/accept',
          { expectedTaskVersion: 3, expectedSubmissionVersion: 1 },
        )
      ).ok(),
    ).toBeTruthy();
    expect(
      (
        await (await head.get('tasks?view=completed&deadline=LATE')).json()
      ).data.some((v: { id: string }) => v.id === lateTask.id),
    ).toBeTruthy();
    // A separate task exercises rollback, stale versions, simultaneous edits and ownership succession.
    const extra = (await (await peer.post('tasks', input)).json()).data;
    const route = 'tasks/' + extra.id;
    const read = () => sql.task.findUniqueOrThrow({ where: { id: extra.id } });
    const reassign = (
      user: typeof peer,
      receiver: string,
      version: number,
      deadlineAt?: string,
    ) =>
      user.post(route + '/reassign', {
        replacementEmployeeId: receiver,
        expectedVersion: version,
        deadlineAt,
      });
    expect(
      (
        await a.post(route + '/transfer', {
          replacementEmployeeId: b.id,
          expectedVersion: 1,
        })
      ).ok(),
    ).toBeTruthy();
    expect((await read()).deadlineAt).toBeNull();
    const same = await read();
    for (const r of [
      await reassign(admin, a.id, same.version, due.toISOString()),
      await reassign(peer, b.id, same.version, due.toISOString()),
      await reassign(peer, a.id, same.version, new Date(0).toISOString()),
    ]) {
      expect(r.ok()).toBe(false);
      expect(await read()).toEqual(same);
    }
    expect(
      (await reassign(peer, a.id, same.version, due.toISOString())).ok(),
    ).toBeTruthy();
    const existing = await read();
    expect((await reassign(peer, b.id, existing.version)).ok()).toBeTruthy();
    const retained = await read();
    expect(retained.deadlineCycle).toEqual(existing.deadlineCycle);
    expect(retained.deadlineAt).toEqual(existing.deadlineAt);
    expect(retained.deadlineModifiedAt).toEqual(existing.deadlineModifiedAt);
    const revised = new Date(+due + 60000).toISOString();
    const concurrent = await Promise.all([
      b.post(route + '/transfer', {
        replacementEmployeeId: a.id,
        expectedVersion: retained.version,
      }),
      peer.post(
        route,
        { expectedVersion: retained.version, deadlineAt: revised },
        'PATCH',
      ),
    ]);
    expect(concurrent.filter((r) => r.ok())).toHaveLength(1);
    const latest = await read();
    expect(latest.deadlineAt?.toISOString()).toBe(
      concurrent[0].ok() ? due.toISOString() : revised,
    );
    const preview = (
      await (
        await admin.get('employees/' + peer.id + '/deletion-preview')
      ).json()
    ).data;
    const removal = await admin.post('employees/' + peer.id + '/delete', {
      mode: 'WITHOUT_TRANSFER',
      expectedVersion: preview.employeeVersion,
      previewToken: preview.previewToken,
      transfers: [],
      managementSuccessorId: head.id,
    });
    expect(removal.status()).toBe(200);
    const inherited = await read();
    expect(inherited.currentAssignerId).toBe(head.id);
    expect(inherited.deadlineCycle).toBe(latest.deadlineCycle);
    expect(inherited.deadlineModifiedById).toBe(peer.id);
    expect(
      (
        await peer.post(
          route,
          { deadlineAt: null, expectedVersion: inherited.version },
          'PATCH',
        )
      ).ok(),
    ).toBe(false);
    expect(
      (
        await head.post(
          route,
          { deadlineAt: null, expectedVersion: inherited.version },
          'PATCH',
        )
      ).ok(),
    ).toBeTruthy();
    expect((await read()).deadlineAction).toBe('REMOVED');
  } finally {
    await Promise.all(users.map((u) => u.ctx.close()));
  }
}
