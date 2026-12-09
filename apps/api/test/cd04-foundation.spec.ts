import 'reflect-metadata';
import { randomBytes } from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  Post,
  UsePipes,
  type INestApplication,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { z } from 'zod';
import { AppModule } from '../src/app.module';
import { configureApiApp } from '../src/app.setup';
import { PublicRoute } from '../src/common/decorators/public-route.decorator';
import { RequiredRoles } from '../src/common/decorators/required-roles.decorator';
import { SchemaValidationPipe } from '../src/common/pipes/schema-validation.pipe';
import { CryptographyService } from '../src/infrastructure/cryptography/cryptography.service';
import { sanitizeLogFields } from '../src/infrastructure/logging/log-redaction';
import {
  DevelopmentOnlyInMemoryRecoveryJournalAdapter,
  RecoveryJournalCoordinator,
} from '../src/infrastructure/recovery-journal/recovery-journal-coordinator';
import { LockOrderService } from '../src/infrastructure/transactions/lock-order.service';
import { TransactionRetryService } from '../src/infrastructure/transactions/transaction-retry.service';

@Controller('test-cd04')
class TestCd04Controller {
  @PublicRoute()
  @Post('validate')
  @UsePipes(new SchemaValidationPipe(z.object({ name: z.string().min(2) })))
  validate(@Body() body: { name: string }) {
    return { echo: body.name };
  }

  @RequiredRoles('ADMIN')
  @Get('admin-only')
  adminOnly() {
    return { secret: 'admin' };
  }
}

describe('CD-04 API core infrastructure', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await NestFactory.create(AppModule, { logger: false });
    app = moduleRef;
    configureApiApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('exposes OPS-01 live and OPS-02 ready health endpoints without exposing internals', async () => {
    const live = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .expect(200);
    expect(live.body).toEqual({
      success: true,
      data: { status: 'ok', service: 'api' },
      meta: { requestId: live.headers['x-request-id'] },
    });

    // Without DATABASE_URL configured, readiness fails safely with 503.
    const ready = await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(503);
    expect(ready.body.success).toBe(false);
    expect(ready.body.error.code).toBe('DATABASE_UNAVAILABLE');
    expect(ready.body.meta.requestId).toBe(ready.headers['x-request-id']);
  });

  it('enforces global AuthenticationGuard fail-closed on protected routes and validates Zod schemas', async () => {
    const { Module } = await import('@nestjs/common');
    const { APP_GUARD } = await import('@nestjs/core');
    const { AuthenticationGuard } =
      await import('../src/common/guards/authentication.guard');
    const { RoleGuard } = await import('../src/common/guards/role.guard');

    @Module({
      controllers: [TestCd04Controller],
      providers: [
        { provide: APP_GUARD, useClass: AuthenticationGuard },
        { provide: APP_GUARD, useClass: RoleGuard },
      ],
    })
    class TestHarnessModule {}

    const { LoggerModule } =
      await import('../src/infrastructure/logging/logger.module');
    @Module({ imports: [LoggerModule, TestHarnessModule] })
    class RootHarnessModule {}

    const testApp = await NestFactory.create(RootHarnessModule, {
      logger: false,
    });
    configureApiApp(testApp);
    await testApp.init();

    try {
      const unauth = await request(testApp.getHttpServer())
        .get('/api/v1/test-cd04/admin-only')
        .expect(401);
      expect(unauth.body.error.code).toBe('AUTHENTICATION_REQUIRED');

      const invalid = await request(testApp.getHttpServer())
        .post('/api/v1/test-cd04/validate')
        .send({ name: 'a' })
        .expect(422);
      expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
      expect(invalid.body.error.details[0].field).toBe('name');

      const valid = await request(testApp.getHttpServer())
        .post('/api/v1/test-cd04/validate')
        .send({ name: 'Alice' })
        .expect(201);
      expect(valid.body).toEqual({
        success: true,
        data: { echo: 'Alice' },
        meta: { requestId: valid.headers['x-request-id'] },
      });
    } finally {
      await testApp.close();
    }
  });

  it('provides Argon2id hashing, AES-256-GCM encryption, and HMAC verification', async () => {
    const crypto = new CryptographyService();
    const hash = await crypto.hashPassword('correct horse battery staple');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(
      await crypto.verifyPassword('correct horse battery staple', hash),
    ).toBe(true);
    expect(await crypto.verifyPassword('wrong password value', hash)).toBe(
      false,
    );

    const key = randomBytes(32);
    const cipher = crypto.encryptProtectedPayload(
      JSON.stringify({ otp: '123456' }),
      key,
      2,
    );
    const plain = crypto.decryptProtectedPayload(cipher, (ver) =>
      ver === 2 ? key : undefined,
    );
    expect(JSON.parse(plain.toString('utf8'))).toEqual({ otp: '123456' });

    const mac = crypto.hmacSha256Hex(key, 'scope-data', 'v1');
    expect(crypto.verifyVersionedHmac(key, 'scope-data', mac, 'v1')).toBe(true);
    expect(crypto.verifyVersionedHmac(key, 'tampered', mac, 'v1')).toBe(false);
  });

  it('orders locks deterministically, retries transient failures up to 3 attempts, and redacts logs', async () => {
    const lockOrder = new LockOrderService();
    expect(lockOrder.sortIdsAscending(['b', 'a', 'b', 'c'])).toEqual([
      'a',
      'b',
      'c',
    ]);

    const retry = new TransactionRetryService();
    let calls = 0;
    const outcome = await retry.executeWithRetry(
      async () => {
        calls += 1;
        if (calls < 3) {
          throw { code: '40001' };
        }
        return 'ok';
      },
      { baseDelayMs: 1, randomFn: () => 0 },
    );
    expect(outcome).toBe('ok');
    expect(calls).toBe(3);

    expect(
      sanitizeLogFields({
        password: 'secret',
        otp: '001234',
        remarks: 'private note',
        requestId: 'req-1',
      }),
    ).toEqual({
      password: '[REDACTED]',
      otp: '[REDACTED]',
      remarks: '[REDACTED]',
      requestId: 'req-1',
    });
  });

  it('enforces fail-closed recovery journal semantics and OPS-03 actor isolation', async () => {
    const adapter = new DevelopmentOnlyInMemoryRecoveryJournalAdapter();
    expect(adapter.isProductionDurable).toBe(false);
    const coordinator = new RecoveryJournalCoordinator(adapter);

    const opId = '019c1234-5678-7000-8000-123456789abc';
    const actorId = '019c1234-5678-7000-8000-123456789abd';
    const result = await coordinator.executeProtectedOperation({
      prepareInput: {
        operationId: opId,
        recordType: 'TASK_DELETION',
        actorIdentityId: actorId,
        requestDigest: 'digest-1',
        planRevision: 1,
        planDigest: 'plan-1',
        targetIds: ['task-1'],
        expectedVersions: { 'task-1': 1 },
      },
      executeLocal: async () => ({ deleted: true }),
    });
    expect(result.httpStatus).toBe(200);
    expect(result.operationStatus.state).toBe('COMMITTED');

    const ownStatus = await coordinator.getSafeOperationStatus(opId, actorId);
    expect(ownStatus.state).toBe('COMMITTED');

    await expect(
      coordinator.getSafeOperationStatus(
        opId,
        '019c1234-5678-7000-8000-999999999999',
      ),
    ).rejects.toMatchObject({ code: 'OPERATION_NOT_FOUND', httpStatus: 404 });
  });
});
