import { Injectable } from '@nestjs/common';
import { WORKER_DEFAULTS } from '@tasky/config';

/**
 * Computes email retry scheduling per TECH-REC-001 §17:
 * base delays [5, 15, 45, 120] seconds + independent uniform 0..20% jitter,
 * persisted once per failed attempt in next_attempt_at.
 */
@Injectable()
export class EmailRetryService {
  computeNextAttemptAt(
    attemptNumber: number,
    now = new Date(),
    randomFn: () => number = Math.random,
  ): Date | null {
    if (
      attemptNumber < 1 ||
      attemptNumber >= WORKER_DEFAULTS.maxDeliveryAttempts
    ) {
      return null;
    }
    const baseSeconds =
      WORKER_DEFAULTS.retryBaseDelaysSeconds[attemptNumber - 1];
    if (baseSeconds === undefined) {
      return null;
    }
    const clampedRandom = Math.min(1, Math.max(0, randomFn()));
    const delayMs = Math.round(
      baseSeconds *
        1000 *
        (1 + clampedRandom * WORKER_DEFAULTS.retryMaxJitterRatio),
    );
    return new Date(now.getTime() + delayMs);
  }
}
