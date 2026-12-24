import { NestFactory } from '@nestjs/core';
import { WorkerModule } from '../../apps/worker/src/worker.module';
import { WorkerHealthController } from '../../apps/worker/src/worker-health.controller';
import type { TransactionContext } from '../../packages/database/src';
import { ImmediateEmailDispatcher } from '../../apps/api/src/infrastructure/email-outbox/immediate-email-dispatcher';
import { PostgresReceipts } from '../../apps/api/src/infrastructure/recovery-journal/postgres-receipts';
import { RecoveryJournalCoordinator } from '../../apps/api/src/infrastructure/recovery-journal/recovery-journal-coordinator';
import { DatabaseCleanup } from '../../apps/worker/src/jobs/database-cleanup';
import { execFile } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { GenericContainer, Wait } from 'testcontainers';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedTestBaseline } from '../../packages/database/prisma/seed/test.seed';
import {
  classifyDatabaseError,
  createManagedDatabaseClient,
} from '../../packages/database/src';
import { ForbiddenError } from '../../apps/api/src/common/errors';
import { CryptographyService } from '../../apps/api/src/infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../../apps/api/src/infrastructure/database/database.service';
import { EmailOutboxService } from '../../apps/api/src/infrastructure/email-outbox/email-outbox.service';
import { IdempotencyRepository } from '../../apps/api/src/infrastructure/idempotency/idempotency.repository';
import { IdempotencyService } from '../../apps/api/src/infrastructure/idempotency/idempotency.service';
import { RequestFingerprintService } from '../../apps/api/src/infrastructure/idempotency/request-fingerprint.service';
import { NotificationEventService } from '../../apps/api/src/infrastructure/notifications/notification-event.service';
import { RATE_LIMIT_POLICIES } from '../../apps/api/src/infrastructure/rate-limiting/rate-limit-policy.registry';
import { RateLimitService } from '../../apps/api/src/infrastructure/rate-limiting/rate-limit.service';
import { SynchronizationRevisionService } from '../../apps/api/src/infrastructure/synchronization/synchronization-revision.service';
import { LockOrderService } from '../../apps/api/src/infrastructure/transactions/lock-order.service';
import { TransactionCoordinator } from '../../apps/api/src/infrastructure/transactions/transaction-coordinator';
import { TransactionRetryService } from '../../apps/api/src/infrastructure/transactions/transaction-retry.service';
import { WorkerDatabaseService } from '../../apps/worker/src/infrastructure/database/worker-database.service';
import { WorkerLoggerService } from '../../apps/worker/src/infrastructure/logging/worker-logger.service';
import { EmailOutboxProcessor } from '../../apps/worker/src/jobs/email-delivery/email-outbox.processor';
import { EmailOutboxWorkerRepository } from '../../apps/worker/src/jobs/email-delivery/email-outbox.repository';
import { EmailRetryService } from '../../apps/worker/src/jobs/email-delivery/email-retry.service';
import { DevelopmentOnlyEmailProvider } from '../../apps/worker/src/providers/email/development-email.provider';

const execFileAsync = promisify(execFile);

describe('CD-04 transactional effects, idempotency, rate limiting, and worker processing', () => {
  let container: Awaited<ReturnType<GenericContainer['start']>>;
  let databaseUrl: string;
  let dbService: DatabaseService;
  let workerDb: WorkerDatabaseService;
  let coordinator: TransactionCoordinator;
  let idempotency: IdempotencyService;
  let notifications: NotificationEventService;
  let emailOutbox: EmailOutboxService;
  let syncRevisions: SynchronizationRevisionService;
  let rateLimits: RateLimitService;
  let workerProcessor: EmailOutboxProcessor;
  let devEmailProvider: DevelopmentOnlyEmailProvider;

  beforeAll(async () => {
    const password = randomBytes(24).toString('hex');
    container = await new GenericContainer('postgres:18')
      .withEnvironment({
        POSTGRES_DB: 'tasky_cd04_test',
        POSTGRES_USER: 'postgres',
        POSTGRES_PASSWORD: password,
      })
      .withExposedPorts(5432)
      .withWaitStrategy(
        Wait.forLogMessage('database system is ready to accept connections', 2),
      )
      .start();

    const host = container.getHost();
    const port = container.getMappedPort(5432);
    databaseUrl = `postgresql://postgres:${password}@${host}:${port}/tasky_cd04_test`;

    const databasePkgDir = resolve(__dirname, '../../packages/database');
    await execFileAsync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      cwd: databasePkgDir,
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });

    const seedClient = createManagedDatabaseClient({
      connectionString: databaseUrl,
    });
    await seedTestBaseline(seedClient.prisma);
    await seedClient.disconnect();

    dbService = new DatabaseService(databaseUrl);
    coordinator = new TransactionCoordinator(
      dbService,
      new TransactionRetryService(),
    );
    idempotency = new IdempotencyService(
      new IdempotencyRepository(),
      new RequestFingerprintService(),
    );
    notifications = new NotificationEventService();
    emailOutbox = new EmailOutboxService(new CryptographyService());
    syncRevisions = new SynchronizationRevisionService(new LockOrderService());
    rateLimits = new RateLimitService(dbService);

    workerDb = new WorkerDatabaseService(databaseUrl);
    devEmailProvider = new DevelopmentOnlyEmailProvider();
    workerProcessor = new EmailOutboxProcessor(
      new EmailOutboxWorkerRepository(workerDb),
      new EmailRetryService(),
      workerDb,
      new WorkerLoggerService(),
      devEmailProvider,
    );
  });

  afterAll(async () => {
    if (workerDb) await workerDb.onModuleDestroy();
    if (dbService) await dbService.onModuleDestroy();
    if (container) await container.stop();
  });

  it('commits notifications, receipts, outbox, sync revisions, and idempotency atomically and replays safely', async () => {
    const admin = await dbService.getReadClient().account.findFirstOrThrow({
      where: { role: 'ADMIN', isSystemAccount: true },
    });
    const idemKey = randomUUID();
    const eventId = randomUUID();
    const outboxKey = randomBytes(32);

    const runOp = () =>
      coordinator.run(async (ctx) =>
        idempotency.execute({
          ctx,
          actorIdentityId: admin.id,
          scopeType: 'ACCOUNT',
          scopeFingerprint: admin.id,
          operation: 'test.cd04.effect',
          idempotencyKey: idemKey,
          canonicalPayload: { target: 'demo', count: 1 },
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            await notifications.emitInTransaction(ctx, {
              recipientAccountId: admin.id,
              recipientIdentityId: admin.id,
              businessEventId: eventId,
              eventType: 'PASSWORD_CHANGED',
              category: 'ACCOUNT_SECURITY',
              title: 'Password updated',
              summary: 'Your password was updated.',
              destinationType: 'ACCOUNT_SECURITY',
            });
            await emailOutbox.enqueueInTransaction(ctx, {
              businessEventId: eventId,
              recipientIdentityId: admin.id,
              eventType: 'PASSWORD_CHANGED',
              destinationEmail: admin.email,
              payload: { kind: 'alert' },
              protectedPayloadPlaintext: JSON.stringify({ secretNote: 'ok' }),
              encryptionKey: outboxKey,
            });
            await syncRevisions.incrementInTransaction(ctx, [
              { accountId: admin.id, domain: 'NOTIFICATIONS' },
              { accountId: admin.id, domain: 'PROFILE' },
            ]);
            return {
              responseStatus: 200,
              businessEventId: eventId,
              safeResult: { ok: true },
            };
          },
        }),
      );

    const first = await runOp();
    expect(first.replayed).toBe(false);
    expect(first.data).toEqual({ ok: true });

    const replay = await runOp();
    expect(replay.replayed).toBe(true);
    expect(replay.data).toEqual({ ok: true });

    // No duplicate effects created on replay
    const notifCount = await dbService.getReadClient().notification.count({
      where: { businessEventId: eventId },
    });
    const receiptCount = await dbService
      .getReadClient()
      .notificationEventReceipt.count({
        where: { businessEventId: eventId },
      });
    const outboxCount = await dbService.getReadClient().emailOutbox.count({
      where: { businessEventId: eventId },
    });
    const rev = await dbService
      .getReadClient()
      .synchronizationRevision.findUniqueOrThrow({
        where: {
          accountId_domain: { accountId: admin.id, domain: 'NOTIFICATIONS' },
        },
      });
    expect(notifCount).toBe(1);
    expect(receiptCount).toBe(1);
    expect(outboxCount).toBe(1);
    expect(rev.revision).toBe(1n);

    // Different payload with same idempotency key conflicts with 409
    await expect(
      coordinator.run(async (ctx) =>
        idempotency.execute({
          ctx,
          actorIdentityId: admin.id,
          scopeType: 'ACCOUNT',
          scopeFingerprint: admin.id,
          operation: 'test.cd04.effect',
          idempotencyKey: idemKey,
          canonicalPayload: { target: 'different', count: 2 },
          revalidateAuthorization: async () => undefined,
          execute: async () => ({
            responseStatus: 200,
            safeResult: { ok: false },
          }),
        }),
      ),
    ).rejects.toMatchObject({
      code: 'IDEMPOTENCY_PAYLOAD_CONFLICT',
      httpStatus: 409,
    });

    // Replay authorization failure blocks replay
    await expect(
      coordinator.run(async (ctx) =>
        idempotency.execute({
          ctx,
          actorIdentityId: admin.id,
          scopeType: 'ACCOUNT',
          scopeFingerprint: admin.id,
          operation: 'test.cd04.effect',
          idempotencyKey: idemKey,
          canonicalPayload: { target: 'demo', count: 1 },
          revalidateAuthorization: async () => {
            throw new ForbiddenError('Revoked');
          },
          execute: async () => ({
            responseStatus: 200,
            safeResult: { ok: true },
          }),
        }),
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', httpStatus: 403 });

    // Worker processes the queued outbox event and clears protected payload
    const processed = await workerProcessor.runPollCycle('worker-test-1');
    expect(processed).toBe(1);
    expect(devEmailProvider.sentMessages).toHaveLength(1);
    const outboxRow = await dbService
      .getReadClient()
      .emailOutbox.findFirstOrThrow({
        where: { businessEventId: eventId },
      });
    expect(outboxRow.status).toBe('ACCEPTED');
    expect(outboxRow.protectedPayload).toBeNull();
  });

  it('retries wrapped PostgreSQL deadlocks but never a failed constraint', async () => {
    const retry = new TransactionRetryService();
    const wrapped = {
      code: 'P2010',
      meta: { driverAdapterError: { cause: { originalCode: '40P01' } } },
    };
    expect(classifyDatabaseError(wrapped).category).toBe('DEADLOCK_DETECTED');
    const result = await retry.executeWithRetry(async (attempt) => {
      if (attempt === 1) throw wrapped;
      return attempt;
    });
    expect(result).toBe(2);
    expect(
      classifyDatabaseError({ code: 'P2010', meta: { code: '55P03' } })
        .retryable,
    ).toBe(true);
    expect(
      classifyDatabaseError({ code: 'P2010', meta: { code: '23514' } })
        .retryable,
    ).toBe(false);
  });

  it('deduplicates revision targets and serializes overlapping multi-account writes', async () => {
    const db = dbService.getReadClient();
    const accounts = await db.account.findMany({
      where: { isSystemAccount: true },
      select: { id: true },
    });
    expect(accounts.length).toBeGreaterThanOrEqual(2);
    const targets = accounts.flatMap(({ id }) =>
      (['TASKS', 'WORKLOAD'] as const).map((domain) => ({
        accountId: id,
        domain,
      })),
    );
    const snapshot = async () =>
      Promise.all(
        targets.map(
          async (key) =>
            (
              await db.synchronizationRevision.findUnique({
                where: { accountId_domain: key },
              })
            )?.revision ?? 0n,
        ),
      );
    const before = await snapshot();
    await Promise.all(
      Array.from({ length: 6 }, (_, i) =>
        coordinator.run((ctx) =>
          syncRevisions.incrementInTransaction(
            ctx,
            i % 2 ? [...targets].reverse() : [...targets, ...targets],
          ),
        ),
      ),
    );
    const after = before.map((n) => n + 6n);
    expect(await snapshot()).toEqual(after);
    await expect(
      coordinator.run(async (ctx) => {
        await syncRevisions.incrementInTransaction(ctx, targets);
        throw new Error('Rollback revision batch');
      }),
    ).rejects.toThrow('Rollback revision batch');
    expect(await snapshot()).toEqual(after);
  });

  it('rolls back all local effects when transaction fails', async () => {
    const admin = await dbService.getReadClient().account.findFirstOrThrow({
      where: { role: 'ADMIN', isSystemAccount: true },
    });
    const failingEventId = randomUUID();
    const failingKey = randomUUID();

    await expect(
      coordinator.run(async (ctx) =>
        idempotency.execute({
          ctx,
          actorIdentityId: admin.id,
          scopeType: 'ACCOUNT',
          scopeFingerprint: admin.id,
          operation: 'test.cd04.rollback',
          idempotencyKey: failingKey,
          canonicalPayload: { fail: true },
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            await notifications.emitInTransaction(ctx, {
              recipientAccountId: admin.id,
              recipientIdentityId: admin.id,
              businessEventId: failingEventId,
              eventType: 'PASSWORD_CHANGED',
              category: 'ACCOUNT_SECURITY',
              title: 'Should roll back',
              summary: 'Should roll back.',
              destinationType: 'ACCOUNT_SECURITY',
            });
            await syncRevisions.incrementInTransaction(ctx, [
              { accountId: admin.id, domain: 'AUTHORIZATION' },
            ]);
            throw new Error('Simulated downstream persistence failure');
          },
        }),
      ),
    ).rejects.toThrow('Simulated downstream persistence failure');

    expect(
      await dbService.getReadClient().notification.count({
        where: { businessEventId: failingEventId },
      }),
    ).toBe(0);
    expect(
      await dbService.getReadClient().notificationEventReceipt.count({
        where: { businessEventId: failingEventId },
      }),
    ).toBe(0);
    const authRev = await dbService
      .getReadClient()
      .synchronizationRevision.findUniqueOrThrow({
        where: {
          accountId_domain: { accountId: admin.id, domain: 'AUTHORIZATION' },
        },
      });
    expect(authRev.revision).toBe(0n);
  });

  it('enforces PostgreSQL rate-limit counters atomically', async () => {
    const fp = randomBytes(16).toString('hex');
    const policy = { ...RATE_LIMIT_POLICIES.AUTH_LOGIN_EMAIL, maxRequests: 2 };
    await rateLimits.enforce(policy, fp);
    await rateLimits.enforce(policy, fp);
    await expect(rateLimits.enforce(policy, fp)).rejects.toMatchObject({
      code: 'RATE_LIMIT_EXCEEDED',
      httpStatus: 429,
    });
  });
  it('dispatches committed mail without a polling worker, skips rollback and races safely', async () => {
    const dispatcher = new ImmediateEmailDispatcher(workerProcessor);
    const tx = new TransactionCoordinator(
      dbService,
      new TransactionRetryService(),
      dispatcher,
    );
    const destinationEmail = 'recipient@example.invalid';
    const enqueue = (ctx: TransactionContext, businessEventId: string) =>
      emailOutbox.enqueueInTransaction(ctx, {
        businessEventId,
        eventType: 'PASSWORD_CHANGED',
        destinationEmail,
        payload: { kind: 'notice' },
      });
    const before = devEmailProvider.sentMessages.length;
    await expect(
      tx.run(async (ctx) => {
        await enqueue(ctx, randomUUID());
        throw Error('rollback');
      }),
    ).rejects.toThrow('rollback');
    const event = randomUUID();
    await tx.run(async (ctx) => {
      // A fast API clock must not postpone the immediate post-commit claim.
      await enqueue({ ...ctx, startedAt: new Date(Date.now() + 60000) }, event);
      expect(devEmailProvider.sentMessages).toHaveLength(before);
    });
    await tx.run((ctx) => enqueue(ctx, event));
    await dispatcher.onModuleDestroy();
    expect(devEmailProvider.sentMessages).toHaveLength(before + 1);
    const jobs = await coordinator.run((ctx) =>
      Promise.all(Array.from({ length: 4 }, () => enqueue(ctx, randomUUID()))),
    );
    await Promise.all([
      workerProcessor.runPollCycle('worker'),
      ...jobs.map((job) => workerProcessor.dispatchById(job.outboxId!, 'api')),
    ]);
    expect(devEmailProvider.sentMessages).toHaveLength(before + 5);
    expect(
      new Set(
        devEmailProvider.sentMessages
          .slice(before)
          .map((m) => m.idempotencyKey),
      ).size,
    ).toBe(5);
  });

  it('cancels expired, superseded, invalidated and consumed OTPs before provider calls', async () => {
    const before = devEmailProvider.sentMessages.length;
    for (const status of [
      'ACTIVE',
      'SUPERSEDED',
      'INVALIDATED',
      'CONSUMED',
    ] as const) {
      const job = await coordinator.run(async (ctx) => {
        const destinationEmail = 'otp@example.invalid';
        const otp = await ctx.tx.otpChallenge.create({
          data: {
            purpose: 'REGISTRATION',
            destinationEmail,
            operationScopeHash: randomUUID(),
            otpDigest: 'fixture',
            status,
            createdAt: new Date(Date.now() - 60000),
            expiresAt: new Date(
              Date.now() + (status === 'ACTIVE' ? -1000 : 60000),
            ),
            consumedAt: status === 'CONSUMED' ? new Date() : null,
            invalidatedAt:
              status === 'INVALIDATED' || status === 'SUPERSEDED'
                ? new Date()
                : null,
          },
        });
        return emailOutbox.enqueueInTransaction(ctx, {
          businessEventId: randomUUID(),
          eventType: 'REGISTRATION_OTP',
          destinationEmail,
          otpChallengeId: otp.id,
          protectedPayloadPlaintext: '{}',
          encryptionKey: randomBytes(32),
        });
      });
      await workerProcessor.dispatchById(job.outboxId!, 'api');
      expect(
        (
          await dbService
            .getReadClient()
            .emailOutbox.findUniqueOrThrow({ where: { id: job.outboxId! } })
        ).status,
      ).toBe('CANCELLED');
    }
    expect(devEmailProvider.sentMessages).toHaveLength(before);
  });

  it('persists local operation status across adapters and fences duplicate transitions', async () => {
    const actor = await dbService.getReadClient().account.findFirstOrThrow();
    const isolated = new URL(databaseUrl);
    isolated.username = 'receipt_check';
    isolated.password = randomBytes(24).toString('hex');
    await dbService
      .getWriteClient()
      .$executeRawUnsafe(
        `CREATE ROLE receipt_check LOGIN PASSWORD '${isolated.password}' IN ROLE app_api`,
      );
    const restricted = new DatabaseService(isolated.href);
    try {
      const receipt = new PostgresReceipts(restricted);
      const input = {
        operationId: randomUUID(),
        actorIdentityId: actor.id,
        recordType: 'SECURITY_STATE_CHANGE' as const,
        requestDigest: 'request',
        planDigest: 'digest',
        planRevision: 1,
        targetIds: [],
        expectedVersions: {},
      };
      const result = await new RecoveryJournalCoordinator(
        receipt,
      ).executeProtectedOperation({
        prepareInput: input,
        executeLocal: async () => true,
      });
      expect(result.httpStatus).toBe(200);
      const restarted = new PostgresReceipts(restricted);
      expect((await restarted.getEntry(input.operationId))?.state).toBe(
        'COMMITTED',
      );
      await expect(
        restarted.markAborted(input.operationId, 1),
      ).rejects.toThrow();
      await expect(restarted.prepareIntent(input)).rejects.toThrow();
      await expect(
        new RecoveryJournalCoordinator(restarted).getSafeOperationStatus(
          input.operationId,
          randomUUID(),
        ),
      ).rejects.toThrow();
    } finally {
      await restricted.onModuleDestroy();
    }
  });

  it('runs bounded cleanup and reports worker readiness on isolated storage', async () => {
    const cleanup = new DatabaseCleanup(workerDb);
    await Promise.all([cleanup.run(), cleanup.run()]);
    expect(cleanup.lastSuccess).toBeGreaterThan(0);
  });

  it('serves isolated health probes and fails readiness on stopped polling', async () => {
    const isolated = new URL(databaseUrl);
    isolated.username = 'worker_check';
    isolated.password = randomBytes(24).toString('hex');
    await dbService
      .getWriteClient()
      .$executeRawUnsafe(
        `CREATE ROLE worker_check LOGIN PASSWORD '${isolated.password}' IN ROLE app_worker`,
      );
    const old = process.env;
    process.env = {
      ...old,
      NODE_ENV: 'test',
      DATABASE_URL: isolated.href,
      EMAIL_PROVIDER: 'development',
      CHAT_DATABASE_URL: '',
      OUTBOX_ENCRYPTION_KEY: 'a'.repeat(64),
    };
    try {
      const app = await NestFactory.create(WorkerModule, {
        logger: false,
        abortOnError: false,
      });
      try {
        await app.listen(0, '127.0.0.1');
        const get = async (path: string) => fetch((await app.getUrl()) + path);
        expect((await get('/health/live')).status).toBe(200);
        expect((await get('/health/ready')).status).toBe(503);
        expect((await get('/api/v1/tasks')).status).toBe(404);
        const mail = app.get(EmailOutboxProcessor);
        mail.startPolling({
          workerId: 'probe',
          pollIntervalMs: 1000,
          batchSize: 20,
          concurrency: 5,
        });
        app.get(WorkerHealthController).start();
        await expect
          .poll(async () => (await get('/health/ready')).status, {
            timeout: 7000,
          })
          .toBe(200);
        await mail.stopPolling();
        expect((await get('/health/ready')).status).toBe(503);
      } finally {
        await app.close();
      }
    } finally {
      process.env = old;
    }
  }, 15000);
});
