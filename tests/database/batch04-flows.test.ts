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

describe('BATCH-04 advanced employee operations, task deletion, notifications, and live sync on PostgreSQL 18', () => {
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
        POSTGRES_DB: 'tasky_batch04_test',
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
    databaseUrl = `postgresql://postgres:${pgPassword}@${host}:${port}/tasky_batch04_test`;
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
        email: 'admin.b04@tasky.local',
        passwordHash: await hashPasswordArgon2id(adminPass),
      },
      head: {
        fullName: 'Test Head',
        email: 'head.b04@tasky.local',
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

    const hod1Id = await seedEmployee('HOD One', 'hod1.b04@tasky.local', 'HOD');
    const hod2Id = await seedEmployee('HOD Two', 'hod2.b04@tasky.local', 'HOD');
    const member1Id = await seedEmployee(
      'Member One',
      'member1.b04@tasky.local',
      'MEMBER',
    );
    const member2Id = await seedEmployee(
      'Member Two',
      'member2.b04@tasky.local',
      'MEMBER',
    );

    app = await NestFactory.create(AppModule, { logger: false });
    configureApiApp(app);
    await app.init();

    adminActor = await loginEmployee(adminRow.email, adminPass, adminRow.id);
    headActor = await loginEmployee(headRow.email, headPass, headRow.id);
    hod1Actor = await loginEmployee(
      'hod1.b04@tasky.local',
      employeePass,
      hod1Id,
    );
    hod2Actor = await loginEmployee(
      'hod2.b04@tasky.local',
      employeePass,
      hod2Id,
    );
    member1Actor = await loginEmployee(
      'member1.b04@tasky.local',
      employeePass,
      member1Id,
    );
    member2Actor = await loginEmployee(
      'member2.b04@tasky.local',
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

  it('blocks role change with unfinished personally assigned tasks and executes HOD -> MEMBER demotion preserving current assigner responsibility (EMP-05, EMP-06)', async () => {
    // 1. Protected system account check
    await adminActor.agent
      .get(
        `/api/v1/employees/${headActor.id}/role-change-preview?targetRole=MEMBER`,
      )
      .expect(403);

    // 2. Admin assigns a personal task to HOD One -> role change preview must block
    const hodPersonalTaskRes = await adminActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'HOD Personal Audit',
        entityName: 'ACME HOLDCO',
        taskDate: '2026-12-09',
        description: 'Must finish before demotion',
        priority: 'NORMAL',
        assigneeId: hod1Actor.id,
      })
      .expect(201);
    const hodPersonalTaskId = hodPersonalTaskRes.body.data.id as string;
    const hodPersonalTaskVersion = Number(
      hodPersonalTaskRes.body.data.version as string,
    );

    // HOD One assigns a task to Member One (HOD as currentAssigner)
    const hodAssignedTaskRes = await hod1Actor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', hod1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Member Filing Task',
        entityName: 'BETA ENTERPRISES',
        taskDate: '2026-12-09',
        description: 'Delegated from HOD One',
        priority: 'URGENT',
        assigneeId: member1Actor.id,
      })
      .expect(201);
    const hodAssignedTaskId = hodAssignedTaskRes.body.data.id as string;

    const blockedPreview = await adminActor.agent
      .get(
        `/api/v1/employees/${hod1Actor.id}/role-change-preview?targetRole=MEMBER`,
      )
      .expect(200);
    expect(blockedPreview.body.data.canChange).toBe(false);
    expect(blockedPreview.body.data.unfinishedPersonallyAssignedCount).toBe(1);

    await adminActor.agent
      .post(`/api/v1/employees/${hod1Actor.id}/role-change`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        targetRole: 'MEMBER',
        expectedVersion: Number(blockedPreview.body.data.employeeVersion),
        previewToken: blockedPreview.body.data.previewToken,
      })
      .expect(409);

    // 3. Delete HOD's unfinished personal task (also tests TASK-12 guardrails!)
    // Head and HOD One can read this task but neither manages it.
    await headActor.agent
      .delete(`/api/v1/tasks/${hodPersonalTaskId}`)
      .set('X-CSRF-Token', headActor.csrfToken)
      .set('If-Match', `"${hodPersonalTaskVersion}"`)
      .set('Idempotency-Key', randomUUID())
      .expect(403);

    await hod1Actor.agent
      .delete(`/api/v1/tasks/${hodPersonalTaskId}`)
      .set('X-CSRF-Token', hod1Actor.csrfToken)
      .set('If-Match', `"${hodPersonalTaskVersion}"`)
      .set('Idempotency-Key', randomUUID())
      .expect(403);

    // Missing If-Match -> 422
    await adminActor.agent
      .delete(`/api/v1/tasks/${hodPersonalTaskId}`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .expect(422);

    // Admin deletes eligible task with If-Match + Idempotency-Key
    const deleteKey = randomUUID();
    await adminActor.agent
      .delete(`/api/v1/tasks/${hodPersonalTaskId}`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('If-Match', `"${hodPersonalTaskVersion}"`)
      .set('Idempotency-Key', deleteKey)
      .expect(204);

    // Replay same Idempotency-Key -> still 204 cleanly
    await adminActor.agent
      .delete(`/api/v1/tasks/${hodPersonalTaskId}`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('If-Match', `"${hodPersonalTaskVersion}"`)
      .set('Idempotency-Key', deleteKey)
      .expect(204);

    const taskDeleteRec = await dbClient.prisma.taskDeletionRecord.findUnique({
      where: { deletedTaskUuid: hodPersonalTaskId },
    });
    expect(taskDeleteRec).not.toBeNull();

    // 4. Now HOD One has 0 unfinished assigned tasks and 1 unfinished assigner task -> preview allows MEMBER demotion
    const outside = await adminActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Visibility check',
        entityName: 'Beta',
        taskDate: '2026-12-09',
        description: 'Unrelated work',
        priority: 'NORMAL',
        assigneeId: member1Actor.id,
      })
      .expect(201);
    const unrelated = '/api/v1/tasks/' + outside.body.data.id;
    await hod1Actor.agent.get(unrelated).expect(200);
    const allowedPreview = await adminActor.agent
      .get(
        `/api/v1/employees/${hod1Actor.id}/role-change-preview?targetRole=MEMBER`,
      )
      .expect(200);
    expect(allowedPreview.body.data.canChange).toBe(true);
    expect(allowedPreview.body.data.unfinishedPersonallyAssignedCount).toBe(0);
    expect(allowedPreview.body.data.assignerTransferCount).toBe(0);

    const roleChangeRes = await adminActor.agent
      .post(`/api/v1/employees/${hod1Actor.id}/role-change`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        targetRole: 'MEMBER',
        expectedVersion: Number(allowedPreview.body.data.employeeVersion),
        previewToken: allowedPreview.body.data.previewToken,
      })
      .expect(200);

    expect(roleChangeRes.body.data.previousRole).toBe('HOD');
    expect(roleChangeRes.body.data.currentRole).toBe('MEMBER');
    expect(roleChangeRes.body.data.assignerTransferCount).toBe(0);

    await hod1Actor.agent.get(unrelated).expect(404);
    await hod1Actor.agent.get('/api/v1/tasks/' + hodAssignedTaskId).expect(200);
    // CR-002 preserves the existing task manager after role modification
    const transferredTask = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: hodAssignedTaskId },
    });
    expect(transferredTask.currentAssignerId).toBe(hod1Actor.id);

    // Verify SYNC-01 excludes EMPLOYEES/REGISTRATIONS for Member and includes AUTHORIZATION bump
    const syncMember = await member1Actor.agent
      .get('/api/v1/synchronization')
      .expect(200);
    expect(syncMember.body.data.revisions.EMPLOYEES).toBeUndefined();
    expect(syncMember.body.data.revisions.REGISTRATIONS).toBeUndefined();
    expect(syncMember.body.data.revisions.TASKS).toBeDefined();

    const syncHod1 = await hod1Actor.agent
      .get('/api/v1/synchronization')
      .expect(200);
    expect(Number(syncHod1.body.data.revisions.AUTHORIZATION)).toBeGreaterThan(
      0,
    );
  });

  it('executes notification centre endpoints (NOT-01..08), enforces destination access and deletion receipt preservation', async () => {
    // Role modification notifies the affected employee.
    const summaryRes = await hod1Actor.agent
      .get('/api/v1/notifications/summary')
      .expect(200);
    expect(summaryRes.body.data.unreadCount).toBeGreaterThanOrEqual(1);
    expect(summaryRes.body.data.totalCount).toBeGreaterThanOrEqual(1);

    const recentRes = await hod1Actor.agent
      .get('/api/v1/notifications/recent')
      .expect(200);
    expect(recentRes.body.data.items.length).toBeLessThanOrEqual(5);
    expect(recentRes.body.data.items.length).toBeGreaterThanOrEqual(1);

    const notifId = recentRes.body.data.items[0].id as string;

    // Cross-user access must return non-disclosing 404
    await member2Actor.agent
      .post(`/api/v1/notifications/${notifId}/read`)
      .set('X-CSRF-Token', member2Actor.csrfToken)
      .expect(404);

    // Mark individual read + verify idempotent replay
    const readRes1 = await hod1Actor.agent
      .post(`/api/v1/notifications/${notifId}/read`)
      .set('X-CSRF-Token', hod1Actor.csrfToken)
      .expect(200);
    expect(readRes1.body.data.isRead).toBe(true);

    const readRes2 = await hod1Actor.agent
      .post(`/api/v1/notifications/${notifId}/read`)
      .set('X-CSRF-Token', hod1Actor.csrfToken)
      .expect(200);
    expect(readRes2.body.data.readAt).toBe(readRes1.body.data.readAt);

    // Resolve destination live
    const destRes = await hod1Actor.agent
      .get(`/api/v1/notifications/${notifId}/destination`)
      .expect(200);
    expect(destRes.body.data.available).toBe(true);

    // List unread & read filters
    const readList = await hod1Actor.agent
      .get('/api/v1/notifications?readState=READ&limit=10')
      .expect(200);
    expect(
      readList.body.data.items.some((i: { id: string }) => i.id === notifId),
    ).toBe(true);

    const receiptCount = await dbClient.prisma.notificationEventReceipt.count({
      where: { recipientIdentityId: hod1Actor.id },
    });
    await member2Actor.agent
      .delete(`/api/v1/notifications/${notifId}`)
      .set('X-CSRF-Token', member2Actor.csrfToken)
      .expect(404);
    await hod1Actor.agent
      .delete(`/api/v1/notifications/${notifId}`)
      .set('X-CSRF-Token', hod1Actor.csrfToken)
      .expect(204);
    expect(
      await dbClient.prisma.notification.findUnique({ where: { id: notifId } }),
    ).toBeNull();
    expect(
      await dbClient.prisma.notificationEventReceipt.count({
        where: { recipientIdentityId: hod1Actor.id },
      }),
    ).toBe(receiptCount);

    // Mark all read and clear all on Member1 while verifying NotificationEventReceipt survives
    const member1ReceiptsBefore =
      await dbClient.prisma.notificationEventReceipt.count({
        where: { recipientIdentityId: member1Actor.id },
      });
    expect(member1ReceiptsBefore).toBeGreaterThanOrEqual(1);

    await member1Actor.agent
      .post('/api/v1/notifications/read-all')
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .expect(200);

    const readSummary = await member1Actor.agent
      .get('/api/v1/notifications/summary')
      .expect(200);
    expect(readSummary.body.data.unreadCount).toBe(0);

    const clearRes = await member1Actor.agent
      .post('/api/v1/notifications/clear')
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .expect(200);
    expect(clearRes.body.data.deletedCount).toBeGreaterThanOrEqual(1);
    expect(readSummary.body.data.totalCount).toBe(
      clearRes.body.data.deletedCount,
    );
    const emptySummary = await member1Actor.agent
      .get('/api/v1/notifications/summary')
      .expect(200);
    expect(emptySummary.body.data).toMatchObject({
      totalCount: 0,
      unreadCount: 0,
    });

    const member1ReceiptsAfter =
      await dbClient.prisma.notificationEventReceipt.count({
        where: { recipientIdentityId: member1Actor.id },
      });
    expect(member1ReceiptsAfter).toBe(member1ReceiptsBefore);
  });

  it('executes employee deletion (WITH_TRANSFER + WITHOUT_TRANSFER), OPS-03 operation tracking, notification destination clearing on task delete, and historical completed-task survival (EMP-07..09, OPS-03)', async () => {
    // 1. Admin creates a COMPLETED task for Member One & an active ASSIGNED task for Member One + an IN_PROGRESS task for notification-clearing test
    const completedTaskRes = await adminActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Completed Statutory Audit',
        entityName: 'GAMMA METALS',
        taskDate: '2026-12-09',
        description: 'Will complete before deleting Member One',
        priority: 'NORMAL',
        assigneeId: member1Actor.id,
      })
      .expect(201);
    const completedTaskId = completedTaskRes.body.data.id as string;

    const openRes = await member1Actor.agent
      .post(`/api/v1/tasks/${completedTaskId}/open`)
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .send({ expectedVersion: 1 })
      .expect(200);

    const submitRes = await member1Actor.agent
      .post(`/api/v1/tasks/${completedTaskId}/completions`)
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        remarks: 'Completed on time',
        expectedVersion: Number(openRes.body.data.version),
      })
      .expect(201);
    const submissionId = submitRes.body.data.submissionId as string;

    await adminActor.agent
      .post(
        `/api/v1/tasks/${completedTaskId}/completions/${submissionId}/accept`,
      )
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        expectedTaskVersion: Number(submitRes.body.data.taskVersion),
        expectedSubmissionVersion: 1,
      })
      .expect(200);

    // Completed task cannot be deleted (TASK-12 -> 409)
    await adminActor.agent
      .delete(`/api/v1/tasks/${completedTaskId}`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('If-Match', '"4"')
      .set('Idempotency-Key', randomUUID())
      .expect(409);

    // 2. Head creates a task for HOD Two -> Head previews deletion of HOD Two -> must only allow WITHOUT_TRANSFER
    const hod2Preview = await headActor.agent
      .get(`/api/v1/employees/${hod2Actor.id}/deletion-preview`)
      .expect(200);
    expect(hod2Preview.body.data.allowedDeletionModes).toEqual([
      'WITHOUT_TRANSFER',
    ]);

    // 3. Head assigns an active task to Member One and previews Member One deletion
    const activeTaskRes = await headActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', headActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Active Filing For Transfer',
        entityName: 'DELTA FOODS',
        taskDate: '2026-12-09',
        description: 'Needs transfer to Member Two',
        priority: 'URGENT',
        assigneeId: member1Actor.id,
      })
      .expect(201);
    const activeTaskId = activeTaskRes.body.data.id as string;

    // Also create a task assigned by Admin to Member One and later check destination clearing when Admin deletes an eligible task before employee deletion
    const deletableTaskRes = await adminActor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Ephemeral Task For Notification Invalidation',
        entityName: 'EPSILON PHARMA',
        taskDate: '2026-12-09',
        description: 'Task will be deleted',
        priority: 'NORMAL',
        assigneeId: member2Actor.id,
      })
      .expect(201);
    const deletableTaskId = deletableTaskRes.body.data.id as string;
    const m2Notifs = await member2Actor.agent
      .get('/api/v1/notifications?limit=10')
      .expect(200);
    const ephemeralNotif = m2Notifs.body.data.items.find(
      (i: { summary: string }) => i.summary.includes('EPSILON PHARMA'),
    );
    expect(ephemeralNotif).toBeDefined();

    await adminActor.agent
      .delete(`/api/v1/tasks/${deletableTaskId}`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('If-Match', '"1"')
      .set('Idempotency-Key', randomUUID())
      .expect(204);

    const invalidDest = await member2Actor.agent
      .get(`/api/v1/notifications/${ephemeralNotif.id}/destination`)
      .expect(200);
    expect(invalidDest.body.data.available).toBe(false);
    expect(invalidDest.body.data.type).toBe('NONE');

    // CR-002: a Member can manage work assigned to another employee.
    const managedTask = await member1Actor.agent
      .post('/api/v1/tasks')
      .set('X-CSRF-Token', member1Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        title: 'Member managed work',
        entityName: 'OMEGA',
        taskDate: '2026-12-09',
        description: 'Ownership inheritance verification',
        priority: 'NORMAL',
        assigneeId: hod2Actor.id,
      })
      .expect(201);
    const managedTaskId = managedTask.body.data.id as string;

    const managedOpen = await hod2Actor.agent
      .post(`/api/v1/tasks/${managedTaskId}/open`)
      .set('X-CSRF-Token', hod2Actor.csrfToken)
      .send({ expectedVersion: Number(managedTask.body.data.version) })
      .expect(200);
    const managedSubmission = await hod2Actor.agent
      .post(`/api/v1/tasks/${managedTaskId}/completions`)
      .set('X-CSRF-Token', hod2Actor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        remarks: 'Ready for review',
        expectedVersion: Number(managedOpen.body.data.version),
      })
      .expect(201);

    // Now preview Member One deletion as Head
    const m1DelPreview = await headActor.agent
      .get(`/api/v1/employees/${member1Actor.id}/deletion-preview`)
      .expect(200);
    expect(m1DelPreview.body.data.allowedDeletionModes).toEqual([
      'WITH_TRANSFER',
      'WITHOUT_TRANSFER',
    ]);
    const hasActiveTask = m1DelPreview.body.data.transferTasks.some(
      (t: { id: string }) => t.id === activeTaskId,
    );
    expect(hasActiveTask).toBe(true);

    // Fetch eligible deletion candidates for activeTaskId
    const candRes = await headActor.agent
      .get(
        `/api/v1/employees/${member1Actor.id}/deletion-candidates?taskId=${activeTaskId}`,
      )
      .expect(200);
    expect(
      candRes.body.data.items.some(
        (c: { id: string }) => c.id === member2Actor.id,
      ),
    ).toBe(true);

    // Execute Member One deletion WITH_TRANSFER for activeTaskId -> Member Two
    const m1DeleteTransfers = m1DelPreview.body.data.transferTasks.map(
      (t: { id: string }) => ({
        taskId: t.id,
        replacementEmployeeId:
          t.id === activeTaskId ? member2Actor.id : member2Actor.id,
      }),
    );

    const deleteM1Res = await headActor.agent
      .post(`/api/v1/employees/${member1Actor.id}/delete`)
      .set('X-CSRF-Token', headActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        mode: 'WITH_TRANSFER',
        expectedVersion: Number(m1DelPreview.body.data.employeeVersion),
        previewToken: m1DelPreview.body.data.previewToken,
        transfers: m1DeleteTransfers,
        managementSuccessorId: adminActor.id,
      })
      .expect(200);

    expect(deleteM1Res.body.data.assignerTransferCount).toBe(1);
    const inherited = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: managedTaskId },
    });
    expect(inherited.currentAssignerId).toBe(adminActor.id);
    expect(inherited.currentAssigneeId).toBe(hod2Actor.id);
    expect(inherited.status).toBe('UNDER_REVIEW');
    await adminActor.agent
      .post(
        `/api/v1/tasks/${managedTaskId}/completions/${managedSubmission.body.data.submissionId}/accept`,
      )
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        expectedTaskVersion: inherited.version,
        expectedSubmissionVersion: 1,
      })
      .expect(200);
    expect(
      (
        await dbClient.prisma.task.findUniqueOrThrow({
          where: { id: managedTaskId },
        })
      ).status,
    ).toBe('COMPLETED');

    expect(deleteM1Res.body.data.operationId).toBeDefined();
    const opId = deleteM1Res.body.data.operationId as string;

    // OPS-03: deleting actor (Head) can inspect operation status; Admin gets 404
    const opStatus = await headActor.agent
      .get(`/api/v1/operations/${opId}`)
      .expect(200);
    expect(opStatus.body.data.operationId).toBe(opId);
    expect(opStatus.body.data.state).toBe('COMMITTED');
    expect(opStatus.body.data.resultCode).toBe('COMPLETED');

    await adminActor.agent.get(`/api/v1/operations/${opId}`).expect(404);

    // Verify completed task history survives Member One deletion & currentAssigneeId cleared cleanly
    const completedTaskAfter = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: completedTaskId },
    });
    expect(completedTaskAfter.status).toBe('COMPLETED');
    expect(completedTaskAfter.currentAssigneeId).toBeNull();

    const completedList = await adminActor.agent
      .get('/api/v1/tasks?view=completed&search=GAMMA')
      .expect(200);
    expect(completedList.body.data).toHaveLength(1);
    expect(completedList.body.data[0].completedEmployee.isDeleted).toBe(true);
    expect(completedList.body.data[0].completedEmployee.fullName).toContain(
      'Member One',
    );

    // 4. Member Two submits a task for completion BEFORE being deleted WITHOUT_TRANSFER -> DELETION_SNAPSHOT allows HOD/Admin to accept afterward
    const submitBeforeDeparture = async (title: string) => {
      const snapshotTaskRes = await adminActor.agent
        .post('/api/v1/tasks')
        .set('X-CSRF-Token', adminActor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({
          title,
          entityName: 'ZETA LOGISTICS',
          taskDate: '2026-12-09',
          description: 'Submitted then employee deleted',
          priority: 'NORMAL',
          assigneeId: member2Actor.id,
        })
        .expect(201);
      const taskId = snapshotTaskRes.body.data.id as string;

      await member2Actor.agent
        .post(`/api/v1/tasks/${taskId}/open`)
        .set('X-CSRF-Token', member2Actor.csrfToken)
        .send({ expectedVersion: 1 })
        .expect(200);

      const sub2Res = await member2Actor.agent
        .post(`/api/v1/tasks/${taskId}/completions`)
        .set('X-CSRF-Token', member2Actor.csrfToken)
        .set('Idempotency-Key', randomUUID())
        .send({ remarks: 'Ready for review', expectedVersion: 2 })
        .expect(201);
      const submissionId = sub2Res.body.data.submissionId as string;
      return { taskId, submissionId };
    };
    const { taskId: snapshotTaskId, submissionId: sub2Id } =
      await submitBeforeDeparture('Under Review Before Deletion');
    const { taskId: rejectTaskId, submissionId: rejectSubmissionId } =
      await submitBeforeDeparture('Rejection after departure');
    const queueSize = async () =>
      (
        await adminActor.agent
          .get('/api/v1/dashboard/action-required')
          .expect(200)
      ).body.data.unassignedTasksCount;
    const beforeDeletion = await queueSize();
    const departingWork = await dbClient.prisma.task.count({
      where: {
        currentAssigneeId: member2Actor.id,
        status: { not: 'COMPLETED' },
      },
    });
    expect(departingWork).toBeGreaterThanOrEqual(3);
    const m2Preview = await adminActor.agent
      .get(`/api/v1/employees/${member2Actor.id}/deletion-preview`)
      .expect(200);

    await adminActor.agent
      .post(`/api/v1/employees/${member2Actor.id}/delete`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        mode: 'WITHOUT_TRANSFER',
        expectedVersion: Number(m2Preview.body.data.employeeVersion),
        previewToken: m2Preview.body.data.previewToken,
        transfers: [],
      })
      .expect(200);

    // Verify historical identity snapshot was stored on AccountIdentity & active transferred task became unassigned
    const member2Identity =
      await dbClient.prisma.accountIdentity.findUniqueOrThrow({
        where: { id: member2Actor.id },
      });
    expect(member2Identity.historicalName).toBe('Member Two');
    expect(member2Identity.historicalRole).toBe('MEMBER');
    expect(member2Identity.deletedAt).not.toBeNull();

    const snapshotTaskDb = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: snapshotTaskId },
    });
    expect(snapshotTaskDb.currentAssigneeId).toBeNull();

    const activeTaskDb = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: activeTaskId },
    });
    expect(activeTaskDb.currentAssigneeId).toBeNull();

    const newlyUnassigned = await queueSize();
    expect(newlyUnassigned).toBe(beforeDeletion + departingWork);
    await adminActor.agent
      .post(
        `/api/v1/tasks/${rejectTaskId}/completions/${rejectSubmissionId}/reject`,
      )
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        expectedTaskVersion: (
          await dbClient.prisma.task.findUniqueOrThrow({
            where: { id: rejectTaskId },
          })
        ).version,
        expectedSubmissionVersion: 1,
        instructions: 'Recheck the ledger.',
      })
      .expect(200);
    expect(
      await dbClient.prisma.task.findUniqueOrThrow({
        where: { id: rejectTaskId },
      }),
    ).toMatchObject({ currentAssigneeId: null, status: 'REOPENED' });
    expect(await queueSize()).toBe(newlyUnassigned);

    // Admin accepts Member Two's pending completion submission even after Member Two was deleted!
    const acceptAfterDelete = await adminActor.agent
      .post(`/api/v1/tasks/${snapshotTaskId}/completions/${sub2Id}/accept`)
      .set('X-CSRF-Token', adminActor.csrfToken)
      .set('Idempotency-Key', randomUUID())
      .send({
        expectedTaskVersion: snapshotTaskDb.version,
        expectedSubmissionVersion: 1,
      })
      .expect(200);
    expect(acceptAfterDelete.body.data.status).toBe('ACCEPTED');
    const finalSubmission =
      await dbClient.prisma.completionSubmission.findUniqueOrThrow({
        where: { id: sub2Id },
      });
    expect(finalSubmission.employeeSnapshotSource).toBe('DELETION_SNAPSHOT');
    const finalSnapshotTask = await dbClient.prisma.task.findUniqueOrThrow({
      where: { id: snapshotTaskId },
    });
    expect(finalSnapshotTask.status).toBe('COMPLETED');
    expect(await queueSize()).toBe(newlyUnassigned - 1);
  }, 180000);
});
