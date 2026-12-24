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
  acceptCompletionRequestSchema,
  rejectCompletionRequestSchema,
  resourceIdSchema,
  submitCompletionRequestSchema,
  type AcceptCompletionRequest,
  type RejectCompletionRequest,
  type SubmitCompletionRequest,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { InvalidIdentifierError } from '../../common/errors';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { CompletionsService } from './completions.service';

@Controller('tasks/:taskId/completions')
@RequiredSessionScope('EMPLOYEE')
export class CompletionsController {
  constructor(
    @Inject(CompletionsService)
    private readonly completionsService: CompletionsService,
  ) {}

  @Post()
  @HttpCode(201)
  submitCompletion(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Body(new SchemaValidationPipe(submitCompletionRequestSchema))
    body: SubmitCompletionRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.completionsService.submitCompletion({
      actor,
      taskId: this.parseUuid(taskId),
      input: body,
      idempotencyKey,
    });
  }

  @Get()
  listCompletions(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
  ) {
    return this.completionsService.listCompletions(
      actor,
      this.parseUuid(taskId),
    );
  }

  @Get(':submissionId')
  getCompletionDetail(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Param('submissionId') submissionId: string,
  ) {
    return this.completionsService.getCompletionDetail(
      actor,
      this.parseUuid(taskId),
      this.parseUuid(submissionId),
    );
  }

  @Post(':submissionId/accept')
  @HttpCode(200)
  acceptCompletion(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Param('submissionId') submissionId: string,
    @Body(new SchemaValidationPipe(acceptCompletionRequestSchema))
    body: AcceptCompletionRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.completionsService.acceptCompletion({
      actor,
      taskId: this.parseUuid(taskId),
      submissionId: this.parseUuid(submissionId),
      input: body,
      idempotencyKey,
    });
  }

  @Post(':submissionId/reject')
  @HttpCode(200)
  rejectCompletion(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Param('submissionId') submissionId: string,
    @Body(new SchemaValidationPipe(rejectCompletionRequestSchema))
    body: RejectCompletionRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.completionsService.rejectCompletion({
      actor,
      taskId: this.parseUuid(taskId),
      submissionId: this.parseUuid(submissionId),
      input: body,
      idempotencyKey,
    });
  }

  private parseUuid(raw: string): string {
    const parsed = resourceIdSchema.safeParse(raw);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return parsed.data;
  }
}
