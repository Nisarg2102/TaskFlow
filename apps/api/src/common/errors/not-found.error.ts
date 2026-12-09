import type { ApiErrorCode } from '@tasky/contracts';
import { DomainError } from './domain-error';

export class ResourceNotFoundError extends DomainError {
  constructor(
    code: Extract<
      ApiErrorCode,
      | 'TASK_NOT_FOUND'
      | 'EMPLOYEE_NOT_FOUND'
      | 'REGISTRATION_NOT_FOUND'
      | 'SUBMISSION_NOT_FOUND'
      | 'QUERY_NOT_FOUND'
      | 'EMAIL_CHANGE_NOT_FOUND'
      | 'NOTIFICATION_NOT_FOUND'
      | 'OPERATION_NOT_FOUND'
    >,
    message = 'Requested resource is unavailable.',
  ) {
    super({ code, message });
  }
}
