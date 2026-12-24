import { DomainError } from './domain-error';

export class RateLimitExceededError extends DomainError {
  constructor(
    retryAfterSeconds?: number,
    message = 'Rate limit exceeded. Please try again later.',
  ) {
    super({ code: 'RATE_LIMIT_EXCEEDED', message, retryAfterSeconds });
  }
}

export class TransactionRetryExhaustedError extends DomainError {
  constructor(
    message = 'Service is temporarily busy. Please retry your request.',
  ) {
    super({ code: 'TRANSACTION_RETRY_EXHAUSTED', message });
  }
}

export class TransactionTimeoutError extends DomainError {
  constructor(message = 'Operation timed out before completion.') {
    super({ code: 'TRANSACTION_TIMEOUT', message });
  }
}

export class DatabaseUnavailableError extends DomainError {
  constructor(message = 'Database service is temporarily unavailable.') {
    super({ code: 'DATABASE_UNAVAILABLE', message });
  }
}

export class OutcomeUnknownError extends DomainError {
  constructor(
    message = 'Operation outcome could not be confirmed. Reconcile status before retrying.',
  ) {
    super({ code: 'OUTCOME_UNKNOWN', message });
  }
}
