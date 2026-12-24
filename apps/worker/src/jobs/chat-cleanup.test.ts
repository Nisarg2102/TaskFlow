import 'reflect-metadata';
import { it, expect, vi } from 'vitest';
import { ChatStore } from '@tasky/database';
import { WorkerDatabaseService } from '../infrastructure/database/worker-database.service';
import { ChatCleanup } from './chat-cleanup';

it('retries after interruption, drains full batches and cancels shutdown polling', async () => {
  vi.useFakeTimers();
  const store = new ChatStore();
  const cleanup = vi
    .spyOn(store, 'cleanup')
    .mockRejectedValueOnce(new Error('interrupted'))
    .mockResolvedValueOnce(500)
    .mockResolvedValue(1);
  vi.spyOn(store, 'enabled', 'get').mockReturnValue(true);
  vi.spyOn(store, 'participants').mockResolvedValue([]);
  vi.spyOn(store, 'backlog').mockResolvedValue(0);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const worker = new ChatCleanup(store, new WorkerDatabaseService(''));
  try {
    worker.onModuleInit();
    await vi.advanceTimersByTimeAsync(1);
    expect(warn).toHaveBeenCalledWith('chat.cleanup.failed');
    await vi.advanceTimersByTimeAsync(59999);
    expect(cleanup).toHaveBeenCalledTimes(3);
    worker.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(60000);
    expect(cleanup).toHaveBeenCalledTimes(3);
  } finally {
    worker.onModuleDestroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
  }
});
