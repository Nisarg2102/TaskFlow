import { temporaryChat } from './chat-storage';
import 'reflect-metadata';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { expect, test } from '@playwright/test';
import { GenericContainer, Wait } from 'testcontainers';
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

async function findFreePort(preferred = 0): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(preferred, '127.0.0.1', () => {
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

for (const scenario of [
  ...(process.env.TASKFLOW_CAPACITY === '1' ? ['capacity'] : []),
  'chat',
  'auth',
  'reminders',
  'banner',
  'deadlines',
])
  test(
    scenario === 'capacity'
      ? 'Local 100-user capacity'
      : scenario === 'deadlines'
        ? 'CR-006 deadlines'
        : scenario === 'banner'
          ? 'Generate Task compact creation acknowledgement'
          : scenario === 'reminders'
            ? 'CR-005 isolated personal reminders'
            : scenario === 'chat'
              ? 'CR-004 isolated employee chat'
              : process.env.TASKFLOW_DEMO === '1'
                ? 'AUTH-004 demo local sign-in and Google restrictions across four roles'
                : 'AUTH-004 four roles with simulated Google, real Next, API and PostgreSQL',
    async ({ browser }) => {
      test.setTimeout(
        scenario === 'capacity'
          ? process.env.TASKFLOW_SOAK === 'full'
            ? 28_800_000
            : process.env.TASKFLOW_RENDER_LOAD === '1'
              ? 900_000
              : 600_000
          : 360_000,
      );

      // Demo-only password mode requires both the launcher's origin and database name.
      // Reserve the port before starting the disposable fixture. Never reuse a live server.
      const demoProfile =
        scenario === 'auth' &&
        process.env.TASKFLOW_DEMO === '1' &&
        process.env.TASKFLOW_DEMO_PROFILE_TEST === '1';
      const webPort = await findFreePort(demoProfile ? 3010 : 0);
      const fixtureName = demoProfile ? 'tasky_demo' : 'tasky_e2e_fullstack';
      const pgPassword = randomBytes(24).toString('hex');
      const fixture = new GenericContainer('postgres:18');
      if (scenario === 'deadlines')
        fixture.withCommand([
          'postgres',
          '-c',
          'shared_preload_libraries=pg_stat_statements',
        ]);
      const container = await fixture
        .withEnvironment({
          POSTGRES_DB: fixtureName,
          POSTGRES_USER: 'postgres',
          POSTGRES_PASSWORD: pgPassword,
        })
        .withExposedPorts(5432)
        .withWaitStrategy(
          Wait.forLogMessage(
            'database system is ready to accept connections',
            2,
          ),
        )
        .start();

      const webOrigin = `http://127.0.0.1:${webPort}`;
      const databaseUrl = `postgresql://postgres:${pgPassword}@${container.getHost()}:${container.getMappedPort(5432)}/${fixtureName}`;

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

      let temporary: typeof container | undefined;
      let apiApp: INestApplication | undefined;
      let nextChild: ChildProcess | null = null;
      let dbClient: ReturnType<typeof createManagedDatabaseClient> | undefined;

      try {
        // Every signed-in browser mounts the sidebar's unread-chat query.
        if (
          scenario !== 'capacity' ||
          process.env.TASKFLOW_SOAK ||
          process.env.TASKFLOW_RENDER_LOAD === '1'
        ) {
          temporary = await temporaryChat(pgPassword);
        }
        const databasePkgDir = resolve(process.cwd(), 'packages/database');
        await execFileAsync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
          cwd: databasePkgDir,
          env: { ...process.env, DATABASE_URL: databaseUrl },
        });

        dbClient = createManagedDatabaseClient({
          connectionString: databaseUrl,
        });

        const adminPassword = `AdminE2E!${randomBytes(8).toString('base64url')}`;
        const headPassword = `HeadE2E!${randomBytes(8).toString('base64url')}`;
        const hodPassword = `HodE2E!${randomBytes(8).toString('base64url')}`;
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
        const webDir = resolve(
          process.cwd(),
          (process.env.TASKFLOW_SOAK && process.env.TASKFLOW_SOAK_WEB_DIR) ||
            'apps/web',
        );
        const hasProdBuild = existsSync(
          resolve(
            webDir,
            process.env.TASKFLOW_DEMO === '1'
              ? '.next-demo/BUILD_ID'
              : '.next/BUILD_ID',
          ),
        );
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
        if (scenario === 'capacity' && process.env.TASKFLOW_SOAK) {
          nextChild.stdout?.resume();
          nextChild.stderr?.resume();
          console.log(
            'SOAK web build',
            process.env.TASKFLOW_DEMO === '1' ? 'demo' : 'original',
          );
        }
        await waitForHttpReady(`${webOrigin}/login`);
        if (demoProfile) {
          expect(nextChild.exitCode).toBeNull();
          const { demoPasswordMode } =
            await import('../../apps/api/dist/modules/profile/profile.service.js');
          expect(demoPasswordMode).toBe(true);
        }

        if (scenario === 'capacity') {
          const { runCapacity } = await import('./local-capacity');
          // Give every timed request a parent so Playwright need not search
          // the accumulated steps while the API shares this worker process.
          const fixtureDb = dbClient;
          const webPid = nextChild.pid;
          await test.step('Authenticated capacity workload', () =>
            runCapacity(
              webOrigin,
              seedActiveEmployee,
              fixtureDb,
              webPid,
              browser,
            ));
          return;
        }
        if (scenario === 'banner') {
          const { checkBanner } = await import('./creation-banner');
          await checkBanner(browser, webOrigin, [
            adminPassword,
            headPassword,
            hodPassword,
            member2Password,
          ]);
          return;
        }
        if (scenario === 'reminders') {
          const { runReminders } = await import('./reminder-checks');
          await runReminders(browser, webOrigin, dbClient, apiApp, [
            adminPassword,
            headPassword,
            hodPassword,
            member2Password,
          ]);
          return;
        }
        if (scenario === 'deadlines') {
          await seedActiveEmployee({
            fullName: 'First Member',
            email: 'member1.e2e@tasky.test',
            role: 'MEMBER',
            password: member2Password,
          });
          await seedActiveEmployee({
            fullName: 'Peer Reviewer',
            email: 'peer.e2e@tasky.test',
            role: 'HOD',
            password: hodPassword,
          });
          const { checkDeadlines } = await import('./deadline-checks');
          await checkDeadlines(browser, webOrigin, dbClient, [
            adminPassword,
            headPassword,
            hodPassword,
            member2Password,
            member2Password,
            hodPassword,
          ]);
          return;
        }
        if (scenario === 'chat') {
          const { runChatChecks } = await import('./chat-checks');
          await seedActiveEmployee({
            fullName: 'First Member',
            email: 'member1.e2e@tasky.test',
            role: 'MEMBER',
            password: member2Password,
          });
          await seedActiveEmployee({
            fullName: 'Peer Reviewer',
            email: 'peer.e2e@tasky.test',
            role: 'HOD',
            password: hodPassword,
          });
          await runChatChecks(browser, webOrigin, dbClient, container, [
            adminPassword,
            headPassword,
            hodPassword,
            member2Password,
            member2Password,
            hodPassword,
          ]);
          if (process.env.CHAT_LOAD === '1') {
            const { chatCapacity } = await import('./chat-capacity');
            await chatCapacity(dbClient, apiApp);
          }
          return;
        }
        const { GoogleOidcService } =
          await import('../../apps/api/dist/modules/auth/google-oidc.service.js');
        const db = dbClient.prisma;
        for (const [role, email, password] of [
          ['ADMIN', 'admin.e2e@tasky.test', adminPassword],
          ['HEAD', 'head.e2e@tasky.test', headPassword],
          ['HOD', 'hod.e2e@tasky.test', hodPassword],
          ['MEMBER', 'member2.e2e@tasky.test', member2Password],
        ] as const) {
          await test.step(role, async () => {
            const before = await db.account.findUniqueOrThrow({
              where: { normalizedEmail: email },
            });
            const ctx = await browser.newContext({ baseURL: webOrigin });
            const page = await ctx.newPage();
            page.setDefaultTimeout(12000);
            let wrong = true;
            apiApp!.get(GoogleOidcService).setOidcClient({
              buildAuthorizationUrl: ({ state }) =>
                (state.startsWith('link.')
                  ? 'https://accounts.google.com/test-auth?state='
                  : webOrigin +
                    '/api/v1/auth/google/callback?code=test&state=') +
                encodeURIComponent(state),
              exchangeAndVerify: async () => ({
                issuer: 'https://accounts.google.com',
                subject: 'fixture-' + role,
                email: wrong ? 'other@tasky.test' : email,
                emailVerified: true,
              }),
            });
            await ctx.route('https://accounts.google.com/**', async (route) => {
              const state = new URL(route.request().url()).searchParams.get(
                'state',
              )!;
              await route.fulfill({
                status: 302,
                headers: {
                  location:
                    webOrigin +
                    '/api/v1/auth/google/callback?code=test&state=' +
                    encodeURIComponent(state),
                },
              });
            });
            const login = async (credential = password) => {
              await page.goto('/login');
              await page.getByLabel('Email address').fill(email);
              await page.locator('input[name=password]').fill(credential);
              await page
                .getByRole('button', { name: 'Sign in', exact: true })
                .click();
              await page.waitForURL('**/dashboard');
            };
            const check = async (method: string) => {
              const response = await ctx.request.get('/api/v1/auth/session');
              expect((await response.json()).data).toMatchObject({
                account: { role, id: before.id },
                authenticationMethod: method,
              });
            };
            if (process.env.TASKFLOW_DEMO === '1') {
              await page.goto('/login');
              await expect(
                page.getByText(/Google sign-in is unavailable in this demo/),
              ).toBeVisible();
              await expect(
                page.getByText('Continue with Google', { exact: true }),
              ).toHaveCount(0);
              await login();
              await check('LOCAL');
              await page.goto('/profile');
              await page.getByRole('tab', { name: 'Account Security' }).click();
              await expect(
                page.getByText('Google linking is unavailable in this demo.'),
              ).toBeVisible();
              await expect(
                page.getByRole('button', { name: 'Link Google account' }),
              ).toHaveCount(0);
              if (demoProfile) {
                const replacement = randomBytes(24).toString('hex');
                await expect(
                  page.getByRole('button', { name: 'Send OTP' }),
                ).toHaveCount(0);
                await page.getByLabel(/^Current password/i).fill(password);
                await page.getByLabel(/^New password/i).fill(replacement);
                await page
                  .getByLabel(/^Confirm new password/i)
                  .fill(replacement);
                await page
                  .getByRole('button', { name: 'Update Password' })
                  .click();
                const verification = page.getByRole('dialog', {
                  name: 'Verify your identity',
                });
                await verification
                  .locator('input[type=password]')
                  .fill(password);
                await verification
                  .getByRole('button', { name: 'Verify', exact: true })
                  .click();
                await page.waitForURL('**/login');
                expect(
                  (await ctx.request.get('/api/v1/auth/session')).status(),
                ).toBe(401);
                await login(replacement);
                await check('LOCAL');
              }
              await ctx.close();
              return;
            }
            wrong = false;
            await page.goto('/login');
            await page
              .getByText('Continue with Google', { exact: true })
              .click();
            await page.waitForURL('**/login?error=use_existing_login');
            expect(
              (await ctx.request.get('/api/v1/auth/session')).status(),
            ).toBe(401);
            wrong = true;
            await login();
            await page.goto('/profile');
            await page.getByRole('tab', { name: 'Account Security' }).click();
            const link = async () => {
              await page
                .getByRole('button', { name: 'Link Google account' })
                .click();
              const dialog = page.getByRole('dialog', {
                name: 'Verify your identity',
              });
              await dialog.locator('input[type=password]').fill(password);
              await dialog
                .getByRole('button', { name: 'Verify', exact: true })
                .click();
            };
            await link();
            await expect(
              page.getByText(/Google verification failed/),
            ).toBeVisible({
              timeout: 12000,
            });
            wrong = false;
            await link();
            await expect(
              page.getByText('Link ' + email + ' to your TaskFlow account?'),
            ).toBeVisible({ timeout: 12000 });
            await page
              .getByRole('region', { name: 'Sign-in Methods' })
              .getByRole('button', { name: 'Cancel' })
              .click();
            await expect(page.getByText('Linking cancelled.')).toBeVisible();
            expect(
              await db.googleIdentity.count({
                where: { accountId: before.id },
              }),
            ).toBe(0);
            await link();
            await page
              .getByRole('button', { name: 'Confirm Google link' })
              .click();
            await page.waitForURL('**/profile?googleLink=linked');
            await expect(
              page.getByText('Connected', { exact: true }),
            ).toBeVisible();
            await ctx.clearCookies();
            await page.goto('/login');
            await page
              .getByText('Continue with Google', { exact: true })
              .click();
            await page.waitForURL('**/dashboard');
            await check('GOOGLE');
            await ctx.clearCookies();
            await login();
            await check('LOCAL');
            await ctx.close();
          });
        }
      } finally {
        nextChild?.kill('SIGTERM');
        await apiApp?.close();
        await dbClient?.disconnect();
        await temporary?.stop();
        await container.stop();
        for (const [key, value] of Object.entries(savedEnv)) {
          if (value === undefined) delete process.env[key];
          else process.env[key] = value;
        }
      }
    },
  );
