import { Controller, Get, Inject, Param } from '@nestjs/common';
import { resourceIdSchema } from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { InvalidIdentifierError } from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { WorkloadService } from './workload.service';

@Controller('workload')
@RequiredSessionScope('EMPLOYEE')
export class WorkloadController {
  constructor(
    @Inject(WorkloadService)
    private readonly workloadService: WorkloadService,
  ) {}

  @Get()
  listWorkload(@CurrentAccount() actor: AuthenticatedActor) {
    return this.workloadService.listWorkload(actor);
  }

  @Get(':employeeId')
  getIndividualWorkload(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('employeeId') employeeId: string,
  ) {
    const parsed = resourceIdSchema.safeParse(employeeId);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return this.workloadService.getIndividualWorkload(actor, parsed.data);
  }
}
