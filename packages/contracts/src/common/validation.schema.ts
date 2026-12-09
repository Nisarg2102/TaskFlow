import { z } from 'zod';
import {
  hasControlCharacters,
  hasNonWhitespaceText,
  normalizeEmailAddress,
  normalizeEntityName,
  normalizeWhitespace,
  unicodeCodePointLength,
} from '@tasky/utils';

export function requiredBoundedTextSchema(
  minimum: number,
  maximum: number,
  label: string,
) {
  return z
    .string()
    .refine(
      (value) =>
        hasNonWhitespaceText(value) &&
        unicodeCodePointLength(value) >= minimum &&
        unicodeCodePointLength(value) <= maximum,
      `${label} must contain non-whitespace text and ${minimum} to ${maximum} characters`,
    );
}

/** DATA_DICTIONARY §41–42: trimmed Unicode name, 1–100 chars, no control chars. */
export const fullNameSchema = z
  .string()
  .transform((value) => value.trim())
  .refine(
    (value) =>
      hasNonWhitespaceText(value) &&
      !hasControlCharacters(value) &&
      unicodeCodePointLength(value) >= 1 &&
      unicodeCodePointLength(value) <= 100,
    'Full name must contain 1 to 100 valid characters',
  );

/** API-DES-001 §137: valid email syntax, max 254 characters, normalized lowercase. */
export const emailAddressSchema = z
  .string()
  .transform(normalizeEmailAddress)
  .pipe(
    z
      .email('Enter a valid email address')
      .max(254, 'Email address must not exceed 254 characters'),
  );

/** API-DES-001 task validation and TECH-REC-002 entity normalization. */
export const entityNameSchema = z
  .string()
  .transform(normalizeEntityName)
  .refine(
    (value) =>
      unicodeCodePointLength(value) >= 1 &&
      unicodeCodePointLength(value) <= 150,
    'Entity Name must contain 1 to 150 characters',
  );

export const taskTitleSchema = z
  .string()
  .transform((value) => value.trim())
  .refine(
    (value) =>
      hasNonWhitespaceText(value) &&
      unicodeCodePointLength(value) >= 1 &&
      unicodeCodePointLength(value) <= 200,
    'Title must contain 1 to 200 characters',
  );

export const taskDescriptionSchema = requiredBoundedTextSchema(
  1,
  5000,
  'Description',
);

export const searchQuerySchema = z
  .string()
  .transform(normalizeWhitespace)
  .refine(
    (value) =>
      unicodeCodePointLength(value) >= 1 &&
      unicodeCodePointLength(value) <= 200,
    'Search must contain 1 to 200 characters',
  );

export const registrationRejectionReasonSchema = z
  .string()
  .transform((value) => value.trim())
  .refine(
    (value) => unicodeCodePointLength(value) <= 2000,
    'Rejection reason must not exceed 2000 characters',
  );

// SEC-DES-001 §§19–20, 239: shared structural policy for NEW passwords only.
// Blocklist screening and secure hashing remain mandatory backend operations.
// Do not use this schema to reject legacy login credentials by length.
export const newPasswordSchema = z
  .string()
  .transform((value) => value.normalize('NFC'))
  .refine((value) => {
    const length = unicodeCodePointLength(value);
    return length >= 15 && length <= 128;
  }, 'Password must contain 15 to 128 characters');

// API-DES-001 v1.1 §§48,58,66,135: request syntax only. Server-side
// challenge binding, rate limits, durable failed attempts and atomic consumption
// remain mandatory; an accepted shape does not verify an OTP.
export const otpValueSchema = z
  .string()
  .regex(/^[0-9]{6}$/, 'Enter a six-digit code');
export const verifyOtpRequestSchema = z.object({ otp: otpValueSchema });
