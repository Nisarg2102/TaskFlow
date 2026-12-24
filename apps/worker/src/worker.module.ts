import { DatabaseCleanup } from './jobs/database-cleanup';
import { WorkerHealthController } from './worker-health.controller';
import { DeliveryDatabase, DeliveryLogger } from '@tasky/email-delivery';
import { TaskDeadlines } from './jobs/task-deadlines';
import { PersonalReminders } from './jobs/personal-reminders';
import { ChatStore } from '@tasky/database';
import { ChatCleanup } from './jobs/chat-cleanup';
import { Module } from '@nestjs/common';
import { parseWorkerEnvironment } from '@tasky/config';
import { WorkerDatabaseService } from './infrastructure/database/worker-database.service';
import { WorkerLoggerService } from './infrastructure/logging/worker-logger.service';
import { DevelopmentOnlyEmailProvider } from './providers/email/development-email.provider';
import { EMAIL_PROVIDER } from './providers/email/email-provider.interface';
import { ResendEmailProvider } from './providers/email/resend-email.provider';
import { EmailOutboxProcessor } from './jobs/email-delivery/email-outbox.processor';
import { EmailOutboxWorkerRepository } from './jobs/email-delivery/email-outbox.repository';
import { EmailRetryService } from './jobs/email-delivery/email-retry.service';
import { EmailTemplateRenderer } from './jobs/email-delivery/email-template.renderer';

@Module({
  controllers: [WorkerHealthController],
  providers: [
    DatabaseCleanup,
    { provide: DeliveryDatabase, useExisting: WorkerDatabaseService },
    { provide: DeliveryLogger, useExisting: WorkerLoggerService },
    ChatStore,
    ChatCleanup,
    PersonalReminders,
    TaskDeadlines,
    {
      provide: WorkerDatabaseService,
      useFactory: () => {
        const env = parseWorkerEnvironment(process.env);
        return new WorkerDatabaseService(env.DATABASE_URL);
      },
    },
    {
      provide: EmailTemplateRenderer,
      useFactory: () => {
        const env = parseWorkerEnvironment(process.env);
        return new EmailTemplateRenderer(
          env.OUTBOX_ENCRYPTION_KEY,
          env.NODE_ENV,
        );
      },
    },
    WorkerLoggerService,
    EmailRetryService,
    EmailOutboxWorkerRepository,
    DevelopmentOnlyEmailProvider,
    {
      provide: EMAIL_PROVIDER,
      useFactory: (devProvider: DevelopmentOnlyEmailProvider) => {
        const env = parseWorkerEnvironment(process.env);
        if (env.EMAIL_PROVIDER === 'resend') {
          if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
            throw new Error(
              'RESEND_API_KEY and RESEND_FROM_EMAIL are required when EMAIL_PROVIDER=resend',
            );
          }
          return new ResendEmailProvider(
            env.RESEND_API_KEY,
            env.RESEND_FROM_EMAIL,
          );
        }
        return devProvider;
      },
      inject: [DevelopmentOnlyEmailProvider],
    },
    EmailOutboxProcessor,
  ],
  exports: [
    WorkerDatabaseService,
    WorkerLoggerService,
    EmailRetryService,
    EmailOutboxWorkerRepository,
    EmailTemplateRenderer,
    EmailOutboxProcessor,
  ],
})
export class WorkerModule {}
