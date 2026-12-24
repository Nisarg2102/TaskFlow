import {
  createManagedDatabaseClient,
  type ManagedDatabaseClient,
} from '../../packages/database/dist';
import type { APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';

export async function endurance(
  clients: APIRequestContext[],
  ids: string[],
  db: ManagedDatabaseClient,
  webPid: number,
  tokens: string[],
  full: boolean,
) {
  const sql = db.prisma;
  assert(
    process.env.DATABASE_URL?.endsWith('/tasky_e2e_fullstack') &&
      process.env.EMAIL_PROVIDER === 'development' &&
      process.env.TASKFLOW_CHAT_TEST === '1',
  );
  assert.equal(await sql.task.count(), 0);
  const worker = spawn(process.execPath, ['apps/worker/dist/main.js'], {
    env: { ...process.env, WORKER_ID: 'endurance-' + randomUUID() },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let warnings = 0;
  worker.stderr.on('data', (chunk) => {
    if (/failed|error/i.test(String(chunk))) {
      warnings++;
      console.warn(
        'SOAK worker warning',
        String(chunk)
          .match(/[a-z_.]+(?:failed|error)/i)?.[0]
          ?.slice(0, 60) ?? 'unclassified',
      );
    }
  });
  try {
    assert.equal(tokens.length, clients.length);
    // Keep credentials in this process and on the same disposable origin.
    // Avoid accumulating a Playwright reporter step for every timed request.
    const origin = process.env.APP_ORIGIN!;
    assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin));
    const sessions = await Promise.all(
      clients.map(async (client) => {
        const session = (await client.storageState()).cookies.find(
          (c) => c.name === 'tasky_session' && c.domain === '127.0.0.1',
        );
        if (!session) throw Error('Test login required');
        return session.value;
      }),
    );
    assert.equal(new Set(sessions).size, clients.length);
    const samples = new Map<string, number[]>();
    const expected = new Map<
      string,
      { owner: string; assignee: string; late: boolean; transfer: boolean }
    >();
    const variable = full && process.env.TASKFLOW_SOAK_CADENCE === 'variable';
    const step = full ? 10000 : 800;
    const start = performance.now();
    let last = 0;
    async function report() {
      const rss = execFileSync(
        'ps',
        ['-o', 'rss=', '-p', [process.pid, webPid, worker.pid].join(',')],
        { encoding: 'utf8' },
      )
        .trim()
        .split(/\s+/)
        .map(Number);
      assert.equal(rss.length, 3);
      const [stats] = await sql.$queryRaw<
        { connections: number; blocked: number }[]
      >`select count(*)::int connections,count(*) filter(where wait_event_type='Lock')::int blocked from pg_stat_activity where datname=current_database()`;
      console.log(
        'SOAK sample',
        Math.round((performance.now() - start) / 1000),
        JSON.stringify({
          rss,
          stats,
          tasks: expected.size,
          warnings,
          requests: Array.from(samples.values()).reduce(
            (n, a) => n + a.length,
            0,
          ),
        }),
      );
    }
    await report();
    async function send(i: number, label: string, path: string, data: object) {
      const now = performance.now();
      const res = await fetch(origin + '/api/v1/' + path, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(30000),
        headers: {
          'Content-Type': 'application/json',
          Connection: 'close',
          cookie: 'tasky_session=' + sessions[i],
          'x-csrf-token': tokens[i],
          'Idempotency-Key': randomUUID(),
        },
        body: JSON.stringify(data),
      }).catch((error: unknown) => {
        const kind =
          error instanceof Error
            ? error.message.match(
                /ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|Timeout|socket hang up|closed/i,
              )?.[0]
            : undefined;
        throw Error(
          label +
            ' transport failure ' +
            (kind ?? 'unclassified') +
            ' after ' +
            Math.round(performance.now() - now) +
            ' ms',
        );
      });
      const body = await res.json();
      const ms = performance.now() - now;
      if (!res.ok)
        throw Error(label + ' HTTP ' + res.status + ' ' + body.error?.code);
      if (!samples.has(label)) samples.set(label, []);
      samples.get(label)!.push(ms);
      return body.data;
    }
    const n = ids.length;
    await Promise.all(
      ids.map(async (owner, i) => {
        // Stagger both profiles, then pace from either the response or the fixed schedule.
        let scheduled = start + (step * i) / n;
        async function tick() {
          if (variable) return wait(step);
          await wait(Math.max(0, scheduled - performance.now()));
          scheduled += step;
        }
        await wait(Math.max(0, scheduled - performance.now()));
        scheduled += step;
        const started = performance.now();
        let round = 0;
        do {
          assert.equal(worker.exitCode, null);
          if (i === 0 && performance.now() - start - last >= 300000) {
            await report();
            last = performance.now() - start;
          }
          const late = full && i % 10 === 0;
          const transfer = i % 10 === 1;
          const next = (i + 1) % n;
          let j = next;
          const due = new Date(Date.now() + (late ? 35000 : 86400000 * 3));
          const task = await send(i, 'create', 'tasks', {
            entityName: 'Capacity',
            title: 'Review ' + i + ' group ' + round,
            taskDate: due.toISOString().slice(0, 10),
            description: 'Reconcile records',
            priority: 'NORMAL',
            assigneeId: ids[j],
            deadlineAt: due.toISOString(),
          });
          assert(task.id && !expected.has(task.id));
          const path = 'tasks/' + task.id;
          await tick();
          if (transfer) {
            j = (i + 2) % n;
            await send(next, 'transfer', path + '/transfer', {
              replacementEmployeeId: ids[j],
              expectedVersion: 1,
            });
          } else
            await send(i, 'chat', 'chat/messages', {
              peer: ids[j],
              text: 'Review the records',
              retry: randomUUID(),
            });
          await tick();
          await send(j, 'open', path + '/open', {
            expectedVersion: transfer ? 2 : 1,
          });
          await tick();
          const q = await send(j, 'query', path + '/queries', {
            message: 'Please confirm the reporting period',
            expectedTaskVersion: transfer ? 3 : 2,
          });
          await tick();
          const thread = path + '/queries/' + q.id;
          await send(i, 'reply', thread + '/replies', {
            message: 'Current period confirmed',
            expectedQueryVersion: q.version,
          });
          await tick();
          await send(j, 'resolve', thread + '/resolve', {
            expectedQueryVersion: Number(q.version) + 1,
          });
          await tick();
          const submission = await send(j, 'submit', path + '/completions', {
            remarks: 'Reconciliation complete',
            expectedVersion: transfer ? 4 : 3,
          });
          assert.equal(
            submission.deadlineTimeliness,
            late ? 'LATE' : 'ON_TIME',
          );
          await tick();
          await send(
            i,
            'accept',
            path + '/completions/' + submission.submissionId + '/accept',
            {
              expectedTaskVersion: transfer ? 5 : 4,
              expectedSubmissionVersion: 1,
            },
          );
          expected.set(task.id, { owner, assignee: ids[j], late, transfer });
          round++;
          await tick();
        } while (
          full &&
          (variable ? performance.now() - started < 10800000 : round < 135)
        );
        assert(round > 0);
      }),
    );
    await report();
    if (full) {
      assert(performance.now() - start >= 10800000);
      if (!variable) assert.equal(expected.size, 13500);
      assert.equal(
        new Set([...expected.values()].map((task) => task.owner)).size,
        100,
      );
      assert.equal(
        [...samples.values()].reduce((sum, values) => sum + values.length, 0),
        expected.size * 8,
      );
    }
    assert.equal(await sql.task.count(), expected.size);
    const tasks = await sql.task.findMany({
      select: {
        id: true,
        status: true,
        currentAssigneeId: true,
        currentAssignerId: true,
      },
    });
    for (const t of tasks) {
      const e = expected.get(t.id)!;
      assert.equal(t.status, 'COMPLETED');
      assert.equal(t.currentAssigneeId, e.assignee);
      assert.equal(t.currentAssignerId, e.owner);
    }
    const rows = await sql.$queryRaw<
      { bad: number }[]
    >`select count(*)::int bad from app.tasks t where
 (select count(*) from app.completion_submissions s where s.task_id=t.id and s.status='ACCEPTED' and s.deadline_at_submission=t.deadline_at)<>1
 or (select count(*) from app.task_queries q join app.query_replies r on q.id=r.query_id where q.task_id=t.id and q.status='RESOLVED')<>1`;
    assert.equal(rows[0].bad, 0);
    assert.equal(await sql.taskQuery.count(), expected.size);
    assert.equal(await sql.queryReply.count(), expected.size);
    assert.equal(await sql.completionSubmission.count(), expected.size);
    assert.equal(
      await sql.taskReassignmentHistory.count(),
      [...expected.values()].filter((x) => x.transfer).length,
    );
    const alerts = await sql.notification.findMany({
      where: { eventType: 'DEADLINE_OVERDUE' },
      select: { destinationTaskId: true, recipientAccountId: true },
    });
    const required = new Set(
      [...expected].flatMap(([id, e]) =>
        e.late ? [id + e.owner, id + e.assignee] : [],
      ),
    );
    for (const alert of alerts)
      assert(
        required.delete(
          String(alert.destinationTaskId) + alert.recipientAccountId,
        ),
      );
    assert.equal(required.size, 0);
    assert.equal(await sql.deadlineJob.count(), 0);
    const chat = createManagedDatabaseClient({
      connectionString: process.env.CHAT_DATABASE_URL!,
    });
    try {
      const [row] = await chat.prisma.$queryRaw<
        { messages: number }[]
      >`select count(*)::int messages from chat_message`;
      assert.equal(row.messages, samples.get('chat')?.length);
    } finally {
      await chat.disconnect();
    }
    assert.equal(expected.size, samples.get('create')?.length);
    let pass = true;
    for (const [name, values] of samples) {
      const p95 = values.sort((a, b) => a - b)[
        Math.ceil(values.length * 0.95) - 1
      ];
      console.log('SOAK result', name, values.length, p95);
      if (p95 >= 500) pass = false;
    }
    console.log('SOAK verified', expected.size, alerts.length);
    assert.equal(warnings, 0);
    assert(pass);
  } finally {
    worker.kill('SIGTERM');
  }
}
