import { Inject, Injectable } from '@nestjs/common';
import { WorkerDatabaseService } from '../infrastructure/database/worker-database.service';

@Injectable()
export class DatabaseCleanup {
  private timer?: NodeJS.Timeout;
  private current?: Promise<void>;
  lastSuccess = 0;
  constructor(
    @Inject(WorkerDatabaseService) private readonly db: WorkerDatabaseService,
  ) {}
  onModuleInit() {
    void this.run();
    this.timer = setInterval(() => void this.run(), 300_000);
  }
  async onModuleDestroy() {
    clearInterval(this.timer);
    await this.current;
  }
  run() {
    return (this.current ??= this.sweep().finally(() => {
      this.current = undefined;
    }));
  }
  private async sweep() {
    try {
      await this.db
        .getClient()
        .$transaction(async (tx) => {
          const [lock] = await tx.$queryRaw<
            { ok: boolean }[]
          >`SELECT pg_try_advisory_xact_lock(hashtext('taskflow.cleanup')) AS ok`;
          if (!lock?.ok) return;
          const [counts] = await tx.$queryRaw<Record<string, number>[]>`
          SELECT app.cleanup_expired_sessions(500) AS sessions,
                 app.cleanup_terminal_email_events(500) AS emails,
                 app.cleanup_expired_idempotency(500) AS idempotency,
                 app.cleanup_expired_rate_limits(500) AS counters`;
          const [otp] = await tx.$queryRaw<
            { removed: number }[]
          >`SELECT app.cleanup_terminal_otp_challenges(500) AS removed`;
          return { ...counts, otp: otp.removed };
        })
        .then((counts) => {
          if (counts) console.info('database.cleanup', counts);
        });
      this.lastSuccess = Date.now();
    } catch {
      console.warn('database.cleanup.failed');
    }
  }
}
