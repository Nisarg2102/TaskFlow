import 'reflect-metadata';
import type { EmployeeRole } from '@tasky/contracts';
import {
  AssigneeNotEligibleError,
  InvalidCursorError,
  SelfAssignmentNotAllowedError,
  TaskRequiresCompletionReviewError,
} from '../src/common/errors';
import type { AuthenticatedActor } from '../src/common/policies/authorization-context';
import { CryptographyService } from '../src/infrastructure/cryptography/cryptography.service';
import { SecurityConfigService } from '../src/infrastructure/security/security-config.service';
import { QueriesPolicy } from '../src/modules/queries/queries.policy';
import { CompletedCursorService } from '../src/modules/tasks/completed-cursor.service';
import { TasksPolicy } from '../src/modules/tasks/tasks.policy';

function makeActor(accountId: string, role: EmployeeRole): AuthenticatedActor {
  return {
    accountId,
    identityId: accountId,
    role,
    status: 'ACTIVE',
    sessionId: '0195f000-0000-7000-8000-000000000099',
    sessionScope: 'EMPLOYEE',
    reauthenticatedAt: null,
  };
}

describe('BATCH-03 TasksPolicy, QueriesPolicy, and CompletedCursorService', () => {
  const tasksPolicy = new TasksPolicy();
  const queriesPolicy = new QueriesPolicy();

  it('enforces the CR-002 assignment matrix, active status and self-assignment', () => {
    const roles: EmployeeRole[] = ['ADMIN', 'HEAD', 'HOD', 'MEMBER'];
    const permitted: Record<EmployeeRole, EmployeeRole[]> = {
      ADMIN: ['HEAD', 'HOD', 'MEMBER'],
      HEAD: ['HOD', 'MEMBER'],
      HOD: ['HEAD', 'HOD', 'MEMBER'],
      MEMBER: ['HEAD', 'HOD', 'MEMBER'],
    };
    for (const source of roles) {
      const actor = makeActor('source', source);
      expect(tasksPolicy.getAllowedTargetRoles(source)).toEqual(
        permitted[source],
      );
      for (const target of roles) {
        const assign = () =>
          tasksPolicy.assertCanAssignTo(actor, {
            id: 'target',
            role: target,
            status: 'ACTIVE',
          });
        if (permitted[source].includes(target)) expect(assign).not.toThrow();
        else expect(assign).toThrow(AssigneeNotEligibleError);
      }
      expect(() =>
        tasksPolicy.assertCanAssignTo(actor, {
          id: 'source',
          role: source,
          status: 'ACTIVE',
        }),
      ).toThrow(SelfAssignmentNotAllowedError);
      expect(() =>
        tasksPolicy.assertCanAssignTo(actor, {
          id: 'inactive',
          role: 'MEMBER',
          status: 'PENDING',
        }),
      ).toThrow(AssigneeNotEligibleError);
    }
  });

  it('enforces active task visibility including peer HOD reads and unassigned scoping', () => {
    const admin = makeActor('admin-1', 'ADMIN');
    const head = makeActor('head-1', 'HEAD');
    const hodA = makeActor('hod-a', 'HOD');
    const hodB = makeActor('hod-b', 'HOD');
    const memberA = makeActor('member-a', 'MEMBER');
    const memberB = makeActor('member-b', 'MEMBER');

    const headAssignedToHodA = {
      id: 'task-1',
      status: 'ASSIGNED' as const,
      currentAssignerId: head.accountId,
      currentAssigneeId: hodA.accountId,
      currentAssigneeRole: 'HOD' as const,
      version: 1,
    };
    expect(tasksPolicy.canViewActiveTask(admin, headAssignedToHodA)).toBe(true);
    expect(tasksPolicy.canViewActiveTask(head, headAssignedToHodA)).toBe(true);
    expect(tasksPolicy.canViewActiveTask(hodA, headAssignedToHodA)).toBe(true);
    expect(tasksPolicy.canViewActiveTask(hodB, headAssignedToHodA)).toBe(true);
    expect(() =>
      tasksPolicy.assertAssignerMutationAllowed(hodB, headAssignedToHodA, 1),
    ).toThrow();
    expect(
      tasksPolicy.canViewActiveTask(hodB, {
        ...headAssignedToHodA,
        currentAssignerId: admin.accountId,
        currentAssigneeId: head.accountId,
        currentAssigneeRole: 'HEAD',
      }),
    ).toBe(true);
    expect(tasksPolicy.canViewActiveTask(memberA, headAssignedToHodA)).toBe(
      false,
    );

    const unassignedOfHodA = {
      id: 'task-2',
      status: 'REOPENED' as const,
      currentAssignerId: hodA.accountId,
      currentAssigneeId: null,
      currentAssigneeRole: null,
      version: 2,
    };
    expect(tasksPolicy.canViewActiveTask(admin, unassignedOfHodA)).toBe(true);
    expect(tasksPolicy.canViewActiveTask(hodA, unassignedOfHodA)).toBe(true);
    expect(tasksPolicy.canViewActiveTask(hodB, unassignedOfHodA)).toBe(false);
    expect(tasksPolicy.canViewActiveTask(head, unassignedOfHodA)).toBe(false);

    const memberTask = {
      id: 'task-3',
      status: 'IN_PROGRESS' as const,
      currentAssignerId: hodA.accountId,
      currentAssigneeId: memberA.accountId,
      currentAssigneeRole: 'MEMBER' as const,
      version: 1,
    };
    expect(tasksPolicy.canViewActiveTask(memberA, memberTask)).toBe(true);
    expect(tasksPolicy.canViewActiveTask(memberB, memberTask)).toBe(false);
    expect(tasksPolicy.canViewActiveTask(hodB, memberTask)).toBe(true);
  });

  it('offers Members management actions only on tasks they manage and withholds deletion', () => {
    const member = makeActor('member-a', 'MEMBER');
    const managed = {
      status: 'IN_PROGRESS' as const,
      currentAssignerId: 'member-a',
      currentAssigneeId: 'head-a',
    };
    expect(tasksPolicy.computeAvailableActions(member, managed)).toMatchObject({
      edit: true,
      reassign: true,
      delete: false,
      open: false,
      submitCompletion: false,
      verifyCompletion: false,
    });
    expect(
      tasksPolicy.computeAvailableActions(member, {
        ...managed,
        status: 'UNDER_REVIEW',
      }).verifyCompletion,
    ).toBe(true);
    expect(
      tasksPolicy.computeAvailableActions(
        makeActor('member-b', 'MEMBER'),
        managed,
      ),
    ).toMatchObject({ edit: false, reassign: false, delete: false });
  });

  it('preserves a demoted manager’s task access and completed review history', () => {
    const manager = makeActor('former-hod', 'MEMBER');
    expect(
      tasksPolicy.canViewActiveTask(manager, {
        id: 'managed-task',
        status: 'IN_PROGRESS',
        currentAssignerId: manager.accountId,
        currentAssigneeId: 'worker',
        currentAssigneeRole: 'HOD',
        version: 1,
      }),
    ).toBe(true);
    expect(
      tasksPolicy.canViewCompletedTask(manager, {
        id: 'completed-task',
        submittedById: 'worker',
        reviewedById: manager.accountId,
        completedEmployeeRole: 'HOD',
      }),
    ).toBe(true);
    expect(
      tasksPolicy.canViewCompletedTask(makeActor('other', 'MEMBER'), {
        id: 'completed-task',
        submittedById: 'worker',
        reviewedById: manager.accountId,
        completedEmployeeRole: 'HOD',
      }),
    ).toBe(false);
  });

  it('enforces CR-001 completed-task visibility predicate and strict participant-only private queries', () => {
    const admin = makeActor('admin-1', 'ADMIN');
    const head = makeActor('head-1', 'HEAD');
    const hod = makeActor('hod-1', 'HOD');
    const member = makeActor('member-1', 'MEMBER');

    const headCompletedOwnTask = {
      id: 'comp-1',
      submittedById: head.accountId,
      reviewedById: admin.accountId,
      completedEmployeeRole: 'HEAD' as const,
    };
    expect(tasksPolicy.canViewCompletedTask(head, headCompletedOwnTask)).toBe(
      true,
    );
    expect(tasksPolicy.canViewCompletedTask(hod, headCompletedOwnTask)).toBe(
      false,
    );
    expect(tasksPolicy.canViewCompletedTask(member, headCompletedOwnTask)).toBe(
      false,
    );

    expect(() =>
      tasksPolicy.assertAssignerMutationAllowed(
        hod,
        {
          id: 'task-under-review',
          status: 'UNDER_REVIEW',
          currentAssignerId: hod.accountId,
          currentAssigneeId: member.accountId,
          currentAssigneeRole: 'MEMBER',
          version: 3,
        },
        3,
      ),
    ).toThrow(TaskRequiresCompletionReviewError);

    expect(
      queriesPolicy.isRelationshipParticipant(admin, {
        assignerId: hod.accountId,
        employeeId: member.accountId,
      }),
    ).toBe(false);
    expect(
      queriesPolicy.isRelationshipParticipant(member, {
        assignerId: hod.accountId,
        employeeId: member.accountId,
      }),
    ).toBe(true);
  });

  it('binds completed-task cursors to viewer ID and filter digest and rejects tampering', () => {
    const previousSecret = process.env.AUTH_SESSION_SECRET;
    process.env.AUTH_SESSION_SECRET = '0123456789abcdef0123456789abcdef';
    try {
      const crypto = new CryptographyService();
      const security = new SecurityConfigService(crypto);
      const cursorService = new CompletedCursorService(crypto, security);

      const filterDigest = cursorService.computeFilterDigest({
        entityName: 'ACME CORP',
        limit: 25,
      });
      const reviewedAt = new Date('2026-12-08T10:15:00.000Z');
      const taskId = '0195f000-0000-7000-8000-000000000123';

      const cursor = cursorService.encodeCursor({
        viewerId: 'viewer-1',
        filterDigest,
        reviewedAt,
        taskId,
      });

      const decoded = cursorService.decodeAndVerify(
        cursor,
        'viewer-1',
        filterDigest,
      );
      expect(decoded.taskId).toBe(taskId);
      expect(decoded.reviewedAt.toISOString()).toBe(reviewedAt.toISOString());

      expect(() =>
        cursorService.decodeAndVerify(cursor, 'viewer-2', filterDigest),
      ).toThrow(InvalidCursorError);

      expect(() =>
        cursorService.decodeAndVerify(
          cursor,
          'viewer-1',
          cursorService.computeFilterDigest({ entityName: 'OTHER' }),
        ),
      ).toThrow(InvalidCursorError);

      expect(() =>
        cursorService.decodeAndVerify(
          `${cursor}tamper`,
          'viewer-1',
          filterDigest,
        ),
      ).toThrow(InvalidCursorError);
    } finally {
      if (previousSecret === undefined) {
        delete process.env.AUTH_SESSION_SECRET;
      } else {
        process.env.AUTH_SESSION_SECRET = previousSecret;
      }
    }
  });
});
