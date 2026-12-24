import { Inject, Injectable } from '@nestjs/common';
import type { RateLimitScopeType } from '@tasky/contracts';
import { RateLimitExceededError } from '../../common/errors';
import { DatabaseService } from '../database/database.service';
import type { RateLimitPolicy } from './rate-limit-policy.registry';

export interface RateLimitCheckResult {
  readonly allowed: boolean;
  readonly currentCount: number;
  readonly retryAfterSeconds?: number;
}

@Injectable()
export class RateLimitService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  /**
   * Atomically increments a PostgreSQL rate-limit window counter in an independent short query.
   */
  async consume(
    policy: RateLimitPolicy,
    scopeFingerprint: string,
    now = new Date(),
  ): Promise<RateLimitCheckResult> {
    const windowMs = policy.windowSeconds * 1000;
    const windowStartMs = Math.floor(now.getTime() / windowMs) * windowMs;
    const windowStartedAt = new Date(windowStartMs);
    const windowExpiresAt = new Date(windowStartMs + windowMs);
    const blockUntil = policy.blockDurationSeconds
      ? new Date(now.getTime() + policy.blockDurationSeconds * 1000)
      : null;

    const rows = await this.database.getWriteClient().$queryRaw<
      Array<{ request_count: number; blocked_until: Date | null }>
    >`
      INSERT INTO app.rate_limit_counters (
        id, scope_type, scope_fingerprint, operation,
        window_started_at, window_expires_at, request_count, blocked_until, updated_at
      )
      VALUES (
        uuidv7(),
        ${policy.scopeType}::app.rate_limit_scope_type,
        ${scopeFingerprint},
        ${policy.operation},
        ${windowStartedAt},
        ${windowExpiresAt},
        1,
        NULL,
        ${now}
      )
      ON CONFLICT (scope_type, scope_fingerprint, operation, window_started_at)
      DO UPDATE SET
        request_count = app.rate_limit_counters.request_count + 1,
        blocked_until = CASE
          WHEN app.rate_limit_counters.blocked_until IS NOT NULL AND app.rate_limit_counters.blocked_until > ${now}
            THEN app.rate_limit_counters.blocked_until
          WHEN app.rate_limit_counters.request_count + 1 > ${policy.maxRequests}
            THEN ${blockUntil}
          ELSE NULL
        END,
        updated_at = ${now}
      RETURNING request_count, blocked_until
    `;

    const row = rows[0];
    if (
      (row.blocked_until && row.blocked_until > now) ||
      row.request_count > policy.maxRequests
    ) {
      const retryUntil = row.blocked_until ?? windowExpiresAt;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((retryUntil.getTime() - now.getTime()) / 1000),
      );
      return {
        allowed: false,
        currentCount: row.request_count,
        retryAfterSeconds,
      };
    }

    return {
      allowed: true,
      currentCount: row.request_count,
    };
  }

  async enforce(
    policy: RateLimitPolicy,
    scopeFingerprint: string,
    now = new Date(),
  ): Promise<void> {
    const result = await this.consume(policy, scopeFingerprint, now);
    if (!result.allowed) {
      throw new RateLimitExceededError(result.retryAfterSeconds);
    }
  }

  async isBlocked(
    scopeType: RateLimitScopeType,
    scopeFingerprint: string,
    operation: string,
    now = new Date(),
  ): Promise<boolean> {
    const rows = await this.database.getReadClient().$queryRaw<
      Array<{ blocked_until: Date | null }>
    >`
      SELECT blocked_until
      FROM app.rate_limit_counters
      WHERE scope_type = ${scopeType}::app.rate_limit_scope_type
        AND scope_fingerprint = ${scopeFingerprint}
        AND operation = ${operation}
        AND blocked_until > ${now}
      LIMIT 1
    `;
    return rows.length > 0;
  }
}
