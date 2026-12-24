import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  createPrivateQueryRequestSchema,
  createQueryReplyRequestSchema,
  listPrivateQueriesQuerySchema,
  listQueryRepliesQuerySchema,
  queryVersionActionRequestSchema,
  resourceIdSchema,
  type CreatePrivateQueryRequest,
  type CreateQueryReplyRequest,
  type ListPrivateQueriesQuery,
  type ListQueryRepliesQuery,
  type QueryVersionActionRequest,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { InvalidIdentifierError } from '../../common/errors';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { QueriesService } from './queries.service';

@Controller('tasks/:taskId/queries')
@RequiredSessionScope('EMPLOYEE')
export class QueriesController {
  constructor(
    @Inject(QueriesService) private readonly queriesService: QueriesService,
  ) {}

  @Post()
  @HttpCode(201)
  createQuery(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Body(new SchemaValidationPipe(createPrivateQueryRequestSchema))
    body: CreatePrivateQueryRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.queriesService.createQuery({
      actor,
      taskId: this.parseUuid(taskId),
      input: body,
      idempotencyKey,
    });
  }

  @Get()
  listQueries(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Query(new SchemaValidationPipe(listPrivateQueriesQuerySchema))
    query: ListPrivateQueriesQuery,
  ) {
    return this.queriesService.listQueries(
      actor,
      this.parseUuid(taskId),
      query,
    );
  }

  @Get(':queryId')
  getQueryDetail(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Param('queryId') queryId: string,
  ) {
    return this.queriesService.getQueryDetail(
      actor,
      this.parseUuid(taskId),
      this.parseUuid(queryId),
    );
  }

  @Get(':queryId/replies')
  listReplies(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Param('queryId') queryId: string,
    @Query(new SchemaValidationPipe(listQueryRepliesQuerySchema))
    query: ListQueryRepliesQuery,
  ) {
    return this.queriesService.listReplies(
      actor,
      this.parseUuid(taskId),
      this.parseUuid(queryId),
      query,
    );
  }

  @Post(':queryId/replies')
  @HttpCode(201)
  createReply(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Param('queryId') queryId: string,
    @Body(new SchemaValidationPipe(createQueryReplyRequestSchema))
    body: CreateQueryReplyRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.queriesService.createReply({
      actor,
      taskId: this.parseUuid(taskId),
      queryId: this.parseUuid(queryId),
      input: body,
      idempotencyKey,
    });
  }

  @Post(':queryId/resolve')
  @HttpCode(200)
  resolveQuery(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Param('queryId') queryId: string,
    @Body(new SchemaValidationPipe(queryVersionActionRequestSchema))
    body: QueryVersionActionRequest,
  ) {
    return this.queriesService.resolveQuery({
      actor,
      taskId: this.parseUuid(taskId),
      queryId: this.parseUuid(queryId),
      expectedQueryVersion: body.expectedQueryVersion,
    });
  }

  @Post(':queryId/reopen')
  @HttpCode(200)
  reopenQuery(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Param('queryId') queryId: string,
    @Body(new SchemaValidationPipe(queryVersionActionRequestSchema))
    body: QueryVersionActionRequest,
  ) {
    return this.queriesService.reopenQuery({
      actor,
      taskId: this.parseUuid(taskId),
      queryId: this.parseUuid(queryId),
      expectedQueryVersion: body.expectedQueryVersion,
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
