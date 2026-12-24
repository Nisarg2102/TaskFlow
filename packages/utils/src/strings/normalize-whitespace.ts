const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/u;

/** Returns Unicode code point count for consistent cross-layer length checks. */
export function unicodeCodePointLength(value: string): number {
  return Array.from(value).length;
}

/** True when the string contains at least one non-whitespace character. */
export function hasNonWhitespaceText(value: string): boolean {
  return /\S/u.test(value);
}

/** True when the string contains ASCII control characters. */
export function hasControlCharacters(value: string): boolean {
  return CONTROL_CHARACTERS.test(value);
}

/** Trims and collapses internal runs of whitespace to single spaces. */
export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/gu, ' ');
}

/**
 * Normalizes an email address for uniqueness checks without stripping provider-specific aliases.
 */
export function normalizeEmailAddress(value: string): string {
  return value.trim().toLowerCase();
}
