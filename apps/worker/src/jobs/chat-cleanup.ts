import { Inject, Injectable } from '@nestjs/common';
import { ChatStore } from '@tasky/database';
import { WorkerDatabaseService } from '../infrastructure/database/worker-database.service';
@Injectable()
export class ChatCleanup {
  private timer?: NodeJS.Timeout;
  private running = false;
  constructor(
    @Inject(ChatStore) private store: ChatStore,
    @Inject(WorkerDatabaseService) private db: WorkerDatabaseService,
  ) {}
  onModuleInit() {
    if (!this.store.enabled) return;
    this.timer = setInterval(() => void this.run(), 60000);
    void this.run();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  async run() {
    if (this.running) return;
    this.running = true;
    try {
      let deleted = 0;
      for (let i = 0; i < 100; i++) {
        const n = await this.store.cleanup();
        deleted += n;
        if (n < 500) break;
      }
      const ids = await this.store.participants();
      if (ids.length) {
        const accounts = await this.db.getClient().account.findMany({
          where: { id: { in: ids } },
          select: { id: true },
        });
        const existing = new Set(accounts.map((a) => a.id));
        for (const id of ids) if (!existing.has(id)) await this.store.purge(id);
      }
      console.info('chat.cleanup', {
        deleted,
        backlog: await this.store.backlog(),
      });
    } catch {
      console.warn('chat.cleanup.failed');
    } finally {
      this.running = false;
    }
  }
}
