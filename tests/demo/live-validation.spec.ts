import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const output = resolve('docs/development/live-validation');
const passwords = JSON.parse(readFileSync('.env.demo-accounts', 'utf8'));
const accounts = [
  ['admin', 'ADMIN'],
  ['head', 'HEAD'],
  ['hod1', 'HOD'],
  ['hod2', 'HOD'],
  ['member1', 'MEMBER'],
  ['member2', 'MEMBER'],
  ['member3', 'MEMBER'],
  ['applicant2', 'PENDING'],
  ['applicant6', 'REJECTED'],
] as const;
const sizes = [
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [768, 1024],
  [390, 844],
];
const directoryRoles = ['ADMIN', 'HEAD'];
const allRoutes = [
  '/dashboard',
  '/generate-task',
  '/my-tasks',
  '/task-log',
  '/request-log',
  '/employee-management',
  '/notifications',
  '/profile',
];
const excluded = (role: string, route: string) =>
  route === '/my-tasks'
    ? role === 'ADMIN'
    : ['/employee-management', '/request-log'].includes(route) &&
      !directoryRoles.includes(role);

for (const [user, role] of accounts) {
  test('live directory and navigation — ' + user, async ({ page }) => {
    test.setTimeout(240000);
    mkdirSync(output, { recursive: true });
    const records: object[] = [];
    const inventory: object[] = [];
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.name));
    const applicant = role === 'PENDING' || role === 'REJECTED';
    const save = () => {
      writeFileSync(
        resolve(output, user + '-results.json'),
        JSON.stringify(records, null, 2),
      );
      writeFileSync(
        resolve(output, user + '-inventory.json'),
        JSON.stringify(inventory, null, 2),
      );
    };
    async function check(
      route: string,
      action: string,
      expected: string,
      run: () => Promise<void>,
    ) {
      const record = {
        id: user + '-' + (records.length + 1),
        role,
        route,
        action,
        expected,
        precondition: 'Isolated seeded demo',
        method: 'Chromium UI',
        status: 'IN PROGRESS',
        actual: '',
        evidence: user + '-results.json',
      };
      records.push(record);
      save();
      try {
        await run();
        record.status = 'PASSED';
        record.actual = expected;
      } catch (e) {
        record.status = 'FAILED';
        record.actual = String(e instanceof Error ? e.message : e)
          .split('Call log:')[0]
          .replace(/\x1b\[[0-9;]*m/g, '')
          .slice(0, 650);
      }
      save();
      return record.status === 'PASSED';
    }
    async function capture(route: string, state: string) {
      const controls = await page
        .locator(
          'a,button,input,textarea,select,[role=tab],[role=button],dialog,form',
        )
        .evaluateAll((elements) =>
          elements
            .filter((el) => el.getClientRects().length)
            .map((el) => {
              const field = el as HTMLInputElement;
              const label =
                el.getAttribute('aria-label') ||
                field.labels?.[0]?.textContent ||
                el.getAttribute('placeholder') ||
                el.textContent ||
                el.getAttribute('title') ||
                field.name ||
                '';
              return {
                type: el.getAttribute('role') || el.tagName.toLowerCase(),
                name: (el.tagName === 'SELECT'
                  ? field.labels?.[0]?.textContent ||
                    el.getAttribute('aria-label') ||
                    field.name
                  : label
                )
                  ?.trim()
                  .slice(0, 100),
                disabled: el.matches(':disabled'),
              };
            }),
        );
      inventory.push({ role, route, state, controls });
      save();
    }
    await page.goto('/login');
    await capture('/login', 'signed out');
    const loggedIn = await check(
      '/login',
      'Submit valid credentials',
      applicant
        ? 'Restricted account reaches registration status'
        : 'Employee reaches live dashboard',
      async () => {
        await page
          .getByLabel('Email address')
          .fill(user + '@taskflow.demo.invalid');
        await page
          .locator('input[name=password]')
          .fill(passwords[applicant ? 'MEMBER' : role]);
        await page
          .getByRole('button', { name: 'Sign in', exact: true })
          .click();
        await expect(page).toHaveURL(
          applicant ? /\/registration-status$/ : /\/dashboard$/,
          { timeout: 15000 },
        );
      },
    );
    if (!loggedIn) throw new Error('See recorded login result for ' + user);
    if (applicant) {
      await capture('/registration-status', role);
      await check(
        '/registration-status',
        'Inspect decision and try protected dashboard',
        'Restricted session displays ' +
          role +
          ' and returns to registration status',
        async () => {
          await expect(page.getByText(role, { exact: true })).toBeVisible();
          await page.goto('/dashboard');
          await expect(page).toHaveURL(/\/registration-status$/);
        },
      );
    } else {
      const nav = page.getByRole('navigation', { name: 'Primary navigation' });
      for (const route of allRoutes) {
        const link = nav.locator('a[href="' + route + '"]');
        if (excluded(role, route)) {
          await check(
            route,
            'Check menu and open restricted deep link',
            'Menu item absent and protected content inaccessible',
            async () => {
              await expect(link).toHaveCount(0);
              await page.goto(route);
              await expect
                .poll(
                  async () =>
                    new URL(page.url()).pathname !== route ||
                    /Access denied|not authorized|not available|permission|not permitted/i.test(
                      await page.locator('main').innerText(),
                    ),
                )
                .toBe(true);
            },
          );
          await page.goto('/dashboard');
          continue;
        }
        const opened = await check(
          route,
          'Click primary navigation',
          'Route active and page heading visible',
          async () => {
            await link.click();
            await expect(page).toHaveURL(new RegExp(route + '$'), {
              timeout: 20000,
            });
            await expect(link).toHaveAttribute('aria-current', 'page');
            await expect(page.locator('main h1').first()).toBeVisible();
          },
        );
        if (!opened) continue;
        await capture(route, 'default');
        if (route === '/dashboard') {
          for (const tab of await page.getByRole('tab').allTextContents()) {
            await check(
              route,
              'Select ' + tab + ' tab',
              'Selected tab and associated panel visible',
              async () => {
                const control = page.getByRole('tab', {
                  name: tab,
                  exact: true,
                });
                await control.click();
                await expect(control).toHaveAttribute('aria-selected', 'true');
                await expect(page.getByRole('tabpanel').first()).toBeVisible();
              },
            );
            await capture(route, tab);
          }
          for (const [width, height] of sizes)
            await check(
              route,
              'Resize ' + width + 'x' + height,
              'Dashboard heading visible and document fits viewport',
              async () => {
                await page.setViewportSize({ width, height });
                await expect(page.locator('main h1')).toBeVisible();
                await expect
                  .poll(() =>
                    page.evaluate(
                      () =>
                        document.documentElement.scrollWidth -
                        document.documentElement.clientWidth,
                    ),
                  )
                  .toBeLessThanOrEqual(2);
              },
            );
          await page.setViewportSize({ width: 1440, height: 900 });
        }
        if (route === '/generate-task') {
          await check(
            route,
            'Inspect assignment choices',
            'Eligible roles match CR-002 and self is excluded',
            async () => {
              const options = page
                .getByLabel('Assign To', { exact: false })
                .locator('option');
              await expect.poll(() => options.count()).toBeGreaterThan(1);
              const labels = await options.allTextContents();
              for (const label of labels.slice(1))
                expect(label).not.toMatch(/\bADMIN\b/i);
              if (role === 'HEAD')
                for (const label of labels.slice(1))
                  expect(label).not.toMatch(/\bHEAD\b/i);
              const self = await page.evaluate(() =>
                document
                  .querySelector('header')
                  ?.innerText.split('\n')
                  .map((v) => v.trim())
                  .filter(Boolean)
                  .at(-2),
              );
              if (self && self.length > 3)
                expect(
                  labels
                    .slice(1)
                    .some((label) => label.startsWith(self + ' (')),
                ).toBe(false);
            },
          );
        }
        if (route === '/employee-management') {
          await check(
            route,
            'Search for absent employee',
            'Directory displays no matching records',
            async () => {
              const search = page.getByLabel('Search', { exact: true });
              await search.fill('zz-no-matching-employee-qa');
              await expect(page.getByText('No employees found')).toBeVisible();
              await search.clear();
            },
          );
          await check(
            route,
            'Inspect listed employee',
            'Selected employee heading visible and focused detail region',
            async () => {
              const row = page.locator('tbody tr').first();
              const name = await row.locator('td').first().innerText();
              await row.getByRole('button', { name: 'View' }).click();
              const details = page.getByRole('region', {
                name: 'Employee details',
                exact: true,
              });
              await expect(details).toBeFocused();
              await expect(
                details.getByRole('heading', { name, exact: true }),
              ).toBeInViewport();
            },
          );
          await capture(route, 'employee details');
        }
        if (
          ['/task-log', '/my-tasks', '/notifications', '/profile'].includes(
            route,
          )
        ) {
          for (const name of await page.getByRole('tab').allTextContents()) {
            await check(
              route,
              'Open ' + name + ' tab',
              'Requested tab is selected',
              async () => {
                const tab = page.getByRole('tab', {
                  name: name.trim(),
                  exact: true,
                });
                await tab.click();
                await expect(tab).toHaveAttribute('aria-selected', 'true');
              },
            );
            await capture(route, name);
          }
        }
        if (route === '/task-log') {
          const search = page.getByLabel('Search completed history');
          await check(
            route,
            'Filter completed history to empty',
            'Empty history message replaces task results',
            async () => {
              await search.fill('ZZZ-QA-no-completed-match');
              await expect(
                page.getByText('No completed tasks match your filters'),
              ).toBeVisible();
              await search.clear();
            },
          );
          await page.getByRole('tab', { name: 'Active Tasks' }).click();
          await check(
            route,
            'Filter active list to empty',
            'Empty active tasks message replaces task results',
            async () => {
              await page
                .getByLabel('Search active tasks')
                .fill('ZZZ-QA-no-task-match');
              await expect(
                page.getByText('No active tasks match your filters'),
              ).toBeVisible();
            },
          );
        }
        if (route === '/profile') {
          await check(
            route,
            'Reload, Back and Forward',
            'Profile remains available after refresh and history traversal',
            async () => {
              await page.reload();
              await expect(page.locator('main h1')).toBeVisible();
              await nav.locator('a[href="/dashboard"]').click();
              await expect(page).toHaveURL(/\/dashboard$/);
              await page.goBack();
              await expect(page).toHaveURL(/\/profile$/);
              await page.goForward();
              await expect(page).toHaveURL(/\/dashboard$/);
            },
          );
        }
      }
    }
    await check(
      '/login',
      'Sign out and reopen dashboard',
      'Signed-out user returns to login',
      async () => {
        await page
          .getByRole('button', { name: 'Sign out', exact: true })
          .click();
        await page
          .getByRole('dialog')
          .getByRole('button', { name: 'Cancel' })
          .click();
        await page
          .getByRole('button', { name: 'Sign out', exact: true })
          .click();
        await page
          .getByRole('dialog')
          .getByRole('button', { name: 'Sign out', exact: true })
          .click();
        await expect(page).toHaveURL(/\/login/, { timeout: 15000 });
        await page.goto('/dashboard');
        await expect(page).toHaveURL(/\/login/);
      },
    );
    await check(
      '*',
      'Browser runtime errors',
      'No uncaught browser errors',
      async () => {
        expect(errors).toEqual([]);
      },
    );
    expect(
      records.filter((r) => (r as { status: string }).status === 'FAILED'),
    ).toEqual([]);
  });
}
