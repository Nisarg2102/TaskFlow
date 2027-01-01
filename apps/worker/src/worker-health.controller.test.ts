import 'reflect-metadata';
import { expect, it, vi } from 'vitest';
import { WorkerHealthController } from './worker-health.controller';
import { WorkerDatabaseService } from './infrastructure/database/worker-database.service';
import { DatabaseCleanup } from './jobs/database-cleanup';
import { PersonalReminders } from './jobs/personal-reminders';
import { TaskDeadlines } from './jobs/task-deadlines';
import { ChatCleanup } from './jobs/chat-cleanup';
import { EmailOutboxProcessor } from '@tasky/email-delivery';

it('gates readiness on current processor heartbeats and reports no payloads', async () => {
  const db = new WorkerDatabaseService('');
  vi.spyOn(db, 'isConfigured').mockReturnValue(true);
  vi.spyOn(db, 'getClient').mockReturnValue({
    $queryRaw: vi.fn().mockResolvedValue([{ check: 1 }]),
  } as unknown as ReturnType<typeof db.getClient>);
  const cleanup = new DatabaseCleanup(db);
  const reminders = new PersonalReminders(db);
  const deadlines = new TaskDeadlines(db);
  const chat = { healthy: true, underPressure: false };
  const mail = { healthy: true, underPressure: false };
  const health = new WorkerHealthController(
    db,
    mail as EmailOutboxProcessor,
    cleanup,
    deadlines,
    reminders,
    chat as ChatCleanup,
  );
  cleanup.lastSuccess =
    deadlines.lastSuccess =
    reminders.lastSuccess =
      Date.now();
  await expect(health.ready()).rejects.toThrow();
  health.start();
  expect(await health.ready()).toEqual({
    status: 'ok',
    service: 'worker',
    checks: { database: 'up', processors: 'up', queuePressure: 'normal' },
  });
  for (const source of [chat, mail]) {
    source.underPressure = true;
    expect((await health.ready()).checks.queuePressure).toBe('high');
    source.underPressure = false;
    source.healthy = false;
    await expect(health.ready()).rejects.toThrow();
    source.healthy = true;
  }
  for (const source of [cleanup, reminders, deadlines]) {
    source.lastSuccess = 0;
    await expect(health.ready()).rejects.toThrow();
    source.lastSuccess = Date.now();
  }
  health.onModuleDestroy();
  await expect(health.ready()).rejects.toThrow();
});
