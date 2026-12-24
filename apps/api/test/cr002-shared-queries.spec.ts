import 'reflect-metadata';
import { QueriesService } from '../src/modules/queries/queries.service';
import { QueriesPolicy } from '../src/modules/queries/queries.policy';
import { TasksPolicy } from '../src/modules/tasks/tasks.policy';
import type { AuthenticatedActor } from '../src/common/policies/authorization-context';

const task = {
  id: 'task',
  status: 'IN_PROGRESS',
  currentAssignerId: 'manager',
  currentAssigneeId: 'worker',
  version: 1,
  currentAssignee: { account: { role: 'MEMBER' }, historicalRole: null },
  completionSubmissions: [],
};
const query = {
  id: 'query',
  taskId: 'task',
  queryNumber: 1,
  createdById: 'worker',
  message: 'A question',
  status: 'OPEN',
  lastMessageAuthorId: 'worker',
  lastMessageAt: new Date('2026-01-01T00:00:00Z'),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  version: 1,
  authorNameSnapshot: 'Worker',
  authorRoleSnapshot: 'MEMBER',
  assignmentRelationship: {
    assignerId: 'manager',
    employeeId: 'worker',
    closedAt: null,
  },
};
const actor = (id: string, role: 'ADMIN' | 'MEMBER'): AuthenticatedActor => ({
  accountId: id,
  identityId: id,
  role,
  status: 'ACTIVE',
  sessionId: 'session',
  sessionScope: 'EMPLOYEE',
  reauthenticatedAt: null,
});

describe('CR-002 shared query reading', () => {
  const read = {
    task: { findUnique: jest.fn(async () => task) },
    taskQuery: {
      findUnique: jest.fn(async () => query),
      findMany: jest.fn(async () => [query]),
    },
    queryReply: { findMany: jest.fn(async () => []) },
  };
  const args = [
    { getReadClient: () => read },
    {},
    {},
    {},
    {},
    new TasksPolicy(),
    new QueriesPolicy(),
  ] as unknown as ConstructorParameters<typeof QueriesService>;
  const service = new QueriesService(...args);

  it('lets an authorized nonparticipant read without interaction permissions', async () => {
    const viewer = actor('admin', 'ADMIN');
    const detail = await service.getQueryDetail(viewer, 'task', 'query');
    expect(detail.message).toBe('A question');
    expect(detail.isReadOnly).toBe(true);
    expect(detail.awaitingMyReply).toBe(false);
    expect(detail.availableActions).toEqual({
      reply: false,
      resolve: false,
      reopen: false,
    });
    const list = await service.listQueries(viewer, 'task', { limit: 30 });
    expect(list.items).toHaveLength(1);
    expect(list.items[0]?.isReadOnly).toBe(true);
    await expect(
      service.listReplies(viewer, 'task', 'query', { limit: 30 }),
    ).resolves.toMatchObject({ items: [] });
  });

  it('retains participant actions and denies an unauthorized task viewer', async () => {
    const detail = await service.getQueryDetail(
      actor('worker', 'MEMBER'),
      'task',
      'query',
    );
    expect(detail.availableActions.reply).toBe(true);
    await expect(
      service.getQueryDetail(actor('outsider', 'MEMBER'), 'task', 'query'),
    ).rejects.toThrow('Task not found');
  });
});
