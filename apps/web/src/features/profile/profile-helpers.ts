import type {
  ApiErrorDetail,
  AuthenticationMethod,
  EmailChangeStatus,
  EmployeeRole,
} from '@tasky/contracts';
import { normalizeWhitespace, unicodeCodePointLength } from '@tasky/utils';
import { ApiClientError } from '../../lib/api/api-error';

export type ProfileTabId = 'personal' | 'security' | 'email';

export interface ProfileTabDefinition {
  readonly id: ProfileTabId;
  readonly label: string;
}

export const PROFILE_TABS: readonly ProfileTabDefinition[] = [
  { id: 'personal', label: 'Personal Information' },
  { id: 'security', label: 'Account Security' },
  { id: 'email', label: 'Email Management' },
] as const;

export const ROLE_DISPLAY_LABELS: Record<EmployeeRole, string> = {
  ADMIN: 'Admin',
  HEAD: 'Head',
  HOD: 'HOD',
  MEMBER: 'Member',
};

export const AUTH_METHOD_LABELS: Record<AuthenticationMethod, string> = {
  LOCAL: 'Email and Password',
  GOOGLE: 'Google Sign-in',
};

export const EMAIL_CHANGE_STATUS_LABELS: Record<EmailChangeStatus, string> = {
  PENDING: 'Pending Verification',
  COMPLETED: 'Completed',
  SUPERSEDED: 'Superseded',
  INVALIDATED: 'Invalidated',
  EXPIRED: 'Expired',
};

/**
 * Splits a string into user-perceived grapheme clusters when supported,
 * falling back to Unicode code-point iteration.
 */
function firstGrapheme(word: string): string {
  if (!word) {
    return '';
  }
  const SegmenterCtor = (
    Intl as unknown as {
      Segmenter?: new (
        locales?: string,
        options?: { granularity: 'grapheme' },
      ) => {
        segment: (input: string) => Iterable<{ segment: string }>;
      };
    }
  ).Segmenter;

  if (typeof SegmenterCtor === 'function') {
    const segmenter = new SegmenterCtor(undefined, { granularity: 'grapheme' });
    for (const part of segmenter.segment(word)) {
      return part.segment;
    }
  }
  const points = Array.from(word);
  return points[0] ?? '';
}

/**
 * Builds crisp circular avatar initials from an employee display name.
 * Handles single-word names, multiple spaces, long multi-word names, and Unicode characters.
 */
export function getInitials(fullName: string): string {
  const normalized = normalizeWhitespace(fullName);
  if (!normalized) {
    return '?';
  }
  const words = normalized.split(' ').filter((w) => w.length > 0);
  if (words.length === 0) {
    return '?';
  }
  if (words.length === 1) {
    return firstGrapheme(words[0] ?? '').toLocaleUpperCase();
  }
  const first = firstGrapheme(words[0] ?? '');
  const last = firstGrapheme(words[words.length - 1] ?? '');
  return `${first}${last}`.toLocaleUpperCase();
}

export function getRoleLabel(role: EmployeeRole | null | undefined): string {
  if (!role) {
    return 'Employee';
  }
  return ROLE_DISPLAY_LABELS[role] ?? role;
}

export function formatSignInMethodLabel(method: AuthenticationMethod): string {
  return AUTH_METHOD_LABELS[method] ?? method;
}

export interface PasswordDraftEvaluation {
  readonly codePointLength: number;
  readonly meetsMinLength: boolean;
  readonly withinMaxLength: boolean;
  readonly isLengthValid: boolean;
  readonly hasConfirmation: boolean;
  readonly passwordsMatch: boolean;
  readonly varietyHint: string;
}

/**
 * Evaluates a password draft against the approved 8-128 Unicode code-point policy
 * and confirmation match check. Variety feedback is strictly advisory.
 */
export function evaluatePasswordDraft(
  newPassword: string,
  confirmPassword: string,
): PasswordDraftEvaluation {
  const normalizedNew = newPassword.normalize('NFC');
  const normalizedConfirm = confirmPassword.normalize('NFC');
  const codePointLength = unicodeCodePointLength(normalizedNew);
  const meetsMinLength = codePointLength >= 8;
  const withinMaxLength = codePointLength <= 128;
  const hasConfirmation = confirmPassword.length > 0;
  const passwordsMatch =
    normalizedNew.length > 0 &&
    hasConfirmation &&
    normalizedNew === normalizedConfirm;

  let categories = 0;
  if (/[a-z]/.test(normalizedNew)) categories += 1;
  if (/[A-Z]/.test(normalizedNew)) categories += 1;
  if (/[0-9]/.test(normalizedNew)) categories += 1;
  if (/[^A-Za-z0-9]/.test(normalizedNew)) categories += 1;

  let varietyHint =
    'Advisory: Use a memorable passphrase of 8–128 characters.';
  if (codePointLength > 0 && !meetsMinLength) {
    varietyHint = `Advisory: ${8 - codePointLength} more character${8 - codePointLength === 1 ? '' : 's'} needed to reach 8.`;
  } else if (meetsMinLength && categories >= 3) {
    varietyHint = 'Advisory: Strong character variety for your passphrase.';
  } else if (meetsMinLength) {
    varietyHint =
      'Advisory: Length requirement met; adding varied words or characters can further improve resilience.';
  }

  return {
    codePointLength,
    meetsMinLength,
    withinMaxLength,
    isLengthValid: meetsMinLength && withinMaxLength,
    hasConfirmation,
    passwordsMatch,
    varietyHint,
  };
}

/**
 * Keeps only ASCII digits up to 6 characters while preserving leading zeros.
 */
export function sanitizeOtpDigits(raw: string): string {
  return raw.replace(/\D+/g, '').slice(0, 6);
}

export interface CountdownSummary {
  readonly expired: boolean;
  readonly label: string;
  readonly remainingMs: number;
}

/**
 * Computes an informational countdown string from a backend ISO expiration timestamp.
 */
export function formatRequestCountdown(
  expiresAtIso: string,
  nowMs: number = Date.now(),
): CountdownSummary {
  const targetMs = Date.parse(expiresAtIso);
  if (Number.isNaN(targetMs)) {
    return { expired: true, label: 'Request expired', remainingMs: 0 };
  }
  const remainingMs = targetMs - nowMs;
  if (remainingMs <= 0) {
    return { expired: true, label: 'Request expired', remainingMs: 0 };
  }
  const totalMinutes = Math.floor(remainingMs / 60_000);
  if (totalMinutes < 1) {
    return {
      expired: false,
      label: 'Expires in less than 1 minute',
      remainingMs,
    };
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    const hourText = `${hours} hour${hours === 1 ? '' : 's'}`;
    const minuteText =
      minutes > 0 ? ` ${minutes} minute${minutes === 1 ? '' : 's'}` : '';
    return {
      expired: false,
      label: `Expires in ${hourText}${minuteText}`,
      remainingMs,
    };
  }
  return {
    expired: false,
    label: `Expires in ${minutes} minute${minutes === 1 ? '' : 's'}`,
    remainingMs,
  };
}

export interface ParsedProfileError {
  readonly message: string;
  readonly isRateLimited: boolean;
  readonly requestId: string | undefined;
  readonly details: readonly ApiErrorDetail[];
}

export function parseProfileApiError(
  error: unknown,
  fallback: string,
): ParsedProfileError {
  if (error instanceof ApiClientError) {
    const retryNote =
      error.isRateLimited && error.retryAfterSeconds
        ? ` Please wait ${error.retryAfterSeconds} seconds before trying again.`
        : '';
    return {
      message: `${error.message}${retryNote}`,
      isRateLimited: error.isRateLimited,
      requestId: error.requestId,
      details: error.details,
    };
  }
  return {
    message: error instanceof Error && error.message ? error.message : fallback,
    isRateLimited: false,
    requestId: undefined,
    details: [],
  };
}
