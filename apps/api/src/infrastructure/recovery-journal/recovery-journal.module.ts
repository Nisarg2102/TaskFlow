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
    DevelopmentOnlyInMemoryRecoveryJournalAdapter,
    {
      provide: RECOVERY_JOURNAL_PORT,
      useExisting: DevelopmentOnlyInMemoryRecoveryJournalAdapter,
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
