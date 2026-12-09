import 'reflect-metadata';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import AxeBuilder from '@axe-core/playwright';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { expect, test } from '@playwright/test';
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
    test.setTimeout(180_000);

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
      const [{ AppModule }, { configureApiApp }] = await Promise.all([
        import('../../apps/api/dist/app.module.js'),
        import('../../apps/api/dist/app.setup.js'),
      ]);
      apiApp = await NestFactory.create(AppModule, { logger: false });
      configureApiApp(apiApp);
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

      const applicantCtx = await browser.newContext({ baseURL: webOrigin });
      const adminCtx = await browser.newContext({ baseURL: webOrigin });
      const hodCtx = await browser.newContext({ baseURL: webOrigin });

      const pageErrors: string[] = [];
      for (const ctx of [applicantCtx, adminCtx, hodCtx]) {
        ctx.on('page', (p) => {
          p.on('pageerror', (err) => pageErrors.push(err.message));
        });
      }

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
      const assignSelect = adminPage.getByLabel(/Assign To/i);
      const memberOption = await assignSelect
        .locator('option', { hasText: 'Member One E2E' })
        .getAttribute('value');
      expect(memberOption).toBeTruthy();
      await assignSelect.selectOption(memberOption!);
      await adminPage.getByRole('button', { name: 'Generate Task' }).click();

      await expect(adminPage.getByText(/TASK-000001 created/i)).toBeVisible();
      await adminPage.getByRole('link', { name: 'Open Task Detail' }).click();
      await expect(adminPage).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
      const taskUrl = new URL(adminPage.url()).pathname;

      // 5. Member receives Notification -> navigates via /notifications -> opens task deliberately -> posts Private Query
      await applicantPage.goto('/notifications');
      await expect(
        applicantPage.getByText(/TASK-000001|ACME GLOBAL LTD/i).first(),
      ).toBeVisible();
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

      // Member asks Private Query
      await applicantPage
        .getByLabel(/Ask a Private Query/i)
        .fill('Confidential tax question between Member and Admin.');
      await applicantPage
        .getByRole('button', { name: /Send Private Query/i })
        .click();
      await expect(
        applicantPage.getByText(
          'Confidential tax question between Member and Admin.',
        ),
      ).toBeVisible();

      // Uninvolved HOD visits task detail -> CANNOT see the private query text
      await hodPage.goto('/login');
      await hodPage.getByLabel(/Email address/i).fill('hod.e2e@tasky.test');
      await hodPage.getByLabel(/Password/i).fill(hodPassword);
      await hodPage.getByRole('button', { name: 'Sign in' }).click();
      await expect(hodPage).toHaveURL(/\/dashboard$/);
      await hodPage.goto(taskUrl);
      await expect(
        hodPage
          .getByRole('region', { name: 'Private Queries' })
          .getByText(
            /No private queries recorded for your accessible assignment relationships/,
          ),
      ).toBeVisible();
      await expect(
        hodPage.getByText(
          'Confidential tax question between Member and Admin.',
        ),
      ).toHaveCount(0);

      // Member submits completion -> Admin rejects -> Member opens & resubmits -> Admin accepts
      await applicantPage
        .getByLabel(/Completion Remarks/i)
        .fill('Initial submission draft.');
      await applicantPage
        .getByRole('button', { name: 'Submit for Verification' })
        .click();
      await expect(
        applicantPage.getByText('Initial submission draft.'),
      ).toBeVisible();

      await adminPage.reload();
      await adminPage
        .getByLabel(/Reject & Reopen with Mandatory Instructions/i)
        .fill('Attach reconciliation note in remarks.');
      await adminPage.getByRole('button', { name: 'Reject & Reopen' }).click();
      await expect(
        adminPage.getByText(/REOPENED|Reopened/i).first(),
      ).toBeVisible();

      await applicantPage.reload();
      await applicantPage
        .getByRole('button', { name: 'Open Task' })
        .first()
        .click();
      await applicantPage
        .getByLabel(/Completion Remarks/i)
        .fill('Final reconciled filing verified.');
      await applicantPage
        .getByRole('button', { name: 'Submit for Verification' })
        .click();

      await expect(
        applicantPage.getByText('Final reconciled filing verified.').first(),
      ).toBeVisible();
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

      // 6. Task Log: Active omits completed task, Completed History displays ACME GLOBAL LTD
      await adminPage.goto('/task-log');
      await expect(adminPage.getByText('ACME GLOBAL LTD')).toHaveCount(0);
      await adminPage.getByRole('tab', { name: 'Completed History' }).click();
      await expect(
        adminPage.getByText('ACME GLOBAL LTD').first(),
      ).toBeVisible();

      // 7. Employee Management: Role change + Permanent deletion preserving [Deleted] completed task evidence
      await adminPage.goto('/employee-management');
      const memberRow = adminPage.locator('tr', { hasText: 'Member One E2E' });
      await memberRow.getByRole('button', { name: 'View' }).click();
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

      // Now delete Member One E2E without transfer -> historical task stays preserved with [Deleted]
      await adminPage.getByRole('button', { name: 'Preview deletion' }).click();
      await adminPage
        .getByRole('button', { name: 'Delete Employee Permanently' })
        .click();
      await adminPage
        .locator('dialog[open]')
        .getByRole('button', { name: 'Delete Employee' })
        .click();
      await expect(adminPage.getByText(/Employee deleted/i)).toBeVisible();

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
        await headPage.goto('/employee-management');
        await expect(
          headPage.getByRole('row').filter({ hasText: 'Second Member' }),
        ).toBeVisible();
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
      await container.stop().catch(() => undefined);

      for (const [key, value] of Object.entries(savedEnv)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  test('verifies compiled API & Worker runtime compatibility with configured .env Google OAuth and Resend settings', async () => {
    const dotEnv = parseRootDotEnv();
    test.skip(
      !dotEnv.GOOGLE_CLIENT_ID || dotEnv.EMAIL_PROVIDER !== 'resend',
      'Root .env external Google/Resend credentials not configured',
    );

    const saved = { ...process.env };
    Object.assign(process.env, dotEnv);
    process.env.NODE_ENV = 'development';
    process.env.COOKIE_SECURE = 'false';

    let apiApp: INestApplication | undefined;
    let workerApp: Awaited<
      ReturnType<typeof NestFactory.createApplicationContext>
    > | null = null;

    try {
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
    }
  });
});
