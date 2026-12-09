import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { IdempotencyScopeType } from '@tasky/contracts';
import type { Prisma, TransactionContext } from '@tasky/database';

export interface IdempotencyLookupKey {
  readonly scopeType: IdempotencyScopeType;
  readonly scopeFingerprint: string;
  readonly operation: string;
  readonly idempotencyKey: string;
}

export interface StoredIdempotencyRecord {
  readonly id: string;
  readonly requestFingerprint: string;
  readonly businessEventId: string | null;
  readonly resultReference: string | null;
  readonly resultType: string | null;
  readonly responseStatus: number;
  readonly safeResult: Prisma.JsonValue | null;
  readonly expiresAt: Date;
}

export interface InsertIdempotencyRecordInput extends IdempotencyLookupKey {
  readonly actorIdentityId: string | null;
  readonly requestFingerprint: string;
  readonly businessEventId: string | null;
  readonly resultReference: string | null;
  readonly resultType: string | null;
  readonly responseStatus: number;
  readonly safeResult: Prisma.InputJsonValue | null;
  readonly expiresAt: Date;
}

@Injectable()
export class IdempotencyRepository {
  /**
   * Acquires a transaction-scoped PostgreSQL advisory lock keyed by a domain-separated
   * 64-bit digest of the idempotency tuple (Lock Order Rank 1).
   * Exact tuple matching still applies via findByKey and the unique constraint.
   */
  async acquireReservationLock(
    ctx: TransactionContext,
    key: IdempotencyLookupKey,
  ): Promise<void> {
    const digest = createHash('sha256')
      .update(
        `tasky:idempotency:v1:${key.scopeType}:${key.scopeFingerprint}:${key.operation}:${key.idempotencyKey}`,
        'utf8',
      )
      .digest();
    const lockId = digest.readBigInt64BE(0);
    await ctx.tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockId})`;
  }

  async findByKey(
    ctx: TransactionContext,
    key: IdempotencyLookupKey,
  ): Promise<StoredIdempotencyRecord | null> {
    return ctx.tx.idempotencyRecord.findUnique({
      where: {
        scopeType_scopeFingerprint_operation_idempotencyKey: {
          scopeType: key.scopeType,
          scopeFingerprint: key.scopeFingerprint,
          operation: key.operation,
          idempotencyKey: key.idempotencyKey,
        },
      },
      select: {
        id: true,
        requestFingerprint: true,
        businessEventId: true,
        resultReference: true,
        resultType: true,
        responseStatus: true,
        safeResult: true,
        expiresAt: true,
      },
    });
  }

  async hasUnresolvedRecoveryDependency(
    ctx: TransactionContext,
    businessEventId: string,
  ): Promise<boolean> {
    const row = await ctx.tx.deletionReconciliationRecord.findUnique({
      where: { businessEventId },
      select: { status: true },
    });
    return row !== null && row.status !== 'PERSISTED';
  }

  async deleteExpiredRecord(
    ctx: TransactionContext,
    id: string,
  ): Promise<void> {
    await ctx.tx.idempotencyRecord.delete({ where: { id } });
  }

  async insertCommittedResult(
    ctx: TransactionContext,
    input: InsertIdempotencyRecordInput,
  ): Promise<void> {
    await ctx.tx.idempotencyRecord.create({
      data: {
        actorIdentityId: input.actorIdentityId,
        scopeType: input.scopeType,
        scopeFingerprint: input.scopeFingerprint,
        operation: input.operation,
        idempotencyKey: input.idempotencyKey,
        requestFingerprint: input.requestFingerprint,
        businessEventId: input.businessEventId,
        resultReference: input.resultReference,
        resultType: input.resultType,
        responseStatus: input.responseStatus,
        safeResult: input.safeResult ?? undefined,
        expiresAt: input.expiresAt,
      },
    });
  }
}
