import { Inject, Injectable } from '@nestjs/common';
import { WorkerDatabaseService } from '../infrastructure/database/worker-database.service';
@Injectable()
export class PersonalReminders {
  private timer?: NodeJS.Timeout;
  private running = false;
  constructor(
    @Inject(WorkerDatabaseService) private db: WorkerDatabaseService,
  ) {}
  onModuleInit() {
    if (process.env.REMINDER_RECOVERY_PAUSED === '1') {
      console.warn('reminders.recovery.paused');
      return;
    }
    this.timer = setInterval(() => void this.run(), 1000);
    void this.run();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  async run() {
    if (this.running || process.env.REMINDER_RECOVERY_PAUSED === '1') return;
    this.running = true;
    try {
      for (let batch = 0; batch < 10; batch++) {
        const [row] = await this.db.getClient().$queryRaw<
          { count: number }[]
        >`SELECT app.dispatch_due_reminders() AS count`;
        if (!row || row.count < 20) break;
      }
    } catch {
      console.warn('reminders.dispatch.failed');
    } finally {
      this.running = false;
    }
  }
}
