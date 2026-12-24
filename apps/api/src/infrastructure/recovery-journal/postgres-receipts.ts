import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { RecoveryJournalPort } from './recovery-journal.port';
import type {
  RecoveryJournalEntry,
  RecoveryJournalPrepareInput,
} from './recovery-journal.types';

// Durable across process restarts only. This data shares the Neon restore point.
@Injectable()
export class PostgresReceipts implements RecoveryJournalPort {
  readonly isProductionDurable = true;
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}
  private get table() {
    return this.db.getWriteClient().operationReceipt;
  }
  async prepareIntent(input: RecoveryJournalPrepareInput) {
    const {
      operationId,
      actorIdentityId,
      recordType,
      requestDigest,
      planDigest,
      planRevision,
    } = input;
    // A duplicate or uncertain prepare must never re-run the protected mutation.
    await this.table.create({
      data: {
        operationId,
        actorId: actorIdentityId,
        recordType,
        requestDigest,
        planDigest,
        planRevision,
      },
    });
    return this.require(operationId);
  }
  async getEntry(operationId: string): Promise<RecoveryJournalEntry | null> {
    const row = await this.table.findUnique({ where: { operationId } });
    if (!row) return null;
    const { recordType, state } = row;
    if (
      recordType !== 'EMPLOYEE_DELETION' &&
      recordType !== 'TASK_DELETION' &&
      recordType !== 'SECURITY_STATE_CHANGE' &&
      recordType !== 'TASK_ID_RANGE_RESERVATION' &&
      recordType !== 'REQUEST_ID_RANGE_RESERVATION'
    )
      throw Error('Unknown operation type');
    if (
      state !== 'PREPARED' &&
      state !== 'COMMITTED' &&
      state !== 'ABORTED' &&
      state !== 'UNRESOLVED'
    )
      throw Error('Unknown operation state');
    return {
      ...row,
      recordType,
      state,
      actorIdentityId: row.actorId,
      journalVersion: row.version,
      externalReference: 'postgres:' + operationId,
      resultCode:
        state === 'COMMITTED'
          ? 'COMPLETED'
          : state === 'ABORTED'
            ? 'ABORTED'
            : state === 'PREPARED'
              ? 'PENDING_EXTERNAL_DURABILITY'
              : 'RECONCILIATION_REQUIRED',
    };
  }
  private async require(id: string) {
    const row = await this.getEntry(id);
    if (!row) throw Error('Operation receipt unavailable');
    return row;
  }
  private async transition(
    operationId: string,
    version: number,
    state: 'COMMITTED' | 'ABORTED' | 'UNRESOLVED',
  ) {
    const changed = await this.table.updateMany({
      where: {
        operationId,
        version,
        state: {
          in:
            state === 'UNRESOLVED' ? ['PREPARED'] : ['PREPARED', 'UNRESOLVED'],
        },
      },
      data: { state, version: { increment: 1 }, updatedAt: new Date() },
    });
    if (changed.count !== 1) throw Error('Operation version conflict');
    return this.require(operationId);
  }
  markCommitted(id: string, v: number) {
    return this.transition(id, v, 'COMMITTED');
  }
  markAborted(id: string, v: number) {
    return this.transition(id, v, 'ABORTED');
  }
  markUnresolved(id: string, v: number) {
    return this.transition(id, v, 'UNRESOLVED');
  }
}
