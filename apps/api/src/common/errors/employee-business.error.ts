import { DomainError } from './domain-error';

export class InvalidRoleTransitionError extends DomainError {
  constructor(
    message = 'Only non-system role transitions between HOD and MEMBER are permitted.',
  ) {
    super({ code: 'INVALID_ROLE_TRANSITION', message });
  }
}

export class RoleChangeBlockedError extends DomainError {
  constructor(
    message = 'Employee cannot change roles while unfinished tasks remain assigned to them.',
  ) {
    super({ code: 'ROLE_CHANGE_BLOCKED', message });
  }
}

export class EmployeeDeletionNotAllowedError extends DomainError {
  constructor(message = 'You do not have permission to delete this employee.') {
    super({ code: 'EMPLOYEE_DELETION_NOT_ALLOWED', message });
  }
}

export class InvalidDeletionModeError extends DomainError {
  constructor(
    message = 'Selected deletion mode is not permitted for this employee and acting role.',
  ) {
    super({ code: 'INVALID_DELETION_MODE', message });
  }
}

export class InvalidTransferPlanError extends DomainError {
  constructor(
    message = 'Submitted task transfer plan is incomplete, duplicated, or references invalid tasks.',
  ) {
    super({ code: 'INVALID_TRANSFER_PLAN', message });
  }
}

export class TransferCandidateIneligibleError extends DomainError {
  constructor(
    message = 'Selected replacement employee is ineligible for one or more tasks.',
  ) {
    super({ code: 'TRANSFER_CANDIDATE_INELIGIBLE', message });
  }
}

export class EmployeePreviewStaleError extends DomainError {
  constructor(
    message = 'Employee state changed since preview was generated. Refresh preview and try again.',
  ) {
    super({ code: 'EMPLOYEE_PREVIEW_STALE', message });
  }
}
