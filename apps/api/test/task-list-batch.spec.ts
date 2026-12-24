import { myTasksQuerySchema } from '@tasky/contracts';
import type { AuthenticatedActor } from '../src/common/policies/authorization-context';
import { TaskListBatch } from '../src/modules/tasks/task-list-batch';

const actor: AuthenticatedActor = {
  accountId: 'a',
  identityId: 'a',
  role: 'MEMBER',
  status: 'ACTIVE',
  sessionId: 'one',
  sessionScope: 'EMPLOYEE',
  reauthenticatedAt: null,
};
const query = myTasksQuerySchema.parse({ deadline: 'UPCOMING' });

describe('Task list batching', () => {
  it('shares only identical pending reads', async () => {
    const batch = new TaskListBatch<number>();
    let count = 0;
    const read = async () => ++count;
    const first = batch.run(actor, 'my', query, read);
    expect(batch.run({ ...actor }, 'my', { ...query }, read)).toBe(first);
    const others = [
      batch.run({ ...actor, accountId: 'b' }, 'my', query, read),
      batch.run({ ...actor, role: 'HEAD' }, 'my', query, read),
      batch.run({ ...actor, sessionId: 'two' }, 'my', query, read),
      batch.run(actor, 'active', query, read),
      batch.run(actor, 'my', { ...query, page: 2 }, read),
      batch.run(actor, 'my', { ...query, deadline: 'TODAY' }, read),
    ];
    expect(new Set(await Promise.all([first, ...others])).size).toBe(7);
    expect(count).toBe(7);
  });
  it('never reuses started reads or failures', async () => {
    const batch = new TaskListBatch<number>();
    const old = batch.run(actor, 'my', query, async () => {
      const fresh = batch.run(actor, 'my', query, async () => 2);
      expect(fresh).not.toBe(old);
      expect(await fresh).toBe(2);
      throw Error('read failed');
    });
    await expect(old).rejects.toThrow('read failed');
    expect(await batch.run(actor, 'my', query, async () => 3)).toBe(3);
  });
});
