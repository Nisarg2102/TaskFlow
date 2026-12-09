import { Injectable } from '@nestjs/common';
import { TRANSACTION_TIMEOUTS_MS } from '@tasky/config';
import { isTransientDatabaseError } from '@tasky/database';
import { TransactionRetryExhaustedError } from '../../common/errors';

export interface RetryConfig {
  readonly maxAttempts?: number;
  readonly baseDelayMs?: number;
  readonly randomFn?: () => number;
}

@Injectable()
export class TransactionRetryService {
  async executeWithRetry<T>(
    operation: (attempt: number) => Promise<T>,
    config: RetryConfig = {},
  ): Promise<T> {
    const maxAttempts =
      config.maxAttempts ?? TRANSACTION_TIMEOUTS_MS.maxRetryAttempts;
    const baseDelayMs = config.baseDelayMs ?? 25;
    const randomFn = config.randomFn ?? Math.random;

    let lastTransientError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await operation(attempt);
      } catch (error) {
        if (!isTransientDatabaseError(error)) {
          throw error;
        }
        lastTransientError = error;
        if (attempt === maxAttempts) {
          throw new TransactionRetryExhaustedError();
        }
        const backoff = baseDelayMs * 2 ** (attempt - 1);
        const jitter = Math.floor(randomFn() * backoff * 0.5);
        await new Promise((resolve) => setTimeout(resolve, backoff + jitter));
      }
    }

    throw lastTransientError instanceof Error
      ? lastTransientError
      : new TransactionRetryExhaustedError();
  }
}
