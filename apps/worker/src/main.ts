import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { parseWorkerEnvironment } from '@tasky/config';
import { EmailOutboxProcessor } from './jobs/email-delivery/email-outbox.processor';
import { WorkerLoggerService } from './infrastructure/logging/worker-logger.service';
import { WorkerModule } from './worker.module';

async function bootstrap(): Promise<void> {
  const env = parseWorkerEnvironment(process.env);
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();
  const logger = app.get(WorkerLoggerService);
  const processor = app.get(EmailOutboxProcessor);
  processor.startPolling({
    workerId: env.WORKER_ID,
    pollIntervalMs: env.WORKER_POLL_INTERVAL_MS,
    batchSize: env.WORKER_BATCH_SIZE,
    concurrency: env.WORKER_CONCURRENCY,
  });
  logger.info('worker.initialized', {
    workerId: env.WORKER_ID,
    pollIntervalMs: env.WORKER_POLL_INTERVAL_MS,
    batchSize: env.WORKER_BATCH_SIZE,
    concurrency: env.WORKER_CONCURRENCY,
    emailProvider: env.EMAIL_PROVIDER,
  });
}

void bootstrap();
