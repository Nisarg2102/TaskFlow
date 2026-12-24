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
import {
  hashPasswordArgon2id,
  seedSystemAccounts,
} from '../../packages/database/prisma/seed/system-accounts.seed';
import { createManagedDatabaseClient } from '../../packages/database/src';
import { AppModule } from '../../apps/api/src/app.module';
import { configureApiApp } from '../../apps/api/src/app.setup';
import {
  GoogleOidcService,
  type GoogleOidcClient,
} from '../../apps/api/src/modules/auth/google-oidc.service';
import { WorkerDatabaseService } from '../../apps/worker/src/infrastructure/database/worker-database.service';
import { WorkerLoggerService } from '../../apps/worker/src/infrastructure/logging/worker-logger.service';
import { EmailOutboxProcessor } from '../../apps/worker/src/jobs/email-delivery/email-outbox.processor';
import { EmailOutboxWorkerRepository } from '../../apps/worker/src/jobs/email-delivery/email-outbox.repository';
import { EmailRetryService } from '../../apps/worker/src/jobs/email-delivery/email-retry.service';
import { EmailTemplateRenderer } from '../../apps/worker/src/jobs/email-delivery/email-template.renderer';
import type {
  EmailProvider,
  SendEmailRequest,
  SendEmailResult,
} from '../../apps/worker/src/providers/email/email-provider.interface';

const execFileAsync = promisify(execFile);

class CapturingEmailProvider implements EmailProvider {
  readonly isProductionProvider = false;
  readonly messages: SendEmailRequest[] = [];

  async send(req: SendEmailRequest): Promise<SendEmailResult> {
    this.messages.push(req);
    return {
      outcome: 'ACCEPTED',
      providerMessageId: `cap-${this.messages.length}`,
      statusCode: 202,
    };
  }
}

function extractOtpFromHtml(html: string): string {
  const match = />([0-9]{6})<\/p>/.exec(html);
  if (!match) {
    throw new Error(`Could not find 6-digit OTP in email HTML: ${html}`);
  }
  return match[1]!;
}

describe('BATCH-02 end-to-end auth, registration, recovery, profile, and employee flows on PostgreSQL 18', () => {
  let container: Awaited<ReturnType<GenericContainer['start']>>;
  let app: INestApplication;
  let workerDb: WorkerDatabaseService;
  let workerProcessor: EmailOutboxProcessor;
  let capturingEmail: CapturingEmailProvider;
  let databaseUrl: string;
  let prevDatabaseUrl: string | undefined;

  const testAdminPassword = `TestAdmin!${randomBytes(12).toString('base64url')}`;
  const testHeadPassword = `TestHead!${randomBytes(12).toString('base64url')}`;

  const mockGoogleIdentities: Record<
    string,
    { issuer: string; subject: string; email: string; name: string }
  > = {
    'code-collision': {
      issuer: 'https://accounts.google.com',
      subject: 'sub-collision-1',
      email: 'admin.test@tasky.local', // collides with seeded local Admin!
      name: 'Collision Attempt',
    },
    'code-fresh-google': {
      issuer: 'https://accounts.google.com',
      subject: 'sub-fresh-google-2',
      email: 'google.member@tasky.test',
      name: 'Google Member',
    },
  };

  beforeAll(async () => {
    const password = randomBytes(24).toString('hex');
    container = await new GenericContainer('postgres:18')
      .withEnvironment({
        POSTGRES_DB: 'tasky_batch02_test',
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
    databaseUrl = `postgresql://postgres:${password}@${host}:${port}/tasky_batch02_test`;
    prevDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = databaseUrl;

    const databasePkgDir = resolve(__dirname, '../../packages/database');
    await execFileAsync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      cwd: databasePkgDir,
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });

    const seedClient = createManagedDatabaseClient({
      connectionString: databaseUrl,
    });
    await seedSystemAccounts(seedClient.prisma, {
      admin: {
        fullName: 'Test System Admin',
        email: 'admin.test@tasky.local',
        passwordHash: await hashPasswordArgon2id(testAdminPassword),
      },
      head: {
        fullName: 'Test System Head',
        email: 'head.test@tasky.local',
        passwordHash: await hashPasswordArgon2id(testHeadPassword),
      },
    });
    await seedClient.disconnect();

    const customGoogleClient: GoogleOidcClient = {
      buildAuthorizationUrl: ({ state }) =>
        `https://accounts.google.test/o/oauth2/v2/auth?state=${state}`,
      exchangeAndVerify: async ({ code }) => {
        const entry = mockGoogleIdentities[code];
        if (!entry) {
          throw new Error(`Unknown test OAuth code ${code}`);
        }
        return {
          issuer: entry.issuer,
          subject: entry.subject,
          email: entry.email,
          emailVerified: true,
          authTimeEpochSeconds: Math.floor(Date.now() / 1000),
          fullName: entry.name,
        };
      },
    };

    app = await NestFactory.create(AppModule, { logger: false });
    app.get(GoogleOidcService).setOidcClient(customGoogleClient);
    configureApiApp(app);
    await app.init();

    workerDb = new WorkerDatabaseService(databaseUrl);
    capturingEmail = new CapturingEmailProvider();
    workerProcessor = new EmailOutboxProcessor(
      new EmailOutboxWorkerRepository(workerDb),
      new EmailRetryService(),
      workerDb,
      new WorkerLoggerService(),
      capturingEmail,
      new EmailTemplateRenderer(undefined, 'test'),
    );
  });

  afterAll(async () => {
    if (prevDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = prevDatabaseUrl;
    }
    if (app) await app.close();
    if (workerDb) await workerDb.onModuleDestroy();
    if (container) await container.stop();
  });

  it('executes full OTP registration, durable failures, rejection without reason leak, reapplication, approval session revocation, login, recovery, profile, and employee management', async () => {
    const server = app.getHttpServer();
    const applicantAgent = request.agent(server);
    const adminAgent = request.agent(server);

    // 1. Pre-auth CSRF & Registration OTP request
    const applicantCsrfRes = await applicantAgent
      .get('/api/v1/auth/csrf')
      .expect(200);
    const applicantCsrf = applicantCsrfRes.body.data.csrfToken as string;

    const initialOtp = await applicantAgent
      .post('/api/v1/registration/email/otp')
      .set('X-CSRF-Token', applicantCsrf)
      .send({ email: 'priya.hod@tasky.test' })
      .expect(200);

    expect(initialOtp.body.data.accepted).toBe(true);

    // Worker claims and decrypts registration OTP email
    await workerProcessor.runPollCycle('worker-b2-1');
    const regOtpEmail = capturingEmail.messages.find(
      (m) =>
        m.to === 'priya.hod@tasky.test' && m.subject.includes('Verification'),
    );
    expect(regOtpEmail).toBeTruthy();
    const regOtp = extractOtpFromHtml(regOtpEmail!.html);

    // 2. Wrong OTP records failed_attempts durably without consuming or cancelling error
    await applicantAgent
      .post('/api/v1/registration/email/verify')
      .set('X-CSRF-Token', applicantCsrf)
      .send({ otp: '000000' })
      .expect(422);

    const prismaCheck = createManagedDatabaseClient({
      connectionString: databaseUrl,
    });
    const failedChallenge =
      await prismaCheck.prisma.otpChallenge.findFirstOrThrow({
        where: { destinationEmail: 'priya.hod@tasky.test' },
        orderBy: { createdAt: 'desc' },
      });
    expect(failedChallenge.failedAttempts).toBe(1);
    expect(failedChallenge.status).toBe('ACTIVE');

    // 3. Correct OTP verifies cleanly and sets 5-min split proof
    await applicantAgent
      .post('/api/v1/registration/email/verify')
      .set('X-CSRF-Token', applicantCsrf)
      .send({ otp: regOtp })
      .expect(200);

    // Reject ADMIN/HEAD role escalation attempt
    await applicantAgent
      .post('/api/v1/registration')
      .set('X-CSRF-Token', applicantCsrf)
      .set('Idempotency-Key', randomUUID())
      .send({
        fullName: 'Priya Nair',
        email: 'priya.hod@tasky.test',
        password: 'PriyaSecurePassword#2026',
        requestedRole: 'ADMIN',
      })
      .expect(422);

    // Valid HOD registration submission + idempotent replay check
    const regIdemKey = randomUUID();
    const regCreateRes = await applicantAgent
      .post('/api/v1/registration')
      .set('X-CSRF-Token', applicantCsrf)
      .set('Idempotency-Key', regIdemKey)
      .send({
        fullName: 'Priya Nair',
        email: 'priya.hod@tasky.test',
        password: 'PriyaSecurePassword#2026',
        requestedRole: 'HOD',
      })
      .expect(201);
    const req1Id = regCreateRes.body.data.registration.id as string;
    expect(regCreateRes.body.data.registration.requestId).toBe('REQ-000001');

    // Restricted applicant is blocked from employee endpoints
    await applicantAgent.get('/api/v1/employees').expect(403);

    const checkExisting = async (status: string) => {
      const visitor = request.agent(server);
      const csrf = await visitor.get('/api/v1/auth/csrf').expect(200);
      const result = await visitor
        .post('/api/v1/registration/email/otp')
        .set('X-CSRF-Token', csrf.body.data.csrfToken)
        .send({ email: 'PRIYA.HOD@tasky.test' })
        .expect(200);
      expect(result.body.data).toEqual({ accepted: false, status });
      expect(
        await prismaCheck.prisma.emailOutbox.count({
          where: {
            eventType: 'REGISTRATION_OTP',
            destinationEmail: 'priya.hod@tasky.test',
          },
        }),
      ).toBe(1);
    };
    await checkExisting('PENDING');
    // Applicant can inspect own pending registration
    const myPending = await applicantAgent
      .get('/api/v1/registration/me')
      .expect(200);
    expect(myPending.body.data.status).toBe('PENDING');
    expect(myPending.body.data.canReapply).toBe(false);

    // 4. Seeded Admin logs in and rejects first request with private reason
    const adminCsrfRes = await adminAgent.get('/api/v1/auth/csrf').expect(200);
    const adminLoginRes = await adminAgent
      .post('/api/v1/auth/login')
      .set('X-CSRF-Token', adminCsrfRes.body.data.csrfToken)
      .send({
        email: 'admin.test@tasky.local',
        password: testAdminPassword,
      })
      .expect(200);
    const adminToken = adminLoginRes.body.data.csrfToken as string;

    expect(
      await prismaCheck.prisma.notification.count({
        where: {
          destinationRegistrationId: req1Id,
          eventType: 'REGISTRATION_SUBMITTED',
        },
      }),
    ).toBe(2);
    const inbox = await adminAgent
      .get('/api/v1/notifications/recent')
      .expect(200);
    expect(inbox.body.data.items).toContainEqual(
      expect.objectContaining({ eventType: 'REGISTRATION_SUBMITTED' }),
    );
    const detail = await adminAgent
      .get(`/api/v1/registration-requests/${req1Id}`)
      .expect(200);
    expect(detail.body.data).toMatchObject({ id: req1Id, status: 'PENDING' });
    const listRes = await adminAgent
      .get('/api/v1/registration-requests?status=PENDING')
      .expect(200);
    expect(listRes.body.data.items.length).toBeGreaterThanOrEqual(1);

    await adminAgent
      .post(`/api/v1/registration-requests/${req1Id}/reject`)
      .set('X-CSRF-Token', adminToken)
      .set('Idempotency-Key', randomUUID())
      .send({ expectedVersion: '1', reason: 'INTERNAL ONLY DUPLICATE NOTE' })
      .expect(200);

    await workerProcessor.runPollCycle('worker-b2-1');
    const rejEmail = capturingEmail.messages.find(
      (m) =>
        m.to === 'priya.hod@tasky.test' && m.subject.includes('Update on Your'),
    );
    expect(rejEmail).toBeTruthy();
    expect(rejEmail!.html).not.toContain('INTERNAL ONLY DUPLICATE NOTE');

    await checkExisting('REJECTED');
    // 5. Rejected applicant inspects reason on /registration/me and reapplies
    const myRejected = await applicantAgent
      .get('/api/v1/registration/me')
      .expect(200);
    expect(myRejected.body.data.rejectionReason).toBe(
      'INTERNAL ONLY DUPLICATE NOTE',
    );
    expect(myRejected.body.data.canReapply).toBe(true);

    const applicantEmpCsrf = (
      await applicantAgent.get('/api/v1/auth/csrf').expect(200)
    ).body.data.csrfToken as string;

    const reapplyRes = await applicantAgent
      .post('/api/v1/registration/reapply')
      .set('X-CSRF-Token', applicantEmpCsrf)
      .send({ fullName: 'Priya Nair Updated', requestedRole: 'HOD' })
      .expect(201);
    const req2Id = reapplyRes.body.data.registration.id as string;
    expect(reapplyRes.body.data.registration.requestId).toBe('REQ-000002');

    // History returns both attempts grouped by permanent identity
    const historyRes = await adminAgent
      .get(`/api/v1/registration-requests/${req2Id}/history`)
      .expect(200);
    expect(historyRes.body.data.items).toHaveLength(2);

    // 6. Admin approves REQ-000002 -> atomically revokes restricted applicant session (CONFLICT-REG-003)
    const approveRes = await adminAgent
      .post(`/api/v1/registration-requests/${req2Id}/approve`)
      .set('X-CSRF-Token', adminToken)
      .set('Idempotency-Key', randomUUID())
      .send({ expectedVersion: '1' })
      .expect(200);
    expect(approveRes.body.data.status).toBe('APPROVED');
    await checkExisting('ACTIVE');

    await applicantAgent.get('/api/v1/registration/me').expect(401);

    // 7. Approved HOD signs in fresh as EMPLOYEE and verifies RBAC isolation
    const hodAgent = request.agent(server);
    const hodCsrf = (await hodAgent.get('/api/v1/auth/csrf').expect(200)).body
      .data.csrfToken as string;
    const hodLogin = await hodAgent
      .post('/api/v1/auth/login')
      .set('X-CSRF-Token', hodCsrf)
      .send({
        email: 'priya.hod@tasky.test',
        password: 'PriyaSecurePassword#2026',
      })
      .expect(200);
    expect(hodLogin.body.data.sessionScope).toBe('EMPLOYEE');
    const priyaId = hodLogin.body.data.account.id as string;
    const hodToken = hodLogin.body.data.csrfToken as string;

    // HOD cannot open Admin/Head Employee Management or edit own profile name
    await hodAgent.get('/api/v1/employees').expect(403);
    await hodAgent
      .patch('/api/v1/profile/name')
      .set('X-CSRF-Token', hodToken)
      .send({ fullName: 'Self Rename', expectedVersion: '3' })
      .expect(403);

    // 8. Admin enforces protected-account rule on HEAD, edits HOD name, and initiates HOD email change after reauth
    const headAccount = await prismaCheck.prisma.account.findFirstOrThrow({
      where: { role: 'HEAD', isSystemAccount: true },
    });

    await adminAgent
      .patch(`/api/v1/employees/${headAccount.id}/name`)
      .set('X-CSRF-Token', adminToken)
      .send({ fullName: 'Hacked Head', expectedVersion: headAccount.version })
      .expect(403);

    const hodDetail = await adminAgent
      .get(`/api/v1/employees/${priyaId}`)
      .expect(200);
    expect(hodDetail.body.data.workload.activeTotal).toBe(0);

    const updatedHod = await adminAgent
      .patch(`/api/v1/employees/${priyaId}/name`)
      .set('X-CSRF-Token', adminToken)
      .send({
        fullName: 'Priya Nair Official',
        expectedVersion: hodDetail.body.data.version,
      })
      .expect(200);

    // Initiating email change requires recent reauthentication
    await adminAgent
      .post(`/api/v1/employees/${priyaId}/email-change`)
      .set('X-CSRF-Token', adminToken)
      .send({
        newEmail: 'priya.new@tasky.test',
        expectedVersion: updatedHod.body.data.version,
      })
      .expect(403);

    const reauthRes = await adminAgent
      .post('/api/v1/auth/reauthenticate')
      .set('X-CSRF-Token', adminToken)
      .send({ password: testAdminPassword })
      .expect(200);
    const rotatedAdminToken = reauthRes.headers['x-csrf-token'] as string;
    expect(rotatedAdminToken).not.toBe(adminToken);

    const initiatedChange = await adminAgent
      .post(`/api/v1/employees/${priyaId}/email-change`)
      .set('X-CSRF-Token', rotatedAdminToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        newEmail: 'priya.new@tasky.test',
        expectedVersion: updatedHod.body.data.version,
      })
      .expect(201);
    const changeId = initiatedChange.body.data.id as string;

    await workerProcessor.runPollCycle('worker-b2-1');
    const emailChangeMsg = capturingEmail.messages.find(
      (m) =>
        m.to === 'priya.new@tasky.test' && m.subject.includes('Email Change'),
    );
    expect(emailChangeMsg).toBeTruthy();
    const changeOtp = extractOtpFromHtml(emailChangeMsg!.html);

    const pendingEmail = await hodAgent
      .get('/api/v1/profile/email-change')
      .expect(200);
    expect(pendingEmail.body.data.id).toBe(changeId);
    const cooldown = await hodAgent
      .post(`/api/v1/profile/email-change/${changeId}/otp`)
      .set('X-CSRF-Token', hodToken)
      .expect(429);
    expect(cooldown.body.error.code).toBe('OTP_RESEND_COOLDOWN');
    // Manager cannot verify the employee's email change
    await adminAgent
      .post(`/api/v1/profile/email-change/${changeId}/verify`)
      .set('X-CSRF-Token', rotatedAdminToken)
      .send({ otp: changeOtp })
      .expect(403);

    // Affected employee verifies and commits email change -> sessions revoked & dual alerts sent
    await hodAgent
      .post(`/api/v1/profile/email-change/${changeId}/verify`)
      .set('X-CSRF-Token', hodToken)
      .send({ otp: changeOtp })
      .expect(200);

    await hodAgent.get('/api/v1/auth/session').expect(401);

    // 9. Password recovery updates credentials with updated email & revokes sessions
    const recCsrf = (await hodAgent.get('/api/v1/auth/csrf').expect(200)).body
      .data.csrfToken as string;
    await hodAgent
      .post('/api/v1/auth/password-recovery/otp')
      .set('X-CSRF-Token', recCsrf)
      .send({ email: 'priya.new@tasky.test' })
      .expect(200);

    await workerProcessor.runPollCycle('worker-b2-1');
    const recEmailMsg = capturingEmail.messages.find(
      (m) =>
        m.to === 'priya.new@tasky.test' &&
        m.subject.includes('Password Recovery'),
    );
    expect(recEmailMsg).toBeTruthy();
    const recOtp = extractOtpFromHtml(recEmailMsg!.html);

    await hodAgent
      .post('/api/v1/auth/password-recovery/verify')
      .set('X-CSRF-Token', recCsrf)
      .send({ otp: recOtp })
      .expect(200);

    await hodAgent
      .post('/api/v1/auth/password-recovery/reset')
      .set('X-CSRF-Token', recCsrf)
      .send({ newPassword: 'PriyaResetPassword!2026' })
      .expect(200);

    const newLoginRes = await hodAgent
      .post('/api/v1/auth/login')
      .set('X-CSRF-Token', recCsrf)
      .send({
        email: 'priya.new@tasky.test',
        password: 'PriyaResetPassword!2026',
      })
      .expect(200);
    expect(newLoginRes.body.data.account.fullName).toBe('Priya Nair Official');

    // 10. Google OAuth email collision NEVER auto-links to existing local admin@tasky.local
    const googleCollisionAgent = request.agent(server);
    const startCollision = await googleCollisionAgent
      .get('/api/v1/auth/google?intent=LOGIN')
      .expect(302);
    const collisionState = new URL(
      startCollision.headers.location!,
    ).searchParams.get('state')!;
    const collisionCallback = await googleCollisionAgent
      .get(
        `/api/v1/auth/google/callback?code=code-collision&state=${encodeURIComponent(collisionState)}`,
      )
      .expect(302);
    expect(collisionCallback.headers.location).toContain(
      '/login?error=use_existing_login',
    );
    const adminGoogleLinkCount = await prismaCheck.prisma.googleIdentity.count({
      where: { providerSubject: 'sub-collision-1' },
    });
    expect(adminGoogleLinkCount).toBe(0);

    const ownProfile = await adminAgent.get('/api/v1/profile').expect(200);
    expect(ownProfile.body.data.role).toBe('ADMIN');
    const ownChange = await adminAgent
      .post('/api/v1/profile/email-change')
      .set('X-CSRF-Token', rotatedAdminToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        newEmail: 'admin.updated@tasky.test',
        expectedVersion: ownProfile.body.data.version,
      })
      .expect(201);
    expect(ownChange.body.data.status).toBe('PENDING');
    const googleAgent = request.agent(server);
    const csrf = (await googleAgent.get('/api/v1/auth/csrf').expect(200)).body
      .data.csrfToken;
    const start = await googleAgent
      .get('/api/v1/auth/google?intent=REGISTRATION')
      .expect(302);
    const state = new URL(start.headers.location!).searchParams.get('state');
    const callback = await googleAgent
      .get('/api/v1/auth/google/callback')
      .query({ code: 'code-fresh-google', state })
      .expect(302);
    expect(callback.headers.location).toContain('/register?mode=google');
    const completed = await googleAgent
      .post('/api/v1/registration/google/complete')
      .set('X-CSRF-Token', csrf)
      .send({ fullName: 'Google Member', requestedRole: 'MEMBER' })
      .expect(201);
    expect(completed.body.data.registration.status).toBe('PENDING');
    const session = await googleAgent.get('/api/v1/auth/session').expect(200);
    expect(session.body.data.sessionScope).toBe('RESTRICTED_APPLICANT');
    await googleAgent.get('/api/v1/employees').expect(403);
    await googleAgent
      .post('/api/v1/auth/google/link')
      .set('X-CSRF-Token', session.headers['x-csrf-token']!)
      .send({ intent: 'LINK' })
      .expect(403);
    await adminAgent
      .post(
        `/api/v1/registration-requests/${completed.body.data.registration.id}/approve`,
      )
      .set('X-CSRF-Token', rotatedAdminToken)
      .set('Idempotency-Key', randomUUID())
      .send({ expectedVersion: '1' })
      .expect(200);
    await googleAgent.get('/api/v1/auth/session').expect(401);
    const login = await googleAgent
      .get('/api/v1/auth/google?intent=LOGIN')
      .expect(302);
    const loginCallback = await googleAgent
      .get('/api/v1/auth/google/callback')
      .query({
        code: 'code-fresh-google',
        state: new URL(login.headers.location!).searchParams.get('state'),
      })
      .expect(302);
    expect(loginCallback.headers.location).toContain('/dashboard');
    const reauthStart = await googleAgent
      .get('/api/v1/auth/google/reauthenticate')
      .expect(302);
    const reauthCallback = await googleAgent
      .get('/api/v1/auth/google/reauthenticate')
      .query({
        code: 'code-fresh-google',
        state: new URL(reauthStart.headers.location!).searchParams.get('state'),
      })
      .expect(302);
    expect(reauthCallback.headers.location).toContain(
      '/profile?reauthenticated=true',
    );
    const sessionToken = (
      await googleAgent.get('/api/v1/auth/csrf').expect(200)
    ).body.data.csrfToken;
    await googleAgent
      .post('/api/v1/auth/logout')
      .set('X-CSRF-Token', sessionToken)
      .expect(204);
    await googleAgent.get('/api/v1/auth/session').expect(401);
    const sendChange = (endpoint: string, body: Record<string, string>) =>
      adminAgent
        .post('/api/v1/profile/password/' + endpoint)
        .set('X-CSRF-Token', rotatedAdminToken)
        .send(body);
    const {
      body: {
        data: { challengeId },
      },
    } = await sendChange('otp', {}).expect(200);
    const newPassword = randomBytes(24).toString('hex');
    const changeBody = {
      challengeId,
      newPassword,
      confirmNewPassword: newPassword,
    };
    expect((await sendChange('change', changeBody)).body.error.code).toBe(
      'INVALID_VERIFICATION_PROOF',
    );
    await workerProcessor.runPollCycle('worker-b2-1');
    const msg = capturingEmail.messages.find((m) =>
      m.subject.includes('Password Change Code'),
    );
    expect(msg).toBeTruthy();
    const otp = extractOtpFromHtml(msg!.html);
    expect(
      (
        await sendChange('verify', {
          challengeId,
          otp: otp === '000000' ? '111111' : '000000',
        })
      ).status,
    ).toBeGreaterThanOrEqual(400);
    await sendChange('verify', { challengeId, otp }).expect(200);
    expect(
      (await sendChange('verify', { challengeId, otp })).status,
    ).toBeGreaterThanOrEqual(400);
    expect(
      (
        await sendChange('change', {
          ...changeBody,
          confirmNewPassword: newPassword + 'x',
        })
      ).status,
    ).toBeGreaterThanOrEqual(400);
    const passwordChange = await sendChange('change', changeBody).expect(200);
    expect(passwordChange.body.data.changed).toBe(true);
    await adminAgent.get('/api/v1/auth/session').expect(401);

    await prismaCheck.disconnect();
  }, 30_000);
});
