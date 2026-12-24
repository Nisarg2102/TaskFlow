import { TRANSACTION_TIMEOUTS_MS } from '@tasky/config';
import type { IsolationLevel } from '@tasky/database';

export interface TransactionOptions {
  readonly isolationLevel?: IsolationLevel;
  readonly timeoutMs?: number;
  readonly lockTimeoutMs?: number;
  readonly maxAttempts?: number;
  readonly retryable?: boolean;
  readonly correlationId?: string;
}

export const STANDARD_TRANSACTION_OPTIONS: Required<
  Pick<
    TransactionOptions,
    | 'isolationLevel'
    | 'timeoutMs'
    | 'lockTimeoutMs'
    | 'maxAttempts'
    | 'retryable'
  >
> = {
  isolationLevel: 'ReadCommitted',
  timeoutMs: TRANSACTION_TIMEOUTS_MS.standard,
  lockTimeoutMs: TRANSACTION_TIMEOUTS_MS.lock,
  maxAttempts: TRANSACTION_TIMEOUTS_MS.maxRetryAttempts,
  retryable: true,
};

export const COMPLEX_TRANSACTION_OPTIONS: Required<
  Pick<
    TransactionOptions,
    | 'isolationLevel'
    | 'timeoutMs'
    | 'lockTimeoutMs'
    | 'maxAttempts'
    | 'retryable'
  >
> = {
  isolationLevel: 'ReadCommitted',
  timeoutMs: TRANSACTION_TIMEOUTS_MS.complex,
  lockTimeoutMs: TRANSACTION_TIMEOUTS_MS.lock,
  maxAttempts: TRANSACTION_TIMEOUTS_MS.maxRetryAttempts,
  retryable: true,
};
