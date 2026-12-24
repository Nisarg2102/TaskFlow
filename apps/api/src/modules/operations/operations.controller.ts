import { DatabaseService } from '../../infrastructure/database/database.service';
import { Controller, Get, Inject, Param } from '@nestjs/common';
import { resourceIdSchema } from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { InvalidIdentifierError } from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { RecoveryJournalCoordinator } from '../../infrastructure/recovery-journal/recovery-journal-coordinator';

@Controller('operations')
@RequiredSessionScope('EMPLOYEE')
export class OperationsController {
  constructor(
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(RecoveryJournalCoordinator)
    private readonly recoveryJournal: RecoveryJournalCoordinator,
  ) {}

  @Get(':operationId')
  getOperationStatus(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('operationId') operationId: string,
  ) {
    const parsed = resourceIdSchema.safeParse(operationId);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return this.recoveryJournal.getSafeOperationStatus(
      parsed.data,
      actor.accountId,
      async () =>
        Boolean(
          await this.db
            .getReadClient()
            .googleIdentity.findFirst({
              where: {
                accountId: actor.accountId,
                linkOperationId: parsed.data,
              },
              select: { id: true },
            }),
        ),
    );
  }
}
