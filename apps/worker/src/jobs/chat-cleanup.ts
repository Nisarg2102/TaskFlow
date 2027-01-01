import { Inject, Injectable } from '@nestjs/common';
import { ChatStore } from '@tasky/database';
import { WorkerDatabaseService } from '../infrastructure/database/worker-database.service';
@Injectable()
export class ChatCleanup {
  private timer?: NodeJS.Timeout;
  lastSuccess = 0;
  underPressure = false;
  private running = false;
  private current?: Promise<void>;
  private tick() {
    this.current ??= this.run().finally(() => {
      this.current = undefined;
    });
  }

  constructor(
    @Inject(ChatStore) private store: ChatStore,
    @Inject(WorkerDatabaseService) private db: WorkerDatabaseService,
  ) {}
  get healthy() {
    return !this.store.enabled || Date.now() - this.lastSuccess < 130000;
  }
  onModuleInit() {
    if (!this.store.enabled) return;
    this.timer = setInterval(() => this.tick(), 60000);
    this.tick();
  }
  async onModuleDestroy() {
    clearInterval(this.timer);
    await this.current;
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
      const backlog = await this.store.backlog();
      this.underPressure = backlog > 0;
      console.info('chat.cleanup', {
        deleted,
        backlog,
      });
      this.lastSuccess = Date.now();
    } catch {
      console.warn('chat.cleanup.failed');
    } finally {
      this.running = false;
    }
  }
}
