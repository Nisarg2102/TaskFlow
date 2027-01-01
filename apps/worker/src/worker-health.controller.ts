import {
  Controller,
  Get,
  Header,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';
import { WorkerDatabaseService } from './infrastructure/database/worker-database.service';
import { DatabaseCleanup } from './jobs/database-cleanup';
import { TaskDeadlines } from './jobs/task-deadlines';
import { PersonalReminders } from './jobs/personal-reminders';
import { ChatCleanup } from './jobs/chat-cleanup';
import { EmailOutboxProcessor } from '@tasky/email-delivery';

@Controller('health')
export class WorkerHealthController {
  private started = false;
  constructor(
    @Inject(WorkerDatabaseService) private db: WorkerDatabaseService,
    @Inject(EmailOutboxProcessor) private mail: EmailOutboxProcessor,
    @Inject(DatabaseCleanup) private cleanup: DatabaseCleanup,
    @Inject(TaskDeadlines) private deadlines: TaskDeadlines,
    @Inject(PersonalReminders) private reminders: PersonalReminders,
    @Inject(ChatCleanup) private chat: ChatCleanup,
  ) {}
  start() {
    this.started = true;
  }
  onModuleDestroy() {
    this.started = false;
  }
  @Get('live')
  @Header('Cache-Control', 'no-store')
  live() {
    return { status: 'ok', service: 'worker' };
  }
  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async ready() {
    const now = Date.now();
    if (
      !this.started ||
      !this.db.isConfigured() ||
      !this.mail.healthy ||
      now - this.cleanup.lastSuccess > 610000 ||
      now - this.deadlines.lastSuccess > 30000 ||
      now - this.reminders.lastSuccess > 30000 ||
      !this.chat.healthy
    )
      throw new ServiceUnavailableException();
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.db.getClient().$queryRaw`SELECT 1`,
        new Promise((_, reject) => {
          timer = setTimeout(reject, 3000);
        }),
      ]);
      const pressure =
        this.deadlines.underPressure ||
        this.reminders.underPressure ||
        this.mail.underPressure ||
        this.chat.underPressure;
      return {
        ...this.live(),
        checks: {
          database: 'up',
          processors: 'up',
          queuePressure: pressure ? 'high' : 'normal',
        },
      };
    } catch {
      throw new ServiceUnavailableException();
    } finally {
      clearTimeout(timer);
    }
  }
}
