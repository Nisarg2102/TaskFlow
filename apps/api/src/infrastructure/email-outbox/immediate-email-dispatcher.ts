import { randomUUID } from 'node:crypto';
import { Logger, type OnModuleDestroy } from '@nestjs/common';
import { WORKER_DEFAULTS, parseApiEnvironment } from '@tasky/config';
import {
  DevelopmentOnlyEmailProvider,
  EmailOutboxProcessor,
  EmailOutboxWorkerRepository,
  EmailRetryService,
  EmailTemplateRenderer,
  ResendEmailProvider,
} from '@tasky/email-delivery';
import { DatabaseService } from '../database/database.service';

export class ImmediateEmailDispatcher implements OnModuleDestroy {
  private readonly owner = 'api-' + randomUUID();
  private readonly queue: string[] = [];
  private readonly active = new Set<Promise<void>>();
  private stopped = false;

  constructor(
    private readonly processor?: Pick<EmailOutboxProcessor, 'dispatchById'>,
  ) {}

  static create(
    database: DatabaseService,
    sink = new DevelopmentOnlyEmailProvider(),
  ): ImmediateEmailDispatcher {
    const env = parseApiEnvironment(process.env);
    // An API without sender configuration must never consume the worker's mail.
    if (!env.EMAIL_PROVIDER) return new ImmediateEmailDispatcher();
    const live =
      env.EMAIL_PROVIDER === 'resend' && process.env.TASKFLOW_DEMO !== '1';
    if (live && (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL)) {
      throw new Error('Resend requires a key and sender address');
    }
    if (!live && env.NODE_ENV === 'production') {
      throw new Error('Development mail is not permitted in production');
    }
    const provider = live
      ? new ResendEmailProvider(env.RESEND_API_KEY!, env.RESEND_FROM_EMAIL!)
      : sink;
    const db = {
      getClient: () => database.getWriteClient(),
      isConfigured: () => database.isConfigured(),
    };
    return new ImmediateEmailDispatcher(
      new EmailOutboxProcessor(
        new EmailOutboxWorkerRepository(db),
        new EmailRetryService(),
        db,
        { error: (event) => Logger.error(event, 'ImmediateEmailDispatcher') },
        provider,
        new EmailTemplateRenderer(env.OUTBOX_ENCRYPTION_KEY, env.NODE_ENV),
      ),
    );
  }

  submit(ids: ReadonlySet<string>): void {
    if (!this.processor || this.stopped || !ids.size) return;
    for (const id of ids) this.queue.push(id);
    this.drain();
  }

  private drain(): void {
    while (
      !this.stopped &&
      this.processor &&
      this.queue.length &&
      this.active.size < WORKER_DEFAULTS.concurrencyPerReplica
    ) {
      const id = this.queue.shift()!;
      const task = this.processor
        .dispatchById(id, this.owner)
        .catch(() =>
          Logger.warn(
            'Email claim failed. Worker recovery pending.',
            'ImmediateEmailDispatcher',
          ),
        )
        .finally(() => {
          this.active.delete(task);
          this.drain();
        });
      this.active.add(task);
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    this.queue.length = 0;
    await Promise.allSettled(this.active);
  }
}
