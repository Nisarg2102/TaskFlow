import { temporaryChat } from './chat-storage';
import 'reflect-metadata';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import AxeBuilder from '@axe-core/playwright';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { expect, test, type Page } from '@playwright/test';
import { GenericContainer, Wait } from 'testcontainers';
import type { EmailOutboxProcessor } from '../../apps/worker/src/jobs/email-delivery/email-outbox.processor';
import type { EmailProvider } from '../../apps/worker/src/providers/email/email-provider.interface';
import {
  hashPasswordArgon2id,
  seedSystemAccounts,
} from '../../packages/database/prisma/seed/system-accounts.seed';
import {
  createManagedDatabaseClient,
  type SynchronizationDomain,
} from '../../packages/database/dist';

const execFileAsync = promisify(execFile);

const ALL_SYNC_DOMAINS: readonly SynchronizationDomain[] = [
  'TASKS',
  'WORKLOAD',
  'COMPLETIONS',
  'EMPLOYEES',
  'REGISTRATIONS',
  'PRIVATE_QUERIES',
  'AUTHORIZATION',
  'PROFILE',
  'NOTIFICATIONS',
];

async function findFreePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close(() => reject(new Error('Could not allocate free port')));
        return;
      }
      const { port } = addr;
      server.close((closeErr) => {
        if (closeErr) reject(closeErr);
        else resolvePort(port);
      });
    });
  });
}

async function waitForHttpReady(
  url: string,
  timeoutMs = 45_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.status < 500) {
        return;
      }
    } catch {
      // Wait for server startup.
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

function parseRootDotEnv(): Record<string, string> {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) return {};
  const result: Record<string, string> = {};
  for (const raw of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

test.describe('BATCH-07 Complete Live Full-Stack System Integration (CD-26)', () => {
  test('executes end-to-end cross-role journeys across Next.js, NestJS API, Worker polling, and PostgreSQL 18', async ({
    browser,
  }) => {
    test.setTimeout(360_000);

    const pgPassword = randomBytes(24).toString('hex');
    const container = await new GenericContainer('postgres:18')
      .withEnvironment({
        POSTGRES_DB: 'tasky_e2e_fullstack',
        POSTGRES_USER: 'postgres',
        POSTGRES_PASSWORD: pgPassword,
      })
      .withExposedPorts(5432)
      .withWaitStrategy(
        Wait.forLogMessage('database system is ready to accept connections', 2),
      )
      .start();

    const webPort = await findFreePort();
    const webOrigin = `http://127.0.0.1:${webPort}`;
    const databaseUrl = `postgresql://postgres:${pgPassword}@${container.getHost()}:${container.getMappedPort(5432)}/tasky_e2e_fullstack`;

    const savedEnv = {
      CHAT_DATABASE_URL: process.env.CHAT_DATABASE_URL,
      TASKFLOW_CHAT_TEST: process.env.TASKFLOW_CHAT_TEST,
      NODE_ENV: process.env.NODE_ENV,
      DATABASE_URL: process.env.DATABASE_URL,
      APP_ORIGIN: process.env.APP_ORIGIN,
      COOKIE_SECURE: process.env.COOKIE_SECURE,
      SESSION_SECRET: process.env.SESSION_SECRET,
      OUTBOX_ENCRYPTION_KEY: process.env.OUTBOX_ENCRYPTION_KEY,
      EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
      HIBP_SCREENING_MODE: process.env.HIBP_SCREENING_MODE,
    };

    const sessionSecret = randomBytes(32).toString('hex');
    const outboxKey = randomBytes(32).toString('hex');
    process.env.NODE_ENV = 'development';
    process.env.DATABASE_URL = databaseUrl;
    process.env.APP_ORIGIN = webOrigin;
    process.env.COOKIE_SECURE = 'false';
    process.env.SESSION_SECRET = sessionSecret;
    process.env.OUTBOX_ENCRYPTION_KEY = outboxKey;
    process.env.EMAIL_PROVIDER = 'development';
    process.env.HIBP_SCREENING_MODE = 'disabled';

    let chatContainer: typeof container | undefined;
    let apiApp: INestApplication | undefined;
    let workerApp: Awaited<
      ReturnType<typeof NestFactory.createApplicationContext>
    > | null = null;
    let nextChild: ChildProcess | null = null;
    let dbClient: ReturnType<typeof createManagedDatabaseClient> | undefined;

    const deliveredEmails: Array<{
      readonly to: string;
      readonly subject: string;
      readonly text: string;
    }> = [];

    try {
      chatContainer = await temporaryChat(pgPassword);
      const databasePkgDir = resolve(process.cwd(), 'packages/database');
      await execFileAsync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
        cwd: databasePkgDir,
        env: { ...process.env, DATABASE_URL: databaseUrl },
      });

      dbClient = createManagedDatabaseClient({ connectionString: databaseUrl });

      const adminPassword = `AdminE2E!${randomBytes(8).toString('base64url')}`;
      const headPassword = `HeadE2E!${randomBytes(8).toString('base64url')}`;
      const hodPassword = `HodE2E!${randomBytes(8).toString('base64url')}`;
      const member1Password = `Member1E2E!${randomBytes(8).toString('base64url')}`;
      const member2Password = `Member2E2E!${randomBytes(8).toString('base64url')}`;

      await seedSystemAccounts(dbClient.prisma, {
        admin: {
          fullName: 'E2E System Admin',
          email: 'admin.e2e@tasky.test',
          passwordHash: await hashPasswordArgon2id(adminPassword),
        },
        head: {
          fullName: 'E2E System Head',
          email: 'head.e2e@tasky.test',
          passwordHash: await hashPasswordArgon2id(headPassword),
        },
      });

      const seedActiveEmployee = async (params: {
        fullName: string;
        email: string;
        role: 'HOD' | 'MEMBER';
        password: string;
      }) => {
        const now = new Date();
        const id = randomUUID();
        const hash = await hashPasswordArgon2id(params.password);
        await dbClient!.prisma.accountIdentity.create({
          data: { id, createdAt: now },
        });
        await dbClient!.prisma.account.create({
          data: {
            id,
            fullName: params.fullName,
            email: params.email,
            normalizedEmail: params.email.toLowerCase(),
            role: params.role,
            status: 'ACTIVE',
            emailVerifiedAt: now,
            createdAt: now,
            updatedAt: now,
            activatedAt: now,
            version: 1,
          },
        });
        await dbClient!.prisma.passwordCredential.create({
          data: {
            accountId: id,
            passwordHash: hash,
            createdAt: now,
            passwordChangedAt: now,
          },
        });
        for (const domain of ALL_SYNC_DOMAINS) {
          await dbClient!.prisma.synchronizationRevision.create({
            data: {
              accountId: id,
              domain,
              revision: 1n,
              updatedAt: now,
            },
          });
        }
        return id;
      };

      await seedActiveEmployee({
        fullName: 'HOD Reviewer',
        email: 'hod.e2e@tasky.test',
        role: 'HOD',
        password: hodPassword,
      });
      await seedActiveEmployee({
        fullName: 'Second Member',
        email: 'member2.e2e@tasky.test',
        role: 'MEMBER',
        password: member2Password,
      });

      // Load both module graphs before starting worker timers in this shared test process.
      const [{ AppModule }, { configureApiApp }] = await Promise.all([
        import('../../apps/api/dist/app.module.js'),
        import('../../apps/api/dist/app.setup.js'),
      ]);

      // Boot real Worker polling PostgreSQL 18 outbox (compiled dist)
      const [
        { WorkerModule },
        { EmailOutboxProcessor: WorkerOutboxProcessor },
        { EMAIL_PROVIDER },
      ] = await Promise.all([
        import('../../apps/worker/dist/worker.module.js'),
        import('../../apps/worker/dist/jobs/email-delivery/email-outbox.processor.js'),
        import('../../apps/worker/dist/providers/email/email-provider.interface.js'),
      ]);

      workerApp = await NestFactory.createApplicationContext(WorkerModule, {
        logger: false,
      });
      const emailProvider = workerApp.get<EmailProvider>(EMAIL_PROVIDER);
      const originalSend = emailProvider.send.bind(emailProvider);
      emailProvider.send = async (req) => {
        deliveredEmails.push({
          to: req.to,
          subject: req.subject,
          text: req.text,
        });
        return originalSend(req);
      };
      const workerProcessor = workerApp.get<EmailOutboxProcessor>(
        WorkerOutboxProcessor,
      );
      workerProcessor.startPolling({
        workerId: 'e2e-worker-1',
        pollIntervalMs: 100,
        batchSize: 10,
        concurrency: 3,
      });

      // Boot real NestJS API (compiled dist)
      apiApp = await NestFactory.create(AppModule, { logger: false });
      configureApiApp(apiApp);
      const { DevelopmentOnlyEmailProvider } =
        await import('../../apps/worker/dist/providers/email/development-email.provider.js');
      apiApp.get<EmailProvider>(DevelopmentOnlyEmailProvider).send =
        emailProvider.send;
      await apiApp.listen(0, '127.0.0.1');
      const apiOrigin = await apiApp.getUrl();

      // Boot real Next.js server proxying to the NestJS API
      const nextBin = resolve(process.cwd(), 'node_modules/.bin/next');
      const webDir = resolve(process.cwd(), 'apps/web');
      const hasProdBuild = existsSync(resolve(webDir, '.next/BUILD_ID'));
      nextChild = spawn(
        nextBin,
        [
          hasProdBuild ? 'start' : 'dev',
          '--hostname',
          '127.0.0.1',
          '--port',
          String(webPort),
        ],
        {
          cwd: webDir,
          env: {
            ...process.env,
            NODE_ENV: hasProdBuild ? 'production' : 'development',
            APP_INTERNAL_API_ORIGIN: apiOrigin,
          },
          stdio: 'pipe',
        },
      );
      await waitForHttpReady(`${webOrigin}/login`);

      const mockupDir = resolve(
        process.cwd(),
        'docs/development/cr002-mockups',
      );
      mkdirSync(mockupDir, { recursive: true });
      const viewports = [
        ['desktop', 1440, 900],
        ['tablet', 768, 1024],
        ['mobile', 390, 844],
      ] as const;
      const captureWorkflow = async (page: Page, screen: string) => {
        await expect(
          page.getByText('Clarity in every task.', { exact: true }),
        ).toHaveCount(0);
        const previous = page.viewportSize();
        for (const [name, width, height] of viewports) {
          await page.setViewportSize({ width, height });
          const result = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
          expect(result.violations, screen + ' ' + name).toEqual([]);
          expect(
            await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            ),
            screen + ' ' + name,
          ).toBeLessThanOrEqual(2);
          await page.screenshot({
            path: resolve(mockupDir, screen + '-' + name + '.png'),
            fullPage: true,
          });
        }
        if (previous) await page.setViewportSize(previous);
      };
      const verifyRoleViewport = async (page: Page, role: string) => {
        await page.goto('/dashboard');
        await expect(
          page.getByRole('main').getByRole('heading').first(),
        ).toBeVisible();
        const emailPrefix = role === 'member' ? 'member1' : role;
        const account = await dbClient!.prisma.account.findUniqueOrThrow({
          where: { normalizedEmail: emailPrefix + '.e2e@tasky.test' },
        });
        await page.waitForResponse(
          (response) =>
            response.url().endsWith('/api/v1/synchronization') && response.ok(),
          { timeout: 20000 },
        );
        for (const [name, width, height] of viewports) {
          await page.setViewportSize({ width, height });
          const revision =
            await dbClient!.prisma.synchronizationRevision.update({
              where: {
                accountId_domain: { accountId: account.id, domain: 'TASKS' },
              },
              data: { revision: { increment: 1 } },
            });
          await Promise.all([
            page.waitForResponse(
              async (response) =>
                response.url().endsWith('/api/v1/synchronization') &&
                response.ok() &&
                (await response.json()).data.revisions.TASKS ===
                  String(revision.revision),
              { timeout: 20000 },
            ),
            page.waitForResponse(
              (response) =>
                response.url().includes('/api/v1/dashboard/overview') &&
                response.ok(),
              { timeout: 20000 },
            ),
          ]);
          const excess = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          );
          expect(excess, `${role} ${name} overflow`).toBeLessThanOrEqual(2);
          const result = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
          expect(result.violations, `${role} ${name} accessibility`).toEqual(
            [],
          );
          await page.screenshot({
            path: resolve(mockupDir, `${role}-${name}.png`),
            fullPage: true,
          });
        }
        await page.setViewportSize({ width: 1280, height: 720 });
      };

      const applicantCtx = await browser.newContext({ baseURL: webOrigin });
      const adminCtx = await browser.newContext({ baseURL: webOrigin });
      const hodCtx = await browser.newContext({ baseURL: webOrigin });

      const pageErrors: string[] = [];
      for (const ctx of [applicantCtx, adminCtx, hodCtx]) {
        ctx.on('page', (p) => {
          p.on('pageerror', (err) => pageErrors.push(err.message));
        });
      }

      applicantCtx.setDefaultTimeout(10000);
      adminCtx.setDefaultTimeout(10000);
      hodCtx.setDefaultTimeout(10000);
      const applicantPage = await applicantCtx.newPage();
      const adminPage = await adminCtx.newPage();
      const hodPage = await hodCtx.newPage();

      // 1. Public Registration OTP -> Worker decrypts & delivers -> Verify -> Submit -> Restricted Applicant Session
      await applicantPage.goto('/register');
      await applicantPage
        .getByLabel(/Work email address/i)
        .fill('member1.e2e@tasky.test');
      await applicantPage
        .getByRole('button', { name: 'Send verification code' })
        .click();
      await expect(
        applicantPage.getByLabel(/Six-digit verification code/i),
      ).toBeVisible();

      await expect
        .poll(
          () =>
            deliveredEmails.some(
              (m) =>
                m.to === 'member1.e2e@tasky.test' && /\b\d{6}\b/.test(m.text),
            ),
          { timeout: 10_000 },
        )
        .toBe(true);

      const otpText = deliveredEmails.find(
        (m) => m.to === 'member1.e2e@tasky.test',
      )!.text;
      const otpCode = otpText.match(/\b(\d{6})\b/)![1];

      await applicantPage
        .getByLabel(/Six-digit verification code/i)
        .fill(otpCode);
      await applicantPage.getByRole('button', { name: 'Verify email' }).click();

      await applicantPage.getByLabel(/Full name/i).fill('Member One E2E');
      await applicantPage.getByLabel(/Password/i).fill(member1Password);
      await applicantPage.getByLabel(/Requested role/i).selectOption('MEMBER');
      await applicantPage
        .getByRole('button', { name: 'Submit registration request' })
        .click();

      await expect(applicantPage).toHaveURL(/\/registration-status$/);
      await expect(applicantPage.getByText(/PENDING/i).first()).toBeVisible();

      expect(
        (await applicantCtx.request.get('/api/v1/chat/unread')).status(),
      ).toBe(403);
      await applicantPage.goto('/chat');
      await expect(applicantPage).toHaveURL(/\/registration-status$/);
      // Applicant cannot bypass restricted session to access dashboard
      await applicantPage.goto('/');
      await expect(applicantPage).toHaveURL(/\/registration-status$/);

      // 2. Admin logs in, approves applicant request in Request Log
      await adminPage.goto('/login');
      await adminPage.getByLabel(/Email address/i).fill('admin.e2e@tasky.test');
      await adminPage.getByLabel(/Password/i).fill(adminPassword);
      await adminPage.getByRole('button', { name: 'Sign in' }).click();
      await expect(adminPage).toHaveURL(/\/dashboard$/);
      await adminPage.goto('/');
      await expect(adminPage).toHaveURL(/\/dashboard$/);
      await expect(
        adminPage.getByRole('heading', { name: 'Organization Overview' }),
      ).toBeVisible();

      // Verify CR-001 absence of banned management completion analytics on Admin Dashboard
      await expect(adminPage.getByText(/Completed This Month/i)).toHaveCount(0);

      // Keep an independent dashboard open throughout the approval and task lifecycle.
      const observer = await adminCtx.newPage();
      await observer.goto('/dashboard');
      const requests = observer
        .getByRole('link', { name: /Review requests/i })
        .locator('..')
        .locator('..')
        .locator('strong');
      await expect(requests).toHaveText('1');
      const checkTotals = async (values: number[]) => {
        await observer.bringToFront();
        await expect(
          observer
            .getByRole('region', { name: 'Task Overview Metrics' })
            .locator('dd'),
        ).toHaveText(values.map(String), { timeout: 30000 });
      };
      // Active, assigned, in progress, under review, reopened, urgent
      await checkTotals([0, 0, 0, 0, 0, 0]);
      await adminPage.goto('/request-log');
      await expect(adminPage.getByText('Member One E2E').first()).toBeVisible();
      await adminPage.getByRole('button', { name: 'Inspect' }).first().click();
      await adminPage
        .getByRole('button', { name: 'Approve as MEMBER' })
        .click();
      await adminPage.getByRole('button', { name: 'Confirm Approval' }).click();
      await expect(
        adminPage.getByText(/approved|activated/i).first(),
      ).toBeVisible();

      await observer.bringToFront();
      await expect(requests).toHaveText('0', { timeout: 30000 });
      // 3. Approved applicant's restricted session is revoked -> signs in cleanly as Member
      await applicantPage.goto('/login');
      await applicantPage
        .getByLabel(/Email address/i)
        .fill('member1.e2e@tasky.test');
      await applicantPage.getByLabel(/Password/i).fill(member1Password);
      await applicantPage.getByRole('button', { name: 'Sign in' }).click();
      await expect(applicantPage).toHaveURL(/\/dashboard$/);
      await expect(
        applicantPage.getByRole('heading', { name: 'Your Task Queue' }),
      ).toBeVisible();

      // 4. Admin creates task using Entity Name normalization ("  acme   global ltd  " -> ACME GLOBAL LTD)
      await adminPage.goto('/generate-task');
      await expect(adminPage.getByText(/Company Name/i)).toHaveCount(0);
      await adminPage.getByLabel(/Task Title/i).fill('E2E Fullstack Filing');
      await adminPage.getByLabel(/Entity Name/i).fill('  acme   global ltd  ');
      await expect(
        adminPage.getByText('Normalized Entity Name: ACME GLOBAL LTD'),
      ).toBeVisible();
      await adminPage
        .getByLabel(/Task Description/i)
        .fill('Complete quarterly compliance audit.');
      await adminPage.getByRole('button', { name: 'Generate Task' }).click();
      await expect(
        adminPage.getByText('Select an eligible employee.'),
      ).toBeVisible();
      await expect(adminPage.getByText('Invalid UUID')).toHaveCount(0);
      const assignSelect = adminPage.getByLabel(/Assign To/i);
      const memberOption = await assignSelect
        .locator('option', { hasText: 'Member One E2E' })
        .getAttribute('value');
      expect(memberOption).toBeTruthy();
      await assignSelect.selectOption(memberOption!);
      await adminPage.getByRole('button', { name: 'Generate Task' }).click();

      await expect(
        adminPage.getByText('#1 · ACME GLOBAL LTD · E2E Fullstack Filing'),
      ).toBeVisible();
      await adminPage
        .getByRole('link', { name: 'View Task', exact: true })
        .click();
      await expect(adminPage).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
      const taskUrl = new URL(adminPage.url()).pathname;
      await adminPage.getByRole('button', { name: 'Edit Task' }).click();
      await adminPage
        .getByRole('textbox', { name: 'Task Description', exact: true })
        .fill('Discard this edit');
      await adminPage.getByRole('button', { name: 'Cancel Edit' }).click();
      await expect(adminPage.getByText('Discard this edit')).toHaveCount(0);
      await adminPage.getByRole('button', { name: 'Edit Task' }).click();
      await adminPage
        .getByRole('textbox', { name: 'Task Description', exact: true })
        .fill('Reconcile the updated quarterly filing.');
      await adminPage.getByLabel('Edit Priority').selectOption('URGENT');
      await adminPage.getByRole('button', { name: 'Save Changes' }).click();
      await expect(
        adminPage.getByText('Reconcile the updated quarterly filing.', {
          exact: true,
        }),
      ).toBeVisible();
      await adminPage.reload();
      await expect(
        adminPage.getByText('Reconcile the updated quarterly filing.', {
          exact: true,
        }),
      ).toBeVisible();

      await checkTotals([1, 1, 0, 0, 0, 1]);
      await expect(
        adminPage.getByText('Urgent', { exact: true }).first(),
      ).toBeVisible();
      const logPage = await adminCtx.newPage();
      await logPage.goto('/task-log');
      const search = logPage.getByLabel('Search active tasks');
      const matchingTask = logPage.locator('a[href="' + taskUrl + '"]').first();
      for (const term of ['#1', 'E2E Fullstack Filing', 'ACME GLOBAL LTD']) {
        await search.fill('no-match-491');
        await expect(matchingTask).toHaveCount(0);
        await search.fill(term);
        await expect(matchingTask).toBeVisible();
      }
      await logPage.close();

      // 5. Member receives Notification -> navigates via /notifications -> opens task deliberately -> posts Private Query
      await applicantPage.goto('/notifications');
      await expect(
        applicantPage.getByText(/Task #1|ACME GLOBAL LTD/i).first(),
      ).toBeVisible();
      await captureWorkflow(applicantPage, 'notifications');
      await applicantPage
        .getByRole('button', { name: /Open/i })
        .first()
        .click();
      await expect(applicantPage).toHaveURL(new RegExp(`${taskUrl}$`));

      // Verify task stays ASSIGNED until deliberate Open Task click
      await applicantPage.goto('/my-tasks');
      await expect(
        applicantPage.getByText('ACME GLOBAL LTD').first(),
      ).toBeVisible();
      await applicantPage
        .getByRole('button', { name: 'Open Task' })
        .first()
        .click();
      await expect(applicantPage).toHaveURL(new RegExp(`${taskUrl}$`));

      await checkTotals([1, 0, 1, 0, 0, 1]);
      await captureWorkflow(applicantPage, 'task-detail');
      // Member asks Private Query
      await applicantPage
        .getByLabel(/Ask a Query/i)
        .fill('Confidential tax question between Member and Admin.');
      await applicantPage.getByRole('button', { name: /Send Query/i }).click();
      await expect(
        applicantPage.getByText(
          'Confidential tax question between Member and Admin.',
        ),
      ).toBeVisible();

      await captureWorkflow(applicantPage, 'shared-query');
      // An authorized HOD can read the shared conversation without joining it.
      await hodPage.goto('/login');
      await hodPage.getByLabel(/Email address/i).fill('hod.e2e@tasky.test');
      await hodPage.getByLabel(/Password/i).fill(hodPassword);
      await hodPage.getByRole('button', { name: 'Sign in' }).click();
      await expect(hodPage).toHaveURL(/\/dashboard$/);
      await hodPage.goto(taskUrl);
      await expect(
        hodPage
          .getByText('Confidential tax question between Member and Admin.')
          .first(),
      ).toBeVisible();
      await expect(
        hodPage.getByRole('button', { name: /Send Reply/i }),
      ).toHaveCount(0);

      await captureWorkflow(hodPage, 'query-viewer');

      await adminPage.reload();
      const question = adminPage.getByRole('button', { name: /Query #1/ });
      await question.click();
      const reply = adminPage.getByLabel('Write a Reply');
      await reply.fill('Please use the approved reconciliation figure.');
      await adminPage.getByRole('button', { name: 'Send Reply' }).click();
      await expect(
        adminPage.getByText('Please use the approved reconciliation figure.'),
      ).toBeVisible();
      await adminPage.getByRole('button', { name: 'Resolve Query' }).click();
      await expect(
        adminPage.getByRole('button', { name: 'Reopen Query' }),
      ).toBeVisible();
      await adminPage.getByRole('button', { name: 'Reopen Query' }).click();
      await expect(
        adminPage.getByRole('button', { name: 'Resolve Query' }),
      ).toBeVisible();
      await applicantPage.reload();
      await applicantPage.getByRole('button', { name: /Query #1/ }).click();
      await expect(
        applicantPage.getByText(
          'Please use the approved reconciliation figure.',
        ),
      ).toBeVisible();

      // Member submits completion -> Admin rejects -> Member opens & resubmits -> Admin accepts
      await applicantPage
        .getByLabel(/Completion Remarks/i)
        .fill('Initial submission draft.');
      await applicantPage
        .getByRole('button', { name: 'Submit for Verification' })
        .click();
      await expect(
        applicantPage.getByText(/Completion submitted cleanly/),
      ).toBeVisible();

      await checkTotals([1, 0, 0, 1, 0, 1]);
      await adminPage.reload();
      await adminPage
        .getByLabel(/Reject & Reopen with Mandatory Instructions/i)
        .fill('Attach reconciliation note in remarks.');
      await adminPage.getByRole('button', { name: 'Reject & Reopen' }).click();
      await expect(
        adminPage.getByText(/REOPENED|Reopened/i).first(),
      ).toBeVisible();

      await checkTotals([1, 0, 0, 0, 1, 1]);
      await applicantPage.reload();
      await applicantPage
        .getByRole('button', { name: 'Open Task' })
        .first()
        .click();
      await checkTotals([1, 0, 1, 0, 0, 1]);
      await applicantPage
        .getByLabel(/Completion Remarks/i)
        .fill('Final reconciled filing verified.');
      await applicantPage
        .getByRole('button', { name: 'Submit for Verification' })
        .click();

      await expect(
        applicantPage.getByText(/Completion submitted cleanly/),
      ).toBeVisible();
      await checkTotals([1, 0, 0, 1, 0, 1]);
      await adminPage.reload();
      await adminPage
        .getByRole('button', { name: 'Accept Completion' })
        .first()
        .click();
      await adminPage
        .locator('dialog[open]')
        .getByRole('button', { name: 'Accept Completion' })
        .click();
      await expect(adminPage.getByText(/Completed By/i)).toBeVisible();
      await expect(
        adminPage.getByRole('button', { name: 'Delete Task' }),
      ).toHaveCount(0);

      await checkTotals([0, 0, 0, 0, 0, 0]);
      await observer.close();
      // 6. Task Log: Active omits completed task, Completed History displays ACME GLOBAL LTD
      await adminPage.goto('/task-log');
      await expect(adminPage.getByText('ACME GLOBAL LTD')).toHaveCount(0);
      await adminPage.getByRole('tab', { name: 'Completed History' }).click();
      await expect(
        adminPage.getByText('ACME GLOBAL LTD').first(),
      ).toBeVisible();

      await captureWorkflow(adminPage, 'task-log');
      await Promise.all([
        verifyRoleViewport(applicantPage, 'member'),
        verifyRoleViewport(adminPage, 'admin'),
        verifyRoleViewport(hodPage, 'hod'),
      ]);

      // CR-002: Member manages a task assigned upward, and its assignee transfers another task.
      const submitManagedTask = async (title: string, capture: boolean) => {
        await applicantPage.goto('/generate-task');
        await applicantPage.getByLabel(/Task Title/i).fill(title);
        await applicantPage.getByLabel(/Entity Name/i).fill('MEMBER WORK');
        await applicantPage
          .getByLabel(/Task Description/i)
          .fill('Verify management successor.');
        if (capture) await captureWorkflow(applicantPage, 'generate-task');
        const managedTarget = applicantPage.getByLabel(/Assign To/i);
        const managedOption = await managedTarget
          .locator('option', { hasText: 'HOD Reviewer' })
          .getAttribute('value');
        await managedTarget.selectOption(managedOption!);
        await applicantPage
          .getByRole('button', { name: 'Generate Task' })
          .click();
        await expect(
          applicantPage.getByText('Task created successfully'),
        ).toBeVisible();
        await applicantPage
          .getByRole('link', { name: 'View Task', exact: true })
          .click();
        await expect(applicantPage).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
        const managedUrl = new URL(applicantPage.url()).pathname;

        await hodPage.goto(managedUrl);
        await hodPage.getByRole('button', { name: 'Open Task' }).click();
        await hodPage
          .getByLabel(/Completion Remarks/i)
          .fill('Inherited review browser check.');
        await hodPage
          .getByRole('button', { name: 'Submit for Verification' })
          .click();
        await expect(
          hodPage.getByText(/Completion submitted cleanly/),
        ).toBeVisible();

        return managedUrl;
      };
      const reviewedUrl = await submitManagedTask('Member verification', true);
      await applicantPage.goto('/task-log');
      await applicantPage
        .getByRole('button', { name: 'Filters', exact: true })
        .click();
      await applicantPage
        .getByLabel('Ownership Scope')
        .selectOption('MANAGED_BY_ME');
      await applicantPage
        .getByRole('button', { name: 'Done', exact: true })
        .click();
      await expect(
        applicantPage.getByText('Member verification').first(),
      ).toBeVisible();
      await applicantPage.goto(reviewedUrl);
      await applicantPage
        .getByLabel(/Reject & Reopen with Mandatory Instructions/i)
        .fill('Please include the final filing.');
      await applicantPage
        .getByRole('button', { name: 'Reject & Reopen' })
        .click();
      await expect(
        applicantPage.getByText(/Completion rejected and task reopened/),
      ).toBeVisible();
      await hodPage.reload();
      await hodPage.getByRole('button', { name: 'Open Task' }).click();
      await hodPage
        .getByLabel(/Completion Remarks/i)
        .fill('Final filing included.');
      await hodPage
        .getByRole('button', { name: 'Submit for Verification' })
        .click();
      await expect(
        hodPage.getByText(/Completion submitted cleanly/),
      ).toBeVisible();
      await applicantPage.reload();
      await applicantPage
        .getByRole('button', { name: 'Accept Completion' })
        .click();
      await applicantPage
        .getByRole('dialog')
        .getByRole('button', { name: 'Accept Completion' })
        .click();
      await expect(
        applicantPage.getByText(/Completed & Immutable/i),
      ).toBeVisible();
      const managedUrl = await submitManagedTask(
        'Successor verification',
        false,
      );

      await adminPage.goto('/generate-task');
      await adminPage.getByLabel(/Task Title/i).fill('Transfer browser task');
      await adminPage.getByLabel(/Entity Name/i).fill('TRANSFER WORK');
      await adminPage
        .getByLabel(/Task Description/i)
        .fill('Verify task transfer.');
      const transferTarget = adminPage.getByLabel(/Assign To/i);
      const transferOption = await transferTarget
        .locator('option', { hasText: 'Member One E2E' })
        .getAttribute('value');
      await transferTarget.selectOption(transferOption!);
      await adminPage.getByRole('button', { name: 'Generate Task' }).click();
      await adminPage
        .getByRole('link', { name: 'View Task', exact: true })
        .click();
      await expect(adminPage).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
      const transferUrl = new URL(adminPage.url()).pathname;
      const receiverCtx = await browser.newContext({ baseURL: webOrigin });
      const receiverPage = await receiverCtx.newPage();
      await receiverPage.goto('/login');
      await receiverPage
        .getByLabel(/Email address/i)
        .fill('member2.e2e@tasky.test');
      await receiverPage.getByLabel(/Password/i).fill(member2Password);
      await receiverPage.getByRole('button', { name: 'Sign in' }).click();
      await expect(receiverPage).toHaveURL(/\/dashboard$/);
      await receiverPage.goto('/my-tasks');
      await expect(
        receiverPage.getByRole('heading', { name: 'My Tasks' }),
      ).toBeVisible();
      await expect(receiverPage.getByText('TRANSFER WORK')).toHaveCount(0);
      await receiverPage.waitForResponse(
        (response) =>
          response.url().includes('/api/v1/synchronization') &&
          response.status() === 200,
        { timeout: 15000 },
      );
      const ranking = await adminCtx.newPage();
      await ranking.goto('/dashboard');
      await ranking.getByRole('tab', { name: 'Workload', exact: true }).click();
      const counts = ranking
        .locator('li button:first-child > div:last-child')
        .filter({ hasText: /^\d+$/ });
      const employeeCount = (name: string) =>
        ranking
          .locator('li button:first-child')
          .filter({ hasText: name })
          .locator('div:last-child')
          .filter({ hasText: /^\d+$/ })
          .first();
      const sender = employeeCount('Member One E2E');
      const receiver = employeeCount('Second Member');
      await expect(sender).toBeVisible();
      await expect(receiver).toBeVisible();
      const beforeSender = Number(await sender.innerText());
      const beforeReceiver = Number(await receiver.innerText());
      const values = (await counts.allTextContents()).map(Number);
      expect(values.length).toBeGreaterThanOrEqual(2);
      expect(values).toEqual([...values].sort((a, b) => b - a));
      await ranking.waitForResponse(
        (r) => r.url().includes('/api/v1/synchronization') && r.ok(),
      );
      await applicantPage.goto(transferUrl);
      const transferAxe = await new AxeBuilder({ page: applicantPage })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(transferAxe.violations).toEqual([]);
      await applicantPage
        .getByRole('button', { name: 'Transfer Task', exact: true })
        .click();
      await applicantPage
        .getByLabel('Transfer to')
        .selectOption({ label: 'Second Member (Member)' });
      await applicantPage
        .getByRole('button', { name: 'Continue', exact: true })
        .click();
      await expect(applicantPage.getByRole('dialog')).toContainText(
        'Second Member',
      );
      await applicantPage
        .getByRole('dialog')
        .getByRole('button', { name: 'Cancel' })
        .click();
      await expect(applicantPage.getByRole('dialog')).toHaveCount(0);
      await applicantPage
        .getByRole('button', { name: 'Continue', exact: true })
        .click();
      await captureWorkflow(applicantPage, 'transfer');
      await applicantPage
        .getByRole('dialog')
        .getByRole('button', { name: 'Transfer Task' })
        .click();
      await expect(
        applicantPage.getByText(/transferred successfully/i),
      ).toBeVisible();
      await expect(receiverPage.getByText('TRANSFER WORK').first()).toBeVisible(
        { timeout: 30000 },
      );
      await ranking.bringToFront();
      await expect(sender).toHaveText(String(beforeSender - 1), {
        timeout: 30000,
      });
      await expect(receiver).toHaveText(String(beforeReceiver + 1), {
        timeout: 30000,
      });
      await ranking.close();
      await receiverPage.goto(transferUrl);
      const transferHistory = receiverPage.getByRole('region', {
        name: 'Assignment and Transfer History',
      });
      await expect(
        transferHistory.getByText(/Transferred by Member One E2E/),
      ).toBeVisible();
      await captureWorkflow(receiverPage, 'transfer-history');
      // CR-003: exercise every transfer path with real isolated employee sessions.
      await seedActiveEmployee({
        fullName: 'Peer Supervisor',
        email: 'peer.e2e@tasky.test',
        role: 'HOD',
        password: hodPassword,
      });
      const newSession = async (email: string, password: string) => {
        const page = await browser.newPage({ baseURL: webOrigin });
        await page.goto('/login');
        await page.getByLabel(/Email address/i).fill(email);
        await page.getByLabel(/Password/i).fill(password);
        await page.getByRole('button', { name: 'Sign in' }).click();
        await expect(page).toHaveURL(/\/dashboard$/);
        return page;
      };
      const peer = await newSession('peer.e2e@tasky.test', hodPassword);
      const head = await newSession('head.e2e@tasky.test', headPassword);
      const action = (page: Page) =>
        page.getByRole('button', { name: 'Transfer Task', exact: true });
      const createChain = async (page: Page, recipient: string) => {
        await page.goto('/generate-task');
        await page.getByLabel(/Task Title/i).fill('CR003 chain');
        await page.getByLabel(/Entity Name/i).fill('CHAIN');
        await page.getByLabel(/Task Description/i).fill('Check delegation');
        const select = page.getByLabel(/Assign To/i);
        await select.selectOption(
          (await select
            .locator('option', { hasText: recipient })
            .getAttribute('value'))!,
        );
        await page.getByRole('button', { name: 'Generate Task' }).click();
        await page
          .getByRole('link', { name: 'View Task', exact: true })
          .click();
        await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
        await expect(page.getByText('CR003 chain').first()).toBeVisible();
        await expect(action(page)).toHaveCount(0);
        return new URL(page.url()).pathname;
      };
      const handoff = async (
        page: Page,
        path: string,
        target: string,
        excluded: string[],
      ) => {
        await page.goto(path);
        await action(page).click();
        const select = page.getByLabel('Transfer to', { exact: true });
        await expect(select.locator('option', { hasText: target })).toHaveCount(
          1,
        );
        for (const name of ['E2E System Admin', ...excluded]) {
          await expect(select.locator('option', { hasText: name })).toHaveCount(
            0,
          );
        }
        await page
          .getByLabel('Search employees', { exact: true })
          .fill(target.split(' (')[0]!);
        await expect(select.locator('option')).toHaveCount(2);
        await select.selectOption({ label: target });
        await page
          .getByRole('button', { name: 'Continue', exact: true })
          .click();
        await page
          .getByRole('dialog')
          .getByRole('button', { name: 'Transfer Task' })
          .click();
        await expect(page).toHaveURL(/\/my-tasks/);
      };
      const chain = await createChain(adminPage, 'HOD Reviewer');
      await hodPage.goto(chain);
      await hodPage.getByRole('button', { name: 'Open Task' }).click();
      await expect(hodPage.getByLabel(/Completion Remarks/i)).toBeVisible();
      await handoff(hodPage, chain, 'E2E System Head (HOD (Head))', [
        'HOD Reviewer',
      ]);
      await hodPage.goto(chain);
      await expect(
        hodPage.getByText(/Transferred by HOD Reviewer/).first(),
      ).toBeVisible();
      await expect(action(hodPage)).toHaveCount(0);
      await head.goto(chain);
      await head.getByRole('button', { name: 'Open Task' }).click();
      await head.getByLabel(/Completion Remarks/i).fill('First review');
      await head
        .getByRole('button', { name: 'Submit for Verification' })
        .click();
      await expect(
        head.getByText(/Completion submitted cleanly/),
      ).toBeVisible();
      await expect(action(head)).toHaveCount(0);
      await adminPage.goto(chain);
      await adminPage
        .getByLabel(/Reject & Reopen with Mandatory Instructions/i)
        .fill('Update the ledger before resubmitting.');
      await adminPage.getByRole('button', { name: 'Reject & Reopen' }).click();
      await expect(
        adminPage.getByText(/Completion rejected and task reopened/),
      ).toBeVisible();
      await head.reload();
      await expect(head.getByLabel('Reopened Task Instructions')).toBeVisible();
      await handoff(head, chain, 'Peer Supervisor (HOD)', ['E2E System Head']);
      await handoff(peer, chain, 'HOD Reviewer (HOD)', ['Peer Supervisor']);
      await handoff(hodPage, chain, 'Member One E2E (Member)', [
        'HOD Reviewer',
      ]);
      await handoff(applicantPage, chain, 'Second Member (Member)', [
        'HOD Reviewer',
        'Peer Supervisor',
        'E2E System Head',
        'Member One E2E',
      ]);
      await receiverPage.goto(chain);
      await receiverPage.getByRole('button', { name: 'Open Task' }).click();
      await receiverPage
        .getByLabel(/Completion Remarks/i)
        .fill('Chain verified');
      await receiverPage
        .getByRole('button', { name: 'Submit for Verification' })
        .click();
      await expect(
        receiverPage.getByText(/Completion submitted cleanly/),
      ).toBeVisible();
      await expect(action(receiverPage)).toHaveCount(0);
      await adminPage.goto(chain);
      await adminPage
        .getByRole('button', { name: 'Accept Completion', exact: true })
        .first()
        .click();
      await adminPage
        .locator('dialog[open]')
        .getByRole('button', { name: 'Accept Completion' })
        .click();
      await expect(adminPage.getByText(/Completed By/i)).toBeVisible();
      await receiverPage.reload();
      await expect(receiverPage.getByText(/Completed By/i)).toBeVisible();
      await expect(action(receiverPage)).toHaveCount(0);
      const secondChain = await createChain(hodPage, 'E2E System Head');
      await handoff(head, secondChain, 'Second Member (Member)', [
        'HOD Reviewer',
        'E2E System Head',
      ]);
      await peer.close();
      await head.close();
      const recoveryCtx = await browser.newContext({ baseURL: webOrigin });
      try {
        const recoveryPage = await recoveryCtx.newPage();
        await recoveryPage.goto('/forgot-password');
        const mailStart = deliveredEmails.length;
        await recoveryPage
          .getByLabel('Email address')
          .fill('member2.e2e@tasky.test');
        await recoveryPage
          .getByRole('button', { name: 'Send verification code' })
          .click();
        await expect
          .poll(() =>
            deliveredEmails
              .slice(mailStart)
              .some(
                (m) =>
                  m.to === 'member2.e2e@tasky.test' && /\b\d{6}\b/.test(m.text),
              ),
          )
          .toBe(true);
        const code = deliveredEmails
          .slice(mailStart)
          .find((m) => m.to === 'member2.e2e@tasky.test')!
          .text.match(/\b\d{6}\b/)![0];
        await recoveryPage.getByLabel('Six-digit verification code').fill(code);
        await recoveryPage.getByRole('button', { name: 'Verify code' }).click();
        const replacement = randomBytes(8).toString('hex').slice(0, 8);
        await recoveryPage.getByLabel('New password').fill(replacement);
        await recoveryPage
          .getByRole('button', { name: 'Reset password' })
          .click();
        await expect(
          recoveryPage.getByText('Your password has been reset.'),
        ).toBeVisible();
        await receiverPage.reload();
        await expect(receiverPage).toHaveURL(/\/login/);
        await recoveryPage
          .getByRole('link', { name: 'Return to sign in' })
          .click();
        await recoveryPage
          .getByLabel('Email address')
          .fill('member2.e2e@tasky.test');
        await recoveryPage.locator('input[name=password]').fill(replacement);
        await recoveryPage.getByRole('button', { name: 'Sign in' }).click();
        await expect(recoveryPage).toHaveURL(/\/dashboard$/);
        if (process.env.TASKFLOW_DEMO !== '1') {
          await recoveryPage.goto('/profile');
          await recoveryPage
            .getByRole('tab', { name: 'Account Security' })
            .click();
          await expect(
            recoveryPage.getByLabel(/^Current password/i),
          ).toHaveCount(0);
          await expect(recoveryPage.getByLabel(/^New password/i)).toHaveCount(
            0,
          );
          const start = deliveredEmails.length;
          await recoveryPage.getByRole('button', { name: 'Send OTP' }).click();
          const changeCode = () =>
            deliveredEmails
              .slice(start)
              .find(
                (m) =>
                  m.to === 'member2.e2e@tasky.test' &&
                  /Password Change Code/i.test(m.subject),
              )
              ?.text.match(/\b\d{6}\b/)?.[0];
          await expect
            .poll(() => Boolean(changeCode()), { timeout: 10000 })
            .toBe(true);
          await recoveryPage
            .getByLabel('Verification code', { exact: true })
            .fill(changeCode()!);
          await recoveryPage
            .getByRole('button', { name: 'Verify OTP' })
            .click();
          const next = randomBytes(16).toString('hex');
          await recoveryPage.getByLabel(/^New password/i).fill(next);
          await recoveryPage.getByLabel(/^Confirm new password/i).fill(next);
          await recoveryPage
            .getByRole('button', { name: 'Update Password' })
            .click();
          await expect(recoveryPage).toHaveURL(/\/login$/);
          expect(
            (await recoveryCtx.request.get('/api/v1/auth/session')).status(),
          ).toBe(401);
          await recoveryPage
            .getByLabel('Email address')
            .fill('member2.e2e@tasky.test');
          await recoveryPage.locator('input[name=password]').fill(next);
          await recoveryPage
            .getByRole('button', { name: 'Sign in', exact: true })
            .click();
          await expect(recoveryPage).toHaveURL(/\/dashboard$/);
        }
      } finally {
        await recoveryCtx.close();
      }
      await receiverCtx.close();

      // 7. Employee Management: Role change + Permanent deletion preserving [Deleted] completed task evidence
      await adminPage.goto('/employee-management');
      const memberRow = adminPage.locator('tr', { hasText: 'Member One E2E' });
      await memberRow.getByRole('button', { name: 'View' }).click();
      const departing = await dbClient.prisma.account.findUniqueOrThrow({
        where: { normalizedEmail: 'member1.e2e@tasky.test' },
      });
      const chatHeaders = {
        'x-csrf-token': (
          await (await adminCtx.request.get('/api/v1/auth/csrf')).json()
        ).data.csrfToken,
      };
      const chatUrl = '/api/v1/chat/messages?peer=' + departing.id;
      expect(
        (
          await adminCtx.request.post('/api/v1/chat/messages', {
            headers: chatHeaders,
            data: {
              peer: departing.id,
              text: 'Temporary conversation',
              retry: randomUUID(),
            },
          })
        ).status(),
      ).toBe(200);
      const adminDetails = adminPage.getByRole('region', {
        name: 'Employee details',
        exact: true,
      });
      await expect(adminDetails).toBeFocused();
      await expect(
        adminDetails.getByRole('heading', { name: 'Member One E2E' }),
      ).toBeInViewport();
      await adminPage
        .getByRole('button', { name: 'Preview role change to HOD' })
        .click();
      await adminPage
        .getByRole('button', { name: 'Modify Role to HOD' })
        .click();
      await adminPage
        .getByRole('button', { name: 'Confirm Role Change' })
        .click();
      await expect(adminPage.getByText(/Updated role to HOD/i)).toBeVisible();

      const preserved = (await (await adminCtx.request.get(chatUrl)).json())
        .data;
      expect(preserved.employee.role).toBe('HOD');
      expect(preserved.messages[0].text).toBe('Temporary conversation');
      const generation = await adminCtx.newPage();
      const departure = await createChain(generation, 'Member One E2E');
      await generation.close();
      // Now delete Member One E2E without transfer -> historical task stays preserved with [Deleted]
      await adminPage.getByRole('button', { name: 'Preview deletion' }).click();
      await adminPage
        .getByRole('radio', { name: /Delete without transfer/i })
        .check();
      const successor = adminPage.getByLabel('Management successor');
      const successorValue = await successor
        .locator('option', { hasText: 'E2E System Admin' })
        .getAttribute('value');
      await successor.selectOption(successorValue!);
      await expect(
        adminPage.getByRole('button', { name: 'Delete Employee Permanently' }),
      ).toBeEnabled();
      await adminPage.waitForFunction(
        () =>
          document
            .getAnimations()
            .filter(
              (animation) =>
                animation.playState === 'running' &&
                animation.effect instanceof KeyframeEffect &&
                animation.effect.target instanceof HTMLButtonElement,
            ).length === 0,
      );

      await captureWorkflow(adminPage, 'successor');
      const deletionAxe = await new AxeBuilder({ page: adminPage })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(deletionAxe.violations).toEqual([]);

      await adminPage
        .getByRole('button', { name: 'Delete Employee Permanently' })
        .click();
      await adminPage
        .locator('dialog[open]')
        .getByRole('button', { name: 'Delete Employee' })
        .click();
      await expect(adminPage.getByText(/Employee deleted/i)).toBeVisible();

      expect((await adminCtx.request.get(chatUrl)).status()).toBe(404);
      expect(
        (await applicantCtx.request.get('/api/v1/chat/unread')).status(),
      ).toBe(401);
      const { ChatStore } = await import('../../packages/database/dist');
      const chatProbe = new ChatStore();
      try {
        expect(await chatProbe.participants()).not.toContain(departing.id);
      } finally {
        await chatProbe.onModuleDestroy();
      }
      await adminPage.goto(departure);
      await expect(
        adminPage.getByLabel('Unassigned Recovery Notice'),
      ).toBeVisible();
      await expect(action(adminPage)).toHaveCount(0);
      await adminPage.goto(managedUrl);
      await expect(
        adminPage.getByText(/Current Assigner/).first(),
      ).toBeVisible();
      await expect(
        adminPage.getByText(/E2E System Admin/).first(),
      ).toBeVisible();

      await adminPage
        .getByRole('button', { name: 'Accept Completion', exact: true })
        .click();
      await adminPage
        .getByRole('dialog')
        .getByRole('button', { name: 'Accept Completion' })
        .click();
      await expect(adminPage.getByText(/Completed & Immutable/i)).toBeVisible();

      await adminPage.goto('/task-log');
      await adminPage.getByRole('tab', { name: 'Completed History' }).click();
      await expect(
        adminPage.getByText(/Member One E2E.*\[Deleted\]/i).first(),
      ).toBeVisible();

      // 8. Admin Dashboard accessibility (WCAG 2.1 AA) and mobile viewport responsiveness (375px)
      await adminPage.goto('/dashboard');
      await expect(
        adminPage.getByRole('heading', { name: 'Organization Overview' }),
      ).toBeVisible();
      const desktopAxe = await new AxeBuilder({ page: adminPage })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(desktopAxe.violations).toEqual([]);

      await adminPage.setViewportSize({ width: 375, height: 812 });
      const overflowPx = await adminPage.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflowPx).toBeLessThanOrEqual(2);

      expect(pageErrors).toEqual([]);

      const headCtx = await browser.newContext({ baseURL: webOrigin });
      try {
        const headPage = await headCtx.newPage();
        await headPage.goto('/login');
        await headPage.getByLabel(/Email address/i).fill('head.e2e@tasky.test');
        await headPage.getByLabel(/Password/i).fill(headPassword);
        await headPage.getByRole('button', { name: 'Sign in' }).click();
        await expect(
          headPage.getByRole('heading', { name: 'HOD (Head) Dashboard' }),
        ).toBeVisible();
        for (const name of [
          'Recently Assigned to Me',
          'Recently Assigned by Me',
        ]) {
          await expect(headPage.getByRole('heading', { name })).toBeVisible();
        }
        await verifyRoleViewport(headPage, 'head');
        await headPage.goto('/employee-management');
        await headPage.setViewportSize({ width: 390, height: 844 });
        const secondMember = headPage
          .getByRole('row')
          .filter({ hasText: 'Second Member' });
        await expect(secondMember).toBeVisible();
        await headPage.route(
          '**/api/v1/employees/*',
          (route) => route.abort(),
          { times: 1 },
        );
        await secondMember.getByRole('button', { name: 'View' }).click();
        const failedDetails = headPage.getByRole('region', {
          name: 'Employee details error',
        });
        await expect(failedDetails).toBeFocused();
        await failedDetails.getByRole('button', { name: 'Try again' }).click();
        const headDetails = headPage.getByRole('region', {
          name: 'Employee details',
          exact: true,
        });
        await expect(headDetails).toBeFocused();
        await expect(
          headDetails.getByRole('heading', { name: 'Second Member' }),
        ).toBeInViewport();
        await secondMember.getByRole('button', { name: 'View' }).click();
        await expect(headDetails).toBeFocused();
        await expect(
          headDetails.getByRole('heading', { name: 'Second Member' }),
        ).toBeInViewport();
      } finally {
        await headCtx.close();
      }

      await applicantCtx.close();
      await adminCtx.close();
      await hodCtx.close();
    } finally {
      if (nextChild) {
        nextChild.kill('SIGTERM');
      }
      if (workerApp) {
        await workerApp.close().catch(() => undefined);
      }
      if (apiApp) {
        await apiApp.close().catch(() => undefined);
      }
      if (dbClient) {
        await dbClient.disconnect().catch(() => undefined);
      }
      await chatContainer?.stop().catch(() => undefined);
      await container.stop().catch(() => undefined);

      for (const [key, value] of Object.entries(savedEnv)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  test('verifies compiled API and worker OAuth redirects and Resend selection', async () => {
    const configured = parseRootDotEnv();
    // CI checks provider wiring without following redirects or sending mail.
    const dotEnv =
      configured.GOOGLE_CLIENT_ID && configured.EMAIL_PROVIDER === 'resend'
        ? configured
        : {
            APP_ORIGIN: 'http://127.0.0.1:3193',
            GOOGLE_CLIENT_ID: 'isolated.apps.googleusercontent.com',
            GOOGLE_CLIENT_SECRET: randomBytes(24).toString('hex'),
            GOOGLE_REDIRECT_URI:
              'http://127.0.0.1:3193/api/v1/auth/google/callback',
            GOOGLE_REAUTH_REDIRECT_URI:
              'http://127.0.0.1:3193/api/v1/auth/google/reauthenticate',
            EMAIL_PROVIDER: 'resend',
            RESEND_API_KEY: randomBytes(24).toString('hex'),
            RESEND_FROM_EMAIL: 'test@example.invalid',
            OUTBOX_ENCRYPTION_KEY: randomBytes(32).toString('hex'),
            SESSION_SECRET: randomBytes(32).toString('hex'),
          };

    const pgPassword = randomBytes(24).toString('hex');
    const container = await new GenericContainer('postgres:18')
      .withEnvironment({
        POSTGRES_DB: 'tasky_e2e_fullstack',
        POSTGRES_USER: 'postgres',
        POSTGRES_PASSWORD: pgPassword,
      })
      .withExposedPorts(5432)
      .withWaitStrategy(
        Wait.forLogMessage('database system is ready to accept connections', 2),
      )
      .start();

    const databaseUrl = `postgresql://postgres:${pgPassword}@${container.getHost()}:${container.getMappedPort(5432)}/tasky_e2e_fullstack`;
    const saved = { ...process.env };
    Object.assign(process.env, dotEnv, { DATABASE_URL: databaseUrl });
    delete process.env.CHAT_DATABASE_URL;
    process.env.NODE_ENV = 'development';
    process.env.COOKIE_SECURE = 'false';

    let apiApp: INestApplication | undefined;
    let workerApp: Awaited<
      ReturnType<typeof NestFactory.createApplicationContext>
    > | null = null;

    try {
      await execFileAsync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
        cwd: resolve(process.cwd(), 'packages/database'),
        env: { ...process.env, DATABASE_URL: databaseUrl },
      });
      const [
        { AppModule },
        { configureApiApp },
        { WorkerModule },
        { EMAIL_PROVIDER },
      ] = await Promise.all([
        import('../../apps/api/dist/app.module.js'),
        import('../../apps/api/dist/app.setup.js'),
        import('../../apps/worker/dist/worker.module.js'),
        import('../../apps/worker/dist/providers/email/email-provider.interface.js'),
      ]);

      apiApp = await NestFactory.create(AppModule, { logger: false });
      configureApiApp(apiApp);
      await apiApp.listen(0, '127.0.0.1');
      const apiUrl = await apiApp.getUrl();

      // 1. Live Google OAuth start redirect URL validation
      const startRes = await fetch(
        `${apiUrl}/api/v1/auth/google?intent=LOGIN`,
        { redirect: 'manual' },
      );
      expect(startRes.status).toBe(302);
      const location = startRes.headers.get('location');
      expect(location).toBeTruthy();
      const authUrl = new URL(location!);
      expect(authUrl.origin).toBe('https://accounts.google.com');
      expect(authUrl.searchParams.get('client_id')).toBe(
        dotEnv.GOOGLE_CLIENT_ID,
      );
      expect(authUrl.searchParams.get('code_challenge_method')).toBe('S256');
      expect(authUrl.searchParams.get('redirect_uri')).toBe(
        dotEnv.GOOGLE_REDIRECT_URI,
      );

      // 2. OAuth user cancellation redirect cleans state and redirects safely to /login
      const cancelRes = await fetch(
        `${apiUrl}/api/v1/auth/google/callback?error=access_denied`,
        { redirect: 'manual' },
      );
      expect(cancelRes.status).toBe(302);
      expect(cancelRes.headers.get('location')).toBe(
        `${dotEnv.APP_ORIGIN}/login?error=oauth_cancelled`,
      );

      // 3. Real WorkerModule selects ResendEmailProvider cleanly when EMAIL_PROVIDER=resend
      workerApp = await NestFactory.createApplicationContext(WorkerModule, {
        logger: false,
      });
      const provider = workerApp.get<EmailProvider>(EMAIL_PROVIDER);
      expect(provider.isProductionProvider).toBe(true);
    } finally {
      if (workerApp) {
        await workerApp.close().catch(() => undefined);
      }
      if (apiApp) {
        await apiApp.close().catch(() => undefined);
      }
      process.env = saved;
      await container.stop();
    }
  });
});
