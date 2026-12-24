import { DevelopmentOnlyInMemoryRecoveryJournalAdapter } from '../../apps/api/src/infrastructure/recovery-journal/recovery-journal-coordinator';
import 'reflect-metadata';
import { GoogleOidcService } from '../../apps/api/src/modules/auth/google-oidc.service';
import { execFile } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { GenericContainer, Wait } from 'testcontainers';
import { vi, afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../../apps/api/src/app.module';
import { configureApiApp } from '../../apps/api/src/app.setup';
import {
  hashPasswordArgon2id,
  seedSystemAccounts,
} from '../../packages/database/prisma/seed/system-accounts.seed';
import {
  createManagedDatabaseClient,
  type EmployeeRole,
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

interface LoggedInActor {
  readonly id: string;
  readonly email: string;
  readonly agent: ReturnType<typeof request.agent>;
  csrfToken: string;
}

describe('BATCH-05 Role Dashboards, CR-001 analytics, and Workload isolation on PostgreSQL 18', () => {
  let container: Awaited<ReturnType<GenericContainer['start']>>;
  let app: INestApplication;
  let dbClient: ReturnType<typeof createManagedDatabaseClient>;
  let databaseUrl: string;
  let prevDatabaseUrl: string | undefined;

  const adminPass = `TestAdmin!${randomBytes(12).toString('base64url')}`;
  const headPass = `TestHead!${randomBytes(12).toString('base64url')}`;
  const employeePass = `TestEmp!${randomBytes(12).toString('base64url')}`;

  let adminActor: LoggedInActor;
  let headActor: LoggedInActor;
  let hod1Actor: LoggedInActor;
  let hod2Actor: LoggedInActor;
  let member1Actor: LoggedInActor;
  let member2Actor: LoggedInActor;

  async function loginEmployee(
    email: string,
    password: string,
    id: string,
  ): Promise<LoggedInActor> {
    const agent = request.agent(app.getHttpServer());
    const csrfRes = await agent.get('/api/v1/auth/csrf').expect(200);
    const csrfToken = csrfRes.body.data.csrfToken as string;
    const loginRes = await agent
      .post('/api/v1/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email, password })
      .expect(200);
    const updatedCsrf =
      (loginRes.headers['x-csrf-token'] as string | undefined) ?? csrfToken;
    return { id, email, agent, csrfToken: updatedCsrf };
  }

  beforeAll(async () => {
    const pgPassword = randomBytes(24).toString('hex');
    container = await new GenericContainer('postgres:18')
      .withEnvironment({
        POSTGRES_DB: 'tasky_batch05_test',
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
    databaseUrl = `postgresql://postgres:${pgPassword}@${host}:${port}/tasky_batch05_test`;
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
        fullName: 'Test Admin',
        email: 'admin.b05@tasky.local',
        passwordHash: await hashPasswordArgon2id(adminPass),
      },
      head: {
        fullName: 'Test Head',
        email: 'head.b05@tasky.local',
        passwordHash: await hashPasswordArgon2id(headPass),
      },
    });

    const adminRow = await dbClient.prisma.account.findFirstOrThrow({
      where: { role: 'ADMIN', isSystemAccount: true },
    });
    const headRow = await dbClient.prisma.account.findFirstOrThrow({
      where: { role: 'HEAD', isSystemAccount: true },
    });

    const empHash = await hashPasswordArgon2id(employeePass);
    async function seedEmployee(
      fullName: string,
      email: string,
      role: EmployeeRole,
    ): Promise<string> {
      return dbClient.prisma.$transaction(async (tx) => {
        const now = new Date();
        const identity = await tx.accountIdentity.create({
          data: { createdAt: now },
        });
        await tx.account.create({
          data: {
            id: identity.id,
            fullName,
            email,
            normalizedEmail: email.trim().toLowerCase(),
            role,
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
    }

    const hod1Id = await seedEmployee('HOD One', 'hod1.b05@tasky.local', 'HOD');
    const hod2Id = await seedEmployee('HOD Two', 'hod2.b05@tasky.local', 'HOD');
    const member1Id = await seedEmployee(
      'Member One',
      'member1.b05@tasky.local',
      'MEMBER',
    );
    const member2Id = await seedEmployee(
      'Member Two',
      'member2.b05@tasky.local',
      'MEMBER',
    );

    app = await NestFactory.create(AppModule, { logger: false });
    configureApiApp(app);
    await app.init();

    adminActor = await loginEmployee(adminRow.email, adminPass, adminRow.id);
    headActor = await loginEmployee(headRow.email, headPass, headRow.id);
    hod1Actor = await loginEmployee(
      'hod1.b05@tasky.local',
      employeePass,
      hod1Id,
    );
    hod2Actor = await loginEmployee(
      'hod2.b05@tasky.local',
      employeePass,
      hod2Id,
    );
    member1Actor = await loginEmployee(
      'member1.b05@tasky.local',
      employeePass,
      member1Id,
    );
    member2Actor = await loginEmployee(
      'member2.b05@tasky.local',
      employeePass,
      member2Id,
    );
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

  it('enforces CR-001 management active-only aggregation, preserves Member personal completion metrics, and isolates workload across roles', async () => {
    // 1. Seed a pending registration attempt & PENDING account so DASH-09 counts pendingAttempts = 1 and DASH-10 excludes it from totalActiveEmployees
    await dbClient.prisma.$transaction(async (tx) => {
      const now = new Date();
      const pendingIdentity = await tx.accountIdentity.create({
        data: { createdAt: now },
      });
      await tx.account.create({
        data: {
          id: pendingIdentity.id,
          fullName: 'Pending Applicant',
          email: 'applicant.b05@tasky.local',
          normalizedEmail: 'applicant.b05@tasky.local',
          role: null,
          status: 'PENDING',
          emailVerifiedAt: now,
          activatedAt: null,
        },
      });
      await tx.registrationRequest.create({
        data: {
          readableRequestId: 'REQ-000001',
          applicantIdentityId: pendingIdentity.id,
          fullName: 'Pending Applicant',
          email: 'applicant.b05@tasky.local',
          requestedRole: 'MEMBER',
          status: 'PENDING',
          createdAt: now,
        },
      });
    });

    // 2. Admin assigns a task to Head (tests Recently Assigned to Me on Head) & a personal task to HOD One (visible to Head in Workload)
    await adminActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Head Strategic Review',
        entityName: 'Apex Energy',
        taskDate: '2026-12-09',
        description: 'Assigned to Head',
        priority: 'URGENT',
        assigneeId: headActor.id,
      })
      .expect(201);

    await adminActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Confidential HOD Task',
        entityName: 'Secret Holdings',
        taskDate: '2026-12-09',
        description: 'Visible to authorized managers',
        priority: 'NORMAL',
        assigneeId: hod1Actor.id,
      })
      .expect(201);

    // 3. Head assigns active task to Member One; HOD One assigns a task to Member One (which completes!)
    await headActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', headActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Active Member Filing',
        entityName: 'Apex Energy',
        taskDate: '2026-12-09',
        description: 'Active task assigned by Head',
        priority: 'NORMAL',
        assigneeId: member1Actor.id,
      })
      .expect(201);

    const compTaskRes = await hod1Actor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hod1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Member One Completed Return',
        entityName: 'Gamma Retail',
        taskDate: '2026-12-09',
        description: 'Rejected once then accepted',
        priority: 'NORMAL',
        assigneeId: member1Actor.id,
      })
      .expect(201);
    const compTaskId = compTaskRes.body.data.id as string;

    // Member One opens, submits, HOD One rejects -> Member reopens -> submits again -> HOD accepts (2 submissions on 1 task -> SUBMISSION_DATE filter must NOT multiply count!)
    await member1Actor.agent
      .post(`/api/v1/tasks/${compTaskId}/open`)
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .send({ expectedVersion: 1 })
      .expect(200);

    const sub1 = await member1Actor.agent
      .post(`/api/v1/tasks/${compTaskId}/completions`)
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({ remarks: 'First submission', expectedVersion: 2 })
      .expect(201);

    await hod1Actor.agent
      .post(
        `/api/v1/tasks/${compTaskId}/completions/${sub1.body.data.submissionId}/reject`,
      )
      .set('X-CSRF-Token', hod1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        instructions: 'Add supporting schedule',
        expectedTaskVersion: 3,
        expectedSubmissionVersion: 1,
      })
      .expect(200);

    await member1Actor.agent
      .post(`/api/v1/tasks/${compTaskId}/open`)
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .send({ expectedVersion: 4 })
      .expect(200);

    const sub2 = await member1Actor.agent
      .post(`/api/v1/tasks/${compTaskId}/completions`)
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({ remarks: 'Schedule attached', expectedVersion: 5 })
      .expect(201);

    await hod1Actor.agent
      .post(
        `/api/v1/tasks/${compTaskId}/completions/${sub2.body.data.submissionId}/accept`,
      )
      .set('X-CSRF-Token', hod1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        expectedTaskVersion: 6,
        expectedSubmissionVersion: 1,
      })
      .expect(200);

    // 4. Member One raises a private query on active Head -> Member One task
    const activeTaskForQuery = await dbClient.prisma.task.findFirstOrThrow({
      where: { entityName: 'APEX ENERGY', currentAssigneeId: member1Actor.id },
    });
    await member1Actor.agent
      .post(`/api/v1/tasks/${activeTaskForQuery.id}/open`)
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .send({ expectedVersion: 1 })
      .expect(200);

    await member1Actor.agent
      .post(`/api/v1/tasks/${activeTaskForQuery.id}/queries`)
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        message: 'Please clarify entity registration number.',
        expectedTaskVersion: 2,
      })
      .expect(201);

    // 5. DASH-01..13 Checks
    // Admin Overview: active = 3 (Head urgent, HOD confidential, Member active), COMPLETED excluded
    const adminOverview = await adminActor.agent
      .get('/api/v1/dashboard/overview')
      .expect(200);
    expect(adminOverview.body.data.totalTasks).toBe(3);
    for (const [account, personal, organization] of [
      [adminActor, 2, 3],
      [headActor, 2, 3],
      [hod1Actor, 1, 3],
      [hod2Actor, 0, 3],
      [member1Actor, 1, 1],
    ] as const) {
      const mine = await account.agent
        .get('/api/v1/dashboard/overview?ownership=INVOLVED')
        .expect(200);
      expect(mine.body.data.unfinishedTasks).toBe(personal);
      const log = await account.agent
        .get('/api/v1/tasks?view=active&pageSize=1')
        .expect(200);
      expect(log.body.data.pagination.totalItems).toBe(organization);
      const counts = log.body.data.summary;
      expect(
        counts.ASSIGNED +
          counts.IN_PROGRESS +
          counts.UNDER_REVIEW +
          counts.REOPENED,
      ).toBe(organization);
    }
    expect(adminOverview.body.data.unfinishedTasks).toBe(3);
    expect(adminOverview.body.data.statusCounts.completed).toBeUndefined();
    expect(adminOverview.body.data.assignedToMeCount).toBeUndefined();

    // Admin management filter rejects status=COMPLETED & dateType=APPROVAL_DATE
    await adminActor.agent
      .get('/api/v1/dashboard/overview?status=COMPLETED')
      .expect(422);
    await adminActor.agent
      .get('/api/v1/dashboard/overview?dateType=APPROVAL_DATE')
      .expect(422);
    await adminActor.agent
      .get('/api/v1/dashboard/recent-tasks?scope=assigned-to-me')
      .expect(422);

    // Member Overview preserves completed count & APPROVAL_DATE / SUBMISSION_DATE deduplication
    const memberOverview = await member1Actor.agent
      .get('/api/v1/dashboard/overview')
      .expect(200);
    expect(memberOverview.body.data.unfinishedTasks).toBe(1);
    expect(memberOverview.body.data.statusCounts.completed).toBe(1);
    expect(memberOverview.body.data.totalTasks).toBe(2);

    const todayKolkata = new Date(Date.now() + 330 * 60_000)
      .toISOString()
      .slice(0, 10);
    const memberSubFiltered = await member1Actor.agent
      .get(
        `/api/v1/dashboard/overview?dateType=SUBMISSION_DATE&dateFrom=${todayKolkata}&dateTo=${todayKolkata}`,
      )
      .expect(200);
    expect(memberSubFiltered.body.data.statusCounts.completed).toBe(1);

    // DASH-04 Trends: management omits completedCount; Member includes completedCount
    const headTrends = await headActor.agent
      .get('/api/v1/dashboard/trends?granularity=DAY')
      .expect(200);
    expect(headTrends.body.data.points[0].completedCount).toBeUndefined();

    const memberTrends = await member1Actor.agent
      .get('/api/v1/dashboard/trends?granularity=DAY')
      .expect(200);
    expect(memberTrends.body.data.points[0].completedCount).toBe(1);

    // DASH-07 Completions: management omits personal counts
    const adminCompletions = await adminActor.agent
      .get('/api/v1/dashboard/completions')
      .expect(200);
    expect(adminCompletions.body.data.personalAcceptedTotal).toBeUndefined();

    const memberCompletions = await member1Actor.agent
      .get('/api/v1/dashboard/completions')
      .expect(200);
    expect(memberCompletions.body.data.personalAcceptedTotal).toBe(1);
    expect(memberCompletions.body.data.personalRejectedTotal).toBe(1);

    // DASH-08 Private Queries confidentiality (Head awaiting 1 reply; Admin sees 0!)
    const headQueriesDash = await headActor.agent
      .get('/api/v1/dashboard/private-queries')
      .expect(200);
    expect(headQueriesDash.body.data.awaitingMyReply).toBe(1);

    const adminQueriesDash = await adminActor.agent
      .get('/api/v1/dashboard/private-queries')
      .expect(200);
    expect(adminQueriesDash.body.data.queriesReceived).toBe(0);
    expect(adminQueriesDash.body.data.openQueries).toBe(0);

    // DASH-09 & DASH-10 restricted to Admin & Head (403 for HOD/Member)
    const adminRegDash = await adminActor.agent
      .get('/api/v1/dashboard/registrations')
      .expect(200);
    expect(adminRegDash.body.data.pendingAttempts).toBe(1);
    await hod1Actor.agent.get('/api/v1/dashboard/registrations').expect(403);
    await member1Actor.agent.get('/api/v1/dashboard/employees').expect(403);

    const headEmpDash = await headActor.agent
      .get('/api/v1/dashboard/employees')
      .expect(200);
    expect(headEmpDash.body.data.totalActiveEmployees).toBe(6);

    // DASH-11 Head Recently Assigned to Me & Recently Assigned by Me
    const headAssignedToMe = await headActor.agent
      .get('/api/v1/dashboard/recent-tasks?scope=assigned-to-me')
      .expect(200);
    expect(headAssignedToMe.body.data.items).toHaveLength(1);
    expect(headAssignedToMe.body.data.items[0].entityName).toBe('APEX ENERGY');

    const headAssignedByMe = await headActor.agent
      .get('/api/v1/dashboard/recent-tasks?scope=assigned-by-me')
      .expect(200);
    expect(headAssignedByMe.body.data.items).toHaveLength(1);
    expect(headAssignedByMe.body.data.items[0].assigneeName).toBe('Member One');

    // CR-002 permits Members to view tasks assigned by them
    await member1Actor.agent
      .get('/api/v1/dashboard/recent-tasks?scope=assigned-by-me')
      .expect(200);

    // DASH-13 Entity distribution excludes completed for Admin (only APEX ENERGY + SECRET HOLDINGS, not GAMMA RETAIL)
    const adminEntities = await adminActor.agent
      .get('/api/v1/dashboard/entities')
      .expect(200);
    expect(
      adminEntities.body.data.items.some(
        (e: { entityName: string }) => e.entityName === 'GAMMA RETAIL',
      ),
    ).toBe(false);
    const apexEntity = adminEntities.body.data.items.find(
      (e: { entityName: string }) => e.entityName === 'APEX ENERGY',
    );
    expect(apexEntity).toBeDefined();
    expect(apexEntity.unfinishedTasks).toBe(
      apexEntity.normalCount + apexEntity.urgentCount,
    );
    expect(
      apexEntity.assignedCount +
        apexEntity.inProgressCount +
        apexEntity.underReviewCount +
        apexEntity.reopenedCount,
    ).toBe(apexEntity.unfinishedTasks);

    // DASH-03 Status x Priority matrix reconciliation
    const adminDistributions = await adminActor.agent
      .get('/api/v1/dashboard/distributions')
      .expect(200);
    expect(
      adminDistributions.body.data.statusPriorityDistribution,
    ).toHaveLength(4);
    const spTotal =
      adminDistributions.body.data.statusPriorityDistribution.reduce(
        (sum: number, item: { normal: number; urgent: number }) =>
          sum + item.normal + item.urgent,
        0,
      );
    expect(spTotal).toBe(adminOverview.body.data.unfinishedTasks);
    const statusTotal = adminDistributions.body.data.statusDistribution.reduce(
      (sum: number, item: { count: number }) => sum + item.count,
      0,
    );
    expect(statusTotal).toBe(spTotal);

    // DASH-06 Task Age
    const taskAgeRes = await adminActor.agent
      .get('/api/v1/dashboard/task-age')
      .expect(200);
    expect(taskAgeRes.body.data.buckets).toHaveLength(5);
    expect(taskAgeRes.body.data.note).toContain('does not indicate overdue');

    // Workload includes eligible employees even when another user assigned the task.
    for (const manager of [adminActor, headActor, hod1Actor, hod2Actor]) {
      const result = await manager.agent.get('/api/v1/workload').expect(200);
      for (const employee of [
        headActor,
        hod1Actor,
        hod2Actor,
        member1Actor,
        member2Actor,
      ]) {
        const expected = [headActor, hod1Actor, member1Actor].includes(employee)
          ? 1
          : 0;
        expect(result.body.data.items).toContainEqual(
          expect.objectContaining({
            employeeId: employee.id,
            unfinishedTasks: expected,
          }),
        );
        const detail = await manager.agent
          .get(`/api/v1/workload/${employee.id}`)
          .expect(200);
        expect(detail.body.data.activeTasks).toHaveLength(expected);
      }
      await manager.agent.get(`/api/v1/workload/${adminActor.id}`).expect(404);
    }

    // Head CAN inspect Member One active workload
    const member1WorkloadByHead = await headActor.agent
      .get(`/api/v1/workload/${member1Actor.id}`)
      .expect(200);
    expect(member1WorkloadByHead.body.data.unfinishedTasks).toBe(1);
    expect(
      member1WorkloadByHead.body.data.personalCompletedCount,
    ).toBeUndefined();

    // Members still cannot inspect other employees.
    await member1Actor.agent
      .get(`/api/v1/workload/${member2Actor.id}`)
      .expect(404);

    // Member One CAN inspect self workload and sees personalCompletedCount = 1
    const memberSelfWorkload = await member1Actor.agent
      .get(`/api/v1/workload/${member1Actor.id}`)
      .expect(200);
    expect(memberSelfWorkload.body.data.personalCompletedCount).toBe(1);
  }, 180000);

  // AUTH-004 runs in an isolated database with simulated provider claims.
  it.each(['ADMIN', 'HEAD', 'HOD', 'MEMBER'] as const)(
    '%s rejects email-only collisions and accepts both confirmed Google and local login',
    async (role) => {
      const id = {
        ADMIN: adminActor,
        HEAD: headActor,
        HOD: hod1Actor,
        MEMBER: member1Actor,
      }[role].id;
      const db = dbClient.prisma;
      const account = await db.account.findUniqueOrThrow({ where: { id } });
      const password = await db.passwordCredential.findUniqueOrThrow({
        where: { accountId: id },
      });
      const issuer = 'https://accounts.google.com';
      let subject = randomUUID();
      const count = await db.account.count();
      app.get(GoogleOidcService).setOidcClient({
        buildAuthorizationUrl: ({ state }) =>
          'https://accounts.google.test/auth?state=' +
          encodeURIComponent(state),
        exchangeAndVerify: async () => ({
          issuer,
          subject,
          email: account.email,
          emailVerified: true,
        }),
      });
      const signIn = async () => {
        const agent = request.agent(app.getHttpServer());
        const start = await agent
          .get('/api/v1/auth/google?intent=LOGIN')
          .expect(302);
        const state = new URL(start.headers.location!).searchParams.get(
          'state',
        );
        const result = await agent
          .get('/api/v1/auth/google/callback')
          .query({ state, code: randomUUID() })
          .expect(302);
        return { agent, location: result.headers.location };
      };
      const collision = await signIn();
      expect(collision.location).toContain('/login?error=use_existing_login');
      await collision.agent.get('/api/v1/auth/session').expect(401);
      expect(await db.googleIdentity.count({ where: { accountId: id } })).toBe(
        0,
      );

      const pass =
        role === 'ADMIN'
          ? adminPass
          : role === 'HEAD'
            ? headPass
            : employeePass;
      const owner = await loginEmployee(account.email, pass, id);
      const agent = owner.agent;
      const route = '/api/v1/auth/google/link';
      const start = () =>
        agent
          .post(route)
          .set('X-CSRF-Token', owner.csrfToken)
          .send({ intent: 'LINK' });
      expect((await start()).status).toBeGreaterThanOrEqual(400);
      await agent
        .post('/api/v1/auth/reauthenticate')
        .set('X-CSRF-Token', owner.csrfToken)
        .send({ password: 'bad-test-password' })
        .expect(401);
      const proof = await agent
        .post('/api/v1/auth/reauthenticate')
        .set('X-CSRF-Token', owner.csrfToken)
        .send({ password: pass })
        .expect(200);
      owner.csrfToken = proof.headers['x-csrf-token']!;
      const begin = async () => {
        const auth = await start().expect(200);
        const state = new URL(auth.body.data.redirectUrl).searchParams.get(
          'state',
        );
        const callback = () =>
          agent
            .get('/api/v1/auth/google/callback')
            .query({ state, code: randomUUID() })
            .expect(302);
        const redirect = await callback();
        const attemptId = new URL(redirect.headers.location!).searchParams.get(
          'googleLink',
        );
        expect(attemptId).toMatch(/^[a-f0-9-]{36}$/);
        expect((await callback()).headers.location).toContain(
          'googleLink=failed',
        );
        return (action: string) =>
          agent
            .post(route + '/confirm')
            .set('X-CSRF-Token', owner.csrfToken)
            .send({ attemptId, action });
      };
      const cancelled = await begin();
      const attempt = await db.googleLinkAttempt.findFirstOrThrow({
        where: { session: { accountId: id } },
      });
      const other = await loginEmployee(account.email, pass, id);
      expect(
        (
          await other.agent
            .post(route + '/confirm')
            .set('X-CSRF-Token', other.csrfToken)
            .send({ action: 'CONFIRM', attemptId: attempt.id })
        ).status,
      ).toBeGreaterThanOrEqual(400);
      expect(
        (
          await agent
            .post(route + '/confirm')
            .send({ action: 'CONFIRM', attemptId: attempt.id })
        ).status,
      ).toBeGreaterThanOrEqual(400);
      await cancelled('CANCEL').expect(200);
      expect((await cancelled('CONFIRM')).status).toBeGreaterThanOrEqual(400);
      const changed = await begin();
      await db.account.update({
        where: { id },
        data: { version: { increment: 1 } },
      });
      expect((await changed('CONFIRM')).status).toBeGreaterThanOrEqual(400);
      if (role === 'MEMBER') {
        const stale = await begin();
        await db.account.update({ where: { id }, data: { role: 'HOD' } });
        expect((await stale('CONFIRM')).status).toBeGreaterThanOrEqual(400);
        await db.account.update({
          where: { id },
          data: { role, version: { increment: 1 } },
        });
      }
      const timed = await begin();
      await db.googleLinkAttempt.update({
        where: { sessionId: attempt.sessionId },
        data: { expiresAt: new Date(0) },
      });
      expect((await timed('CONFIRM')).status).toBeGreaterThanOrEqual(400);
      if (role === 'MEMBER') {
        const original = subject;
        subject = randomUUID();
        await db.googleIdentity.create({
          data: {
            accountId: hod2Actor.id,
            providerSubject: subject,
            providerIssuer: issuer,
          },
        });
        const duplicate = await begin();
        expect((await duplicate('CONFIRM')).status).toBeGreaterThanOrEqual(400);
        subject = original;
      }
      const obsolete = await begin();
      const now = Date.now();
      const clock = vi.spyOn(Date, 'now').mockReturnValue(now + 301000);
      try {
        expect((await obsolete('CONFIRM')).status).toBeGreaterThanOrEqual(400);
      } finally {
        clock.mockRestore();
      }
      const renewed = await agent
        .post('/api/v1/auth/reauthenticate')
        .set('X-CSRF-Token', owner.csrfToken)
        .send({ password: pass })
        .expect(200);
      owner.csrfToken = renewed.headers['x-csrf-token']!;
      const decide = await begin();
      const priorSession = await db.googleLinkAttempt.findFirstOrThrow({
        where: { session: { accountId: id }, verified: true },
      });
      const taskSnapshot = () =>
        db.task.findMany({
          orderBy: { id: 'asc' },
          select: {
            id: true,
            status: true,
            version: true,
            currentAssignerId: true,
            currentAssigneeId: true,
          },
        });
      const tasksBefore = await taskSnapshot();
      expect((await decide('PREVIEW').expect(200)).body.data.email).toBe(
        account.email,
      );
      expect(await db.googleIdentity.count({ where: { accountId: id } })).toBe(
        0,
      );
      const journal = app.get(DevelopmentOnlyInMemoryRecoveryJournalAdapter);
      if (role === 'HEAD') {
        vi.spyOn(journal, 'prepareIntent').mockRejectedValueOnce(
          new Error('offline'),
        );
        await decide('CONFIRM').expect(503);
        expect(
          await db.googleIdentity.count({ where: { accountId: id } }),
        ).toBe(0);
        vi.spyOn(journal, 'markCommitted').mockRejectedValueOnce(
          new Error('offline'),
        );
      }
      const results =
        role === 'HOD'
          ? await Promise.all([decide('CONFIRM'), decide('CONFIRM')])
          : [await decide('CONFIRM')];
      expect(results.filter((r) => r.status < 300)).toHaveLength(1);
      const result = results.find((r) => r.status < 300)!;
      expect(result.status).toBe(role === 'HEAD' ? 202 : 200);
      await other.agent.get('/api/v1/auth/session').expect(401);
      expect(
        (
          await db.session.findUniqueOrThrow({
            where: { id: attempt.sessionId },
          })
        ).revokedAt,
      ).not.toBeNull();
      if (role === 'HEAD') {
        expect(result.body.data.outcome).toBe('PENDING');
        const status = await agent
          .get('/api/v1/operations/' + result.body.data.operation.operationId)
          .expect(200);
        expect(status.body.data.state).toBe('COMMITTED');
      }
      expect((await decide('CONFIRM')).status).toBeGreaterThanOrEqual(400);
      expect(
        await db.notification.count({
          where: { recipientAccountId: id, eventType: 'GOOGLE_ACCOUNT_LINKED' },
        }),
      ).toBe(1);
      expect(
        await db.emailOutbox.count({
          where: {
            recipientIdentityId: id,
            eventType: 'GOOGLE_ACCOUNT_LINKED',
          },
        }),
      ).toBe(1);
      expect(await taskSnapshot()).toEqual(tasksBefore);
      expect(
        (
          await db.session.findUniqueOrThrow({
            where: { id: priorSession.sessionId },
          })
        ).revokedAt,
      ).not.toBeNull();
      const linked = await signIn();
      expect(linked.location).toContain('/dashboard');
      const local = await loginEmployee(
        account.email,
        role === 'ADMIN'
          ? adminPass
          : role === 'HEAD'
            ? headPass
            : employeePass,
        id,
      );
      for (const [agent, method] of [
        [linked.agent, 'GOOGLE'],
        [local.agent, 'LOCAL'],
      ] as const) {
        const session = await agent.get('/api/v1/auth/session').expect(200);
        expect(session.body.data).toMatchObject({
          account: { id, role, status: 'ACTIVE' },
          authenticationMethod: method,
          sessionScope: 'EMPLOYEE',
        });
      }
      const after = await db.account.findUniqueOrThrow({ where: { id } });
      const again = await local.agent
        .post('/api/v1/auth/reauthenticate')
        .set('X-CSRF-Token', local.csrfToken)
        .send({ password: pass })
        .expect(200);
      expect(
        (
          await local.agent
            .post(route)
            .set('X-CSRF-Token', again.headers['x-csrf-token']!)
            .send({ intent: 'LINK' })
        ).status,
      ).toBeGreaterThanOrEqual(400);
      expect(after.isSystemAccount).toBe(account.isSystemAccount);
      expect(await db.account.count()).toBe(count);
      const credential = await db.passwordCredential.findUniqueOrThrow({
        where: { accountId: id },
      });
      expect(credential.passwordHash === password.passwordHash).toBe(true);
    },
  );

  it('cannot complete an attempt after deletion of the local account', async () => {
    const { agent, csrfToken, id, email } = member2Actor;
    const db = dbClient.prisma;
    app.get(GoogleOidcService).setOidcClient({
      buildAuthorizationUrl: ({ state }) =>
        'https://accounts.google.test/link?state=' + state,
      exchangeAndVerify: async () => ({
        issuer: 'https://accounts.google.com',
        subject: randomUUID(),
        email,
        emailVerified: true,
      }),
    });
    const proof = await agent
      .post('/api/v1/auth/reauthenticate')
      .set('X-CSRF-Token', csrfToken)
      .send({ password: employeePass })
      .expect(200);
    const token = proof.headers['x-csrf-token']!;
    const auth = await agent
      .post('/api/v1/auth/google/link')
      .set('X-CSRF-Token', token)
      .send({ intent: 'LINK' })
      .expect(200);
    const state = new URL(auth.body.data.redirectUrl).searchParams.get('state');
    const cb = await agent
      .get('/api/v1/auth/google/callback')
      .query({ state, code: randomUUID() })
      .expect(302);
    const attemptId = new URL(cb.headers.location!).searchParams.get(
      'googleLink',
    );
    expect(attemptId).toMatch(/^[a-f0-9-]{36}$/);
    await db.account.delete({ where: { id } });
    await agent
      .post('/api/v1/auth/google/link/confirm')
      .set('X-CSRF-Token', token)
      .send({ attemptId, action: 'CONFIRM' })
      .expect(401);
    expect(await db.googleIdentity.count({ where: { accountId: id } })).toBe(0);
  });
});
