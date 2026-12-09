import 'reflect-metadata';
import type { EmployeeRole } from '@tasky/contracts';
import type { AuthenticatedActor } from '../src/common/policies/authorization-context';
import { DashboardPolicy } from '../src/modules/dashboard/dashboard.policy';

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
    ).toThrow();
    expect(() =>
      policy.validateFilterQuery(member, { ownership: 'UNASSIGNED' }),
    ).toThrow();
    expect(() =>
      policy.validateFilterQuery(head, {
        dateFrom: '2026-12-10',
        dateTo: '2026-12-09',
      }),
    ).toThrow();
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
});
