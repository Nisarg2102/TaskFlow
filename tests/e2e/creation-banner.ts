import AxeBuilder from '@axe-core/playwright';
import { expect, type Browser } from '@playwright/test';
import { mkdirSync } from 'node:fs';
export async function checkBanner(
  browser: Browser,
  baseURL: string,
  passwords: string[],
) {
  const dir =
    'docs/development/creation-banner' +
    (process.env.TASKFLOW_DEMO === '1' ? '' : '/original');
  mkdirSync(dir, { recursive: true });
  for (const [i, role] of ['admin', 'head', 'hod', 'member2'].entries()) {
    const ctx = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 960 },
    });
    try {
      const page = await ctx.newPage();
      page.setDefaultTimeout(12000);
      const api = ctx.request;
      const csrf = (await (await api.get('/api/v1/auth/csrf')).json()).data
        .csrfToken;
      expect(
        (
          await api.post('/api/v1/auth/login', {
            headers: { 'x-csrf-token': csrf },
            data: { email: role + '.e2e@tasky.test', password: passwords[i] },
          })
        ).ok(),
      ).toBeTruthy();
      await page.goto('/generate-task');
      await expect(
        page.getByText('Clarity in every task.', { exact: true }),
      ).toHaveCount(0);
      const generate = page.getByRole('button', { name: 'Generate Task' });
      const submit = async (entity: string, title: string) => {
        await page.getByLabel(/Task Title/i).fill(title);
        await page.getByLabel(/Entity Name/i).fill(entity);
        await page
          .getByLabel(/Task Description/i)
          .fill('Review the monthly purchase records.');
        const select = page.getByLabel(/Assign To/i);
        await expect(select.locator('option').nth(1)).toBeAttached();
        await select.selectOption({ index: 1 });
        const response = page.waitForResponse(
          (r) =>
            r.url().endsWith('/api/v1/tasks') &&
            r.request().method() === 'POST',
        );
        await generate.click();
        const res = await response;
        expect(res.status()).toBe(201);
        return (await res.json()).data;
      };
      const first = await submit(
        '  sachin   industries ',
        'GST reconciliation',
      );
      const status = page
        .getByRole('status')
        .filter({ hasText: 'Task created successfully' });
      const banner = status.locator(':scope > div');
      const verify = async (task: typeof first) => {
        await expect(status).toHaveCount(1);
        await expect(status).toBeInViewport({ ratio: 1 });
        const text =
          '#' +
          Number(task.taskId.split('-')[1]) +
          ' · ' +
          task.entityName +
          ' · ' +
          task.title;
        await expect(status.getByText(text, { exact: true })).toBeAttached();
        await expect(
          status.getByRole('link', { name: 'View Task' }),
        ).toHaveAttribute('href', '/tasks/' + task.id);
        await expect(
          status.getByRole('link', { name: 'Task Log' }),
        ).toHaveAttribute('href', '/task-log');
        await page.waitForTimeout(350);
        const layout = await banner.evaluate((el) => ({
          height: el.clientHeight + 2,
          overflow: el.scrollWidth > el.clientWidth,
          animation: getComputedStyle(el).animationDuration,
          wrap:
            el.lastElementChild!.getBoundingClientRect().top >=
            el.firstElementChild!.getBoundingClientRect().bottom,
        }));
        expect(layout.overflow).toBe(false);
        return layout;
      };
      const desktop = await verify(first);
      expect(desktop.height).toBeGreaterThanOrEqual(64);
      expect(desktop.height).toBeLessThanOrEqual(76);
      expect(desktop.animation).toBe('0.18s');
      expect(desktop.wrap).toBe(false);
      await page.screenshot({ path: dir + '/' + role + '.png' });
      const audit = await new AxeBuilder({ page })
        .include('[role="status"]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(audit.violations.map((v) => v.id)).toEqual([]);
      await generate.click();
      await expect(status).toHaveCount(0);
      const second = await submit(
        'A'.repeat(150),
        'Quarterly reconciliation '.repeat(8).trim(),
      );
      const long = await verify(second);
      expect(long.height).toBeLessThanOrEqual(76);
      await expect(status).not.toContainText(first.title);
      await status.getByRole('link', { name: 'View Task' }).click();
      await expect(page).toHaveURL(new RegExp('/tasks/' + second.id + '$'));
      await expect(
        page
          .getByRole('heading', { name: second.entityName, exact: true })
          .first(),
      ).toBeVisible();
      await page.goto('/generate-task');
      await expect(status).toHaveCount(0);
      await expect(
        page.getByText('Clarity in every task.', { exact: true }),
      ).toHaveCount(0);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const third = await submit('sachin', 'Monthly filing');
      const mobile = await verify(third);
      expect(mobile.wrap).toBe(true);
      expect(mobile.animation).toBe('0s');
      await page.screenshot({ path: dir + '/' + role + '-mobile.png' });
      const fourth = await submit(
        'B'.repeat(150),
        'Reconciliation '.repeat(13).trim(),
      );
      await verify(fourth);
      const disclosure = status.getByRole('button');
      await expect(disclosure).toBeVisible();
      await disclosure.focus();
      await page.keyboard.press('Enter');
      await expect(disclosure).toHaveAttribute('aria-expanded', 'true');
      expect(
        await banner.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBeTruthy();
      await page.keyboard.press('Space');
      await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
      await status.getByRole('link', { name: 'Task Log' }).click();
      await expect(page).toHaveURL(/\/task-log$/);
      await expect(
        page.getByRole('heading', { name: 'Task Log', exact: true }),
      ).toBeVisible();
      console.log(
        'Banner checked',
        role,
        desktop.height,
        long.height,
        mobile.height,
      );
    } finally {
      await ctx.close();
    }
  }
}
