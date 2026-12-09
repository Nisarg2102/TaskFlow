import pino from 'pino';

/**
 * Redaction paths per PRJ-STR-001 §85 and SEC-DES-001: never log credentials,
 * session tokens, OTPs, encryption keys, private query messages, or completion remarks.
 */
export const PINO_REDACT_PATHS: string[] = [
  'password',
  'passwordHash',
  'otp',
  'otpDigest',
  'token',
  'tokenHash',
  'sessionToken',
  'csrfSecret',
  'authorization',
  'cookie',
  'set-cookie',
  'protectedPayload',
  'privateMessage',
  'remarks',
  'rejectionInstructions',
  '*.password',
  '*.passwordHash',
  '*.otp',
  '*.token',
  '*.cookie',
  '*.authorization',
  '*.protectedPayload',
  '*.remarks',
  '*.message',
  'headers.cookie',
  'headers.authorization',
  'headers["x-csrf-token"]',
];

const SENSITIVE_KEY_PATTERN =
  /password|secret|otp|token|cookie|authorization|credential|private|remark|protectedpayload|database_url|key|csrf|verifier|instructions/i;

export function sanitizeLogFields(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      output[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      output[key] = sanitizeLogFields(value as Record<string, unknown>);
    } else {
      output[key] = value;
    }
  }
  return output;
}

export function createStructuredLogger(
  serviceName: string,
  level = 'info',
  silent = false,
): pino.Logger {
  return pino({
    name: serviceName,
    level: silent ? 'silent' : level,
    redact: { paths: PINO_REDACT_PATHS, censor: '[REDACTED]' },
  });
}
