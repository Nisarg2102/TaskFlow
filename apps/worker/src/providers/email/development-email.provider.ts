import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  EmailProvider,
  SendEmailRequest,
  SendEmailResult,
} from './email-provider.interface';

/**
 * Development-only in-memory email sink for local verification.
 * Explicitly non-production; never delivers external emails.
 */
@Injectable()
export class DevelopmentOnlyEmailProvider implements EmailProvider {
  readonly isProductionProvider = false;
  readonly sentMessages: Array<{
    readonly idempotencyKey: string;
    readonly providerMessageId: string;
    readonly subject: string;
  }> = [];

  async send(request: SendEmailRequest): Promise<SendEmailResult> {
    if (request.signal?.aborted) {
      return { outcome: 'TIMEOUT_UNKNOWN', errorCode: 'EXTERNAL_TIMEOUT' };
    }
    const providerMessageId = `dev-${randomUUID()}`;
    this.sentMessages.push({
      idempotencyKey: request.idempotencyKey,
      providerMessageId,
      subject: request.subject,
    });
    return {
      outcome: 'ACCEPTED',
      providerMessageId,
      statusCode: 202,
    };
  }
}
