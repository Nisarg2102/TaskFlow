import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import {
  transferTaskRequestSchema,
  resourceIdSchema,
  type TransferTaskRequest,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { TaskTransferService } from './task-transfer.service';

@Controller('tasks/:taskId')
@RequiredSessionScope('EMPLOYEE')
export class TaskTransferController {
  constructor(
    @Inject(TaskTransferService) private readonly service: TaskTransferService,
  ) {}

  @Get('transfer-candidates')
  candidates(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId', new SchemaValidationPipe(resourceIdSchema)) taskId: string,
  ) {
    return this.service.candidates(actor, taskId);
  }

  @Post('transfer')
  @HttpCode(200)
  transfer(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId', new SchemaValidationPipe(resourceIdSchema)) taskId: string,
    @Body(new SchemaValidationPipe(transferTaskRequestSchema))
    input: TransferTaskRequest,
    @Headers('idempotency-key') key?: string,
  ) {
    return this.service.transfer(actor, taskId, input, key);
  }
}
