import { Injectable } from '@nestjs/common';
import type pino from 'pino';
import { currentRequestId } from '../http/request-context';
import { createStructuredLogger, sanitizeLogFields } from './log-redaction';

@Injectable()
export class StructuredLoggerService {
  private readonly logger: pino.Logger;

  constructor() {
    const level = process.env.LOG_LEVEL ?? 'info';
    const silent = process.env.NODE_ENV === 'test';
    this.logger = createStructuredLogger('tasky-api', level, silent);
  }

  info(event: string, fields: Record<string, unknown> = {}): void {
    this.logger.info({
      requestId: currentRequestId(),
      ...sanitizeLogFields(fields),
      event,
    });
  }

  warn(event: string, fields: Record<string, unknown> = {}): void {
    this.logger.warn({
      requestId: currentRequestId(),
      ...sanitizeLogFields(fields),
      event,
    });
  }

  error(event: string, fields: Record<string, unknown> = {}): void {
    this.logger.error({
      requestId: currentRequestId(),
      ...sanitizeLogFields(fields),
      event,
    });
  }
}
