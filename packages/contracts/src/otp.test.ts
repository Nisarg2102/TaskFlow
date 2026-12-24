import { describe, expect, it } from 'vitest';
import { verifyOtpRequestSchema } from './index';

describe('OTP request structure', () => {
  it('accepts six ASCII digits and preserves leading zeros', () => {
    expect(verifyOtpRequestSchema.parse({ otp: '001234' }).otp).toBe('001234');
  });
  it.each([123456, '12345', '1234567', '12345a', '１２３４５６', ' 123456'])(
    'rejects malformed OTP',
    (otp) => {
      expect(verifyOtpRequestSchema.safeParse({ otp }).success).toBe(false);
    },
  );
  it('does not echo the code in validation errors', () => {
    const otp = '12345x';
    const result = verifyOtpRequestSchema.safeParse({ otp });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.message).not.toContain(otp);
  });
});
