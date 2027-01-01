export const healthHeaders = {
  Accept: 'application/json',
  'User-Agent': 'TaskFlow-Monitor/1.0',
};
const minute = 60000;
export const cycle = 5 * minute,
  day = 1440 * minute;
export const local = (time) => new Date(time + 330 * minute);
export const opening = 495,
  closing = 1230;
export function minuteIST(time) {
  const d = local(time);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}
export function inWindow(time, season) {
  const m = minuteIST(time);
  return (
    ['normal', 'peak'].includes(season) &&
    local(time).getUTCDay() !== 0 &&
    m >= opening &&
    m < closing + 5
  );
}
export const hoursPerDay = (2 * (closing - opening + 15)) / 60;
export function estimate(used, days, season, extra = 0) {
  if (
    ![used, days, extra].every((n) => Number.isFinite(n) && n >= 0) ||
    !Number.isInteger(days) ||
    days > 31 ||
    !['normal', 'peak'].includes(season)
  )
    throw Error(
      'Expected used hours, remaining workdays (0–31), normal or peak and optional additional hours',
    );
  const projected = used + days * hoursPerDay + extra;
  return {
    used,
    remaining: Math.max(0, 750 - used),
    projectedHours: Number(projected.toFixed(2)),
    warning:
      used >= 750
        ? 'EXHAUSTED'
        : projected >= 750
          ? 'AT RISK'
          : used >= 600
            ? '80% USED'
            : 'WITHIN ESTIMATE',
  };
}

// Optional dashboard figure through the end of a completed IST day. Never infer
// provider billing from health checks or carry a baseline into a new month.
export function budget(slot, env) {
  const date = local(slot),
    month = date.toISOString().slice(0, 7);
  const through = env.USAGE_THROUGH_IST;
  const baseline =
    through &&
    through.slice(0, 7) === month &&
    /^\d{4}-\d{2}-\d{2}$/.test(through) &&
    Number(through.slice(-2)) > 0 &&
    String(env.USED_HOURS ?? '').trim() !== '' &&
    through < date.toISOString().slice(0, 10) &&
    Number.isFinite(Number(env.USED_HOURS)) &&
    Number(env.USED_HOURS) >= 0;
  let used = baseline ? Number(env.USED_HOURS) : 0,
    remaining = 0;
  const first = baseline ? Number(through.slice(-2)) + 1 : 1;
  for (let i = first; i <= 31; i++) {
    const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), i));
    if (d.getUTCMonth() !== date.getUTCMonth()) break;
    if (!d.getUTCDay()) continue;
    if (
      i < date.getUTCDate() ||
      (i === date.getUTCDate() && minuteIST(slot) >= closing)
    )
      used += hoursPerDay;
    else remaining++;
  }
  const result = estimate(
    used,
    remaining,
    env.MONITORING_SEASON,
    Number(env.EXTRA_HOURS ?? 0),
  );
  return [
    baseline
      ? 'Dashboard through ' + through + ' plus schedule'
      : 'Schedule only, actual workspace usage unknown',
    'Estimated used ' +
      used +
      ' h, remaining ' +
      result.remaining +
      ' h, month forecast ' +
      result.projectedHours +
      ' / 750 h',
    result.warning,
  ].join('. ');
}

const services = {
  API: ['srv-dcmoj04ipgvc739tessg', 'taskflow-api-psct'],
  Worker: ['srv-dcmoj04ipgvc739tesug', 'taskflow-worker-psct'],
};
export async function recover(service, slot, env, io, open) {
  const query = (sql, ...args) => env.DB.prepare(sql).bind(...args);
  const state = await query(
    'SELECT * FROM services WHERE name=?',
    service,
  ).first();
  if (!state || state.slot !== slot) return;
  if (
    state.state === 'ONLINE' &&
    state.last_ok === slot &&
    state.last_failed !== null
  ) {
    await query(
      'UPDATE recoveries SET verified=? WHERE service=? AND verified IS NULL AND slot<? AND outage<=?',
      slot,
      service,
      slot,
      state.last_failed,
    ).run();
    return;
  }
  if (
    env.RECOVERY_ENABLED !== 'true' ||
    !env.RENDER_API_KEY ||
    state.state !== 'DOWN' ||
    state.failures < 3 ||
    minuteIST(slot) >= closing
  )
    return;
  const [id, name] = services[service];
  if (
    service === 'Worker' &&
    env.WORKER_HEALTH_URL !== 'https://' + name + '.onrender.com/health/live'
  )
    return;
  const eligible = await query(
    `SELECT count(*) n FROM history WHERE service=? AND slot BETWEEN ? AND ? AND ok=0 AND endpoint LIKE '%/live' AND detail IN ('HTTP 502','HTTP 502 (Render no-deploy)','HTTP 503','HTTP 504','timeout','connection failed')`,
    service,
    slot - 2 * cycle,
    slot,
  ).first();
  if (eligible.n !== 3) return;
  const prior = await query(
    'SELECT 1 FROM recoveries WHERE service=? AND (outage=? OR slot>?) LIMIT 1',
    service,
    state.outage,
    slot - 60 * minute,
  ).first();
  if (prior) return;
  const api = (suffix, method = 'GET') =>
    io.request('https://api.render.com/v1/services/' + id + suffix, {
      method,
      headers: { Authorization: 'Bearer ' + env.RENDER_API_KEY },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
  const read = async (suffix) => {
    const r = await api(suffix);
    if (!r.ok) throw Error('Render diagnostics unavailable');
    return r.json();
  };
  const info = await read('');
  if (
    info.id !== id ||
    info.name !== name ||
    info.type !== 'web_service' ||
    info.suspended !== 'not_suspended' ||
    info.serviceDetails?.plan !== 'free'
  )
    return;
  const deploys = await read('/deploys?limit=1');
  if (deploys?.[0]?.deploy?.status !== 'live') return;
  // A single healthy signal or ambiguous HTTP error vetoes the restart.
  try {
    const r = await io.request(env[service.toUpperCase() + '_HEALTH_URL'], {
      headers: healthHeaders,
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
      cache: 'no-store',
    });
    await r.body?.cancel();
    if (![502, 503, 504].includes(r.status)) return;
  } catch (e) {
    if (e?.name !== 'TimeoutError') return;
  }
  if (!open() || io.now() >= slot + cycle) return;
  const claim = await query(
    `INSERT OR IGNORE INTO recoveries(service,outage,slot,outcome)
 SELECT name,outage,slot,'uncertain' FROM services WHERE name=? AND slot=? AND state='DOWN'
 AND NOT EXISTS(SELECT 1 FROM recoveries WHERE service=? AND slot>?)`,
    service,
    slot,
    service,
    slot - 60 * minute,
  ).run();
  if (claim.meta.changes !== 1) return;
  let outcome = 'uncertain';
  try {
    const result = await api('/restart', 'POST');
    outcome = result.ok ? 'accepted' : 'rejected HTTP ' + result.status;
    await result.body?.cancel();
  } catch {
    /* A lost response may still have restarted the service. Never resend. */
  }
  await query(
    'UPDATE recoveries SET outcome=? WHERE service=? AND outage=?',
    outcome,
    service,
    state.outage,
  ).run();
}

export async function report(slot, env) {
  const m = minuteIST(slot);
  if (m !== closing && m !== opening) return;
  const q = (sql, ...args) => env.DB.prepare(sql).bind(...args);
  const forecast = budget(slot, env);
  if (m === opening && !/AT RISK|EXHAUSTED|80% USED/.test(forecast)) return;
  const lines = [local(slot).toISOString().slice(0, 10) + ' IST', forecast];
  if (m === closing) {
    const start = slot - (closing - opening) * minute;
    for (const service of ['API', 'Worker']) {
      const row = await q(
        `WITH samples AS (
           SELECT count(*) n,coalesce(sum(ok),0) good,
             round(avg(CASE WHEN ok=1 THEN elapsed END)) latency,
             count(CASE WHEN detail='processor backlog pressure' THEN 1 END) pressure,
             max(CASE WHEN ok=1 THEN slot END) last_ok
           FROM history WHERE service=? AND slot BETWEEN ? AND ?
         ), attempts AS (
           SELECT count(*) restarts,count(verified) verified,group_concat(outcome) outcomes
           FROM recoveries WHERE service=? AND slot BETWEEN ? AND ?
         )
         SELECT samples.*,attempts.*,
            (SELECT count(*) FROM alerts WHERE service=? AND kind='DOWN' AND slot BETWEEN ? AND ?) incidents
         FROM samples CROSS JOIN attempts`,
        service,
        start,
        slot,
        service,
        start,
        slot,
        service,
        start,
        slot,
      ).first();
      lines.push(
        service +
          ' — ' +
          (row.last_ok === slot ? 'ready' : 'last check failed or missing') +
          ', ' +
          row.good +
          '/' +
          row.n +
          ' healthy (' +
          (row.n ? ((100 * row.good) / row.n).toFixed(1) + '%' : 'unknown') +
          '), ' +
          ((closing - opening) / 5 + 1 - row.n) +
          ' missed. Failed samples ' +
          (row.n - row.good) +
          ' (~' +
          5 * (row.n - row.good) +
          ' min). Mean healthy probe ' +
          (row.latency ?? 'n/a') +
          ' ms. Queue pressure samples ' +
          row.pressure +
          '. New incidents ' +
          row.incidents +
          '. Restart attempts ' +
          row.restarts +
          ' (' +
          (row.outcomes ?? 'none') +
          '), subsequently healthy ' +
          row.verified +
          '.',
      );
    }
    lines.push(
      'Worker readiness covers database and processor health. No employee records or queue contents collected. Recovery automation ' +
        (env.RECOVERY_ENABLED === 'true' && env.RENDER_API_KEY
          ? 'enabled'
          : 'disabled') +
        '.',
    );
  }
  await q(
    'INSERT OR IGNORE INTO alerts(service,slot,kind,body) VALUES(?,?,?,?)',
    'Office',
    slot,
    m === closing ? 'DAILY' : 'USAGE',
    lines.join('\n'),
  ).run();
}
