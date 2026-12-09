import { Injectable } from '@nestjs/common';
import pino from 'pino';

@Injectable()
export class WorkerLoggerService {
  private readonly logger: pino.Logger;

  constructor() {
    this.logger = pino({
      name: 'tasky-worker',
      level:
        process.env.NODE_ENV === 'test'
          ? 'silent'
          : (process.env.LOG_LEVEL ?? 'info'),
      redact: {
        paths: [
          'password',
          'otp',
          'token',
          'protectedPayload',
          '*.password',
          '*.otp',
          '*.token',
          '*.protectedPayload',
        ],
        censor: '[REDACTED]',
      },
    });
  }

  info(event: string, fields: Record<string, unknown> = {}): void {
    this.logger.info({ ...fields, event });
  }

  warn(event: string, fields: Record<string, unknown> = {}): void {
    this.logger.warn({ ...fields, event });
  }

  error(event: string, fields: Record<string, unknown> = {}): void {
    this.logger.error({ ...fields, event });
  }
}
