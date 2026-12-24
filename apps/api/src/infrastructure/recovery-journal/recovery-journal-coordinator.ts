import { Inject, Injectable } from '@nestjs/common';
import type { OperationStatusResponse } from '@tasky/contracts';
import { DomainError, ResourceNotFoundError } from '../../common/errors';
import {
  RECOVERY_JOURNAL_PORT,
  type RecoveryJournalPort,
} from './recovery-journal.port';
import type {
  RecoveryJournalEntry,
  RecoveryJournalPrepareInput,
} from './recovery-journal.types';

/**
 * Development-only in-memory test double for contract verification.
 * Explicitly non-production; never satisfies Stage 16 / G08 durability gates.
 */
@Injectable()
export class DevelopmentOnlyInMemoryRecoveryJournalAdapter implements RecoveryJournalPort {
  readonly isProductionDurable = false;
  private readonly entries = new Map<string, RecoveryJournalEntry>();

  async prepareIntent(
    input: RecoveryJournalPrepareInput,
  ): Promise<RecoveryJournalEntry> {
    const existing = this.entries.get(input.operationId);
    if (existing) {
      if (existing.planDigest !== input.planDigest) {
        throw new Error('Recovery journal plan digest mismatch');
      }
      return existing;
    }
    const now = new Date();
    const entry: RecoveryJournalEntry = {
      operationId: input.operationId,
      recordType: input.recordType,
      actorIdentityId: input.actorIdentityId,
      requestDigest: input.requestDigest,
      planRevision: input.planRevision,
      planDigest: input.planDigest,
      state: 'PREPARED',
      journalVersion: 1,
      externalReference: `dev-only://journal/${input.operationId}`,
      resultCode: 'PENDING_EXTERNAL_DURABILITY',
      createdAt: now,
      updatedAt: now,
    };
    this.entries.set(input.operationId, entry);
    return entry;
  }

  async markCommitted(
    operationId: string,
    expectedJournalVersion: number,
  ): Promise<RecoveryJournalEntry> {
    const entry = this.requireMutable(operationId, expectedJournalVersion);
    if (entry.state !== 'PREPARED' && entry.state !== 'UNRESOLVED') {
      throw new Error(`Invalid transition from ${entry.state} to COMMITTED`);
    }
    const updated: RecoveryJournalEntry = {
      ...entry,
      state: 'COMMITTED',
      journalVersion: entry.journalVersion + 1,
      resultCode: 'COMPLETED',
      updatedAt: new Date(),
    };
    this.entries.set(operationId, updated);
    return updated;
  }

  async markAborted(
    operationId: string,
    expectedJournalVersion: number,
  ): Promise<RecoveryJournalEntry> {
    const entry = this.requireMutable(operationId, expectedJournalVersion);
    if (entry.state !== 'PREPARED' && entry.state !== 'UNRESOLVED') {
      throw new Error(`Invalid transition from ${entry.state} to ABORTED`);
    }
    const updated: RecoveryJournalEntry = {
      ...entry,
      state: 'ABORTED',
      journalVersion: entry.journalVersion + 1,
      resultCode: 'ABORTED',
      updatedAt: new Date(),
    };
    this.entries.set(operationId, updated);
    return updated;
  }

  async markUnresolved(
    operationId: string,
    expectedJournalVersion: number,
  ): Promise<RecoveryJournalEntry> {
    const entry = this.requireMutable(operationId, expectedJournalVersion);
    if (entry.state !== 'PREPARED') {
      throw new Error(`Invalid transition from ${entry.state} to UNRESOLVED`);
    }
    const updated: RecoveryJournalEntry = {
      ...entry,
      state: 'UNRESOLVED',
      journalVersion: entry.journalVersion + 1,
      resultCode: 'RECONCILIATION_REQUIRED',
      updatedAt: new Date(),
    };
    this.entries.set(operationId, updated);
    return updated;
  }

  async getEntry(operationId: string): Promise<RecoveryJournalEntry | null> {
    return this.entries.get(operationId) ?? null;
  }

  private requireMutable(
    operationId: string,
    expectedVersion: number,
  ): RecoveryJournalEntry {
    const entry = this.entries.get(operationId);
    if (!entry) {
      throw new Error(`Unknown operation ${operationId}`);
    }
    if (entry.journalVersion !== expectedVersion) {
      throw new Error('Recovery journal version conflict');
    }
    return entry;
  }
}

/**
 * Coordinates fail-closed PREPARED -> COMMITTED / ABORTED / UNRESOLVED protocol (CONTRACT_COMPLETION.md).
 */
@Injectable()
export class RecoveryJournalCoordinator {
  constructor(
    @Inject(RECOVERY_JOURNAL_PORT)
    private readonly journal: RecoveryJournalPort,
  ) {}

  async executeProtectedOperation<TLocalResult>(params: {
    readonly prepareInput: RecoveryJournalPrepareInput;
    readonly executeLocal: () => Promise<TLocalResult>;
  }): Promise<{
    readonly durableConfirmed: boolean;
    readonly httpStatus: 200 | 202;
    readonly operationStatus: OperationStatusResponse;
    readonly localResult: TLocalResult;
  }> {
    if (
      process.env.NODE_ENV === 'production' &&
      !this.journal.isProductionDurable
    ) {
      throw new DomainError({
        code: 'DATABASE_UNAVAILABLE',
        httpStatus: 503,
        message:
          'A production-durable external recovery journal adapter is required in production mode.',
      });
    }

    let prepared: RecoveryJournalEntry;
    try {
      prepared = await this.journal.prepareIntent(params.prepareInput);
      const plan = params.prepareInput;
      if (
        prepared.state !== 'PREPARED' ||
        prepared.operationId !== plan.operationId ||
        prepared.planDigest !== plan.planDigest ||
        prepared.requestDigest !== plan.requestDigest ||
        prepared.actorIdentityId !== plan.actorIdentityId ||
        prepared.recordType !== plan.recordType
      )
        throw new Error('Invalid journal acknowledgement');
    } catch (error) {
      throw new DomainError({
        code: 'DATABASE_UNAVAILABLE',
        httpStatus: 503,
        message: 'Recovery durability service is temporarily unavailable.',
        cause: error,
      });
    }

    let localResult: TLocalResult;
    try {
      localResult = await params.executeLocal();
    } catch (error) {
      // Only mark ABORTED if local rollback is established; unknown outcomes mark UNRESOLVED.
      if (error instanceof DomainError) {
        await this.journal
          .markAborted(prepared.operationId, prepared.journalVersion)
          .catch(() => undefined);
      } else {
        await this.journal
          .markUnresolved(prepared.operationId, prepared.journalVersion)
          .catch(() => undefined);
      }
      throw error;
    }

    try {
      const committed = await this.journal.markCommitted(
        prepared.operationId,
        prepared.journalVersion,
      );
      if (
        committed.operationId !== prepared.operationId ||
        committed.state !== 'COMMITTED' ||
        committed.planDigest !== prepared.planDigest
      )
        throw new Error('Invalid journal finalization');
      return {
        durableConfirmed: true,
        httpStatus: 200,
        operationStatus: {
          operationId: committed.operationId,
          state: committed.state,
          resultCode: committed.resultCode,
        },
        localResult,
      };
    } catch {
      return {
        durableConfirmed: false,
        httpStatus: 202,
        operationStatus: {
          operationId: prepared.operationId,
          state: prepared.state,
          retryAfterSeconds: 5,
          resultCode: 'PENDING_EXTERNAL_DURABILITY',
        },
        localResult,
      };
    }
  }

  /**
   * OPS-03 authorized lookup: indistinguishable 404 when unknown or caller != original actor.
   */
  async getSafeOperationStatus(
    operationId: string,
    actorIdentityId: string,
    hasCommittedLink?: () => Promise<boolean>,
  ): Promise<OperationStatusResponse> {
    let entry = await this.journal.getEntry(operationId);
    if (!entry || entry.actorIdentityId !== actorIdentityId) {
      throw new ResourceNotFoundError('OPERATION_NOT_FOUND');
    }
    if (
      entry.recordType === 'SECURITY_STATE_CHANGE' &&
      (entry.state === 'PREPARED' || entry.state === 'UNRESOLVED') &&
      (await hasCommittedLink?.())
    ) {
      try {
        const updated = await this.journal.markCommitted(
          operationId,
          entry.journalVersion,
        );
        if (
          updated.operationId === operationId &&
          updated.state === 'COMMITTED' &&
          updated.actorIdentityId === actorIdentityId &&
          updated.planDigest === entry.planDigest
        )
          entry = updated;
      } catch {
        /* Continue reporting pending until the external acknowledgement is certain. */
      }
    }
    return {
      operationId: entry.operationId,
      state: entry.state,
      ...(entry.state === 'PREPARED' || entry.state === 'UNRESOLVED'
        ? { retryAfterSeconds: 5 }
        : {}),
      resultCode: entry.resultCode,
    };
  }
}
