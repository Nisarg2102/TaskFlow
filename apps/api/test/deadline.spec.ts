import {
  deadlineChange,
  deadlineCondition,
  deadlineFilter,
  futureDeadline,
} from '../src/modules/tasks/deadline';
const now = Date.parse('2026-12-19T18:29:00Z');
const task = {
  status: 'ASSIGNED',
  currentAssignerId: 'owner',
  deadlineAt: new Date(now),
};
describe('CR-006', () => {
  it('rejects past, equal and invalid selections', () => {
    for (const d of [
      new Date(now - 1).toISOString(),
      task.deadlineAt.toISOString(),
      'bad',
    ])
      expect(() => futureDeadline(d, now)).toThrow();
  });
  it('uses IST midnight and strict overdue boundaries', () => {
    expect(deadlineCondition(task, new Date(now))).toBe('Due today');
    expect(deadlineCondition(task, new Date(now + 1))).toBe('Overdue');
    expect(
      deadlineCondition({ ...task, status: 'UNDER_REVIEW' }, new Date(now + 1)),
    ).toBeNull();
    expect(
      deadlineCondition(
        { ...task, deadlineAt: new Date(now + 60000) },
        new Date(now),
      ),
    ).toBe('Upcoming');
    expect(deadlineFilter('TODAY', new Date(now)).deadlineAt).toEqual({
      gte: new Date(now),
      lt: new Date(now + 60000),
    });
  });
  it('authorizes only the current assigner and requires replacement on expired rejection', () => {
    for (const actor of ['admin', 'hod', 'member', 'assignee'])
      expect(() => deadlineChange(task, actor, null, 'edit')).toThrow();
    expect(deadlineChange(task, 'owner', null, 'edit')).toEqual({
      deadlineAt: null,
    });
    expect(deadlineChange(task, 'owner', undefined, 'reassign')).toEqual({});
    expect(() => deadlineChange(task, 'owner', null, 'reassign')).toThrow();
    const pending = { ...task, status: 'UNDER_REVIEW' };
    expect(() =>
      deadlineChange(pending, 'owner', undefined, 'reject', now + 1),
    ).toThrow();
    expect(
      deadlineChange(
        pending,
        'owner',
        new Date(now + 2).toISOString(),
        'reject',
        now + 1,
      ),
    ).toEqual({ deadlineAt: new Date(now + 2) });
  });
});
