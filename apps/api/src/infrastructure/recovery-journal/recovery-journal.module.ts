import { PostgresReceipts } from './postgres-receipts';
import { Global, Module } from '@nestjs/common';
import { DeletionReconciliationRepository } from './deletion-reconciliation.repository';
import {
  DevelopmentOnlyInMemoryRecoveryJournalAdapter,
  RecoveryJournalCoordinator,
} from './recovery-journal-coordinator';
import { RECOVERY_JOURNAL_PORT } from './recovery-journal.port';

@Global()
@Module({
  providers: [
    DeletionReconciliationRepository,
    PostgresReceipts,
    DevelopmentOnlyInMemoryRecoveryJournalAdapter,
    {
      provide: RECOVERY_JOURNAL_PORT,
      useExisting:
        process.env.NODE_ENV === 'production'
          ? PostgresReceipts
          : DevelopmentOnlyInMemoryRecoveryJournalAdapter,
    },
    RecoveryJournalCoordinator,
  ],
  exports: [
    DeletionReconciliationRepository,
    RECOVERY_JOURNAL_PORT,
    RecoveryJournalCoordinator,
  ],
})
export class RecoveryJournalModule {}
