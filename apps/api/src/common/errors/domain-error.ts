import {
  ERROR_HTTP_STATUS_MAP,
  type ApiErrorCode,
  type ApiErrorDetail,
} from '@tasky/contracts';

export interface DomainErrorOptions {
  readonly code: ApiErrorCode;
  readonly message: string;
  readonly httpStatus?: number;
  readonly details?: readonly ApiErrorDetail[];
  readonly retryAfterSeconds?: number;
  readonly cause?: unknown;
}

/**
 * Base class for safe, machine-readable API domain and infrastructure errors.
 */
export class DomainError extends Error {
  readonly code: ApiErrorCode;
  readonly httpStatus: number;
  readonly details?: readonly ApiErrorDetail[];
  readonly retryAfterSeconds?: number;

  constructor(options: DomainErrorOptions) {
    super(options.message, { cause: options.cause });
    this.name = new.target.name;
    this.code = options.code;
    this.httpStatus =
      options.httpStatus ?? ERROR_HTTP_STATUS_MAP[options.code] ?? 500;
    this.details = options.details;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}
