import { Inject, Injectable } from '@nestjs/common';
import { WorkerDatabaseService } from '../infrastructure/database/worker-database.service';
@Injectable()
export class TaskDeadlines {
  private timer?: NodeJS.Timeout;
  lastSuccess = 0;
  private saturatedSince: number | null = null;
  get underPressure() {
    return (
      this.saturatedSince !== null && Date.now() - this.saturatedSince >= 60_000
    );
  }
  private running = false;
  private current?: Promise<void>;
  private tick() {
    this.current ??= this.run().finally(() => {
      this.current = undefined;
    });
  }

  constructor(
    @Inject(WorkerDatabaseService) private db: WorkerDatabaseService,
  ) {}
  onModuleInit() {
    if (
      process.env.REMINDER_RECOVERY_PAUSED === '1' ||
      process.env.DEADLINE_RECOVERY_PAUSED === '1'
    ) {
      console.warn('deadlines.recovery.paused');
      return;
    }
    this.timer = setInterval(() => this.tick(), 1000);
    this.tick();
  }
  async onModuleDestroy() {
    clearInterval(this.timer);
    await this.current;
  }
  async run() {
    if (
      this.running ||
      process.env.REMINDER_RECOVERY_PAUSED === '1' ||
      process.env.DEADLINE_RECOVERY_PAUSED === '1'
    )
      return;
    this.running = true;
    try {
      let saturated = true;
      for (let batch = 0; batch < 10; batch++) {
        const [row] = await this.db.getClient().$queryRaw<
          { count: number }[]
        >`SELECT app.dispatch_due_deadlines() AS count`;
        if (!row || !Number.isInteger(row.count) || row.count < 0)
          throw Error('Invalid dispatch result');
        if (row.count < 20) {
          saturated = false;
          break;
        }
      }
      this.lastSuccess = Date.now();
      this.saturatedSince = saturated
        ? (this.saturatedSince ?? this.lastSuccess)
        : null;
    } catch {
      console.warn('deadlines.dispatch.failed');
    } finally {
      this.running = false;
    }
  }
}
