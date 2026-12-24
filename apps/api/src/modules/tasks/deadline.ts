import type { ActiveTaskListQuery } from '@tasky/contracts';
import type { Prisma } from '@tasky/database';
import { ForbiddenError, ValidationFailedError } from '../../common/errors';

type Task = {
  currentAssignerId: string;
  status: string;
  deadlineAt: Date | null;
};
export function futureDeadline(
  value: string | null | undefined,
  now = Date.now(),
) {
  if (value == null) return null;
  const date = new Date(value);
  if (!(date.getTime() > now))
    throw new ValidationFailedError('Select a future deadline in IST.');
  return date;
}
export function deadlineChange(
  task: Task,
  actor: string,
  value: string | null | undefined,
  operation: 'edit' | 'reject' | 'reassign',
  now = Date.now(),
) {
  const rejecting = operation === 'reject';
  if (
    task.currentAssignerId !== actor ||
    (rejecting
      ? task.status !== 'UNDER_REVIEW'
      : !['ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(task.status))
  )
    throw new ForbiddenError();
  const expired = task.deadlineAt && task.deadlineAt.getTime() < now;
  if (rejecting && expired && !value)
    throw new ValidationFailedError(
      'Deadline passed. Set a new future deadline to reject this submission.',
    );
  if (value === undefined) return {};
  if ((operation !== 'edit' && value === null) || (rejecting && !expired))
    throw new ValidationFailedError('A deadline change is not allowed here.');
  const deadlineAt = futureDeadline(value, now);
  return deadlineAt?.getTime() === task.deadlineAt?.getTime()
    ? {}
    : { deadlineAt };
}
function tomorrow(now: Date) {
  const offset = 330 * 60000;
  const date = new Date(now.getTime() + offset);
  date.setUTCHours(24, 0, 0, 0);
  return new Date(date.getTime() - offset);
}
export function deadlineCondition(
  task: Pick<Task, 'deadlineAt' | 'status'>,
  now = new Date(),
) {
  if (!task.deadlineAt) return 'No deadline';
  if (['COMPLETED', 'UNDER_REVIEW'].includes(task.status)) return null;
  return task.deadlineAt < now
    ? 'Overdue'
    : task.deadlineAt < tomorrow(now)
      ? 'Due today'
      : 'Upcoming';
}
export function deadlineFilter(
  filter: ActiveTaskListQuery['deadline'],
  now = new Date(),
): Prisma.TaskWhereInput {
  if (!filter) return {};
  if (filter === 'NONE') return { deadlineAt: null };
  if (filter === 'HAS') return { deadlineAt: { not: null } };
  return {
    status: { in: ['ASSIGNED', 'IN_PROGRESS', 'REOPENED'] },
    deadlineAt:
      filter === 'OVERDUE'
        ? { lt: now }
        : filter === 'TODAY'
          ? { gte: now, lt: tomorrow(now) }
          : { gte: tomorrow(now) },
  };
}
