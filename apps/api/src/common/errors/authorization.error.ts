import { DomainError } from './domain-error';

export class AuthenticationRequiredError extends DomainError {
  constructor(message = 'Authentication is required.') {
    super({ code: 'AUTHENTICATION_REQUIRED', message });
  }
}

export class SessionExpiredError extends DomainError {
  constructor(message = 'Session has expired. Please sign in again.') {
    super({ code: 'SESSION_EXPIRED', message });
  }
}

export class SessionRevokedError extends DomainError {
  constructor(message = 'Session has been revoked. Please sign in again.') {
    super({ code: 'SESSION_REVOKED', message });
  }
}

export class InvalidSessionScopeError extends DomainError {
  constructor(message = 'Session scope does not permit this operation.') {
    super({ code: 'INVALID_SESSION_SCOPE', message });
  }
}

export class AccountNotActiveError extends DomainError {
  constructor(message = 'Account is not active.') {
    super({ code: 'ACCOUNT_NOT_ACTIVE', message });
  }
}

export class ReauthenticationRequiredError extends DomainError {
  constructor(message = 'Recent reauthentication is required.') {
    super({ code: 'REAUTHENTICATION_REQUIRED', message });
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'You do not have permission to perform this action.') {
    super({ code: 'FORBIDDEN', message });
  }
}

export class CsrfValidationError extends DomainError {
  constructor(message = 'CSRF verification failed.') {
    super({ code: 'CSRF_VALIDATION_FAILED', message });
  }
}

export class ProtectedAccountError extends DomainError {
  constructor(message = 'Protected system accounts cannot be modified.') {
    super({ code: 'PROTECTED_ACCOUNT', message });
  }
}
