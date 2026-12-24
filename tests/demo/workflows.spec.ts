import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const passwords: Record<string, string> = JSON.parse(
  readFileSync(resolve(process.cwd(), '.env.demo-accounts'), 'utf8'),
);

async function login(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.locator('input[name=password]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/dashboard');
}

test('demo task workflow synchronizes management dashboard', async ({
  browser,
  page,
  context,
}) => {
  test.setTimeout(180000);
  await login(page, 'admin@taskflow.demo.invalid', passwords.ADMIN!);
  await page.waitForResponse(
    (response) => response.url().includes('/synchronization') && response.ok(),
    { timeout: 30000 },
  );
  const metrics = page.getByRole('region', { name: 'Task Overview Metrics' });
  const metric = (name: string) =>
    metrics.getByText(name, { exact: true }).locator('..');
  const assignedBefore = Number(
    (await metric('Assigned').innerText()).match(/\d+/)?.[0],
  );
  const totalBefore = Number(
    (await metric('Total Active Tasks').innerText()).match(/\d+/)?.[0],
  );
  await page.bringToFront();
  await expect(metric('In Progress')).toContainText('16');
  await page.bringToFront();
  await expect(metric('Under Review')).toContainText('8');
  await page.bringToFront();
  await expect(metric('Reopened')).toContainText('4');
  const detail = await context.newPage();
  await detail.goto('/generate-task');
  await detail
    .locator('input[name=title]')
    .fill('Verify demonstration tax reconciliation');
  await detail
    .locator('input[name=entityName]')
    .fill('AAROHA MANUFACTURING PRIVATE LIMITED');
  await detail
    .locator('textarea[name=description]')
    .fill(
      'Review tax reconciliation and document the supporting working papers.',
    );
  const assignee = detail.locator('select[name=assigneeId]');
  await expect(
    assignee.locator('option', { hasText: 'member1@taskflow.demo.invalid' }),
  ).toHaveCount(1);
  await assignee.selectOption(
    (await assignee
      .locator('option', { hasText: 'member1@taskflow.demo.invalid' })
      .getAttribute('value')) as string,
  );
  await detail.getByRole('radio', { name: 'Urgent' }).check();
  await detail
    .getByRole('button', { name: 'Generate Task', exact: true })
    .click();
  await expect(detail.getByText(/created and assigned/)).toBeVisible();
  await detail.getByRole('link', { name: 'Open Task Detail' }).click();
  await expect(detail).toHaveURL(/\/tasks\/[0-9a-f-]+$/, { timeout: 30000 });
  const taskPath = new URL(detail.url()).pathname;
  await page.bringToFront();
  await expect(metric('Assigned')).toContainText(String(assignedBefore + 1), {
    timeout: 30000,
  });

  const memberContext = await browser.newContext({
    baseURL: 'http://127.0.0.1:3010',
  });
  const member = await memberContext.newPage();
  await login(member, 'member1@taskflow.demo.invalid', passwords.MEMBER!);
  await member.goto(taskPath);
  const opened = member.waitForResponse(
    (response) =>
      response.url().includes('/open') &&
      response.request().method() === 'POST',
  );
  await member
    .getByRole('button', { name: 'Open Task', exact: true })
    .first()
    .click();
  expect((await opened).ok()).toBe(true);
  await page.bringToFront();
  await expect(metric('Assigned')).toContainText(String(assignedBefore), {
    timeout: 30000,
  });
  await page.bringToFront();
  await expect(metric('In Progress')).toContainText('17', { timeout: 30000 });

  await member
    .getByLabel(/Ask a Private Query/i)
    .fill('Which reconciliation schedule should I use?');
  await member.getByRole('button', { name: /Send Private Query/i }).click();
  await expect(
    member.getByText('Which reconciliation schedule should I use?').first(),
  ).toBeVisible();
  await detail.reload();
  await expect(
    detail.getByText('Which reconciliation schedule should I use?').first(),
  ).toBeVisible();
  await detail
    .getByLabel(/Write a Reply/i)
    .fill('Use the current engagement schedule.');
  await detail.getByRole('button', { name: 'Send Reply' }).click();
  await expect(
    detail.getByText('Use the current engagement schedule.').first(),
  ).toBeVisible();

  await member
    .getByLabel(/Completion Remarks/i)
    .fill('Initial reconciliation prepared.');
  await member.getByRole('button', { name: 'Submit for Verification' }).click();
  await page.bringToFront();
  await expect(metric('Under Review')).toContainText('9', { timeout: 30000 });
  await detail.reload();
  await detail
    .getByLabel(/Reject & Reopen with Mandatory Instructions/i)
    .fill('Please include the final reconciliation.');
  await detail.getByRole('button', { name: 'Reject & Reopen' }).click();
  await page.bringToFront();
  await expect(metric('Reopened')).toContainText('5', { timeout: 30000 });
  await member.reload();
  await member
    .getByRole('button', { name: 'Open Task', exact: true })
    .first()
    .click();
  await page.bringToFront();
  await expect(metric('In Progress')).toContainText('17', { timeout: 30000 });
  await detail.reload();
  await detail.getByRole('button', { name: 'Reassign Task' }).click();
  const replacement = detail.getByLabel('Replacement Employee');
  await expect(
    replacement.locator('option', { hasText: 'Aditi Mehta' }),
  ).toHaveCount(1);
  await replacement.selectOption({ label: 'Aditi Mehta (MEMBER)' });
  await detail.getByRole('button', { name: 'Confirm Reassignment' }).click();
  await expect(detail.getByText(/reassigned/i).first()).toBeVisible();
  await page.bringToFront();
  await expect(metric('Assigned')).toContainText(String(assignedBefore + 1), {
    timeout: 30000,
  });

  const member2Context = await browser.newContext({
    baseURL: 'http://127.0.0.1:3010',
  });
  const member2 = await member2Context.newPage();
  await login(member2, 'member2@taskflow.demo.invalid', passwords.MEMBER!);
  await member2.goto(taskPath);
  await member2
    .getByRole('button', { name: 'Open Task', exact: true })
    .first()
    .click();
  await member2
    .getByLabel(/Completion Remarks/i)
    .fill('Final reconciliation and supporting records are complete.');
  await member2
    .getByRole('button', { name: 'Submit for Verification' })
    .click();
  await page.bringToFront();
  await expect(metric('Under Review')).toContainText('9', { timeout: 30000 });
  await detail.reload();
  await detail
    .getByRole('button', { name: 'Accept Completion' })
    .first()
    .click();
  await detail
    .locator('dialog[open]')
    .getByRole('button', { name: 'Accept Completion' })
    .click();
  await page.bringToFront();
  await expect(metric('Total Active Tasks')).toContainText(
    String(totalBefore),
    { timeout: 30000 },
  );
  await expect(detail.getByText(/Completed By/i).first()).toBeVisible();
  await memberContext.close();
  await member2Context.close();
});

test('registration approval synchronizes pending count', async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  await login(page, 'admin@taskflow.demo.invalid', passwords.ADMIN!);
  const pending = page
    .getByText('Pending Registrations', { exact: true })
    .locator('..');
  await expect(pending).toContainText('5');
  const requests = await context.newPage();
  await requests.goto('/request-log');
  const row = requests.getByRole('row').filter({ hasText: 'Bhavesh Joshi' });
  await row.getByRole('button', { name: 'Inspect' }).click();
  await requests.getByRole('button', { name: 'Approve as MEMBER' }).click();
  await requests.getByRole('button', { name: 'Confirm Approval' }).click();
  await expect(requests.getByText(/approved|activated/i).first()).toBeVisible();
  await expect(pending).toContainText('4', { timeout: 30000 });
});

test('View brings the selected employee into sight in a populated directory', async ({
  page,
}) => {
  await login(page, 'admin@taskflow.demo.invalid', passwords.ADMIN!);
  await page.goto('/employee-management');
  const rows = page.locator('tbody tr');
  await expect(rows.first()).toBeVisible();
  const details = page.getByRole('region', {
    name: 'Employee details',
    exact: true,
  });
  for (const [width, height, index] of [
    [1440, 900, 0],
    [768, 1024, 1],
    [390, 844, 2],
  ] as const) {
    await page.setViewportSize({ width, height });
    const row = rows.nth(index);
    const name = await row.getByRole('cell').first().innerText();
    await row.getByRole('button', { name: 'View' }).click();
    await expect(
      details.getByRole('heading', { name, exact: true }),
    ).toBeInViewport();
    await expect(details).toBeFocused();
  }
});
