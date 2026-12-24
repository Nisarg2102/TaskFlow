import type { ActiveTaskListQuery, MyTasksQuery } from '@tasky/contracts';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';

export class TaskListBatch<T> {
  // Batch only identical, already-authorized reads waiting to start. Remove the
  // key before querying so requests after a write cannot join an older snapshot.
  private readonly pendingLists = new Map<string, Promise<T>>();

  run(
    actor: AuthenticatedActor,
    view: 'active' | 'my',
    query: ActiveTaskListQuery | MyTasksQuery,
    read: () => Promise<T>,
  ): Promise<T> {
    const key = JSON.stringify([
      actor.accountId,
      actor.identityId,
      actor.sessionId,
      actor.sessionScope,
      actor.status,
      actor.role,
      view,
      query,
    ]);
    const pending = this.pendingLists.get(key);
    if (pending) return pending;
    const result = new Promise<void>((resolve) => setTimeout(resolve, 8)).then(
      () => {
        this.pendingLists.delete(key);
        return read();
      },
    );
    this.pendingLists.set(key, result);
    return result;
  }
}
