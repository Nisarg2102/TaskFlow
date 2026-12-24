import 'reflect-metadata';
import { execFile } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { GenericContainer, Wait } from 'testcontainers';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../../apps/api/src/app.module';
import { configureApiApp } from '../../apps/api/src/app.setup';
import {
  hashPasswordArgon2id,
  seedSystemAccounts,
} from '../../packages/database/prisma/seed/system-accounts.seed';
import {
  createManagedDatabaseClient,
  type SynchronizationDomain,
} from '../../packages/database/src';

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

const execFileAsync = promisify(execFile);

function percentile95(valuesMs: number[]): number {
  const sorted = [...valuesMs].sort((a, b) => a - b);
  const idx = Math.max(0, Math.ceil(sorted.length * 0.95) - 1);
  return sorted[idx] ?? 0;
}

describe('BATCH-06 Security Boundaries, Least-Privilege DB Roles, SQLi Resilience & Latency Benchmark on PostgreSQL 18', () => {
  let container: Awaited<ReturnType<GenericContainer['start']>>;
  let app: INestApplication;
  let dbClient: ReturnType<typeof createManagedDatabaseClient>;
  let databaseUrl: string;
  let prevDatabaseUrl: string | undefined;

  const adminPass = `TestAdmin!${randomBytes(12).toString('base64url')}`;
  const memberPass = `TestEmp!${randomBytes(12).toString('base64url')}`;
  let adminAgent: ReturnType<typeof request.agent>;
  let adminCsrf: string;
  let sessionCookie: string;
  let memberId: string;

  beforeAll(async () => {
    const pgPassword = randomBytes(24).toString('hex');
    container = await new GenericContainer('postgres:18')
      .withEnvironment({
        POSTGRES_DB: 'tasky_batch06_test',
        POSTGRES_USER: 'postgres',
        POSTGRES_PASSWORD: pgPassword,
      })
      .withExposedPorts(5432)
      .withWaitStrategy(
        Wait.forLogMessage('database system is ready to accept connections', 2),
      )
      .start();

    const host = container.getHost();
    const port = container.getMappedPort(5432);
    databaseUrl = `postgresql://postgres:${pgPassword}@${host}:${port}/tasky_batch06_test`;
    prevDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = databaseUrl;

    const databasePkgDir = resolve(__dirname, '../../packages/database');
    await execFileAsync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      cwd: databasePkgDir,
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });

    dbClient = createManagedDatabaseClient({ connectionString: databaseUrl });
    await seedSystemAccounts(dbClient.prisma, {
      admin: {
        fullName: 'Security Admin',
        email: 'admin.b06@tasky.local',
        passwordHash: await hashPasswordArgon2id(adminPass),
      },
      head: {
        fullName: 'Security Head',
        email: 'head.b06@tasky.local',
        passwordHash: await hashPasswordArgon2id(adminPass),
      },
    });

    const empHash = await hashPasswordArgon2id(memberPass);
    memberId = await dbClient.prisma.$transaction(async (tx) => {
      const now = new Date();
      const identity = await tx.accountIdentity.create({
        data: { createdAt: now },
      });
      await tx.account.create({
        data: {
          id: identity.id,
          fullName: 'Perf Member',
          email: 'member.b06@tasky.local',
          normalizedEmail: 'member.b06@tasky.local',
          role: 'MEMBER',
          status: 'ACTIVE',
          emailVerifiedAt: now,
          activatedAt: now,
        },
      });
      await tx.passwordCredential.create({
        data: {
          accountId: identity.id,
          passwordHash: empHash,
          createdAt: now,
          passwordChangedAt: now,
        },
      });
      for (const domain of ALL_SYNC_DOMAINS) {
        await tx.synchronizationRevision.create({
          data: {
            accountId: identity.id,
            domain,
            revision: 0n,
            updatedAt: now,
          },
        });
      }
      return identity.id;
    });

    app = await NestFactory.create(AppModule, { logger: false });
    configureApiApp(app);
    await app.init();

    adminAgent = request.agent(app.getHttpServer());
    const csrfRes = await adminAgent.get('/api/v1/auth/csrf').expect(200);
    adminCsrf = csrfRes.body.data.csrfToken as string;
    const loginRes = await adminAgent
      .post('/api/v1/auth/login')
      .set('X-CSRF-Token', adminCsrf)
      .send({ email: 'admin.b06@tasky.local', password: adminPass })
      .expect(200);
    sessionCookie =
      loginRes
        .get('set-cookie')
        ?.map((cookie) => cookie.split(';')[0])
        .join('; ') ?? '';
    adminCsrf =
      (loginRes.headers['x-csrf-token'] as string | undefined) ?? adminCsrf;
  });

  afterAll(async () => {
    await app?.close();
    await dbClient?.disconnect();
    await container?.stop();
    if (prevDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = prevDatabaseUrl;
    }
  });

  it('enforces API HTTP security headers, CSRF blocking, and parameterized SQL injection resilience', async () => {
    const readiness = await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200);
    expect(readiness.body.data).toMatchObject({
      status: 'ok',
      checks: { database: 'up' },
    });
    const liveRes = await adminAgent.get('/api/v1/health/live').expect(200);
    expect(liveRes.headers['cache-control']).toBe('no-store');
    expect(liveRes.headers['x-content-type-options']).toBe('nosniff');
    expect(liveRes.headers['x-frame-options']).toBe('DENY');
    expect(liveRes.headers['referrer-policy']).toBe('no-referrer');

    // Missing CSRF header on mutation must fail cleanly with 403
    await adminAgent
      .post('/api/v1/tasks')
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'CSRF Check Task',
        entityName: 'ACME SECURITY',
        taskDate: '2026-12-09',
        description: 'Should reject without CSRF token',
        priority: 'NORMAL',
        assigneeId: memberId,
      })
      .expect(403);

    // SQL injection payloads in search parameters execute safely via Prisma parameterization
    const sqli = encodeURIComponent(
      "test' OR '1'='1'; DROP TABLE app.tasks; --",
    );
    const taskSearch = await adminAgent
      .get(`/api/v1/tasks?view=active&search=${sqli}`)
      .expect(200);
    expect(taskSearch.body.data.items).toEqual([]);

    const dashSearch = await adminAgent
      .get(`/api/v1/dashboard/overview?entityName=${sqli}`)
      .expect(200);
    expect(dashSearch.body.data.totalTasks).toBe(0);

    const notifSearch = await adminAgent
      .get(`/api/v1/notifications?search=${sqli}`)
      .expect(200);
    expect(notifSearch.body.data.items).toEqual([]);
  });

  it('enforces PostgreSQL 18 least-privilege separation across app_worker and app_recovery_coordinator and runs bounded cleanup', async () => {
    // Worker cannot read credential or private query tables
    await expect(
      dbClient.prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe('SET LOCAL ROLE app_worker');
        await tx.$queryRawUnsafe(
          'SELECT count(*) FROM app.password_credentials',
        );
      }),
    ).rejects.toThrow(/permission denied/i);

    await expect(
      dbClient.prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe('SET LOCAL ROLE app_worker');
        await tx.$queryRawUnsafe('SELECT count(*) FROM app.task_queries');
      }),
    ).rejects.toThrow(/permission denied/i);

    // Recovery coordinator cannot read business task rows directly
    await expect(
      dbClient.prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe('SET LOCAL ROLE app_recovery_coordinator');
        await tx.$queryRawUnsafe('SELECT count(*) FROM app.tasks');
      }),
    ).rejects.toThrow(/permission denied/i);

    // Worker CAN run bounded cleanup_expired_sessions(50)
    const cleanupCount = await dbClient.prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_worker');
      const rows = await tx.$queryRawUnsafe<
        Array<{ cleanup_expired_sessions: number }>
      >('SELECT app.cleanup_expired_sessions(50)');
      return rows[0]?.cleanup_expired_sessions ?? -1;
    });
    expect(cleanupCount).toBeGreaterThanOrEqual(0);
  });

  it(
    'meets NFR local concurrency latency bounds (< 500ms API p95, < 1000ms dashboard p95, 0% errors across 50 concurrent requests)',
    async () => {
      // Seed 20 representative tasks for aggregation realism
      for (let i = 0; i < 20; i += 1) {
        await adminAgent
          .post('/api/v1/tasks')
          .set('X-CSRF-Token', adminCsrf)
          .set('Idempotency-Key', randomUUID())
          .send({
            title: `Benchmark Task ${i + 1}`,
            entityName: `BENCHMARK ENTITY ${(i % 5) + 1}`,
            taskDate: '2026-12-09',
            description: 'Latency verification fixture',
            priority: i % 4 === 0 ? 'URGENT' : 'NORMAL',
            assigneeId: memberId,
          })
          .expect(201);
      }

      const endpoints = [
        '/api/v1/tasks?view=active&page=1&pageSize=20',
        '/api/v1/workload',
        '/api/v1/notifications/summary',
        '/api/v1/synchronization',
        '/api/v1/dashboard/overview',
      ];

      const apiLatencies: number[] = [];
      const dashLatencies: number[] = [];

      const burst = Array.from({ length: 50 }, (_, idx) => {
        const path = endpoints[idx % endpoints.length]!;
        return (async () => {
          const start = performance.now();
          await adminAgent.get(path).expect(200);
          const elapsed = performance.now() - start;
          if (path.startsWith('/api/v1/dashboard/')) {
            dashLatencies.push(elapsed);
          } else {
            apiLatencies.push(elapsed);
          }
        })();
      });

      await Promise.all(burst);

      const apiP95 = percentile95(apiLatencies);
      const dashP95 = percentile95(dashLatencies);
      console.info('50 concurrent requests · p95 (ms)', { apiP95, dashP95 });
      expect(apiP95).toBeLessThan(500);
      expect(dashP95).toBeLessThan(1000);

      // Opt-in sustained benchmark against this fixture's isolated API and database.
      if (process.env.TASKY_K6_BIN) {
        expect(sessionCookie).toBeTruthy();
        await app.listen(0, '127.0.0.1');
        const { stdout } = await execFileAsync(
          process.env.TASKY_K6_BIN,
          [
            'run',
            '--quiet',
            resolve(__dirname, '../performance/batch06-load-mix.js'),
          ],
          {
            env: {
              PATH: process.env.PATH,
              HOME: process.env.HOME,
              K6_NO_USAGE_REPORT: 'true',
              TASKY_BASE_URL: await app.getUrl(),
              TASKY_TEST_SESSION_COOKIE: sessionCookie,
            },
            timeout: 360_000,
          },
        );
        console.info(stdout);
      }
    },
    process.env.TASKY_K6_BIN ? 390_000 : 120_000,
  );
});
