import { expect, test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const accounts = {
  ADMIN: 'admin',
  HEAD: 'head',
  HOD: 'hod1',
  MEMBER: 'member1',
} as const;
type Role = keyof typeof accounts;
test('generate and retrieve tasks across the complete role matrix', async ({
  browser,
}) => {
  test.setTimeout(360000);
  const credentials = JSON.parse(readFileSync('.env.demo-accounts', 'utf8'));
  const pages = new Map<string, Page>();
  const runId = randomUUID().slice(0, 8);
  const evidence: {
    source: string;
    target: string;
    outcome: string;
    taskPath?: string;
  }[] = [];
  mkdirSync('docs/development/live-validation', { recursive: true });
  const write = () =>
    writeFileSync(
      'docs/development/live-validation/assignment-matrix.json',
      JSON.stringify(evidence, null, 2),
    );
  async function session(user: string, role: Role) {
    const existing = pages.get(user);
    if (existing) return existing;
    const page = await browser.newPage({ baseURL: 'http://127.0.0.1:3010' });
    await page.goto('/login');
    await page
      .getByLabel('Email address')
      .fill(user + '@taskflow.demo.invalid');
    await page.locator('input[name=password]').fill(credentials[role]);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20000 });
    await expect(page.getByText('DEMO ENVIRONMENT')).toBeVisible();
    pages.set(user, page);
    return page;
  }
  try {
    for (const source of Object.keys(accounts) as Role[]) {
      const page = await session(accounts[source], source);
      await page.locator('nav a[href="/generate-task"]').click();
      for (const target of Object.keys(accounts) as Role[]) {
        await page.getByRole('button', { name: 'Reset Form' }).click();
        const select = page.getByLabel(/Assign To/i);
        await expect
          .poll(() => select.locator('option').count())
          .toBeGreaterThan(1);
        const choices = await select.locator('option').allTextContents();
        expect(
          choices.some((label) =>
            label.endsWith('— ' + accounts[source] + '@taskflow.demo.invalid'),
          ),
        ).toBe(false);
        if (target === 'ADMIN' || (source === 'HEAD' && target === 'HEAD')) {
          expect(
            choices.some((label) => label.includes('(' + target + ')')),
          ).toBe(false);
          evidence.push({
            source,
            target,
            outcome: 'PASSED — prohibited role absent',
          });
          write();
          continue;
        }
        const recipient =
          target === source
            ? target === 'MEMBER'
              ? 'member2'
              : 'hod2'
            : accounts[target];
        const option = select
          .locator('option')
          .filter({ hasText: recipient + '@taskflow.demo.invalid' });
        const title = 'QA ' + runId + ' ' + source + ' to ' + target;
        await page.getByLabel('Task Title').fill(title);
        await page.getByLabel('Entity Name').fill('  qa   matrix  ');
        await page
          .getByLabel('Task Description')
          .fill('Isolated browser validation ' + runId);
        await select.selectOption((await option.getAttribute('value')) ?? '');
        await page.getByRole('radio', { name: 'Urgent' }).check();
        await page
          .getByRole('button', { name: 'Generate Task', exact: true })
          .click();
        const detail = page.getByRole('link', { name: 'Open Task Detail' });
        await expect(detail).toBeVisible();
        const path = await detail.getAttribute('href');
        expect(path).toMatch(/^\/tasks\//);
        const receivingPage = await session(recipient, target);
        await receivingPage.goto(path!);
        await expect(
          receivingPage.getByText(title, { exact: false }).first(),
        ).toBeVisible();
        await expect(
          receivingPage.getByRole('heading', { name: 'QA MATRIX' }).first(),
        ).toBeVisible();
        await expect(
          receivingPage.getByRole('button', { name: 'Open Task', exact: true }),
        ).toBeVisible();
        evidence.push({
          source,
          target,
          outcome:
            'PASSED — recipient sees normalized task and Open Task action',
          taskPath: path!,
        });
        write();
      }
    }
  } finally {
    await Promise.all([...pages.values()].map((p) => p.context().close()));
  }
});
