import 'reflect-metadata';
import { it, expect, vi, afterEach } from 'vitest';
import { WorkerDatabaseService } from '../infrastructure/database/worker-database.service';
import { PersonalReminders } from './personal-reminders';
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
it('does not dispatch after restore while paused, including direct triggers', async () => {
  vi.stubEnv('REMINDER_RECOVERY_PAUSED', '1');
  vi.useFakeTimers();
  const db = new WorkerDatabaseService('');
  const client = vi.spyOn(db, 'getClient');
  const job = new PersonalReminders(db);
  job.onModuleInit();
  await job.run();
  await vi.advanceTimersByTimeAsync(5000);
  expect(client).not.toHaveBeenCalled();
  job.onModuleDestroy();
});
it('retries database loss after a second, stops cleanly and checks immediately on restart', async () => {
  vi.stubEnv('REMINDER_RECOVERY_PAUSED', '0');
  vi.useFakeTimers();
  const db = new WorkerDatabaseService('');
  const client = vi.spyOn(db, 'getClient');
  const job = new PersonalReminders(db);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  job.onModuleInit();
  expect(warn).toHaveBeenCalledWith('reminders.dispatch.failed');
  await vi.advanceTimersByTimeAsync(1000);
  expect(client).toHaveBeenCalledTimes(2);
  job.onModuleDestroy();
  await vi.advanceTimersByTimeAsync(2000);
  expect(client).toHaveBeenCalledTimes(2);
  job.onModuleInit();
  expect(client).toHaveBeenCalledTimes(3);
  job.onModuleDestroy();
});
