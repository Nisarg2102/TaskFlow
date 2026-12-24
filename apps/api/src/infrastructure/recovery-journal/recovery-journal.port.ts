import type {
  RecoveryJournalEntry,
  RecoveryJournalPrepareInput,
} from './recovery-journal.types';

export const RECOVERY_JOURNAL_PORT = Symbol('RECOVERY_JOURNAL_PORT');

/**
 * Provider-independent external durability journal contract (TECH-REC-001 §§51–59 & G05).
 * Stage 16 production durability providers implement this interface.
 */
export interface RecoveryJournalPort {
  readonly isProductionDurable: boolean;

  prepareIntent(
    input: RecoveryJournalPrepareInput,
  ): Promise<RecoveryJournalEntry>;

  markCommitted(
    operationId: string,
    expectedJournalVersion: number,
  ): Promise<RecoveryJournalEntry>;

  markAborted(
    operationId: string,
    expectedJournalVersion: number,
  ): Promise<RecoveryJournalEntry>;

  markUnresolved(
    operationId: string,
    expectedJournalVersion: number,
  ): Promise<RecoveryJournalEntry>;

  getEntry(operationId: string): Promise<RecoveryJournalEntry | null>;
}
