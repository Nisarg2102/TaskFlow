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

describe('BATCH-03 end-to-end task lifecycle, completion, history, and private queries on PostgreSQL 18', () => {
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
  let hodAActor: LoggedInActor;
  let hodBActor: LoggedInActor;
  let memberAActor: LoggedInActor;
  let memberBActor: LoggedInActor;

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
        POSTGRES_DB: 'tasky_batch03_test',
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
    databaseUrl = `postgresql://postgres:${pgPassword}@${host}:${port}/tasky_batch03_test`;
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
        email: 'admin.b03@tasky.local',
        passwordHash: await hashPasswordArgon2id(adminPass),
      },
      head: {
        fullName: 'Test Head',
        email: 'head.b03@tasky.local',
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

    const hodAId = await seedEmployee(
      'HOD Alpha',
      'hoda.b03@tasky.local',
      'HOD',
    );
    const hodBId = await seedEmployee(
      'HOD Beta',
      'hodb.b03@tasky.local',
      'HOD',
    );
    const memberAId = await seedEmployee(
      'Member Alpha',
      'membera.b03@tasky.local',
      'MEMBER',
    );
    const memberBId = await seedEmployee(
      'Member Beta',
      'memberb.b03@tasky.local',
      'MEMBER',
    );

    app = await NestFactory.create(AppModule, { logger: false });
    configureApiApp(app);
    await app.init();

    adminActor = await loginEmployee(
      'admin.b03@tasky.local',
      adminPass,
      adminRow.id,
    );
    headActor = await loginEmployee(
      'head.b03@tasky.local',
      headPass,
      headRow.id,
    );
    hodAActor = await loginEmployee(
      'hoda.b03@tasky.local',
      employeePass,
      hodAId,
    );
    hodBActor = await loginEmployee(
      'hodb.b03@tasky.local',
      employeePass,
      hodBId,
    );
    memberAActor = await loginEmployee(
      'membera.b03@tasky.local',
      employeePass,
      memberAId,
    );
    memberBActor = await loginEmployee(
      'memberb.b03@tasky.local',
      employeePass,
      memberBId,
    );
  });

  afterAll(async () => {
    if (prevDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = prevDatabaseUrl;
    }
    if (app) await app.close();
    if (dbClient) await dbClient.disconnect();
    if (container) await container.stop();
  });

  it('serializes transfer against a receiving employee role change', async () => {
    const created = await hodAActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Role change race',
        entityName: 'RACE',
        taskDate: '2026-12-09',
        description: 'Concurrent role verification',
        assigneeId: memberAActor.id,
        priority: 'NORMAL',
      })
      .expect(201);
    const task = created.body.data;
    const preview = await adminActor.agent
      .get(
        `/api/v1/employees/${memberBActor.id}/role-change-preview?targetRole=HOD`,
      )
      .expect(200);
    expect(preview.body.data.canChange).toBe(true);
    const [transfer, roleChange] = await Promise.all([
      memberAActor.agent
        .post(`/api/v1/tasks/${task.id}/transfer`)
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          replacementEmployeeId: memberBActor.id,
          expectedVersion: Number(task.version),
        }),
      adminActor.agent
        .post(`/api/v1/employees/${memberBActor.id}/role-change`)
        .set('X-CSRF-Token', adminActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          targetRole: 'HOD',
          expectedVersion: Number(preview.body.data.employeeVersion),
          previewToken: preview.body.data.previewToken,
        }),
    ]);
    expect(
      [transfer.status === 200, roleChange.status === 200].filter(Boolean),
    ).toHaveLength(1);
    const finalTask = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });
    const receiver = await dbClient.prisma.account.findUniqueOrThrow({
      where: { id: memberBActor.id },
    });
    if (transfer.status === 200) {
      expect(finalTask.currentAssigneeId).toBe(memberBActor.id);
      expect(receiver.role).toBe('MEMBER');
    } else {
      expect(receiver.role).toBe('HOD');
      expect(finalTask.currentAssigneeId).toBe(memberAActor.id);
      await dbClient.prisma.account.update({
        where: { id: memberBActor.id },
        data: { role: 'MEMBER' },
      });
    }
  });

  it('creates tasks with normalized Entity Name, enforces hierarchy, allows peer HOD reads, and opens without notifications', async () => {
    // CR-002 allows Member-to-Member assignment
    await memberAActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Unauthorized',
        entityName: 'ACME',
        taskDate: '2026-12-09',
        description: 'Denied',
        assigneeId: memberBActor.id,
        priority: 'NORMAL',
      })
      .expect(201);

    // Rejects legacy companyName field per CR-001
    await adminActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Legacy Field',
        entityName: 'ACME',
        companyName: 'LEGACY',
        taskDate: '2026-12-09',
        description: 'Should fail validation',
        assigneeId: hodAActor.id,
        priority: 'NORMAL',
      })
      .expect(422);

    // CR-002 allows Head to assign to HOD
    await headActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', headActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Head to HOD',
        entityName: 'ACME',
        taskDate: '2026-12-09',
        description: 'Denied hierarchy',
        assigneeId: hodAActor.id,
        priority: 'NORMAL',
      })
      .expect(201);

    // Admin creates task assigned to HOD Alpha with whitespace Entity Name
    const createRes = await adminActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Quarterly Board Filing',
        entityName: '   abc   industries   ltd  ',
        taskDate: '2026-12-09',
        description: 'Prepare statutory pack.',
        assigneeId: hodAActor.id,
        priority: 'URGENT',
      })
      .expect(201);

    const hodTask = createRes.body.data;
    expect(hodTask.entityName).toBe('ABC INDUSTRIES LTD');
    expect(hodTask.status).toBe('ASSIGNED');

    // Peer HOD Beta can read the active task
    await hodBActor.agent.get(`/api/v1/tasks/${hodTask.id}`).expect(200);

    // Passive GET does NOT transition ASSIGNED -> IN_PROGRESS
    const passiveGet = await hodAActor.agent
      .get(`/api/v1/tasks/${hodTask.id}`)
      .expect(200);
    expect(passiveGet.body.data.status).toBe('ASSIGNED');

    const notificationsBeforeOpen = await dbClient.prisma.notification.count({
      where: { destinationTaskId: hodTask.id },
    });

    // Deliberate open transitions ASSIGNED -> IN_PROGRESS without notifications (CONFLICT-NOT-001)
    const openRes = await hodAActor.agent
      .post(`/api/v1/tasks/${hodTask.id}/open`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .send({ expectedVersion: Number(hodTask.version) })
      .expect(200);
    expect(openRes.body.data.status).toBe('IN_PROGRESS');

    const notificationsAfterOpen = await dbClient.prisma.notification.count({
      where: { destinationTaskId: hodTask.id },
    });
    expect(notificationsAfterOpen).toBe(notificationsBeforeOpen);
  });

  it('enforces shared query reading and participant-only replies, concurrent reply numbering, reassignment read-only boundary, and full completion/immutability/CR-001 history', async () => {
    const createRes = await hodAActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'GST Reconciliation',
        entityName: 'ZENITH CORP',
        taskDate: '2026-12-09',
        description: 'Reconcile GSTR-2B before closing.',
        assigneeId: memberAActor.id,
        priority: 'NORMAL',
      })
      .expect(201);
    let task = createRes.body.data;

    // Member Alpha opens task
    const openedRes = await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/open`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .send({ expectedVersion: Number(task.version) })
      .expect(200);
    task = openedRes.body.data;

    // Member Alpha creates Private Query #1
    const q1Res = await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/queries`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        message: 'Confidential payroll reconciliation figure missing.',
        expectedTaskVersion: Number(task.version),
      })
      .expect(201);
    const q1 = q1Res.body.data;
    expect(q1.queryNumber).toBe(1);

    // Notification metadata must NEVER leak query message text
    const queryNotifs = await dbClient.prisma.notification.findMany({
      where: { destinationQueryId: q1.id, category: 'PRIVATE_QUERIES' },
    });
    expect(queryNotifs.length).toBeGreaterThan(0);
    expect(JSON.stringify(queryNotifs).includes('Confidential payroll')).toBe(
      false,
    );

    // CR-002 grants authorized task viewers read-only query access
    const adminQueryList = await adminActor.agent
      .get(`/api/v1/tasks/${task.id}/queries`)
      .expect(200);
    expect(adminQueryList.body.data.items).toHaveLength(1);
    expect(adminQueryList.body.data.items[0].availableActions.reply).toBe(
      false,
    );
    await adminActor.agent
      .get(`/api/v1/tasks/${task.id}/queries/${q1.id}`)
      .expect(200);
    await adminActor.agent
      .get(`/api/v1/tasks/${task.id}/queries/${q1.id}/replies`)
      .expect(200);

    // Concurrent replies sharing the same expectedQueryVersion must serialize via FOR UPDATE:
    // one wins with replyNumber = 1 (201) and the stale caller receives 409 VERSION_CONFLICT;
    // retrying with updated query version allocates replyNumber = 2.
    const [r1, r2] = await Promise.all([
      hodAActor.agent
        .post(`/api/v1/tasks/${task.id}/queries/${q1.id}/replies`)
        .set('X-CSRF-Token', hodAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          message: 'Reply one from HOD',
          expectedQueryVersion: Number(q1.version),
        }),
      memberAActor.agent
        .post(`/api/v1/tasks/${task.id}/queries/${q1.id}/replies`)
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          message: 'Reply two from Member',
          expectedQueryVersion: Number(q1.version),
        }),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([201, 409]);
    const winner = r1.status === 201 ? r1 : r2;
    expect(winner.body.data.replyNumber).toBe(1);

    const q1AfterFirstReply = await memberAActor.agent
      .get(`/api/v1/tasks/${task.id}/queries/${q1.id}`)
      .expect(200);
    const rSecond = await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/queries/${q1.id}/replies`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        message: 'Reply two after refreshing query version',
        expectedQueryVersion: Number(q1AfterFirstReply.body.data.version),
      })
      .expect(201);
    expect(rSecond.body.data.replyNumber).toBe(2);

    // Resolve and reopen do not overwrite lastMessageAuthorId or break future replies
    const q1Latest = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}/queries/${q1.id}`)
      .expect(200);
    const resolvedRes = await hodAActor.agent
      .post(`/api/v1/tasks/${task.id}/queries/${q1.id}/resolve`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .send({ expectedQueryVersion: Number(q1Latest.body.data.version) })
      .expect(200);
    expect(resolvedRes.body.data.status).toBe('RESOLVED');

    const reopenedQRes = await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/queries/${q1.id}/reopen`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .send({ expectedQueryVersion: Number(resolvedRes.body.data.version) })
      .expect(200);
    expect(reopenedQRes.body.data.status).toBe('OPEN');

    // Reassign task from Member Alpha to Member Beta
    const latestDetail = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}`)
      .expect(200);
    const candidates = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}/reassignment-candidates`)
      .expect(200);
    const ids = candidates.body.data.items.map(
      (item: { id: string }) => item.id,
    );
    expect(ids).toContain(memberBActor.id);
    expect(ids).not.toContain(memberAActor.id);
    const workloadFor = (currentAssigneeId: string) =>
      dbClient.prisma.task.count({
        where: { currentAssigneeId, status: { not: 'COMPLETED' } },
      });
    const fromCount = await workloadFor(memberAActor.id);
    const toCount = await workloadFor(memberBActor.id);
    const reassignRes = await hodAActor.agent
      .post(`/api/v1/tasks/${task.id}/reassign`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        replacementEmployeeId: memberBActor.id,
        expectedVersion: Number(latestDetail.body.data.version),
      })
      .expect(200);
    task = reassignRes.body.data;
    expect(await workloadFor(memberAActor.id)).toBe(fromCount - 1);
    expect(await workloadFor(memberBActor.id)).toBe(toCount + 1);
    expect(task.currentAssignee.id).toBe(memberBActor.id);

    // Replaced Member Alpha loses active task & query visibility (conjunctive check -> 404),
    // while retaining Assigner HOD Alpha sees historical read-only Query #1 and gets 409 QUERY_READ_ONLY on late replies.
    await memberAActor.agent
      .get(`/api/v1/tasks/${task.id}/queries`)
      .expect(404);
    const oldQueriesForHodA = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}/queries`)
      .expect(200);
    expect(oldQueriesForHodA.body.data.items[0].isHistorical).toBe(true);
    expect(oldQueriesForHodA.body.data.items[0].isReadOnly).toBe(true);
    await hodAActor.agent
      .post(`/api/v1/tasks/${task.id}/queries/${q1.id}/replies`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        message: 'Late reply after reassignment',
        expectedQueryVersion: Number(
          oldQueriesForHodA.body.data.items[0].version,
        ),
      })
      .expect(409);

    // New assignee can read previous conversations without interaction rights
    const memberBQueryList = await memberBActor.agent
      .get(`/api/v1/tasks/${task.id}/queries`)
      .expect(200);
    expect(memberBQueryList.body.data.items).toHaveLength(1);
    expect(memberBQueryList.body.data.items[0].availableActions.reply).toBe(
      false,
    );
    await memberBActor.agent
      .get(`/api/v1/tasks/${task.id}/queries/${q1.id}`)
      .expect(200);

    // Reassigned task starts in ASSIGNED; Member Beta opens -> IN_PROGRESS, submits completion -> HOD Alpha rejects -> REOPENED
    expect(task.status).toBe('ASSIGNED');
    const openedByMemberB = await memberBActor.agent
      .post(`/api/v1/tasks/${task.id}/open`)
      .set('X-CSRF-Token', memberBActor.csrfToken)
      .send({ expectedVersion: Number(task.version) })
      .expect(200);
    task = openedByMemberB.body.data;
    expect(task.status).toBe('IN_PROGRESS');

    const submit1 = await memberBActor.agent
      .post(`/api/v1/tasks/${task.id}/completions`)
      .set('X-CSRF-Token', memberBActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        remarks: 'Initial draft ready.',
        expectedVersion: Number(task.version),
      })
      .expect(201);

    await memberBActor.agent
      .post(`/api/v1/tasks/${task.id}/transfer`)
      .set('X-CSRF-Token', memberBActor.csrfToken)
      .send({
        replacementEmployeeId: memberAActor.id,
        expectedVersion: Number(submit1.body.data.taskVersion),
      })
      .expect(409);

    const subHistory1 = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}/completions`)
      .expect(200);
    const pending1 = subHistory1.body.data.items[0];
    expect(pending1.status).toBe('PENDING');
    const submission = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}/completions/${pending1.id}`)
      .expect(200);
    expect(submission.body.data).toMatchObject({
      id: pending1.id,
      status: 'PENDING',
      remarks: 'Initial draft ready.',
    });

    const rejectedRes = await hodAActor.agent
      .post(`/api/v1/tasks/${task.id}/completions/${pending1.id}/reject`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        instructions: 'Attach signed bank confirmation.',
        expectedTaskVersion: Number(submit1.body.data.taskVersion),
        expectedSubmissionVersion: Number(pending1.version),
      })
      .expect(200);
    expect(rejectedRes.body.data.status).toBe('REJECTED');

    const reopenedTaskRes = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}`)
      .expect(200);
    task = reopenedTaskRes.body.data;
    expect(task.status).toBe('REOPENED');

    // Rejected direct completion from REOPENED without deliberate /open
    await memberBActor.agent
      .post(`/api/v1/tasks/${task.id}/completions`)
      .set('X-CSRF-Token', memberBActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        remarks: 'Skipping open check.',
        expectedVersion: Number(task.version),
      })
      .expect(409);

    // Member Beta opens REOPENED -> IN_PROGRESS, submits completion, HOD Alpha accepts -> COMPLETED
    const reopenedOpenRes = await memberBActor.agent
      .post(`/api/v1/tasks/${task.id}/open`)
      .set('X-CSRF-Token', memberBActor.csrfToken)
      .send({ expectedVersion: Number(task.version) })
      .expect(200);
    const submit2 = await memberBActor.agent
      .post(`/api/v1/tasks/${task.id}/completions`)
      .set('X-CSRF-Token', memberBActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        remarks: 'Bank confirmation attached and verified.',
        expectedVersion: Number(reopenedOpenRes.body.data.version),
      })
      .expect(201);
    const subHistory2 = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}/completions`)
      .expect(200);
    const pending2 = subHistory2.body.data.items[0];

    const acceptRes = await hodAActor.agent
      .post(`/api/v1/tasks/${task.id}/completions/${pending2.id}/accept`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        expectedTaskVersion: Number(submit2.body.data.taskVersion),
        expectedSubmissionVersion: Number(pending2.version),
      })
      .expect(200);
    expect(acceptRes.body.data.status).toBe('ACCEPTED');

    const decisions = await memberBActor.agent
      .get('/api/v1/notifications/recent')
      .expect(200);
    for (const eventType of ['COMPLETION_ACCEPTED', 'COMPLETION_REJECTED']) {
      expect(decisions.body.data.items).toContainEqual(
        expect.objectContaining({ eventType }),
      );
    }
    const completedDetailRes = await hodAActor.agent
      .get(`/api/v1/tasks/${task.id}`)
      .expect(200);
    const completedTask = completedDetailRes.body.data;
    expect(completedTask.status).toBe('COMPLETED');
    expect(completedTask.completedAt).toBeTruthy();
    await memberBActor.agent
      .post(`/api/v1/tasks/${task.id}/transfer`)
      .set('X-CSRF-Token', memberBActor.csrfToken)
      .send({
        replacementEmployeeId: memberAActor.id,
        expectedVersion: Number(completedTask.version),
      })
      .expect(409);

    // Immutable completed task blocks PATCH, /open, /reassign, and direct SQL DELETE
    await hodAActor.agent
      .patch(`/api/v1/tasks/${task.id}`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .send({
        title: 'Tamper completed title',
        expectedVersion: Number(completedTask.version),
      })
      .expect(409);

    await memberBActor.agent
      .post(`/api/v1/tasks/${task.id}/open`)
      .set('X-CSRF-Token', memberBActor.csrfToken)
      .send({ expectedVersion: Number(completedTask.version) })
      .expect(409);

    await expect(
      dbClient.prisma
        .$executeRaw`DELETE FROM app.tasks WHERE id = ${task.id}::uuid`,
    ).rejects.toThrow();

    // Completed History view with CR-001 metadata + cursor binding
    const completedList = await hodAActor.agent
      .get('/api/v1/tasks?view=completed&limit=1')
      .expect(200);
    expect(completedList.body.data.length).toBe(1);
    expect(completedList.body.data[0].id).toBe(task.id);
    expect(completedList.body.data[0].completedEmployee.id).toBe(
      memberBActor.id,
    );

    // Tampered or mismatched cursor must return 400 INVALID_CURSOR
    await hodAActor.agent
      .get('/api/v1/tasks?view=completed&cursor=tampered.cursor')
      .expect(400);

    // Unrelated Member Alpha cannot view completed task belonging to Member Beta -> 404
    const memberACompleted = await memberAActor.agent
      .get('/api/v1/tasks?view=completed')
      .expect(200);
    expect(
      memberACompleted.body.data.some(
        (row: { id: string }) => row.id === task.id,
      ),
    ).toBe(false);
    await memberAActor.agent.get(`/api/v1/tasks/${task.id}`).expect(404);

    // Member Beta STILL sees the task they completed even after role promotion to HOD (self-completion historical continuity)
    await dbClient.prisma.account.update({
      where: { id: memberBActor.id },
      data: { role: 'HOD' },
    });
    const memberBCompletedAfterPromotion = await memberBActor.agent
      .get('/api/v1/tasks?view=completed')
      .expect(200);
    expect(
      memberBCompletedAfterPromotion.body.data.some(
        (row: { id: string }) => row.id === task.id,
      ),
    ).toBe(true);
    await memberBActor.agent.get(`/api/v1/tasks/${task.id}`).expect(200);
    // Restore Member Beta role for subsequent recovery check
    await dbClient.prisma.account.update({
      where: { id: memberBActor.id },
      data: { role: 'MEMBER' },
    });
  });

  it('atomically transfers a task between Members and preserves history', async () => {
    const created = await hodAActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Transfer check',
        entityName: 'ACME',
        taskDate: '2026-12-09',
        description: 'Verify transfer history',
        assigneeId: memberAActor.id,
        priority: 'NORMAL',
      })
      .expect(201);
    const task = created.body.data;
    const candidates = await memberAActor.agent
      .get(`/api/v1/tasks/${task.id}/transfer-candidates`)
      .expect(200);
    expect(
      candidates.body.data.items.some(
        (entry: { id: string }) => entry.id === memberBActor.id,
      ),
    ).toBe(true);
    await hodAActor.agent
      .post(`/api/v1/tasks/${task.id}/transfer`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .send({
        replacementEmployeeId: memberBActor.id,
        expectedVersion: Number(task.version),
      })
      .expect(404);
    await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/transfer`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .send({
        replacementEmployeeId: memberAActor.id,
        expectedVersion: Number(task.version),
      })
      .expect(422);
    await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/transfer`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .send({
        replacementEmployeeId: hodBActor.id,
        expectedVersion: Number(task.version),
      })
      .expect(403);
    await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/transfer`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .send({
        replacementEmployeeId: memberBActor.id,
        expectedVersion: Number(task.version),
        reason: 'not allowed',
      })
      .expect(422);
    const beforeTransfer = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });
    const activeCount = () =>
      dbClient.prisma.task.count({ where: { status: { not: 'COMPLETED' } } });
    const workload = (id: string) =>
      dbClient.prisma.task.count({
        where: { currentAssigneeId: id, status: { not: 'COMPLETED' } },
      });
    const beforeCounts = await Promise.all([
      activeCount(),
      workload(memberAActor.id),
      workload(memberBActor.id),
    ]);
    for (const ineligible of [adminActor.id, headActor.id, randomUUID()]) {
      await memberAActor.agent
        .post(`/api/v1/tasks/${task.id}/transfer`)
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .send({
          replacementEmployeeId: ineligible,
          expectedVersion: Number(task.version),
        })
        .expect(403);
    }
    await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/transfer`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .send({
        replacementEmployeeId: memberBActor.id,
        expectedVersion: Number(task.version) + 1,
      })
      .expect(409);
    const observers = [
      memberAActor.id,
      memberBActor.id,
      hodAActor.id,
      hodBActor.id,
      headActor.id,
      adminActor.id,
    ];
    const beforeRevisions =
      await dbClient.prisma.synchronizationRevision.findMany({
        where: {
          accountId: { in: observers },
          domain: { in: ['TASKS', 'WORKLOAD', 'PRIVATE_QUERIES'] },
        },
        orderBy: [{ accountId: 'asc' }, { domain: 'asc' }],
      });
    const requests = await Promise.all(
      [0, 1].map(() =>
        memberAActor.agent
          .post(`/api/v1/tasks/${task.id}/transfer`)
          .set('X-CSRF-Token', memberAActor.csrfToken)
          .set('Idempotency-Key', randomUUID())
          .send({
            replacementEmployeeId: memberBActor.id,
            expectedVersion: Number(task.version),
          }),
      ),
    );
    expect(requests.map((response) => response.status).sort()).toEqual([
      200, 404,
    ]);
    const afterRevisions =
      await dbClient.prisma.synchronizationRevision.findMany({
        where: {
          accountId: { in: observers },
          domain: { in: ['TASKS', 'WORKLOAD', 'PRIVATE_QUERIES'] },
        },
        orderBy: [{ accountId: 'asc' }, { domain: 'asc' }],
      });
    expect(afterRevisions).toHaveLength(beforeRevisions.length);
    for (const previous of beforeRevisions) {
      const next = afterRevisions.find(
        (row) =>
          row.accountId === previous.accountId &&
          row.domain === previous.domain,
      );
      expect(next?.revision).toBeGreaterThan(previous.revision);
    }
    const updated = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });
    expect(updated.createdAt).toEqual(beforeTransfer.createdAt);
    expect(updated.originalCreatorId).toBe(beforeTransfer.originalCreatorId);
    expect(updated.readableTaskId).toBe(beforeTransfer.readableTaskId);
    expect(
      await Promise.all([
        activeCount(),
        workload(memberAActor.id),
        workload(memberBActor.id),
      ]),
    ).toEqual([beforeCounts[0], beforeCounts[1] - 1, beforeCounts[2] + 1]);
    expect(updated.currentAssigneeId).toBe(memberBActor.id);
    expect(updated.currentAssignerId).toBe(hodAActor.id);
    expect(updated.status).toBe('ASSIGNED');
    const history = await dbClient.prisma.taskReassignmentHistory.findMany({
      where: { taskId: task.id },
    });
    expect(history).toHaveLength(1);
    expect(history[0]?.source).toBe('MEMBER_TRANSFER');
    expect(history[0]?.previousRelationshipId).toBeTruthy();
    expect(history[0]?.newRelationshipId).toBeTruthy();
    expect(history[0]?.actorNameSnapshot).toBe('Member Alpha');
    await expect(
      dbClient.prisma.taskReassignmentHistory.update({
        where: { id: history[0]!.id },
        data: { actorNameSnapshot: 'Changed' },
      }),
    ).rejects.toThrow();
    await expect(
      dbClient.prisma.taskReassignmentHistory.create({
        data: {
          taskId: task.id,
          previousEmployeeId: memberAActor.id,
          replacementEmployeeId: memberBActor.id,
          performedById: memberAActor.id,
          previousStatus: 'ASSIGNED',
          source: 'MEMBER_TRANSFER',
        },
      }),
    ).rejects.toThrow();

    await memberAActor.agent.get(`/api/v1/tasks/${task.id}`).expect(404);
    await memberBActor.agent.get(`/api/v1/tasks/${task.id}`).expect(200);

    const repeatKey = randomUUID();
    const repeatBody = {
      replacementEmployeeId: memberAActor.id,
      expectedVersion: updated.version,
    };
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await memberBActor.agent
        .post(`/api/v1/tasks/${task.id}/transfer`)
        .set('X-CSRF-Token', memberBActor.csrfToken)
        .set('Idempotency-Key', repeatKey)
        .send(repeatBody)
        .expect(200);
    }
    expect(
      await dbClient.prisma.taskReassignmentHistory.count({
        where: { taskId: task.id },
      }),
    ).toBe(2);
    await memberBActor.agent.get(`/api/v1/tasks/${task.id}`).expect(404);
    await memberAActor.agent.get(`/api/v1/tasks/${task.id}`).expect(200);
  });

  it.each(['IN_PROGRESS', 'REOPENED'] as const)(
    'transfers an eligible %s task and preserves its previous status in history',
    async (previousStatus) => {
      const created = await hodAActor.agent
        .post('/api/v1/tasks')
        .set('X-CSRF-Token', hodAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          title: 'Transfer eligibility',
          entityName: 'ACME',
          taskDate: '2026-12-09',
          description: 'Status transition regression',
          assigneeId: memberAActor.id,
          priority: 'NORMAL',
        })
        .expect(201);
      const path = `/api/v1/tasks/${created.body.data.id}`;
      const opened = await memberAActor.agent
        .post(path + '/open')
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .send({ expectedVersion: Number(created.body.data.version) })
        .expect(200);
      const question = await memberAActor.agent
        .post(path + '/queries')
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          message: 'Which period applies?',
          expectedTaskVersion: opened.body.data.version,
        })
        .expect(201);
      if (previousStatus === 'REOPENED') {
        const submitted = await memberAActor.agent
          .post(path + '/completions')
          .set('X-CSRF-Token', memberAActor.csrfToken)
          .set('Idempotency-Key', randomUUID())
          .send({
            remarks: 'Review filing',
            expectedVersion: (await memberAActor.agent.get(path).expect(200))
              .body.data.version,
          })
          .expect(201);
        const history = await hodAActor.agent
          .get(path + '/completions')
          .expect(200);
        const submission = history.body.data.items[0];
        await hodAActor.agent
          .post(path + '/completions/' + submission.id + '/reject')
          .set('X-CSRF-Token', hodAActor.csrfToken)
          .set('Idempotency-Key', randomUUID())
          .send({
            instructions: 'Update the filing.',
            expectedTaskVersion: Number(submitted.body.data.taskVersion),
            expectedSubmissionVersion: Number(submission.version),
          })
          .expect(200);
      }
      if (previousStatus === 'REOPENED') {
        const rejected = await hodAActor.agent
          .get(path + '/completions')
          .expect(200);
        expect(
          await dbClient.prisma.notification.count({
            where: {
              destinationSubmissionId: rejected.body.data.items[0].id,
              recipientAccountId: memberAActor.id,
              eventType: 'COMPLETION_REJECTED',
            },
          }),
        ).toBe(1);
      }
      const detail = await memberAActor.agent.get(path).expect(200);
      expect(detail.body.data.status).toBe(previousStatus);
      await memberAActor.agent
        .post(path + '/transfer')
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .send({
          replacementEmployeeId: memberBActor.id,
          expectedVersion: Number(detail.body.data.version),
        })
        .expect(200);
      const preserved = await memberBActor.agent
        .get(path + '/queries')
        .expect(200);
      expect(preserved.body.data.items[0].id).toBe(question.body.data.id);
      for (const recipient of [memberBActor, hodAActor]) {
        const recipientAccountId = recipient.id;
        const inbox = await recipient.agent
          .get('/api/v1/notifications/recent')
          .expect(200);
        expect(inbox.body.data.items).toContainEqual(
          expect.objectContaining({
            title: 'Task transferred',
            eventType: 'TASK_REASSIGNED_TO',
          }),
        );
        expect(
          await dbClient.prisma.notification.count({
            where: {
              destinationTaskId: created.body.data.id,
              recipientAccountId,
              eventType: 'TASK_REASSIGNED_TO',
            },
          }),
        ).toBe(1);
      }
      const result = await memberBActor.agent.get(path).expect(200);
      expect(result.body.data.status).toBe('ASSIGNED');
      const history =
        await dbClient.prisma.taskReassignmentHistory.findFirstOrThrow({
          where: { taskId: created.body.data.id, source: 'MEMBER_TRANSFER' },
        });
      expect(history.previousStatus).toBe(previousStatus);
    },
  );

  it('serializes a transfer against completion submission', async () => {
    const created = await hodAActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Concurrent completion',
        entityName: 'ACME',
        taskDate: '2026-12-09',
        description: 'Test completion and transfer serialization',
        assigneeId: memberAActor.id,
        priority: 'NORMAL',
      })
      .expect(201);
    const task = created.body.data;
    const opened = await memberAActor.agent
      .post(`/api/v1/tasks/${task.id}/open`)
      .set('X-CSRF-Token', memberAActor.csrfToken)
      .send({ expectedVersion: Number(task.version) })
      .expect(200);
    const version = Number(opened.body.data.version);
    const [transfer, completion] = await Promise.all([
      memberAActor.agent
        .post(`/api/v1/tasks/${task.id}/transfer`)
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          replacementEmployeeId: memberBActor.id,
          expectedVersion: version,
        }),
      memberAActor.agent
        .post(`/api/v1/tasks/${task.id}/completions`)
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({ remarks: 'Ready for review', expectedVersion: version }),
    ]);
    expect(
      [transfer.status === 200, completion.status === 201].filter(Boolean),
    ).toHaveLength(1);
    const final = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });
    const history = await dbClient.prisma.taskReassignmentHistory.count({
      where: { taskId: task.id },
    });
    const submissions = await dbClient.prisma.completionSubmission.count({
      where: { taskId: task.id },
    });
    if (transfer.status === 200) {
      expect(final.currentAssigneeId).toBe(memberBActor.id);
      expect(final.status).toBe('ASSIGNED');
      expect(history).toBe(1);
      expect(submissions).toBe(0);
    } else {
      expect(final.currentAssigneeId).toBe(memberAActor.id);
      expect(final.status).toBe('UNDER_REVIEW');
      expect(history).toBe(0);
      expect(submissions).toBe(1);
    }
  });

  it('serializes a Member transfer against task deletion', async () => {
    const created = await hodAActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Transfer deletion race',
        entityName: 'RACE',
        taskDate: '2026-12-09',
        description: 'Concurrent operation verification',
        assigneeId: memberAActor.id,
        priority: 'NORMAL',
      })
      .expect(201);
    const task = created.body.data;
    const [transfer, deletion] = await Promise.all([
      memberAActor.agent
        .post(`/api/v1/tasks/${task.id}/transfer`)
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          replacementEmployeeId: memberBActor.id,
          expectedVersion: Number(task.version),
        }),
      hodAActor.agent
        .delete(`/api/v1/tasks/${task.id}`)
        .set('X-CSRF-Token', hodAActor.csrfToken)
        .set('If-Match', `"${task.version}"`)
        .set('Idempotency-Key', randomUUID()),
    ]);
    expect(
      [transfer.status === 200, deletion.status === 204].filter(Boolean),
    ).toHaveLength(1);
    const remaining = await dbClient.prisma.task.findUnique({
      where: { id: task.id },
    });
    if (transfer.status === 200) {
      expect(remaining?.currentAssigneeId).toBe(memberBActor.id);
      expect(
        await dbClient.prisma.taskReassignmentHistory.count({
          where: { taskId: task.id },
        }),
      ).toBe(1);
    } else {
      expect(remaining).toBeNull();
    }
  });

  it('protects unassigned task visibility and executes recovery without creating reassignment history', async () => {
    const createRes = await hodAActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Unassigned Recovery Check',
        entityName: 'BETA CORP',
        taskDate: '2026-12-09',
        description: 'Task used to verify unassigned recovery path.',
        assigneeId: memberAActor.id,
        priority: 'NORMAL',
      })
      .expect(201);
    const taskId = createRes.body.data.id as string;

    // Simulate approved employee-deletion unassignment inside DB transaction
    await dbClient.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        UPDATE app.assignment_relationships
        SET closed_at = NOW(), closure_source = 'EMPLOYEE_DELETION_UNASSIGNMENT'
        WHERE task_id = ${taskId}::uuid AND closed_at IS NULL
      `;
      await tx.$executeRaw`
        UPDATE app.tasks
        SET current_assignee_id = NULL, version = version + 1
        WHERE id = ${taskId}::uuid
      `;
    });

    // Peer HOD Beta cannot see HOD Alpha's unassigned task -> 404
    await hodBActor.agent.get(`/api/v1/tasks/${taskId}`).expect(404);

    // HOD Alpha sees unassigned task and recovers to Member Beta
    const unassignedDetail = await hodAActor.agent
      .get(`/api/v1/tasks/${taskId}`)
      .expect(200);
    expect(unassignedDetail.body.data.isUnassigned).toBe(true);
    await hodAActor.agent
      .get(`/api/v1/tasks/${taskId}/transfer-candidates`)
      .expect(404);
    await hodAActor.agent
      .post(`/api/v1/tasks/${taskId}/transfer`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .send({
        replacementEmployeeId: memberBActor.id,
        expectedVersion: Number(unassignedDetail.body.data.version),
      })
      .expect(404);
    expect(unassignedDetail.body.data.availableActions.recover).toBe(true);

    const candidates = await hodAActor.agent
      .get(`/api/v1/tasks/${taskId}/recovery-candidates`)
      .expect(200);
    expect(candidates.body.data.items).toContainEqual(
      expect.objectContaining({ id: memberBActor.id }),
    );
    const recoverRes = await hodAActor.agent
      .post(`/api/v1/tasks/${taskId}/recover`)
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        assigneeId: memberBActor.id,
        expectedVersion: Number(unassignedDetail.body.data.version),
      })
      .expect(200);
    expect(recoverRes.body.data.currentAssignee.id).toBe(memberBActor.id);
    expect(recoverRes.body.data.isUnassigned).toBe(false);

    // Unassigned recovery does NOT create a TaskReassignmentHistory row
    const detailAfterRecover = await hodAActor.agent
      .get(`/api/v1/tasks/${taskId}`)
      .expect(200);
    expect(detailAfterRecover.body.data.reassignmentHistory).toHaveLength(0);
    expect(detailAfterRecover.body.data.assignmentRelationships).toHaveLength(
      2,
    );
    expect(
      detailAfterRecover.body.data.assignmentRelationships[1].creationSource,
    ).toBe('UNASSIGNED_RECOVERY');
  });
  it('CR-003 enforces the transfer matrix, independent access and role snapshots', async () => {
    const create = async (manager: LoggedInActor, employee: LoggedInActor) => {
      const res = await manager.agent
        .post('/api/v1/tasks')
        .set('X-CSRF-Token', manager.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          title: 'Transfer matrix',
          entityName: 'Scope',
          description: 'Preserve this task',
          priority: 'URGENT',
          taskDate: '2026-12-09',
          assigneeId: employee.id,
        })
        .expect(201);
      return res.body.data.id as string;
    };
    const chain = async (manager: LoggedInActor, actors: LoggedInActor[]) => {
      const id = await create(manager, actors[0]!);
      const path = '/api/v1/tasks/' + id;
      const read = () =>
        dbClient.prisma.task.findUniqueOrThrow({ where: { id } });
      const original = await read();
      const count = () =>
        dbClient.prisma.task.count({ where: { status: { not: 'COMPLETED' } } });
      const active = await count();
      const role = (actor: LoggedInActor) =>
        actor === headActor
          ? 'HEAD'
          : actor === hodAActor || actor === hodBActor
            ? 'HOD'
            : 'MEMBER';
      for (const [index, sender] of actors.slice(0, -1).entries()) {
        const receiver = actors[index + 1]!;
        const current = await read();
        const send = (
          who: LoggedInActor,
          to: LoggedInActor,
          expectedVersion = current.version,
        ) =>
          who.agent
            .post(path + '/transfer')
            .set('X-CSRF-Token', who.csrfToken)
            .send({ replacementEmployeeId: to.id, expectedVersion });
        const choices = await sender.agent
          .get(path + '/transfer-candidates')
          .expect(200);
        const ids = choices.body.data.items.map(
          (item: { id: string }) => item.id,
        );
        for (const other of [
          adminActor,
          headActor,
          hodAActor,
          hodBActor,
          memberAActor,
          memberBActor,
        ]) {
          const allowed =
            other !== sender &&
            other !== manager &&
            other !== adminActor &&
            (role(sender) !== 'MEMBER' || role(other) === 'MEMBER');
          expect(ids.includes(other.id)).toBe(allowed);
          if (!allowed)
            await send(sender, other).expect(other === sender ? 422 : 403);
        }
        await manager.agent.get(path + '/transfer-candidates').expect(404);
        await send(manager, receiver).expect(404);
        await send(
          sender,
          receiver,
          current.version === 1 ? 2 : current.version - 1,
        ).expect(409);
        await send(sender, receiver).expect(200);
        await sender.agent
          .get(path)
          .expect(role(sender) === 'MEMBER' ? 404 : 200);
        await sender.agent.get(path + '/transfer-candidates').expect(404);
        expect(await read()).toMatchObject({
          originalCreatorId: original.originalCreatorId,
          currentAssignerId: manager.id,
          currentAssigneeId: receiver.id,
          readableTaskId: original.readableTaskId,
          createdAt: original.createdAt,
          taskDate: original.taskDate,
          entityName: original.entityName,
          title: original.title,
          description: original.description,
          priority: original.priority,
          status: 'ASSIGNED',
        });
        expect(await count()).toBe(active);
        const history = await dbClient.prisma.taskReassignmentHistory.findMany({
          where: { taskId: id },
          orderBy: { createdAt: 'asc' },
        });
        expect(history).toHaveLength(index + 1);
        expect(history.at(-1)).toMatchObject({
          actorRoleSnapshot: role(sender),
          previousRoleSnapshot: role(sender),
          replacementRoleSnapshot: role(receiver),
          performedById: sender.id,
        });
      }
    };
    await chain(adminActor, [
      hodAActor,
      headActor,
      hodBActor,
      hodAActor,
      memberAActor,
      memberBActor,
    ]);
    await chain(hodAActor, [headActor, memberBActor]);
  });

  it('serializes transfer against deletion of the receiving employee', async () => {
    const created = await hodAActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hodAActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Deletion race',
        entityName: 'RACE',
        taskDate: '2026-12-09',
        description: 'Concurrent deletion verification',
        assigneeId: memberAActor.id,
        priority: 'NORMAL',
      })
      .expect(201);
    const task = created.body.data;
    const preview = await adminActor.agent
      .get(`/api/v1/employees/${memberBActor.id}/deletion-preview`)
      .expect(200);
    const [transfer, deletion] = await Promise.all([
      memberAActor.agent
        .post(`/api/v1/tasks/${task.id}/transfer`)
        .set('X-CSRF-Token', memberAActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          replacementEmployeeId: memberBActor.id,
          expectedVersion: Number(task.version),
        }),
      adminActor.agent
        .post(`/api/v1/employees/${memberBActor.id}/delete`)
        .set('X-CSRF-Token', adminActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          mode: 'WITHOUT_TRANSFER',
          expectedVersion: Number(preview.body.data.employeeVersion),
          previewToken: preview.body.data.previewToken,
          transfers: [],
        }),
    ]);
    const finalTask = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });
    const account = await dbClient.prisma.account.findUnique({
      where: { id: memberBActor.id },
    });
    if (!account) expect(finalTask.currentAssigneeId).not.toBe(memberBActor.id);
    if (transfer.status === 200 && account)
      expect(finalTask.currentAssigneeId).toBe(memberBActor.id);
    expect(
      [transfer.status === 200, deletion.status === 200].some(Boolean),
    ).toBe(true);
  });
});
