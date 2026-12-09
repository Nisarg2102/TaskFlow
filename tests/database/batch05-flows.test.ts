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

    // 2. Admin assigns a task to Head (tests Recently Assigned to Me on Head) & a personal task to HOD One (must remain invisible to Head!)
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
        description: 'Must not leak to Head workload',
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

    // Member rejected from assigned-by-me
    await member1Actor.agent
      .get('/api/v1/dashboard/recent-tasks?scope=assigned-by-me')
      .expect(422);

    // DASH-13 Entity distribution excludes completed for Admin (only APEX ENERGY + SECRET HOLDINGS, not GAMMA RETAIL)
    const adminEntities = await adminActor.agent
      .get('/api/v1/dashboard/entities')
      .expect(200);
    expect(
      adminEntities.body.data.items.some(
        (e: { entityName: string }) => e.entityName === 'GAMMA RETAIL',
      ),
    ).toBe(false);

    // DASH-06 Task Age
    const taskAgeRes = await adminActor.agent
      .get('/api/v1/dashboard/task-age')
      .expect(200);
    expect(taskAgeRes.body.data.buckets).toHaveLength(5);
    expect(taskAgeRes.body.data.note).toContain('does not indicate overdue');

    // 6. WORK-01 & WORK-02 Isolation:
    // Head workload does NOT include HOD One and returns 404 on /workload/:hod1Id
    const headWorkload = await headActor.agent
      .get('/api/v1/workload')
      .expect(200);
    expect(
      headWorkload.body.data.items.some(
        (w: { employeeId: string }) => w.employeeId === hod1Actor.id,
      ),
    ).toBe(false);
    await headActor.agent.get(`/api/v1/workload/${hod1Actor.id}`).expect(404);

    // Head CAN inspect Member One active workload
    const member1WorkloadByHead = await headActor.agent
      .get(`/api/v1/workload/${member1Actor.id}`)
      .expect(200);
    expect(member1WorkloadByHead.body.data.unfinishedTasks).toBe(1);
    expect(
      member1WorkloadByHead.body.data.personalCompletedCount,
    ).toBeUndefined();

    // HOD One cannot inspect peer HOD Two; Member One cannot inspect Member Two
    await hod1Actor.agent.get(`/api/v1/workload/${hod2Actor.id}`).expect(404);
    await member1Actor.agent
      .get(`/api/v1/workload/${member2Actor.id}`)
      .expect(404);

    // Member One CAN inspect self workload and sees personalCompletedCount = 1
    const memberSelfWorkload = await member1Actor.agent
      .get(`/api/v1/workload/${member1Actor.id}`)
      .expect(200);
    expect(memberSelfWorkload.body.data.personalCompletedCount).toBe(1);
  }, 180000);
});
