import 'reflect-metadata';
import { it, vi, expect, afterEach } from 'vitest';
import { WorkerDatabaseService } from '../infrastructure/database/worker-database.service';
import { PersonalReminders } from './personal-reminders';
import { TaskDeadlines } from './task-deadlines';
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});
for (const Job of [TaskDeadlines, PersonalReminders]) {
  it(
    Job.name +
      ' catches up on startup, bounds batches, and clears pressure after draining',
    async () => {
      vi.useFakeTimers();
      vi.stubEnv('REMINDER_RECOVERY_PAUSED', '0');
      vi.stubEnv('DEADLINE_RECOVERY_PAUSED', '0');
      const db = new WorkerDatabaseService('');
      const query = vi.fn().mockResolvedValue([{ count: 20 }]);
      vi.spyOn(db, 'getClient').mockReturnValue({
        $queryRaw: query,
      } as unknown as ReturnType<typeof db.getClient>);
      const job = new Job(db);
      job.onModuleInit();
      await vi.advanceTimersByTimeAsync(0);
      expect(query).toHaveBeenCalledTimes(10);
      expect(job.underPressure).toBe(false);
      await vi.advanceTimersByTimeAsync(60000);
      expect(job.underPressure).toBe(true);
      query.mockResolvedValue([{ count: 0 }]);
      await vi.advanceTimersByTimeAsync(1000);
      expect(job.underPressure).toBe(false);
      expect(job.lastSuccess).toBe(Date.now());
      await job.onModuleDestroy();
    },
  );
}
it('deadline recovery respects an explicit restore pause', async () => {
  vi.stubEnv('DEADLINE_RECOVERY_PAUSED', '1');
  const db = new WorkerDatabaseService('');
  const getter = vi.spyOn(db, 'getClient');
  const job = new TaskDeadlines(db);
  await job.run();
  expect(getter).not.toHaveBeenCalled();
  expect(job.lastSuccess).toBe(0);
});
