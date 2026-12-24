import type { ApiErrorDetail } from '@tasky/contracts';

export interface ApiClientErrorInit {
  readonly code: string;
  readonly message: string;
  readonly httpStatus: number;
  readonly requestId?: string;
  readonly details?: readonly ApiErrorDetail[];
  readonly retryAfterSeconds?: number;
  readonly cause?: unknown;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly requestId: string | undefined;
  readonly details: readonly ApiErrorDetail[];
  readonly retryAfterSeconds: number | undefined;

  constructor(init: ApiClientErrorInit) {
    super(
      init.message,
      init.cause !== undefined ? { cause: init.cause } : undefined,
    );
    this.name = 'ApiClientError';
    this.code = init.code;
    this.httpStatus = init.httpStatus;
    this.requestId = init.requestId;
    this.details = init.details ?? [];
    this.retryAfterSeconds = init.retryAfterSeconds;
  }

  get isUnauthorized(): boolean {
    return this.httpStatus === 401;
  }

  get isReauthenticationRequired(): boolean {
    return this.httpStatus === 403 && this.code === 'REAUTHENTICATION_REQUIRED';
  }

  get isVersionConflict(): boolean {
    return this.httpStatus === 409 && this.code === 'VERSION_CONFLICT';
  }

  get isRateLimited(): boolean {
    return this.httpStatus === 429;
  }
}
