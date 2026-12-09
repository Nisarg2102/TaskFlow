import { DomainError } from './domain-error';

export class InvalidCredentialsError extends DomainError {
  constructor(message = 'Invalid email or password.') {
    super({ code: 'INVALID_CREDENTIALS', message });
  }
}

export class PasswordPolicyFailedError extends DomainError {
  constructor(message = 'Password does not satisfy security requirements.') {
    super({ code: 'PASSWORD_POLICY_FAILED', message });
  }
}

export class InvalidVerificationProofError extends DomainError {
  constructor(message = 'Verification proof is invalid or has expired.') {
    super({ code: 'INVALID_VERIFICATION_PROOF', message });
  }
}

export class InvalidOAuthStateError extends DomainError {
  constructor(message = 'Authentication state is invalid or expired.') {
    super({ code: 'INVALID_OAUTH_STATE', message });
  }
}

export class OAuthAuthenticationFailedError extends DomainError {
  constructor(message = 'Google authentication could not be verified.') {
    super({ code: 'OAUTH_AUTHENTICATION_FAILED', message });
  }
}

export class EmailVerificationRequiredError extends DomainError {
  constructor(message = 'Email verification is required.') {
    super({ code: 'EMAIL_VERIFICATION_REQUIRED', message });
  }
}

export class OtpInvalidError extends DomainError {
  constructor(message = 'The verification code is incorrect.') {
    super({ code: 'OTP_INVALID', message });
  }
}

export class OtpExpiredError extends DomainError {
  constructor(message = 'The verification code has expired.') {
    super({ code: 'OTP_EXPIRED', message });
  }
}

export class OtpAttemptsExhaustedError extends DomainError {
  constructor(
    message = 'Maximum verification attempts exceeded. Request a new code.',
  ) {
    super({ code: 'OTP_ATTEMPTS_EXHAUSTED', message });
  }
}

export class OtpResendCooldownError extends DomainError {
  constructor(retryAfterSeconds: number) {
    super({
      code: 'OTP_RESEND_COOLDOWN',
      message: 'Please wait before requesting another verification code.',
      retryAfterSeconds,
    });
  }
}

export class OtpChallengeInvalidError extends DomainError {
  constructor(message = 'The verification challenge is no longer valid.') {
    super({ code: 'OTP_CHALLENGE_INVALID', message });
  }
}

export class EmailChangeExpiredError extends DomainError {
  constructor(message = 'The pending email change request has expired.') {
    super({ code: 'EMAIL_CHANGE_EXPIRED', message });
  }
}

export class EmailChangeInvalidatedError extends DomainError {
  constructor(message = 'The email change request is no longer active.') {
    super({ code: 'EMAIL_CHANGE_INVALIDATED', message });
  }
}

export class EmailUnavailableError extends DomainError {
  constructor(message = 'This email address is unavailable.') {
    super({ code: 'EMAIL_UNAVAILABLE', message });
  }
}
