import { chatConnection } from '@tasky/database';
import { WorkerHealthController } from './worker-health.controller';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { parseWorkerEnvironment } from '@tasky/config';
import { EmailOutboxProcessor } from './jobs/email-delivery/email-outbox.processor';
import { WorkerLoggerService } from './infrastructure/logging/worker-logger.service';
import { WorkerModule } from './worker.module';

async function bootstrap(): Promise<void> {
  const env = parseWorkerEnvironment(process.env);
  if (
    env.NODE_ENV === 'production' &&
    (!env.PORT || !env.DATABASE_URL || env.EMAIL_PROVIDER !== 'resend')
  )
    throw Error('Worker production configuration incomplete');
  if (env.NODE_ENV === 'production') {
    if (
      !env.DATABASE_URL ||
      !env.OUTBOX_ENCRYPTION_KEY ||
      !env.RESEND_API_KEY ||
      !env.RESEND_FROM_EMAIL
    )
      throw Error('Missing service credentials');
    chatConnection(process.env);
  }
  const app = await NestFactory.create(WorkerModule, { bodyParser: false });
  app.enableCors({ origin: false });
  await app.init();
  app.enableShutdownHooks();
  const logger = app.get(WorkerLoggerService);
  const processor = app.get(EmailOutboxProcessor);
  processor.startPolling({
    workerId: env.WORKER_ID,
    pollIntervalMs: env.WORKER_POLL_INTERVAL_MS,
    batchSize: env.WORKER_BATCH_SIZE,
    concurrency: env.WORKER_CONCURRENCY,
  });
  app.get(WorkerHealthController).start();
  await app.listen(env.PORT ?? 3002, env.HOST);
  logger.info('worker.initialized', {
    workerId: env.WORKER_ID,
    pollIntervalMs: env.WORKER_POLL_INTERVAL_MS,
    batchSize: env.WORKER_BATCH_SIZE,
    concurrency: env.WORKER_CONCURRENCY,
    emailProvider: env.EMAIL_PROVIDER,
  });
}

void bootstrap();
