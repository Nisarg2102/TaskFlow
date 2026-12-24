import 'reflect-metadata';
import type { EmployeeRole } from '@tasky/contracts';
import type { AuthenticatedActor } from '../src/common/policies/authorization-context';
import { DashboardPolicy } from '../src/modules/dashboard/dashboard.policy';
import { DashboardService } from '../src/modules/dashboard/dashboard.service';
import { QueriesPolicy } from '../src/modules/queries/queries.policy';
import { TasksPolicy } from '../src/modules/tasks/tasks.policy';

function makeActor(id: string, role: EmployeeRole): AuthenticatedActor {
  return {
    accountId: id,
    identityId: id,
    role,
    status: 'ACTIVE',
    sessionId: '0195f000-0000-7000-8000-000000000099',
    sessionScope: 'EMPLOYEE',
    reauthenticatedAt: null,
  };
}

describe('BATCH-05 DashboardPolicy filters, CR-001 restrictions, IST age buckets, and trend buckets', () => {
  const policy = new DashboardPolicy();

  it('rejects management completion/approval filters, inverted dates, and role-incompatible ownership filters', () => {
    const admin = makeActor('admin-1', 'ADMIN');
    const head = makeActor('head-1', 'HEAD');
    const hod = makeActor('hod-1', 'HOD');
    const member = makeActor('member-1', 'MEMBER');

    for (const mgr of [admin, head, hod]) {
      expect(() =>
        policy.validateFilterQuery(mgr, { status: 'COMPLETED' }),
      ).toThrow();
      expect(() =>
        policy.validateFilterQuery(mgr, { dateType: 'APPROVAL_DATE' }),
      ).toThrow();
    }

    expect(() =>
      policy.validateFilterQuery(member, { status: 'COMPLETED' }),
    ).not.toThrow();
    expect(() =>
      policy.validateFilterQuery(member, { dateType: 'APPROVAL_DATE' }),
    ).not.toThrow();

    expect(() =>
      policy.validateFilterQuery(admin, { ownership: 'ASSIGNED_TO_ME' }),
    ).toThrow();
    expect(() =>
      policy.validateFilterQuery(member, { ownership: 'ASSIGNED_BY_ME' }),
    ).not.toThrow();
    expect(() =>
      policy.validateFilterQuery(member, { ownership: 'UNASSIGNED' }),
    ).not.toThrow();
    expect(() =>
      policy.validateFilterQuery(head, {
        dateFrom: '2026-12-10',
        dateTo: '2026-12-09',
      }),
    ).toThrow();
  });

  it('counts completion approvals for a Member as the current assigner', async () => {
    const count = jest.fn().mockResolvedValue(0);
    const findMany = jest.fn().mockResolvedValue([]);
    const service = new DashboardService(
      {
        getReadClient: () => ({ completionSubmission: { count, findMany } }),
      } as never,
      policy,
      new TasksPolicy(),
      new QueriesPolicy(),
    );
    await service.getCompletionsDashboard(
      makeActor('member-manager', 'MEMBER'),
    );
    expect(count).toHaveBeenCalledWith({
      where: {
        status: 'PENDING',
        task: { status: 'UNDER_REVIEW', currentAssignerId: 'member-manager' },
      },
    });
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'PENDING',
          task: { status: 'UNDER_REVIEW', currentAssignerId: 'member-manager' },
        },
      }),
    );
  });

  it('computes approved unfinished task age buckets in Asia/Kolkata calendar days without overdue semantics', () => {
    const now = new Date('2026-12-31T10:00:00.000Z'); // 15:30 IST on 2026-12-31
    expect(policy.getAgeBucket(new Date('2026-12-31T01:00:00.000Z'), now)).toBe(
      '0-2',
    );
    expect(policy.getAgeBucket(new Date('2026-12-29T01:00:00.000Z'), now)).toBe(
      '0-2',
    );
    expect(policy.getAgeBucket(new Date('2026-12-28T01:00:00.000Z'), now)).toBe(
      '3-7',
    );
    expect(policy.getAgeBucket(new Date('2026-12-20T01:00:00.000Z'), now)).toBe(
      '8-15',
    );
    expect(policy.getAgeBucket(new Date('2026-12-10T01:00:00.000Z'), now)).toBe(
      '16-30',
    );
    expect(policy.getAgeBucket(new Date('2026-11-20T01:00:00.000Z'), now)).toBe(
      '30+',
    );
  });

  it('buckets trend dates in Asia/Kolkata across DAY, WEEK, and MONTH granularities', () => {
    // 2026-12-08T19:00:00Z = 2026-12-09 00:30 IST (Wednesday)
    const instant = new Date('2026-12-08T19:00:00.000Z');
    expect(policy.formatTrendBucket(instant, 'DAY')).toBe('2026-12-09');
    expect(policy.formatTrendBucket(instant, 'MONTH')).toBe('2026-12');
    expect(policy.formatTrendBucket(instant, 'WEEK')).toBe('2026-12-07');
  });

  it('computes active statusPriorityDistribution and entity status/priority breakdowns without completed leakage for management', async () => {
    const sampleTasks = [
      { entityName: 'ACME CORP', status: 'ASSIGNED', priority: 'NORMAL' },
      { entityName: 'ACME CORP', status: 'IN_PROGRESS', priority: 'URGENT' },
      { entityName: 'ACME CORP', status: 'COMPLETED', priority: 'URGENT' },
      { entityName: 'BETA LLC', status: 'UNDER_REVIEW', priority: 'NORMAL' },
      { entityName: 'BETA LLC', status: 'REOPENED', priority: 'URGENT' },
    ];
    const mockDb = {
      getReadClient: () => ({
        task: {
          findMany: async () => sampleTasks,
        },
      }),
    };
    const service = new DashboardService(
      mockDb as never,
      policy,
      new TasksPolicy(),
      new QueriesPolicy(),
    );

    const admin = makeActor('admin-1', 'ADMIN');
    const dist = await service.getDistributions(admin, {});
    expect(dist.statusPriorityDistribution).toEqual([
      { key: 'ASSIGNED', label: 'Assigned', normal: 1, urgent: 0 },
      { key: 'IN_PROGRESS', label: 'In Progress', normal: 0, urgent: 1 },
      { key: 'UNDER_REVIEW', label: 'Under Review', normal: 1, urgent: 0 },
      { key: 'REOPENED', label: 'Reopened', normal: 0, urgent: 1 },
    ]);
    expect(dist.priorityDistribution).toEqual([
      { key: 'NORMAL', label: 'Normal', count: 2 },
      { key: 'URGENT', label: 'Urgent', count: 2 },
    ]);

    const entities = await service.getEntitiesDistribution(admin, {});
    expect(entities.items).toEqual([
      {
        entityName: 'ACME CORP',
        totalTasks: 2,
        unfinishedTasks: 2,
        normalCount: 1,
        urgentCount: 1,
        assignedCount: 1,
        inProgressCount: 1,
        underReviewCount: 0,
        reopenedCount: 0,
      },
      {
        entityName: 'BETA LLC',
        totalTasks: 2,
        unfinishedTasks: 2,
        normalCount: 1,
        urgentCount: 1,
        assignedCount: 0,
        inProgressCount: 0,
        underReviewCount: 1,
        reopenedCount: 1,
      },
    ]);
  });
});
