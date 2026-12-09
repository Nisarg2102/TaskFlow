import { DomainError } from './domain-error';

export class TaskModificationNotAllowedError extends DomainError {
  constructor(message = 'This task cannot be modified in its current state.') {
    super({ code: 'TASK_MODIFICATION_NOT_ALLOWED', message });
  }
}

export class TaskReassignmentNotAllowedError extends DomainError {
  constructor(
    message = 'This task cannot be reassigned in its current state.',
  ) {
    super({ code: 'TASK_REASSIGNMENT_NOT_ALLOWED', message });
  }
}

export class TaskRecoveryNotAllowedError extends DomainError {
  constructor(message = 'This task cannot be recovered in its current state.') {
    super({ code: 'TASK_RECOVERY_NOT_ALLOWED', message });
  }
}

export class TaskRequiresCompletionReviewError extends DomainError {
  constructor(
    message = 'Tasks awaiting completion verification cannot be edited, reassigned, or recovered.',
  ) {
    super({ code: 'TASK_REQUIRES_COMPLETION_REVIEW', message });
  }
}

export class InvalidTaskTransitionError extends DomainError {
  constructor(message = 'Task status transition is not permitted.') {
    super({ code: 'INVALID_TASK_TRANSITION', message });
  }
}

export class AssigneeNotEligibleError extends DomainError {
  constructor(
    message = 'Selected employee is not eligible for assignment under your role hierarchy.',
  ) {
    super({ code: 'ASSIGNEE_NOT_ELIGIBLE', message });
  }
}

export class SelfAssignmentNotAllowedError extends DomainError {
  constructor(message = 'Self-assignment is not permitted.') {
    super({ code: 'SELF_ASSIGNMENT_NOT_ALLOWED', message });
  }
}

export class SameAssigneeNotAllowedError extends DomainError {
  constructor(
    message = 'Replacement employee must differ from the current assigned employee.',
  ) {
    super({ code: 'SAME_ASSIGNEE_NOT_ALLOWED', message });
  }
}

export class CompletionSubmissionNotAllowedError extends DomainError {
  constructor(
    message = 'Task must be opened and in progress before submitting completion.',
  ) {
    super({ code: 'COMPLETION_SUBMISSION_NOT_ALLOWED', message });
  }
}

export class CompletionAlreadyPendingError extends DomainError {
  constructor(
    message = 'A completion submission is already pending verification for this task.',
  ) {
    super({ code: 'COMPLETION_ALREADY_PENDING', message });
  }
}

export class CompletionAlreadyReviewedError extends DomainError {
  constructor(
    message = 'This completion submission has already been reviewed.',
  ) {
    super({ code: 'COMPLETION_ALREADY_REVIEWED', message });
  }
}

export class SubmissionNotActiveError extends DomainError {
  constructor(message = 'Completion submission is no longer pending review.') {
    super({ code: 'SUBMISSION_NOT_ACTIVE', message });
  }
}

export class HistoryEvidenceMissingError extends DomainError {
  constructor(
    message = 'Required historical identity evidence for completion acceptance is missing.',
  ) {
    super({ code: 'HISTORY_EVIDENCE_MISSING', message });
  }
}

export class QueryCreationNotAllowedError extends DomainError {
  constructor(
    message = 'Private queries cannot be created for this task in its current state.',
  ) {
    super({ code: 'QUERY_CREATION_NOT_ALLOWED', message });
  }
}

export class QueryReplyNotAllowedError extends DomainError {
  constructor(message = 'You cannot reply to this private query.') {
    super({ code: 'QUERY_REPLY_NOT_ALLOWED', message });
  }
}

export class QueryAlreadyResolvedError extends DomainError {
  constructor(message = 'This private query is already resolved.') {
    super({ code: 'QUERY_ALREADY_RESOLVED', message });
  }
}

export class QueryAlreadyOpenError extends DomainError {
  constructor(message = 'This private query is already open.') {
    super({ code: 'QUERY_ALREADY_OPEN', message });
  }
}

export class QueryReadOnlyError extends DomainError {
  constructor(
    message = 'This private query belongs to a closed relationship or completed task and is read-only.',
  ) {
    super({ code: 'QUERY_READ_ONLY', message });
  }
}

export class TaskDeletionNotAllowedError extends DomainError {
  constructor(message = 'This task cannot be deleted in its current state.') {
    super({ code: 'TASK_DELETION_NOT_ALLOWED', message });
  }
}
