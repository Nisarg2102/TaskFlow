import { Injectable } from '@nestjs/common';
import type {
  EmailProvider,
  SendEmailRequest,
  SendEmailResult,
} from './email-provider.interface';

@Injectable()
export class ResendEmailProvider implements EmailProvider {
  readonly isProductionProvider = true;

  constructor(
    private readonly apiKey: string,
    private readonly fromEmail: string,
  ) {}

  async send(request: SendEmailRequest): Promise<SendEmailResult> {
    if (request.signal?.aborted) {
      return { outcome: 'TIMEOUT_UNKNOWN', errorCode: 'EXTERNAL_TIMEOUT' };
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': request.idempotencyKey,
        },
        body: JSON.stringify({
          from: `TaskFlow <${this.fromEmail}>`,
          to: [request.to],
          subject: request.subject,
          html: request.html,
          text: request.text,
        }),
        signal: request.signal,
      });

      if (response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          id?: string;
        };
        if (typeof body?.id !== 'string' || !body.id.trim())
          return {
            outcome: 'TIMEOUT_UNKNOWN',
            errorCode: 'RESEND_INVALID_RECEIPT',
          };
        return {
          outcome: 'ACCEPTED',
          providerMessageId: body.id,
          statusCode: response.status,
        };
      }

      if (response.status === 429 || response.status >= 500) {
        return {
          outcome: 'RETRYABLE_FAILURE',
          errorCode: `RESEND_HTTP_${response.status}`,
          statusCode: response.status,
        };
      }

      return {
        outcome: 'PERMANENT_FAILURE',
        errorCode: `RESEND_HTTP_${response.status}`,
        statusCode: response.status,
      };
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === 'AbortError' || request.signal?.aborted)
      ) {
        return { outcome: 'TIMEOUT_UNKNOWN', errorCode: 'EXTERNAL_TIMEOUT' };
      }
      return {
        outcome: 'RETRYABLE_FAILURE',
        errorCode: 'RESEND_NETWORK_ERROR',
      };
    }
  }
}
