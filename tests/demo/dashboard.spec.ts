import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const passwords: Record<string, string> = JSON.parse(
  readFileSync(resolve(process.cwd(), '.env.demo-accounts'), 'utf8'),
);
const screenshotDir = resolve(
  process.cwd(),
  'docs/development/demo-screenshots',
);
mkdirSync(screenshotDir, { recursive: true });

// Defaults match a fresh seed. A populated demo needs independently counted totals.
const activeCount = Number(process.env.DEMO_EXPECTED_ADMIN_ACTIVE ?? 40);
const urgentCount = Number(process.env.DEMO_EXPECTED_ADMIN_URGENT ?? 11);

const accounts = [
  { role: 'ADMIN', email: 'admin@taskflow.demo.invalid' },
  { role: 'HEAD', email: 'head@taskflow.demo.invalid' },
  { role: 'HOD', email: 'hod1@taskflow.demo.invalid' },
  { role: 'MEMBER', email: 'member1@taskflow.demo.invalid' },
] as const;

for (const account of accounts) {
  test(`${account.role} dashboard renders database-backed charts`, async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(account.email);
    await page.locator('input[name=password]').fill(passwords[account.role]!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL('**/dashboard', { timeout: 30000 });
    await expect(page.getByText('DEMO ENVIRONMENT')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible();

    for (const tab of account.role === 'MEMBER'
      ? ['Overview', 'Analytics']
      : ['Overview', 'Analytics', 'Workload']) {
      await page.getByRole('tab', { name: tab, exact: true }).click();
      await expect(
        page.getByRole('tab', { name: tab, exact: true }),
      ).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByLabel('Loading chart')).toHaveCount(0);
      await expect(
        page.getByText(
          /Could not load .*distribution|Could not load employee workload|Could not load generation trends/i,
        ),
      ).toHaveCount(0);
      await page.screenshot({
        path: resolve(
          screenshotDir,
          `${account.role.toLowerCase()}-${tab.toLowerCase()}.png`,
        ),
        fullPage: true,
      });
    }

    if (account.role !== 'MEMBER') {
      await page.goto('/task-log');
      await expect(
        page.getByText('Task Log', { exact: true }).first(),
      ).toBeVisible();
      await expect(page.getByText('DEMO ENVIRONMENT')).toBeVisible();
      await page.screenshot({
        path: resolve(
          screenshotDir,
          `${account.role.toLowerCase()}-task-log.png`,
        ),
        fullPage: true,
      });
    } else {
      await page.goto('/my-tasks');
      await expect(
        page.getByText('My Tasks', { exact: true }).first(),
      ).toBeVisible();
      await page.screenshot({
        path: resolve(screenshotDir, 'member-my-tasks.png'),
        fullPage: true,
      });
    }
  });
}

test('admin dashboard controls query the demo dataset', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email address').fill('admin@taskflow.demo.invalid');
  await page.locator('input[name=password]').fill(passwords.ADMIN!);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/dashboard');
  const metrics = page.getByRole('region', { name: 'Task Overview Metrics' });
  await expect(
    metrics.getByText(String(activeCount), { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Priority', { exact: true }).selectOption('URGENT');
  await expect(
    metrics.getByText(String(urgentCount), { exact: true }).first(),
  ).toBeVisible();
  await page.getByLabel('Priority', { exact: true }).selectOption('');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(
    metrics.getByText(String(activeCount), { exact: true }),
  ).toBeVisible();

  await page.getByRole('tab', { name: 'Analytics' }).click();
  const trend = page.getByRole('region', { name: 'Task Generation Trends' });
  await trend.getByRole('button', { name: 'Week' }).click();
  await expect(trend.getByRole('button', { name: 'Week' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await trend.getByRole('button', { name: 'Month' }).click();
  await expect(trend.getByRole('button', { name: 'Month' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const treemap = page.getByRole('region', {
    name: 'Entity-wise Task Distribution',
  });
  await treemap.getByRole('button', { name: /Show All/ }).click();
  await expect(treemap.getByRole('button', { name: /^Top / })).toBeVisible();

  await page.getByRole('tab', { name: 'Workload' }).click();
  const ranking = page.getByRole('region', {
    name: 'Employee Workload Ranking',
  });
  await ranking.getByRole('button', { name: 'Highest First' }).click();
  await expect(
    ranking.getByRole('button', { name: 'Lowest First' }),
  ).toBeVisible();
  await ranking
    .getByPlaceholder('Search employee name or role…')
    .fill('nonexistent-demo-person');
  await expect(ranking.getByText('No matching employees')).toBeVisible();
  await ranking.getByPlaceholder('Search employee name or role…').clear();
  await ranking.getByRole('button', { name: /Show All/ }).click();
  await expect(ranking.getByRole('button', { name: /^Top / })).toBeVisible();
  await page.getByRole('link', { name: 'Task Log', exact: true }).click();
  await page.waitForURL('**/task-log');
  await expect(
    page.getByText('Task Log', { exact: true }).first(),
  ).toBeVisible();
  await page.goto('/request-log');
  await expect(page.getByText('Asha Joshi')).toBeVisible();
  await page.screenshot({
    path: resolve(screenshotDir, 'admin-request-log.png'),
    fullPage: true,
  });
  await page.goto('/employee-management');
  await expect(page.getByText('Aarav Mehta').last()).toBeVisible();
  await page.screenshot({
    path: resolve(screenshotDir, 'admin-employee-management.png'),
    fullPage: true,
  });
});

test('new demo task updates an already open dashboard', async ({
  page,
  context,
}) => {
  await page.goto('/login');
  await page.getByLabel('Email address').fill('admin@taskflow.demo.invalid');
  await page.locator('input[name=password]').fill(passwords.ADMIN!);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/dashboard');
  const metrics = page.getByRole('region', { name: 'Task Overview Metrics' });
  await expect(
    metrics.getByText(String(activeCount), { exact: true }),
  ).toBeVisible();

  const form = await context.newPage();
  await form.goto('/generate-task');
  await form
    .locator('input[name=title]')
    .fill('Reconcile demonstration GST working papers');
  await form
    .locator('input[name=entityName]')
    .fill('AAROHA MANUFACTURING PRIVATE LIMITED');
  await form
    .locator('textarea[name=description]')
    .fill(
      'Reconcile GST records and document supporting working papers for the demonstration.',
    );
  const assignee = form.locator('select[name=assigneeId]');
  await expect(assignee.locator('option')).not.toHaveCount(1);
  const option = await assignee.locator('option').nth(1).getAttribute('value');
  if (!option)
    throw new Error('No eligible demonstration assignee is available.');
  await assignee.selectOption(option);
  await form
    .getByRole('button', { name: 'Generate Task', exact: true })
    .click();
  await expect(form.getByText(/created and assigned/)).toBeVisible();
  await page.bringToFront();
  await expect(
    metrics.getByText(String(activeCount + 1), { exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await form.close();
});
