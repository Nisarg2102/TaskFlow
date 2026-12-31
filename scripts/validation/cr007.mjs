// Run after building apps/web. Every upstream is a disposable loopback fixture.
import { chromium, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

let available = false,
  worker = false,
  probes = 0,
  posts = 0,
  sessions = 0,
  google = 0;
const mock = createServer((req, res) => {
  const path = req.url;
  res.setHeader('Content-Type', 'application/json');
  const send = (data) =>
    res.end(
      JSON.stringify({ success: true, data, meta: { requestId: 'fixture' } }),
    );
  if (path === '/health/ready')
    return res.end(
      JSON.stringify({
        service: 'worker',
        status: worker ? 'ok' : 'down',
        checks: { database: 'up', processors: 'up' },
      }),
    );
  if (path === '/api/v1/health/ready') {
    probes++;
    if (!available) res.statusCode = 503;
    return send({ service: 'api', status: 'ok', checks: { database: 'up' } });
  }
  if (path === '/api/v1/auth/session') {
    sessions++;
    res.statusCode = sessions === 1 ? 503 : 401;
    return res.end('{}');
  }
  if (path === '/api/v1/auth/csrf') return send({ csrfToken: 'test' });
  if (path.startsWith('/api/v1/auth/google')) google++;
  if (req.method === 'POST') {
    posts++;
    available = false;
  }
  res.writeHead(502);
  res.end('{}');
});
mock.listen(0, '127.0.0.1');
await once(mock, 'listening');
const upstream = 'http://127.0.0.1:' + mock.address().port;
const port = Number(process.env.CR007_PORT ?? 34987);
const base = 'http://127.0.0.1:' + port;
const server = spawn(
  '../../node_modules/.bin/next',
  ['start', '-H', '127.0.0.1', '-p', String(port)],
  {
    cwd: 'apps/web',
    env: {
      ...process.env,
      APP_INTERNAL_API_ORIGIN: upstream,
      TASKFLOW_WORKER_ORIGIN: upstream,
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: 'inherit',
  },
);
let browser;
try {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw Error('Next failed to start');
    if (
      await fetch(base + '/about')
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await wait(100);
  }
  browser = await chromium.launch({ channel: 'chrome' });
  let page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.route('**/*', (r) =>
    new URL(r.request().url()).origin === base ? r.continue() : r.abort(),
  );
  await page.goto(base + '/privacy-policy');
  expect(probes).toBe(0);
  await page.clock.install();
  await page.goto(base + '/login');
  await expect(page.getByText(/Starting TaskFlow/)).toBeVisible();
  await expect.poll(() => probes).toBe(1);
  for (const [i, delta] of [5, 10, 15, 30, 30, 30].entries()) {
    await wait(150);
    await page.clock.fastForward(delta * 1000 + 100);
    await expect.poll(() => probes).toBe(i + 2);
  }
  const retry = page.getByRole('button', { name: 'Retry' });
  await expect(retry).toBeVisible();
  await page.clock.fastForward(60000);
  expect(probes).toBe(7);
  available = true;
  await retry.click();
  const email = page.locator('input[type=email]');
  await expect(email).toBeVisible();
  const delayed = page.getByText(/Scheduled reminders/);
  await expect(delayed).toBeVisible();
  worker = true;
  await page.clock.fastForward(61000);
  await expect(delayed).toBeHidden();
  console.log(
    'PASS legal bypass, bounded retries, mobile manual retry and worker independence',
  );
  await email.fill('fixture@example.invalid');
  await page.locator('input[type=password]').fill('isolated-passphrase');
  await page.locator('button[type=submit]').first().click();
  await expect(page.getByText(/Reconnecting/)).toBeVisible();
  await expect(email).toBeVisible();
  await email.focus();
  await wait(300);
  available = true;
  await page.clock.fastForward(5100);
  await expect(page.getByText(/Reconnecting/)).toHaveCount(0);
  await expect(email).toBeFocused();
  await expect(email).toHaveValue('fixture@example.invalid');
  expect(posts).toBe(1);
  console.log(
    'PASS failed login posted once, draft preserved, automatic recovery',
  );
  await page.close();
  page = await browser.newPage();
  await page.route('**/*', (r) =>
    new URL(r.request().url()).origin === base ? r.continue() : r.abort(),
  );
  await page.goto(base + '/login');
  page.on('response', (r) => {
    if (r.request().isNavigationRequest())
      console.log('Local navigation', new URL(r.url()).pathname, r.status());
  });
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.locator('a[href*="intent=LOGIN"]').click();
  await page.waitForURL(base + '/login?error=oauth_failed', {
    timeout: 15000,
    waitUntil: 'domcontentloaded',
  });
  await expect(page.getByText(/Google sign-in could not/)).toBeVisible();
  expect(google).toBe(1);
  await page.goto(
    base + '/api/v1/auth/google/callback?code=fixture&state=fixture',
  );
  await page.waitForURL(base + '/login?error=oauth_failed', {
    timeout: 15000,
    waitUntil: 'domcontentloaded',
  });
  expect(google).toBe(2);
  await page.goto(base + '/register');
  await page.locator('a[href*="intent=REGISTRATION"]').click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Google registration' }),
  ).toBeVisible();
  expect(google).toBe(3);
  const before = sessions;
  await page.goto(base + '/dashboard');
  await page.waitForURL(base + '/login', { timeout: 10000 });
  await expect(page.locator('input[type=email]')).toBeVisible();
  expect(sessions - before).toBe(2);
  expect(posts).toBe(1);
  console.log(
    'PASS session check retried once after 503, then unauthorized access blocked',
  );
  console.log(
    'PASS Google navigation and callback failure without replay or parameter reflection',
  );
} finally {
  await browser?.close();
  server.kill();
  mock.close();
  mock.closeAllConnections();
}
