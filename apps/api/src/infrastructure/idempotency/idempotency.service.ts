import { Inject, Injectable } from '@nestjs/common';
import { SECURITY_LIFETIMES } from '@tasky/config';
import type { IdempotencyScopeType } from '@tasky/contracts';
import type { Prisma, TransactionContext } from '@tasky/database';
import {
  IdempotencyPayloadConflictError,
  OperationInProgressError,
} from '../../common/errors';
import { IdempotencyRepository } from './idempotency.repository';
import { RequestFingerprintService } from './request-fingerprint.service';

export interface IdempotentExecutionParams<TResult> {
  readonly ctx: TransactionContext;
  readonly actorIdentityId: string | null;
  readonly scopeType: IdempotencyScopeType;
  readonly scopeFingerprint: string;
  readonly operation: string;
  readonly idempotencyKey: string;
  readonly canonicalPayload: unknown;
  /** Revalidates current caller authorization before replaying a stored idempotent result. */
  readonly revalidateAuthorization: () => Promise<void>;
  readonly execute: () => Promise<{
    readonly responseStatus: number;
    readonly businessEventId?: string | null;
    readonly resultReference?: string | null;
    readonly resultType?: string | null;
    readonly safeResult: TResult;
  }>;
}

export interface IdempotentExecutionOutcome<TResult> {
  readonly replayed: boolean;
  readonly responseStatus: number;
  readonly data: TResult;
}

/**
 * Coordinates transactional idempotency locking, conflict detection, authorized replay,
 * and immutable final result persistence (DB-DES-006 §§87–89 & DB-DES-003 §30.2).
 */
@Injectable()
export class IdempotencyService {
  constructor(
    @Inject(IdempotencyRepository)
    private readonly repository: IdempotencyRepository,
    @Inject(RequestFingerprintService)
    private readonly fingerprintService: RequestFingerprintService,
  ) {}

  async execute<TResult extends Prisma.InputJsonValue | null>(
    params: IdempotentExecutionParams<TResult>,
  ): Promise<IdempotentExecutionOutcome<TResult>> {
    const requestFingerprint = this.fingerprintService.computeFingerprint(
      params.operation,
      params.canonicalPayload,
    );

    const lookupKey = {
      scopeType: params.scopeType,
      scopeFingerprint: params.scopeFingerprint,
      operation: params.operation,
      idempotencyKey: params.idempotencyKey,
    };

    // Rank 1 lock before business locks
    await this.repository.acquireReservationLock(params.ctx, lookupKey);

    const existing = await this.repository.findByKey(params.ctx, lookupKey);
    const now = new Date();

    if (existing) {
      if (existing.expiresAt > now) {
        if (existing.requestFingerprint !== requestFingerprint) {
          throw new IdempotencyPayloadConflictError();
        }
        await params.revalidateAuthorization();
        return {
          replayed: true,
          responseStatus: existing.responseStatus,
          data: existing.safeResult as TResult,
        };
      }

      if (existing.businessEventId) {
        const unresolved =
          await this.repository.hasUnresolvedRecoveryDependency(
            params.ctx,
            existing.businessEventId,
          );
        if (unresolved) {
          throw new OperationInProgressError(
            'Operation has an unresolved recovery state and cannot be repeated.',
          );
        }
      }
      await this.repository.deleteExpiredRecord(params.ctx, existing.id);
    }

    const result = await params.execute();
    const expiresAt = new Date(
      now.getTime() + SECURITY_LIFETIMES.idempotencyRetentionSeconds * 1000,
    );

    await this.repository.insertCommittedResult(params.ctx, {
      ...lookupKey,
      actorIdentityId: params.actorIdentityId,
      requestFingerprint,
      businessEventId: result.businessEventId ?? null,
      resultReference: result.resultReference ?? null,
      resultType: result.resultType ?? null,
      responseStatus: result.responseStatus,
      safeResult: result.safeResult,
      expiresAt,
    });

    return {
      replayed: false,
      responseStatus: result.responseStatus,
      data: result.safeResult,
    };
  }
}
