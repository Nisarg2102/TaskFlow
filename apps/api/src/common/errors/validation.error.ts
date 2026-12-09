import type { ApiErrorDetail } from '@tasky/contracts';
import { DomainError } from './domain-error';

export class ValidationFailedError extends DomainError {
  constructor(
    message = 'Request validation failed.',
    details?: readonly ApiErrorDetail[],
  ) {
    super({ code: 'VALIDATION_FAILED', message, details });
  }
}

export class InvalidIdentifierError extends DomainError {
  constructor(message = 'Invalid resource identifier.') {
    super({ code: 'INVALID_IDENTIFIER', message });
  }
}

export class InvalidCursorError extends DomainError {
  constructor(message = 'Invalid or expired pagination cursor.') {
    super({ code: 'INVALID_CURSOR', message });
  }
}

export class ExpectedVersionRequiredError extends DomainError {
  constructor(message = 'Expected resource version is required.') {
    super({ code: 'EXPECTED_VERSION_REQUIRED', message });
  }
}

export class IdempotencyKeyRequiredError extends DomainError {
  constructor(message = 'Idempotency-Key header is required.') {
    super({ code: 'IDEMPOTENCY_KEY_REQUIRED', message });
  }
}
