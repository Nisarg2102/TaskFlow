import { describe, expect, it } from 'vitest';
import { newPasswordSchema } from './index';

describe('new password structural validation', () => {
  it('accepts passphrases and spaces without trimming or composition requirements', () => {
    const phrase = '  all lower case words  ';
    expect(newPasswordSchema.parse(phrase)).toBe(phrase);
  });
  it('counts Unicode code points after NFC normalization', () => {
    const decomposed = 'e\u0301'.repeat(15);
    expect(newPasswordSchema.parse(decomposed)).toBe('é'.repeat(15));
    expect(newPasswordSchema.safeParse('😀'.repeat(7)).success).toBe(false);
    expect(newPasswordSchema.safeParse('😀'.repeat(128)).success).toBe(true);
    expect(newPasswordSchema.safeParse('😀'.repeat(129)).success).toBe(false);
  });
  it.each([
    [7, false],
    [8, true],
    [9, true],
    [14, true],
    [15, true],
    [128, true],
    [129, false],
  ])('validates %i code points', (length, expected) => {
    expect(newPasswordSchema.safeParse('x'.repeat(length)).success).toBe(
      expected,
    );
  });
  it('rejects short input without including the supplied password in the error', () => {
    const password = 'short7!';
    const result = newPasswordSchema.safeParse(password);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.message).not.toContain(password);
  });
});
