import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { run, inWindow } from './worker.mjs';
const start = Date.parse('2026-01-01T03:00Z');
function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(
    readFileSync(
      new URL('migrations/0001_monitor.sql', import.meta.url),
      'utf8',
    ),
  );
  const DB = {
    prepare(sql) {
      const s = db.prepare(sql);
      return {
        bind(...v) {
          return {
            first: () => s.get(...v),
            run: () => ({ meta: s.run(...v) }),
          };
        },
      };
    },
    batch(q) {
      db.exec('BEGIN');
      try {
        const r = q.map((x) => x.run());
        db.exec('COMMIT');
        return r;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  const env = {
    DB,
    MONITORING_SEASON: 'normal',
    RESEND_API_KEY: 'stub',
    RESEND_FROM_EMAIL: 'support@mail.hsmehta.com',
    ALERT_EMAIL_TO: 'example@gmail.com',
  };
  for (const [k, url] of [
    ['API', 'https://api.hsmehta.com/api/v1'],
    ['WORKER', 'https://test.onrender.com'],
  ]) {
    env[k + '_HEALTH_URL'] = url + '/health/live';
    env[k + '_READY_URL'] = url + '/health/ready';
  }
  const f = {
    db,
    env,
    down: new Set(),
    mail: [],
    requests: 0,
    reject: false,
    transient: false,
    tick(i) {
      const t = start + i * 300000;
      return run(t, env, {
        now: () => t,
        wait: async () => {},
        async request(url, options) {
          f.requests++;
          if (options.method === 'POST') {
            f.mail.push(options.headers['Idempotency-Key']);
            return Response.json(
              { id: 'test' },
              { status: f.reject ? 503 : 200 },
            );
          }
          const service = url.includes('onrender') ? 'worker' : 'api';
          if (f.transient) {
            f.transient = false;
            throw Error();
          }
          const data = { service, status: 'ok' };
          return Response.json(service === 'api' ? { data } : data, {
            status: f.down.has(service) ? 503 : 200,
          });
        },
      });
    },
  };
  return f;
}
test('IST start and exclusive seasonal stops', async () => {
  const f = fixture();
  await f.tick(-1);
  await f.tick(150);
  assert.equal(f.requests, 0);
  assert.ok(inWindow(start, 'normal'));
  assert.ok(inWindow(start + 150 * 300000, 'peak'));
  assert.ok(!inWindow(start + 162 * 300000, 'peak'));
  f.transient = true;
  await f.tick(0);
  assert.equal(f.requests, 6);
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM services WHERE state='ONLINE'").get()
      .n,
    3,
  );
});
test('independent confirmation, duplicate cycles, recovery and retention', async () => {
  const f = fixture();
  f.down.add('api');
  await f.tick(0);
  assert.equal(f.mail.length, 0);
  f.down.add('worker');
  await Promise.all([f.tick(1), f.tick(1)]);
  assert.equal(f.mail.length, 1);
  await f.tick(2);
  await f.tick(3);
  assert.equal(f.mail.length, 2);
  f.down.clear();
  await f.tick(4);
  assert.equal(new Set(f.mail).size, 4);
  await f.tick(288 * 31);
  assert.equal(f.db.prepare('select count(*) n from history').get().n, 3);
});
test('provider retry preserves key, missing execution reported', async () => {
  const f = fixture();
  f.reject = true;
  await f.tick(0);
  await f.tick(2);
  f.reject = false;
  await f.tick(3);
  assert.equal(f.mail.length, 3);
  assert.equal(f.mail[0], f.mail[1]);
  assert.match(f.mail[2], /Monitor/);
});

test('worker failure waits 10 seconds then confirms at 90 seconds independently', async () => {
  const f = fixture();
  const probes = [];
  let now = start;
  await run(start, f.env, {
    now: () => now,
    wait: async (ms) => {
      now += ms;
    },
    request: async (url) => {
      if (url.includes('onrender')) {
        probes.push(now - start);
        throw new DOMException('timeout', 'TimeoutError');
      }
      return Response.json({ data: { service: 'api', status: 'ok' } });
    },
  });
  assert.deepEqual(probes, [0, 0, 10000, 10000, 90000, 90000]);
  assert.equal(
    f.db.prepare("SELECT failures FROM services WHERE name='Worker'").get()
      .failures,
    1,
  );
  assert.equal(
    f.db.prepare("SELECT state FROM services WHERE name='API'").get().state,
    'ONLINE',
  );
  assert.equal(f.db.prepare('SELECT count(*) n FROM alerts').get().n, 0);
});

test('uncertain delivery is quarantined after 23 hours without resending', async () => {
  const f = fixture();
  f.reject = true;
  f.down.add('worker');
  await f.tick(0);
  await f.tick(1);
  f.reject = false;
  await f.tick(288);
  assert.equal(f.mail.length, 1);
  assert.equal(
    f.db.prepare("SELECT error FROM alerts WHERE service='Worker'").get().error,
    'manual reconciliation',
  );
});

test('every five-minute slot matches seasonal limits', () => {
  for (const [season, expected] of [
    ['normal', 150],
    ['peak', 162],
  ]) {
    const slots = Array.from({ length: 288 }, (_, i) =>
      inWindow(start + i * 300000, season),
    );
    assert.equal(slots.filter(Boolean).length, expected);
    assert.ok(slots.slice(0, expected).every(Boolean));
  }
});

test('reconciled invalid probes do not block real incident notifications', async () => {
  const f = fixture();
  f.db.exec(`INSERT INTO alerts(service,slot,kind,body,next_try,error)
    VALUES('API',1,'DOWN','invalid',9007199254740991,'invalid probe')`);
  f.down.add('api');
  await f.tick(0);
  await f.tick(1);
  assert.equal(f.mail.length, 1);
  assert.equal(f.mail[0], 'taskflow-monitor-API-' + (start + 300000));
});
test('separate escalations once per confirmed outage, even with repeated ticks', async () => {
  const f = fixture();
  f.down.add('api');
  f.down.add('worker');
  for (let i = 0; i <= 10; i++) {
    if (i === 5) f.down.delete('worker');
    await f.tick(i);
    await f.tick(i);
  }
  f.down.clear();
  await f.tick(11);
  const kinds = (name) =>
    f.db
      .prepare('SELECT kind FROM alerts WHERE service=? ORDER BY slot')
      .all(name)
      .map((row) => row.kind);
  assert.deepEqual(kinds('API'), ['DOWN', 'DOWN_15', 'DOWN_30', 'ONLINE']);
  assert.deepEqual(kinds('Worker'), ['DOWN', 'DOWN_15', 'ONLINE']);
  assert.equal(new Set(f.mail).size, 7);
});
