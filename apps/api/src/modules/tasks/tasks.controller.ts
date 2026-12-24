import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  activeTaskListQuerySchema,
  assignmentCandidateQuerySchema,
  completedTaskQuerySchema,
  createTaskRequestSchema,
  myTasksQuerySchema,
  openTaskRequestSchema,
  reassignTaskRequestSchema,
  recoverTaskRequestSchema,
  resourceIdSchema,
  updateTaskRequestSchema,
  type AssignmentCandidateQuery,
  type CreateTaskRequest,
  type MyTasksQuery,
  type OpenTaskRequest,
  type ReassignTaskRequest,
  type RecoverTaskRequest,
  type UpdateTaskRequest,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredRoles } from '../../common/decorators/required-roles.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import {
  DomainError,
  InvalidIdentifierError,
  ValidationFailedError,
} from '../../common/errors';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { TaskDeletionCoordinator } from '../../workflows/task-deletion.coordinator';
import { TasksService } from './tasks.service';

@Controller('tasks')
@RequiredSessionScope('EMPLOYEE')
export class TasksController {
  constructor(
    @Inject(TasksService) private readonly tasksService: TasksService,
    @Inject(TaskDeletionCoordinator)
    private readonly taskDeletionCoordinator: TaskDeletionCoordinator,
  ) {}

  @RequiredRoles('ADMIN', 'HEAD', 'HOD', 'MEMBER')
  @Post()
  @HttpCode(201)
  createTask(
    @CurrentAccount() actor: AuthenticatedActor,
    @Body(new SchemaValidationPipe(createTaskRequestSchema))
    body: CreateTaskRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.tasksService.createTask({ actor, input: body, idempotencyKey });
  }

  @Get()
  listTasks(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query() rawQuery: Record<string, unknown>,
  ) {
    const view = rawQuery.view ?? 'active';
    if (view === 'completed') {
      const parsed = completedTaskQuerySchema.safeParse({
        ...rawQuery,
        view: 'completed',
      });
      if (!parsed.success) {
        throw new ValidationFailedError(
          'Invalid completed task filter parameters.',
          parsed.error.issues.map((issue) => ({
            field: issue.path.join('.') || 'query',
            code: issue.code,
            message: issue.message,
          })),
        );
      }
      return this.tasksService.listCompletedTasks(actor, parsed.data);
    }

    if (view !== 'active') {
      throw new ValidationFailedError(
        'Invalid view mode. Expected "active" or "completed".',
      );
    }

    const activeDisallowedKeys = [
      'historicalAssignerId',
      'completedEmployeeId',
      'taskDateFrom',
      'taskDateTo',
      'completedFrom',
      'completedTo',
      'cursor',
      'limit',
    ];
    for (const key of activeDisallowedKeys) {
      if (rawQuery[key] !== undefined) {
        throw new ValidationFailedError(
          `Filter "${key}" is only permitted when view=completed.`,
        );
      }
    }

    const parsed = activeTaskListQuerySchema.safeParse({
      ...rawQuery,
      view: 'active',
    });
    if (!parsed.success) {
      throw new ValidationFailedError(
        'Invalid active task filter parameters.',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'query',
          code: issue.code,
          message: issue.message,
        })),
      );
    }
    return this.tasksService.listActiveTasks(actor, parsed.data);
  }

  @RequiredRoles('HEAD', 'HOD', 'MEMBER')
  @Get('my')
  listMyTasks(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(myTasksQuerySchema)) query: MyTasksQuery,
  ) {
    return this.tasksService.listMyTasks(actor, query);
  }

  @RequiredRoles('ADMIN', 'HEAD', 'HOD', 'MEMBER')
  @Get('assignment-candidates')
  getAssignmentCandidates(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(assignmentCandidateQuerySchema))
    query: AssignmentCandidateQuery,
  ) {
    return this.tasksService.getAssignmentCandidates(actor, query);
  }

  @Get(':taskId')
  getTaskDetail(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
  ) {
    return this.tasksService.getTaskDetail(actor, this.parseTaskId(taskId));
  }

  @Patch(':taskId')
  updateTask(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Body(new SchemaValidationPipe(updateTaskRequestSchema))
    body: UpdateTaskRequest,
  ) {
    return this.tasksService.updateTask({
      actor,
      taskId: this.parseTaskId(taskId),
      input: body,
    });
  }

  @Post(':taskId/open')
  @HttpCode(200)
  openTask(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Body(new SchemaValidationPipe(openTaskRequestSchema))
    body: OpenTaskRequest,
  ) {
    return this.tasksService.openTask({
      actor,
      taskId: this.parseTaskId(taskId),
      input: body,
    });
  }

  @Get(':taskId/reassignment-candidates')
  getReassignmentCandidates(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Query(new SchemaValidationPipe(assignmentCandidateQuerySchema))
    query: AssignmentCandidateQuery,
  ) {
    return this.tasksService.getReassignmentCandidates(
      actor,
      this.parseTaskId(taskId),
      query,
    );
  }

  @Post(':taskId/reassign')
  @HttpCode(200)
  reassignTask(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Body(new SchemaValidationPipe(reassignTaskRequestSchema))
    body: ReassignTaskRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.tasksService.reassignTask({
      actor,
      taskId: this.parseTaskId(taskId),
      input: body,
      idempotencyKey,
    });
  }

  @Get(':taskId/recovery-candidates')
  getRecoveryCandidates(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Query(new SchemaValidationPipe(assignmentCandidateQuerySchema))
    query: AssignmentCandidateQuery,
  ) {
    return this.tasksService.getRecoveryCandidates(
      actor,
      this.parseTaskId(taskId),
      query,
    );
  }

  @Post(':taskId/recover')
  @HttpCode(200)
  recoverTask(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Body(new SchemaValidationPipe(recoverTaskRequestSchema))
    body: RecoverTaskRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.tasksService.recoverTask({
      actor,
      taskId: this.parseTaskId(taskId),
      input: body,
      idempotencyKey,
    });
  }

  @RequiredRoles('ADMIN', 'HEAD', 'HOD')
  @Delete(':taskId')
  async deleteTask(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('taskId') taskId: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Res({ passthrough: true })
    res: {
      status(code: number): unknown;
      setHeader(k: string, v: string): void;
    },
  ) {
    const expectedVersion = this.parseIfMatchVersion(ifMatch);
    const outcome = await this.taskDeletionCoordinator.deleteTask({
      actor,
      taskId: this.parseTaskId(taskId),
      expectedVersion,
      idempotencyKey,
    });

    res.status(outcome.httpStatus);
    if (outcome.httpStatus === 202) {
      res.setHeader(
        'Location',
        `/api/v1/operations/${outcome.operationStatus.operationId}`,
      );
      return outcome.operationStatus;
    }
    return undefined;
  }

  private parseIfMatchVersion(raw: string | undefined): number {
    if (!raw || raw.trim().length === 0) {
      throw new DomainError({
        code: 'EXPECTED_VERSION_REQUIRED',
        message:
          'If-Match header containing the expected task version is required.',
      });
    }
    const stripped = raw
      .trim()
      .replace(/^W\//i, '')
      .replace(/^"(.*)"$/, '$1');
    if (!/^[1-9][0-9]*$/.test(stripped)) {
      throw new ValidationFailedError(
        'If-Match header must specify a positive integer task version.',
      );
    }
    return Number(stripped);
  }

  private parseTaskId(raw: string): string {
    const parsed = resourceIdSchema.safeParse(raw);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return parsed.data;
  }
}
