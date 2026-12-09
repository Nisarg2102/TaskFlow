import { describe, expect, it } from 'vitest';
import { EmailRetryService } from './email-retry.service';

describe('EmailRetryService', () => {
  const service = new EmailRetryService();
  const base = new Date('2026-12-09T09:00:00.000Z');

  it('computes base delays [5, 15, 45, 120] seconds with 0..20% jitter', () => {
    expect(service.computeNextAttemptAt(1, base, () => 0)?.toISOString()).toBe(
      '2026-12-09T09:00:05.000Z',
    );
    expect(service.computeNextAttemptAt(1, base, () => 1)?.toISOString()).toBe(
      '2026-12-09T09:00:06.000Z',
    );
    expect(service.computeNextAttemptAt(2, base, () => 0)?.toISOString()).toBe(
      '2026-12-09T09:00:15.000Z',
    );
    expect(
      service.computeNextAttemptAt(3, base, () => 0.5)?.toISOString(),
    ).toBe('2026-12-09T09:00:49.500Z');
    expect(service.computeNextAttemptAt(4, base, () => 1)?.toISOString()).toBe(
      '2026-12-09T09:02:24.000Z',
    );
  });

  it('returns null on 5th failed attempt (no further automatic retry)', () => {
    expect(service.computeNextAttemptAt(5, base, () => 0.5)).toBeNull();
  });
});
