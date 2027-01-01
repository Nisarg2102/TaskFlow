// Only the scheduled entrypoint is exposed. No TaskFlow database or API credentials.
import {
  healthHeaders,
  cycle,
  day,
  inWindow,
  recover,
  report,
} from './office.mjs';
export { inWindow };
const minute = 60000;
const ist = (ms) =>
  ms
    ? new Date(ms + 330 * minute).toISOString().slice(0, 19).replace('T', ' ') +
      ' IST'
    : 'unknown';
const statement = (db, sql, ...values) => db.prepare(sql).bind(...values);
const clock = {
  now: () => Date.now(),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  request: (...args) => fetch(...args),
};

async function probe(url, service, timeout, io) {
  const start = io.now();
  try {
    const response = await io.request(url.href, {
      headers: healthHeaders,
      signal: AbortSignal.timeout(timeout),
      redirect: 'error',
      cache: 'no-store',
    });
    const data = response.ok ? await response.json().catch(() => null) : null;
    if (!response.ok) await response.body?.cancel();
    const result = service === 'API' ? data?.data : data;
    const pressure =
      service === 'Worker' && result?.checks?.queuePressure === 'high';
    const ok =
      !pressure &&
      response.ok &&
      result?.status === 'ok' &&
      result.service === service.toLowerCase() &&
      (!url.pathname.endsWith('/ready') ||
        (result.checks?.database === 'up' &&
          (service !== 'Worker' || result.checks.processors === 'up')));
    return {
      ok,
      endpoint: url.pathname,
      detail: pressure
        ? 'processor backlog pressure'
        : 'HTTP ' +
          response.status +
          (response.status === 502 &&
          response.headers?.get('x-render-routing') === 'no-deploy'
            ? ' (Render no-deploy)'
            : '') +
          (response.ok && !ok ? ' invalid health response' : ''),
      elapsed: io.now() - start,
    };
  } catch (err) {
    return {
      ok: false,
      endpoint: url.pathname,
      detail: ['TimeoutError', 'AbortError'].includes(err?.name)
        ? 'timeout'
        : 'connection failed',
      elapsed: io.now() - start,
    };
  }
}

// A restart acknowledgement does not route traffic to a sleeping instance.
// Use the existing public status path once. Only direct probes can confirm recovery.
async function requestStatus(service, io) {
  const path = service === 'API' ? '/api/v1/health/live' : '/api/worker-status';
  try {
    const response = await io.request('https://taskflow.hsmehta.com' + path, {
      headers: healthHeaders,
      method: 'GET',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(45000),
    });
    await response.body?.cancel();
  } catch {
    // A proxy failure must never suppress direct checks or alerts.
  }
}

async function check(service, env, io, open) {
  const prefix = service.toUpperCase();
  const urls = ['HEALTH', 'READY'].map((key, i) => {
    const u = new URL(env[prefix + '_' + key + '_URL']);
    const path =
      (service === 'API' ? '/api/v1' : '') +
      '/health/' +
      (i ? 'ready' : 'live');
    if (
      u.protocol !== 'https:' ||
      u.username ||
      u.password ||
      u.search ||
      u.hash ||
      u.pathname !== path ||
      (service === 'API'
        ? u.host !== 'api.hsmehta.com'
        : !u.hostname.endsWith('.onrender.com'))
    )
      throw Error('Invalid monitoring configuration');
    return u;
  });
  const timeout = Number(env.HEALTH_TIMEOUT_MS ?? 30000);
  if (
    urls[0].origin !== urls[1].origin ||
    !Number.isInteger(timeout) ||
    timeout < 1 ||
    timeout > 60000
  )
    throw Error('Invalid monitoring configuration');
  const round = async () => {
    if (!open()) return null;
    const results = await Promise.all(
      urls.map((u) => probe(u, service, timeout, io)),
    );
    // A working readiness endpoint vetoes restart even if the live path is broken.
    if (!results[0].ok && results[1].ok)
      return { ...results[0], detail: 'live probe failed but ready' };
    return results.find((r) => !r.ok) ?? results[1];
  };
  const started = io.now();
  let r = await round();
  if (!r || r.ok) return r;
  if (
    open() &&
    r.detail.startsWith('HTTP 502') &&
    (service === 'API' ||
      urls[0].host === 'taskflow-worker-psct.onrender.com') &&
    env.RECOVERY_ENABLED === 'true'
  ) {
    await requestStatus(service, io);
  }
  await io.wait(10000);
  r = await round();
  if (!r || r.ok) return r;
  // Render may still be waking. Confirm again only after the cold-start grace.
  await io.wait(Math.max(0, started + 90000 - io.now()));
  return round();
}

async function record(db, service, slot, r) {
  const q = (sql, ...v) => statement(db, sql, ...v);
  for (let retry = 0; retry < 3; retry++) {
    const s = await q('SELECT * FROM services WHERE name=?', service).first();
    if (s.slot >= slot) return;
    const failures = r.ok ? 0 : (slot - s.slot === cycle ? s.failures : 0) + 1;
    const state = r.ok
      ? 'ONLINE'
      : s.state === 'DOWN' || failures >= (service === 'Monitor' ? 1 : 2)
        ? 'DOWN'
        : s.state;
    const outage = r.ok
      ? null
      : s.state === 'DOWN'
        ? s.outage
        : failures === 1
          ? slot
          : s.outage;
    // Confirmation is one cycle after the first failed slot. Cross each threshold once.
    const escalation =
      service !== 'Monitor' && !r.ok && s.state === 'DOWN'
        ? [30, 15].find((delay) => {
            const due = s.outage + cycle + delay * minute;
            return s.slot < due && slot >= due;
          })
        : undefined;
    const notify =
      escalation ||
      (state !== s.state && (state === 'DOWN' || s.state === 'DOWN'));
    const nonce = crypto.randomUUID();
    const queries = [
      q(
        'UPDATE services SET nonce=?,slot=?,state=?,failures=?,last_ok=?,last_failed=?,elapsed=?,outage=? WHERE name=? AND slot=?',
        nonce,
        slot,
        state,
        failures,
        r.ok ? slot : s.last_ok,
        r.ok ? s.last_failed : slot,
        r.elapsed,
        outage,
        service,
        s.slot,
      ),
      q(
        'INSERT INTO history SELECT ?,?,?,?,?,? FROM services WHERE name=? AND nonce=?',
        service,
        slot,
        +r.ok,
        r.endpoint,
        r.detail,
        r.elapsed,
        service,
        nonce,
      ),
    ];
    if (notify) {
      const message =
        state === 'DOWN'
          ? [
              (escalation
                ? 'Still down after ' + escalation + ' minutes — '
                : '') +
                service +
                ' failure at ' +
                ist(slot),
              r.endpoint + ' — ' + r.detail,
              'Consecutive failed checks: ' + failures,
              'Last success: ' + ist(s.last_ok),
            ]
          : [
              service + ' recovered at ' + ist(slot),
              r.detail + ' in ' + r.elapsed + ' ms',
              'Time since first observed failure: ' +
                Math.round((slot - s.outage) / minute) +
                ' min (includes any unmonitored intervals)',
            ];
      queries.push(
        q(
          'INSERT INTO alerts(service,slot,kind,body) SELECT ?,?,?,? FROM services WHERE name=? AND nonce=?',
          service,
          slot,
          escalation ? 'DOWN_' + escalation : state,
          message.join('\n'),
          service,
          nonce,
        ),
      );
    }
    // D1 batch is transactional. A stale version inserts neither history nor mail.
    const results = await db.batch(queries);
    if (results[0].meta.changes === 1) return true;
  }
  throw Error('Concurrent monitoring update');
}

async function deliver(env, io, open) {
  const q = (sql, ...v) => statement(env.DB, sql, ...v);
  for (let i = 0; i < 4 && open(); i++) {
    const now = io.now(),
      token = crypto.randomUUID();
    const a = await q(
      `UPDATE alerts SET lease=?,next_try=?,attempts=attempts+1,first_try=coalesce(first_try,?)
      WHERE rowid=(SELECT rowid FROM alerts a WHERE sent IS NULL AND next_try<=?
      AND NOT EXISTS(SELECT 1 FROM alerts b WHERE b.service=a.service AND b.slot<a.slot AND b.sent IS NULL AND coalesce(b.error,'')!='invalid probe')
      ORDER BY slot LIMIT 1) RETURNING *`,
      token,
      now + minute,
      now,
      now,
    ).first();
    if (!a) return;
    if (now - a.first_try >= 23 * 60 * minute) {
      await q(
        "UPDATE alerts SET error='manual reconciliation',next_try=?,lease=NULL WHERE service=? AND slot=? AND lease=?",
        Number.MAX_SAFE_INTEGER,
        a.service,
        a.slot,
        token,
      ).run();
      console.warn('Monitor delivery needs reconciliation', a.service);
      continue;
    }
    let error = 'transport';
    try {
      if (
        !env.RESEND_API_KEY ||
        !/^[^\s,@]+@gmail\.com$/i.test(env.ALERT_EMAIL_TO) ||
        env.RESEND_FROM_EMAIL !== 'support@mail.hsmehta.com'
      )
        throw Error();
      const response = await io.request('https://api.resend.com/emails', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: 'Bearer ' + env.RESEND_API_KEY,
          'Content-Type': 'application/json',
          'Idempotency-Key': 'taskflow-monitor-' + a.service + '-' + a.slot,
        },
        body: JSON.stringify({
          from: 'TaskFlow <' + env.RESEND_FROM_EMAIL + '>',
          to: [env.ALERT_EMAIL_TO],
          subject:
            a.kind === 'DAILY'
              ? '[TaskFlow] Daily availability report'
              : a.kind === 'USAGE'
                ? '[TaskFlow] Render usage warning'
                : '[TaskFlow ' +
                  (a.kind.startsWith('DOWN') ? 'Alert' : 'Recovery') +
                  '] ' +
                  a.service +
                  ' is ' +
                  a.kind.replace('DOWN_', 'still down after ') +
                  (a.kind.startsWith('DOWN_') ? ' minutes' : ''),
          text: a.body,
        }),
      });
      error = response.ok ? null : 'HTTP ' + response.status;
    } catch {
      /* Never log provider payloads or credentials. */
    }
    if (error) {
      await q(
        'UPDATE alerts SET error=?,next_try=?,lease=NULL WHERE service=? AND slot=? AND lease=?',
        error,
        now + cycle * Math.min(12, 2 ** (a.attempts - 1)),
        a.service,
        a.slot,
        token,
      ).run();
      console.warn('Monitor delivery pending', a.service);
    } else {
      const column = a.kind.startsWith('DOWN')
        ? 'last_down_alert'
        : 'last_recovery_alert';
      await env.DB.batch([
        q(
          'UPDATE alerts SET sent=?,lease=NULL,error=NULL WHERE service=? AND slot=? AND lease=?',
          now,
          a.service,
          a.slot,
          token,
        ),
        q(
          'UPDATE services SET ' +
            column +
            '=? WHERE name=? AND EXISTS(SELECT 1 FROM alerts WHERE service=? AND slot=? AND sent=?)',
          now,
          a.service,
          a.service,
          a.slot,
          now,
        ),
      ]);
    }
  }
}

export async function run(time, env, io = clock) {
  const slot = Math.floor(time / cycle) * cycle;
  const open = () => inWindow(io.now(), env.MONITORING_SEASON);
  if (
    !inWindow(slot, env.MONITORING_SEASON) ||
    !open() ||
    io.now() - slot >= cycle
  )
    return;
  const q = (sql, ...v) => statement(env.DB, sql, ...v);
  const results = await Promise.allSettled(
    ['API', 'Worker'].map(async (service) => {
      const r = await check(service, env, io, open);
      if (r) {
        if (await record(env.DB, service, slot, r))
          await recover(service, slot, env, io, open);
      }
    }),
  );
  const last = await q(
    "SELECT slot FROM services WHERE name='Monitor'",
  ).first();
  const gap =
    last.slot > 0 &&
    last.slot < slot - cycle &&
    inWindow(slot - cycle, env.MONITORING_SEASON);
  const failed = results.some((x) => x.status === 'rejected');
  await record(env.DB, 'Monitor', slot, {
    ok: !failed && !gap,
    elapsed: 0,
    endpoint: 'Scheduled checks',
    detail: failed ? 'Execution error' : gap ? 'Missed execution' : 'Completed',
  });
  await env.DB.batch([
    q(
      'DELETE FROM recoveries WHERE slot<? AND NOT EXISTS (SELECT 1 FROM services WHERE name=recoveries.service AND outage=recoveries.outage)',
      slot - 30 * day,
    ),
    q('DELETE FROM history WHERE slot<?', slot - 30 * day),
    q('DELETE FROM alerts WHERE slot<?', slot - 30 * day),
  ]);
  try {
    await report(slot, env);
  } finally {
    await deliver(env, io, open);
  }
}
export default {
  async scheduled(event, env) {
    try {
      await run(event.scheduledTime, env);
    } catch {
      console.error('Monitoring execution failed');
      throw Error('Monitoring execution failed');
    }
  },
};
