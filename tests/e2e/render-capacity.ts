import type { APIRequestContext, Browser } from '@playwright/test';
import { setTimeout as wait } from 'node:timers/promises';

const routes = ['/my-tasks', '/task-log', '/dashboard'];
export async function renderCapacity(
  browser: Browser,
  baseURL: string,
  clients: APIRequestContext[],
) {
  const contexts = await Promise.all(
    clients.map(async (client) =>
      browser.newContext({
        baseURL,
        storageState: await client.storageState(),
        viewport: { width: 1440, height: 900 },
      }),
    ),
  );
  const samples = routes.map(() => [] as number[]);
  let errors = 0;
  try {
    const pages = await Promise.all(
      contexts.map(async (context) => {
        const page = await context.newPage();
        page.on('pageerror', () => errors++);
        page.on('response', (response) => {
          if (response.status() >= 500) errors++;
        });
        await page.goto('/dashboard');
        await page
          .getByText('Total Active Tasks', { exact: true })
          .first()
          .waitFor({ timeout: 15000 });
        await page.waitForTimeout(2000);
        return page;
      }),
    );
    return async (end: number) => {
      try {
        await Promise.all(
          pages.map(async (page, i) => {
            await wait(i * 250);
            let index = 0;
            while (performance.now() < end) {
              const k = index++ % routes.length;
              const path = routes[k];
              const link = page.locator(
                'nav[aria-label="Primary navigation"] a[href="' + path + '"]',
              );
              await link.evaluate((el) =>
                el.addEventListener(
                  'click',
                  () => performance.mark('route-click'),
                  { once: true },
                ),
              );
              await link.click({ timeout: 5000 });
              await page.waitForURL('**' + path, { timeout: 5000 });
              const target =
                k === 2
                  ? page
                      .getByText('Total Active Tasks', { exact: true })
                      .first()
                  : page.getByText(/^Capacity test$/i).first();
              await target.waitFor({ state: 'visible', timeout: 5000 });
              const elapsed = await page.evaluate(async () => {
                await new Promise<void>((done) =>
                  requestAnimationFrame(() =>
                    requestAnimationFrame(() => done()),
                  ),
                );
                const result = performance.measure(
                  'route-visible',
                  'route-click',
                ).duration;
                performance.clearMarks('route-click');
                performance.clearMeasures('route-visible');
                return result;
              });
              samples[k].push(elapsed);
              await wait(1000);
            }
          }),
        );
        console.log('Render errors', errors);
        let passed = errors === 0;
        samples.forEach((values, k) => {
          const p95 = values.sort((a, b) => a - b)[
            Math.ceil(values.length * 0.95) - 1
          ];
          console.log('Render result', routes[k], values.length, p95);
          if (!values.length || !(p95 < (k === 2 ? 1000 : 500))) passed = false;
        });
        if (!passed) throw Error('Browser rendering checks failed');
      } finally {
        await Promise.all(contexts.map((c) => c.close()));
      }
    };
  } catch (error) {
    await Promise.all(contexts.map((c) => c.close()));
    throw error;
  }
}
