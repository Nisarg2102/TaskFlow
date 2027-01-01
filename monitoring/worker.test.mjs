import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { run, inWindow } from './worker.mjs';
const start = Date.parse('2026-01-01T02:45Z');
function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(
    readFileSync(
      new URL('migrations/0001_monitor.sql', import.meta.url),
      'utf8',
    ),
  );
  db.exec(
    readFileSync(
      new URL('migrations/0002_recovery.sql', import.meta.url),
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
          if (f.provider && url.startsWith('https://api.render.com/'))
            return f.provider(url, options);
          if (f.intercept) {
            const response = f.intercept(url, options);
            if (response) return response;
          }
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
          const data = {
            service,
            status: 'ok',
            checks: { database: 'up', processors: 'up' },
          };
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
  assert.ok(inWindow(start + 147 * 300000, 'peak'));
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
  await f.tick(288 * 32);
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
      return Response.json({
        data: { service: 'api', status: 'ok', checks: { database: 'up' } },
      });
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
    ['normal', 148],
    ['peak', 148],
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

function recoveryFixture() {
  const f = fixture();
  Object.assign(f.env, {
    RECOVERY_ENABLED: 'true',
    RENDER_API_KEY: 'fixture',
    WORKER_HEALTH_URL: 'https://taskflow-worker-psct.onrender.com/health/live',
    WORKER_READY_URL: 'https://taskflow-worker-psct.onrender.com/health/ready',
  });
  f.restarts = [];
  f.provider = (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer fixture');
    assert.equal(options.redirect, 'error');
    const id = url.split('/')[5];
    if (url.endsWith('/restart')) {
      f.restarts.push(id);
      assert.equal(options.method, 'POST');
      if (f.lost) throw Error('unknown outcome');
      return Response.json({}, { status: f.rejectRestart ? 403 : 200 });
    }
    if (url.includes('/deploys?'))
      return Response.json([
        { deploy: { status: f.deploying ? 'build_in_progress' : 'live' } },
      ]);
    return Response.json({
      id,
      name: f.wrong
        ? 'other'
        : id.endsWith('ug')
          ? 'taskflow-worker-psct'
          : 'taskflow-api-psct',
      type: 'web_service',
      serviceDetails: { plan: 'free' },
      suspended: f.suspended ? 'suspended' : 'not_suspended',
    });
  };
  return f;
}
test('Sunday closed, Saturday covered, first and final checks inclusive', async () => {
  const f = fixture();
  await f.tick(288 * 3);
  await f.tick(288 * 3 + 147);
  assert.equal(f.requests, 0);
  await f.tick(288 * 2);
  await f.tick(288 * 2 + 147);
  assert.equal(f.mail.length, 2); // Missing rounds plus closing report.
  assert.match(
    f.db.prepare("SELECT body FROM alerts WHERE kind='DAILY'").get().body,
    /146 missed/,
  );
  assert.ok(!inWindow(start - 1, 'normal'));
  assert.ok(inWindow(start + 147 * 300000, 'peak'));
  assert.ok(!inWindow(start + 148 * 300000, 'normal'));
});
test('08:25 recovery, atomic duplicate prevention, verification and cooldown', async () => {
  const f = recoveryFixture();
  f.down.add('worker');
  await f.tick(0);
  await f.tick(1);
  assert.deepEqual(f.restarts, []);
  await Promise.all([f.tick(2), f.tick(2)]);
  assert.deepEqual(f.restarts, ['srv-dcmoj04ipgvc739tesug']);
  const row = () => f.db.prepare('SELECT * FROM recoveries').get();
  assert.equal(row().verified, null);
  assert.equal(row().outcome, 'accepted');
  f.down.clear();
  await f.tick(3);
  assert.equal(row().verified, start + 900000);
  f.down.add('worker');
  for (let i = 4; i < 14; i++) await f.tick(i);
  assert.equal(f.restarts.length, 1);
  await f.tick(14);
  assert.equal(f.restarts.length, 2);
});
test('lost restart responses and denied requests never loop or assert recovery', async () => {
  for (const scenario of ['lost', 'rejectRestart']) {
    const f = recoveryFixture();
    f[scenario] = true;
    f.down.add('api');
    for (let i = 0; i < 18; i++) await f.tick(i);
    assert.deepEqual(f.restarts, ['srv-dcmoj04ipgvc739tessg']);
    const row = f.db.prepare('SELECT * FROM recoveries').get();
    assert.equal(row.verified, null);
    assert.equal(
      row.outcome,
      scenario === 'lost' ? 'uncertain' : 'rejected HTTP 403',
    );
    assert.equal(f.mail.length, 3);
  }
});
test('recovery is opt-in, pinned to known services, suspended and deploying instances skipped', async () => {
  for (const scenario of [
    'wrong',
    'suspended',
    'deploying',
    'disabled',
    'missing',
  ]) {
    const f = recoveryFixture();
    f[scenario] = true;
    if (f.disabled) f.env.RECOVERY_ENABLED = 'false';
    if (f.missing) delete f.env.RENDER_API_KEY;
    f.down.add('worker');
    for (let i = 0; i < 4; i++) await f.tick(i);
    assert.deepEqual(f.restarts, []);
  }
});
test('readiness-only failures, queue pressure and broken live routes cannot trigger restart', async () => {
  for (const mode of ['ready', 'pressure', 'live']) {
    const f = recoveryFixture();
    f.intercept = (url) => {
      if (!url.includes('onrender.com')) return;
      if (url.endsWith('/' + mode)) return Response.json({}, { status: 503 });
      if (mode === 'pressure' && url.endsWith('/ready'))
        return Response.json({
          service: 'worker',
          status: 'ok',
          checks: { database: 'up', processors: 'up', queuePressure: 'high' },
        });
    };
    for (let i = 0; i < 4; i++) await f.tick(i);
    assert.equal(f.mail.length, 1);
    assert.deepEqual(f.restarts, []);
  }
});
test('full workday report and high usage warning are each delivered once', async () => {
  const f = fixture();
  f.env.EXTRA_HOURS = '100';
  for (let i = 0; i <= 147; i++) await f.tick(i);
  await f.tick(147);
  await f.tick(148);
  assert.equal(f.mail.length, 2);
  const rows = f.db.prepare('SELECT kind,body FROM alerts ORDER BY slot').all();
  assert.deepEqual(
    rows.map((r) => r.kind),
    ['USAGE', 'DAILY'],
  );
  assert.match(rows[0].body, /AT RISK/);
  assert.match(rows[1].body, /148\/148 healthy/);
  assert.doesNotMatch(rows[1].body, /fixture|@|Bearer/);
});
test('no restart if liveness returns during diagnostics or the slot is closing', async () => {
  const f = recoveryFixture();
  const original = f.provider;
  f.provider = (url, opts) => {
    if (url.endsWith('limit=1')) f.down.clear();
    return original(url, opts);
  };
  f.down.add('api');
  for (let i = 0; i < 4; i++) await f.tick(i);
  assert.deepEqual(f.restarts, []);
  f.provider = original;
  f.down.add('worker');
  for (let i = 145; i <= 148; i++) await f.tick(i);
  assert.deepEqual(f.restarts, []);
});
test('charge forecast excludes Sundays, ordinary opening produces no report', async () => {
  const f = fixture();
  await f.tick(0);
  assert.equal(f.mail.length, 0);
  await f.tick(147);
  const report = f.db
    .prepare("SELECT body FROM alerts WHERE kind='DAILY'")
    .get();
  assert.match(report.body, /675 \/ 750 h/);
});
test('diagnostics error cannot block independent service or disclose credentials', async () => {
  const f = recoveryFixture();
  f.provider = () => {
    throw Error('fixture');
  };
  f.down.add('api');
  for (let i = 0; i < 3; i++) await f.tick(i);
  assert.equal(
    f.db.prepare("select state from services where name='Worker'").get().state,
    'ONLINE',
  );
  assert.equal(
    f.db.prepare("select state from services where name='Monitor'").get().state,
    'DOWN',
  );
  assert.equal(
    f.db
      .prepare("select count(*) n from alerts where body like '%fixture%'")
      .get().n,
    0,
  );
});

test('cold routing failures use one credential-free fallback per service and verify directly', async () => {
  const f = recoveryFixture();
  const fallback = [];
  f.intercept = (url, options) => {
    const u = new URL(url);
    if (u.hostname === 'taskflow.hsmehta.com') {
      fallback.push([
        u.pathname,
        options.method,
        options.redirect,
        Object.keys(options.headers).sort(),
      ]);
      return Response.json({ ready: false });
    }
    if (fallback.length < 2)
      return new Response(null, {
        status: 502,
        headers: { 'x-render-routing': 'no-deploy' },
      });
  };
  await f.tick(0);
  assert.deepEqual(fallback.map((x) => x[0]).sort(), [
    '/api/v1/health/live',
    '/api/worker-status',
  ]);
  for (const item of fallback)
    assert.deepEqual(item.slice(1), ['GET', 'error', ['Accept', 'User-Agent']]);
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM services WHERE state='ONLINE'").get()
      .n,
    3,
  );
  assert.equal(f.restarts.length, 0);
});

test('proxy success never masks a direct 502, failed fallback never blocks recovery', async () => {
  const f = recoveryFixture();
  f.intercept = (url) => {
    if (url.includes('taskflow.hsmehta.com')) {
      if (url.endsWith('worker-status')) throw Error('proxy unavailable');
      return Response.json({ ready: true });
    }
    return new Response(null, {
      status: 502,
      headers: { 'x-render-routing': 'no-deploy' },
    });
  };
  for (let i = 0; i < 4; i++) await f.tick(i);
  assert.equal(
    f.db
      .prepare(
        "SELECT count(*) n FROM history WHERE detail='HTTP 502 (Render no-deploy)'",
      )
      .get().n,
    8,
  );
  assert.equal(new Set(f.restarts).size, 2);
  assert.equal(f.restarts.length, 2);
});
