export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');

export interface SendEmailRequest {
  readonly idempotencyKey: string;
  readonly to: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly signal?: AbortSignal;
}

export type SendEmailResult =
  | {
      readonly outcome: 'ACCEPTED';
      readonly providerMessageId: string;
      readonly statusCode: number;
    }
  | {
      readonly outcome: 'RETRYABLE_FAILURE';
      readonly errorCode: string;
      readonly statusCode?: number;
    }
  | {
      readonly outcome: 'PERMANENT_FAILURE';
      readonly errorCode: string;
      readonly statusCode?: number;
    }
  | {
      readonly outcome: 'TIMEOUT_UNKNOWN';
      readonly errorCode: string;
    };

export interface EmailProvider {
  readonly isProductionProvider: boolean;
  send(request: SendEmailRequest): Promise<SendEmailResult>;
}
