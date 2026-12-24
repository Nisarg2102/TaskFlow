import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const passwords: Record<string, string> = JSON.parse(
  readFileSync('.env.demo-accounts', 'utf8'),
);

for (const role of ['ADMIN', 'HEAD'] as const) {
  test(`${role} dashboard and log filters`, async ({ page }) => {
    await page.goto('/login');
    await page
      .getByLabel('Email address')
      .fill(role.toLowerCase() + '@taskflow.demo.invalid');
    await page.locator('input[name=password]').fill(passwords[role]!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL('**/dashboard');
    await expect(
      page.getByRole('link', { name: /Review requests/ }),
    ).toBeVisible();
    const summary = page.getByText(/Registrations & Active Employees/);
    await expect(summary).toHaveCount(0);

    for (const route of role === 'HEAD'
      ? ['request-log', 'my-tasks', 'task-log']
      : ['request-log', 'task-log']) {
      await page.goto('/' + route);
      const filters = page
        .getByRole('main')
        .getByRole('button', { name: /^Filters/ });
      await filters.click();
      const panel = page.locator('section[popover]:visible');
      await expect(panel).toBeVisible();
      if (route === 'request-log') {
        await panel.getByLabel('Requested Role').selectOption('MEMBER');
        await panel.getByLabel('Status').selectOption('APPROVED');
      }
      if (route === 'my-tasks') {
        await expect(page.getByRole('tab', { name: 'All Active' })).toHaveCount(
          0,
        );
        await panel.getByLabel('Filter by Status').selectOption('UNDER_REVIEW');
        await expect(panel.getByLabel('Filter by Status')).toHaveValue(
          'UNDER_REVIEW',
        );
      }
      await panel.getByText('Reset Filters').click();
      await panel.getByText('Done', { exact: true }).click();
      await expect(panel).toHaveCount(0);
      await expect(filters).toHaveText('Filters');
    }
  });
}
