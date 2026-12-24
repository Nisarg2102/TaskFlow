import type { ApiErrorCode } from '@tasky/contracts';
import { DomainError } from './domain-error';

export class VersionConflictError extends DomainError {
  constructor(message = 'This record has changed. Refresh and try again.') {
    super({ code: 'VERSION_CONFLICT', message });
  }
}

export class IdempotencyPayloadConflictError extends DomainError {
  constructor(
    message = 'Idempotency key was already used with a different request payload.',
  ) {
    super({ code: 'IDEMPOTENCY_PAYLOAD_CONFLICT', message });
  }
}

export class OperationInProgressError extends DomainError {
  constructor(message = 'Operation is currently in progress.') {
    super({ code: 'OPERATION_IN_PROGRESS', message });
  }
}

export class TaskCompletedImmutableError extends DomainError {
  constructor(message = 'Completed tasks are immutable.') {
    super({ code: 'TASK_COMPLETED_IMMUTABLE', message });
  }
}

export class StateConflictError extends DomainError {
  constructor(code: ApiErrorCode, message: string) {
    super({ code, message });
  }
}
