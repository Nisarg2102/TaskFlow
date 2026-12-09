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

  it('enforces hierarchical assignment eligibility and rejects self-assignment', () => {
    const admin = makeActor('admin-1', 'ADMIN');
    const head = makeActor('head-1', 'HEAD');
    const hod = makeActor('hod-1', 'HOD');
    const member = makeActor('member-1', 'MEMBER');

    expect(tasksPolicy.getAllowedTargetRoles('ADMIN')).toEqual([
      'HEAD',
      'HOD',
      'MEMBER',
    ]);
    expect(tasksPolicy.getAllowedTargetRoles('HEAD')).toEqual(['MEMBER']);
    expect(tasksPolicy.getAllowedTargetRoles('HOD')).toEqual(['MEMBER']);
    expect(tasksPolicy.getAllowedTargetRoles('MEMBER')).toEqual([]);

    expect(() =>
      tasksPolicy.assertCanAssignTo(admin, {
        id: 'admin-1',
        role: 'ADMIN',
        status: 'ACTIVE',
      }),
    ).toThrow(SelfAssignmentNotAllowedError);

    expect(() =>
      tasksPolicy.assertCanAssignTo(head, {
        id: 'hod-1',
        role: 'HOD',
        status: 'ACTIVE',
      }),
    ).toThrow(AssigneeNotEligibleError);

    expect(() =>
      tasksPolicy.assertCanAssignTo(hod, {
        id: 'member-1',
        role: 'MEMBER',
        status: 'ACTIVE',
      }),
    ).not.toThrow();

    expect(() =>
      tasksPolicy.assertCanAssignTo(member, {
        id: 'member-2',
        role: 'MEMBER',
        status: 'ACTIVE',
      }),
    ).toThrow('Your role does not permit assigning tasks.');
  });

  it('enforces active task visibility including peer HOD isolation and unassigned scoping', () => {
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
    expect(tasksPolicy.canViewActiveTask(hodB, headAssignedToHodA)).toBe(false);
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
