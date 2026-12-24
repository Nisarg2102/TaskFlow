import { TaskListBatch } from './task-list-batch';
import { deadlineChange, deadlineCondition, futureDeadline } from './deadline';
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  ActiveTaskListQuery,
  ActiveTaskListResponse,
  AssignmentCandidateQuery,
  CompletedTaskItem,
  CompletedTaskQuery,
  CreateTaskRequest,
  EmployeeRole,
  MyTasksQuery,
  OpenTaskRequest,
  ReassignTaskRequest,
  RecoverTaskRequest,
  SynchronizationDomain,
  TaskDetail,
  TaskResource,
  UpdateTaskRequest,
} from '@tasky/contracts';
import { calculateOffsetPaginationMeta } from '@tasky/utils';
import {
  ForbiddenError,
  InvalidTaskTransitionError,
  ResourceNotFoundError,
  SameAssigneeNotAllowedError,
  TaskCompletedImmutableError,
  TaskRecoveryNotAllowedError,
  TaskRequiresCompletionReviewError,
  VersionConflictError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { IdempotencyService } from '../../infrastructure/idempotency/idempotency.service';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { LockOrderService } from '../../infrastructure/transactions/lock-order.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { CompletedCursorService } from './completed-cursor.service';
import { TasksPolicy } from './tasks.policy';
import { TasksRepository } from './tasks.repository';

@Injectable()
export class TasksService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(LockOrderService) private readonly lockOrder: LockOrderService,
    @Inject(IdempotencyService)
    private readonly idempotency: IdempotencyService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(TasksPolicy) private readonly policy: TasksPolicy,
    @Inject(TasksRepository) private readonly repository: TasksRepository,
    @Inject(CompletedCursorService)
    private readonly cursorService: CompletedCursorService,
  ) {}

  async createTask(params: {
    readonly actor: AuthenticatedActor;
    readonly input: CreateTaskRequest;
    readonly idempotencyKey?: string;
  }): Promise<TaskDetail> {
    return this.transactions.run(async (ctx) => {
      const executeCreate = async (): Promise<TaskDetail> => {
        const accountIds = this.lockOrder.sortIdsAscending(
          Array.from(
            new Set([params.actor.accountId, params.input.assigneeId]),
          ),
        );
        const locked = new Map<
          string,
          {
            id: string;
            fullName: string;
            role: EmployeeRole | null;
            status: string;
          }
        >();
        for (const accountId of accountIds) {
          const rows = await ctx.tx.$queryRaw<
            Array<{
              id: string;
              fullName: string;
              role: EmployeeRole | null;
              status: string;
            }>
          >`
            SELECT id, full_name AS "fullName", role, status
            FROM app.accounts
            WHERE id = ${accountId}::uuid
            FOR UPDATE
          `;
          if (rows[0]) locked.set(accountId, rows[0]);
        }

        const creator = locked.get(params.actor.accountId);
        if (!creator || creator.status !== 'ACTIVE' || !creator.role) {
          throw new ForbiddenError();
        }
        const assignee = locked.get(params.input.assigneeId) ?? null;
        this.policy.assertCanAssignTo(
          { ...params.actor, role: creator.role },
          assignee,
        );

        const readableTaskId =
          await this.repository.allocateReadableTaskId(ctx);
        const taskDateObj = new Date(`${params.input.taskDate}T00:00:00.000Z`);

        const task = await ctx.tx.task.create({
          data: {
            readableTaskId,
            title: params.input.title.trim(),
            entityName: params.input.entityName,
            taskDate: taskDateObj,
            deadlineAt: futureDeadline(params.input.deadlineAt),
            description: params.input.description.trim(),
            originalCreatorId: creator.id,
            currentAssignerId: creator.id,
            currentAssigneeId: assignee.id,
            priority: params.input.priority,
            status: 'ASSIGNED',
            createdAt: ctx.startedAt,
            assignedAt: ctx.startedAt,
            assignerResponsibilitySince: ctx.startedAt,
            lastModifiedAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            queryCounter: 0,
            version: 1,
            creatorNameSnapshot: creator.fullName,
            creatorRoleSnapshot: creator.role,
          },
        });

        await ctx.tx.assignmentRelationship.create({
          data: {
            taskId: task.id,
            assignerId: creator.id,
            employeeId: assignee.id,
            createdAt: ctx.startedAt,
            creationSource: 'INITIAL_ASSIGNMENT',
            assignerNameSnapshot: creator.fullName,
            assignerRoleSnapshot: creator.role,
            employeeNameSnapshot: assignee.fullName,
            employeeRoleSnapshot: assignee.role,
          },
        });

        const businessEventId = randomUUID();
        await this.notifications.emitInTransaction(ctx, {
          recipientAccountId: assignee.id,
          recipientIdentityId: assignee.id,
          businessEventId,
          eventType: 'TASK_ASSIGNED',
          category: 'TASK_MANAGEMENT',
          title: `New Task Assigned: ${task.readableTaskId}`,
          summary: `${task.entityName} — ${task.title}`,
          destinationType: 'TASK',
          destinationTaskId: task.id,
        });

        await this.syncTaskObserversInTransaction(ctx, [
          creator.id,
          assignee.id,
        ]);

        const createdDetail: TaskDetail = {
          id: task.id,
          taskId: task.readableTaskId,
          title: task.title,
          entityName: task.entityName,
          taskDate: params.input.taskDate,
          deadlineAt: task.deadlineAt?.toISOString() ?? null,
          deadlineCondition: deadlineCondition(task),
          deadlineRevision: task.deadlineRevision,
          deadlineAction: task.deadlineAction,
          deadlineModifiedAt: task.deadlineModifiedAt?.toISOString() ?? null,
          deadlineModifiedBy: task.deadlineAt ? creator.fullName : null,
          description: task.description,
          priority: task.priority,
          status: task.status,
          currentAssigner: {
            id: creator.id,
            fullName: creator.fullName,
            role: creator.role,
          },
          currentAssignee: {
            id: assignee.id,
            fullName: assignee.fullName,
            role: assignee.role,
          },
          isUnassigned: false,
          createdAt: task.createdAt.toISOString(),
          assignedAt: task.assignedAt.toISOString(),
          assignerResponsibilitySince:
            task.assignerResponsibilitySince.toISOString(),
          lastModifiedAt: task.lastModifiedAt.toISOString(),
          completedAt: null,
          version: String(task.version),
          availableActions: this.policy.computeAvailableActions(
            params.actor,
            task,
          ),
          reassignmentHistory: [],
          assignmentRelationships: [],
          historicalCompletion: null,
        };
        return createdDetail;
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: 'tasks.create',
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => {
            if (!params.actor.role) {
              throw new ForbiddenError();
            }
          },
          execute: async () => {
            const detail = await executeCreate();
            return {
              responseStatus: 201,
              resultReference: detail.id,
              resultType: 'TASK',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeCreate();
    });
  }

  private readonly listBatch = new TaskListBatch<ActiveTaskListResponse>();

  async listActiveTasks(
    actor: AuthenticatedActor,
    query: ActiveTaskListQuery,
  ): Promise<ActiveTaskListResponse> {
    return this.listBatch.run(actor, 'active', query, async () => {
      const { totalItems, rows, summary } =
        await this.repository.findActiveTasks(actor, query);
      return {
        summary,
        items: rows.map((row) => this.mapTaskResource(actor, row)),
        pagination: calculateOffsetPaginationMeta(
          query.page,
          query.pageSize,
          totalItems,
        ),
      };
    });
  }

  async listMyTasks(
    actor: AuthenticatedActor,
    query: MyTasksQuery,
  ): Promise<ActiveTaskListResponse> {
    return this.listBatch.run(actor, 'my', query, async () => {
      const { totalItems, rows } = await this.repository.findMyTasks(
        actor,
        query,
      );
      return {
        items: rows.map((row) => this.mapTaskResource(actor, row)),
        pagination: calculateOffsetPaginationMeta(
          query.page,
          query.pageSize,
          totalItems,
        ),
      };
    });
  }

  async listCompletedTasks(
    actor: AuthenticatedActor,
    query: CompletedTaskQuery,
  ): Promise<{
    readonly data: CompletedTaskItem[];
    readonly meta: {
      readonly pagination: {
        readonly limit: number;
        readonly nextCursor: string | null;
        readonly hasMore: boolean;
      };
    };
  }> {
    const filterDigest = this.cursorService.computeFilterDigest({
      search: query.search,
      entityName: query.entityName,
      historicalAssignerId: query.historicalAssignerId,
      completedEmployeeId: query.completedEmployeeId,
      deadline: query.deadline,
      taskDateFrom: query.taskDateFrom,
      taskDateTo: query.taskDateTo,
      completedFrom: query.completedFrom,
      completedTo: query.completedTo,
      priority: query.priority,
      limit: query.limit,
    });

    const cursorBound = query.cursor
      ? this.cursorService.decodeAndVerify(
          query.cursor,
          actor.accountId,
          filterDigest,
        )
      : null;

    const rows = await this.repository.findCompletedTasks(
      actor,
      query,
      cursorBound,
    );
    const hasMore = rows.length > query.limit;
    const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];

    const nextCursor =
      hasMore && lastRow
        ? this.cursorService.encodeCursor({
            viewerId: actor.accountId,
            filterDigest,
            reviewedAt: lastRow.completedAt,
            taskId: lastRow.id,
          })
        : null;

    const data: CompletedTaskItem[] = pageRows.map((row) => ({
      id: row.id,
      taskId: row.readableTaskId,
      title: row.title,
      entityName: row.entityName,
      taskDate: row.taskDate.toISOString().slice(0, 10),
      priority: row.priority,
      deadlineAt: row.deadlineAt?.toISOString() ?? null,
      deadlineTimeliness: row.deadlineTimeliness,
      status: 'COMPLETED',
      completedAt: row.completedAt.toISOString(),
      originalCreator: {
        id: row.originalCreatorId,
        fullName: row.creatorNameSnapshot,
        role: row.creatorRoleSnapshot,
        isDeleted: row.creatorDeleted,
      },
      historicalAssigner: {
        id: row.historicalAssignerId,
        fullName: row.assignerNameSnapshot,
        role: row.assignerRoleSnapshot,
        isDeleted: row.assignerDeleted,
      },
      completedEmployee: {
        id: row.completedEmployeeId,
        fullName: row.completedEmployeeName,
        role: row.completedEmployeeRole,
        isDeleted: row.employeeDeleted,
      },
      reviewer: {
        id: row.reviewerId,
        fullName: row.reviewerNameSnapshot,
        role: row.reviewerRoleSnapshot,
        isDeleted: row.reviewerDeleted,
      },
      version: String(row.version),
    }));

    return {
      data,
      meta: {
        pagination: {
          limit: query.limit,
          nextCursor,
          hasMore,
        },
      },
    };
  }

  async getTaskDetail(
    actor: AuthenticatedActor,
    taskId: string,
  ): Promise<TaskDetail> {
    return this.readTaskDetail(actor, taskId);
  }

  private async readTaskDetail(
    actor: AuthenticatedActor,
    taskId: string,
    tx?: Parameters<TasksRepository['findTaskWithHistoryById']>[1],
  ): Promise<TaskDetail> {
    const task = await this.repository.findTaskWithHistoryById(taskId, tx);
    if (!task) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }

    if (task.status === 'COMPLETED') {
      const accepted = task.completionSubmissions[0];
      if (
        !accepted ||
        !accepted.completedEmployeeRole ||
        !this.policy.canViewCompletedTask(actor, {
          id: task.id,
          submittedById: accepted.submittedById,
          reviewedById: accepted.reviewedById!,
          completedEmployeeRole: accepted.completedEmployeeRole,
        })
      ) {
        throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
      }
      return this.mapTaskDetail(actor, task);
    }

    const visible = this.policy.canViewActiveTask(actor, {
      id: task.id,
      status: task.status,
      currentAssignerId: task.currentAssignerId,
      currentAssigneeId: task.currentAssigneeId,
      currentAssigneeRole:
        task.currentAssignee?.account?.role ??
        task.currentAssignee?.historicalRole ??
        null,
      version: task.version,
    });
    if (!visible) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }
    return this.mapTaskDetail(actor, task);
  }

  async getAssignmentCandidates(
    actor: AuthenticatedActor,
    query: AssignmentCandidateQuery,
  ) {
    if (!actor.role) {
      throw new ForbiddenError();
    }
    const { totalItems, items } = await this.repository.listCandidates(
      actor,
      query,
    );
    return {
      items: items.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        role: row.role!,
      })),
      pagination: calculateOffsetPaginationMeta(
        query.page,
        query.pageSize,
        totalItems,
      ),
    };
  }

  async getReassignmentCandidates(
    actor: AuthenticatedActor,
    taskId: string,
    query: AssignmentCandidateQuery,
  ) {
    const task = await this.repository.findTaskWithHistoryById(taskId);
    if (!task) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }
    this.assertVisibleAssignerForCompletedOrActive(actor, task);
    if (task.status === 'UNDER_REVIEW') {
      throw new TaskRequiresCompletionReviewError();
    }
    if (!task.currentAssigneeId) {
      throw new TaskRecoveryNotAllowedError(
        'Unassigned tasks must use recovery rather than reassignment.',
      );
    }

    const { totalItems, items } = await this.repository.listCandidates(
      actor,
      query,
      task.currentAssigneeId,
    );
    return {
      items: items.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        role: row.role!,
      })),
      pagination: calculateOffsetPaginationMeta(
        query.page,
        query.pageSize,
        totalItems,
      ),
    };
  }

  async getRecoveryCandidates(
    actor: AuthenticatedActor,
    taskId: string,
    query: AssignmentCandidateQuery,
  ) {
    const task = await this.repository.findTaskWithHistoryById(taskId);
    if (!task) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }
    this.assertVisibleAssignerForCompletedOrActive(actor, task);
    if (task.status === 'UNDER_REVIEW') {
      throw new TaskRequiresCompletionReviewError();
    }
    if (task.currentAssigneeId !== null) {
      throw new TaskRecoveryNotAllowedError(
        'Only unassigned tasks can be recovered.',
      );
    }

    const { totalItems, items } = await this.repository.listCandidates(
      actor,
      query,
    );
    return {
      items: items.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        role: row.role!,
      })),
      pagination: calculateOffsetPaginationMeta(
        query.page,
        query.pageSize,
        totalItems,
      ),
    };
  }

  async updateTask(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly input: UpdateTaskRequest;
  }): Promise<TaskDetail> {
    await this.transactions.run(async (ctx) => {
      const task = await this.lockTaskWithVisibilityCheck(
        ctx,
        params.actor,
        params.taskId,
      );
      if (task.status === 'COMPLETED') {
        throw new TaskCompletedImmutableError();
      }
      if (task.currentAssignerId !== params.actor.accountId) {
        throw new ForbiddenError();
      }
      if (task.status === 'UNDER_REVIEW') {
        throw new TaskRequiresCompletionReviewError();
      }
      if (task.version !== params.input.expectedVersion) {
        throw new VersionConflictError();
      }

      const nextTitle = params.input.title?.trim() ?? task.title;
      const nextEntity = params.input.entityName ?? task.entityName;
      const nextTaskDate = params.input.taskDate
        ? new Date(`${params.input.taskDate}T00:00:00.000Z`)
        : task.taskDate;
      const nextDescription =
        params.input.description?.trim() ?? task.description;
      const nextPriority = params.input.priority ?? task.priority;

      const change = deadlineChange(
        task,
        params.actor.accountId,
        params.input.deadlineAt,
        'edit',
      );
      const changed =
        'deadlineAt' in change ||
        nextTitle !== task.title ||
        nextEntity !== task.entityName ||
        nextTaskDate.getTime() !== task.taskDate.getTime() ||
        nextDescription !== task.description ||
        nextPriority !== task.priority;

      if (!changed) {
        return;
      }

      await ctx.tx.task.update({
        where: { id: task.id },
        data: {
          title: nextTitle,
          entityName: nextEntity,
          ...change,
          taskDate: nextTaskDate,
          description: nextDescription,
          priority: nextPriority,
          lastModifiedAt: ctx.startedAt,
          updatedAt: ctx.startedAt,
          version: { increment: 1 },
        },
      });

      const participants = [task.currentAssignerId];
      if (task.currentAssigneeId) {
        participants.push(task.currentAssigneeId);
        await this.notifications.emitInTransaction(ctx, {
          recipientAccountId: task.currentAssigneeId,
          recipientIdentityId: task.currentAssigneeId,
          businessEventId: randomUUID(),
          eventType: 'TASK_MODIFIED',
          category: 'TASK_MANAGEMENT',
          title: `Task Updated: ${task.readableTaskId}`,
          summary: `${nextEntity} — ${nextTitle}`,
          destinationType: 'TASK',
          destinationTaskId: task.id,
        });
      }

      await this.syncTaskObserversInTransaction(ctx, participants);
    });

    return this.getTaskDetail(params.actor, params.taskId);
  }

  async openTask(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly input: OpenTaskRequest;
  }): Promise<TaskDetail> {
    return this.transactions.run(async (ctx) => {
      const task = await this.lockTaskWithVisibilityCheck(
        ctx,
        params.actor,
        params.taskId,
      );
      if (task.status === 'COMPLETED') {
        throw new TaskCompletedImmutableError();
      }
      if (task.currentAssigneeId !== params.actor.accountId) {
        throw new ForbiddenError(
          'Only the currently assigned employee can open this task.',
        );
      }
      if (task.version !== params.input.expectedVersion) {
        throw new VersionConflictError();
      }

      // API-DES-001 §83 & CONFLICT-NOT-001: ASSIGNED/REOPENED -> IN_PROGRESS without notifications.
      if (task.status === 'IN_PROGRESS' || task.status === 'UNDER_REVIEW') {
        return this.readTaskDetail(params.actor, params.taskId, ctx.tx);
      }
      if (task.status !== 'ASSIGNED' && task.status !== 'REOPENED') {
        throw new InvalidTaskTransitionError();
      }

      await ctx.tx.task.update({
        where: { id: task.id },
        data: {
          status: 'IN_PROGRESS',
          lastModifiedAt: ctx.startedAt,
          updatedAt: ctx.startedAt,
          version: { increment: 1 },
        },
      });

      // Read on the connection already holding the task lock, before taking
      // shared observer revision locks. The caller sees the result only on commit.
      const detail = await this.readTaskDetail(
        params.actor,
        params.taskId,
        ctx.tx,
      );
      await this.syncTaskObserversInTransaction(ctx, [
        task.currentAssignerId,
        task.currentAssigneeId,
      ]);
      return detail;
    });
  }

  async reassignTask(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly input: ReassignTaskRequest;
    readonly idempotencyKey?: string;
  }): Promise<TaskDetail> {
    return this.transactions.run(async (ctx) => {
      const executeReassign = async (): Promise<TaskDetail> => {
        const preTask = await this.lockTaskWithVisibilityCheck(
          ctx,
          params.actor,
          params.taskId,
        );
        if (preTask.status === 'COMPLETED') {
          throw new TaskCompletedImmutableError();
        }
        if (preTask.currentAssignerId !== params.actor.accountId) {
          throw new ForbiddenError();
        }
        if (preTask.status === 'UNDER_REVIEW') {
          throw new TaskRequiresCompletionReviewError();
        }
        if (!preTask.currentAssigneeId) {
          throw new TaskRecoveryNotAllowedError(
            'Unassigned tasks must use task recovery instead of reassignment.',
          );
        }
        if (params.input.replacementEmployeeId === preTask.currentAssigneeId) {
          throw new SameAssigneeNotAllowedError();
        }
        if (preTask.version !== params.input.expectedVersion) {
          throw new VersionConflictError();
        }

        const participantIds = this.lockOrder.sortIdsAscending(
          Array.from(
            new Set([
              params.actor.accountId,
              preTask.currentAssigneeId,
              params.input.replacementEmployeeId,
            ]),
          ),
        );
        const accountsMap = new Map<
          string,
          {
            id: string;
            fullName: string;
            role: EmployeeRole | null;
            status: string;
          }
        >();
        for (const id of participantIds) {
          const rows = await ctx.tx.$queryRaw<
            Array<{
              id: string;
              fullName: string;
              role: EmployeeRole | null;
              status: string;
            }>
          >`
            SELECT id, full_name AS "fullName", role, status
            FROM app.accounts
            WHERE id = ${id}::uuid
            FOR UPDATE
          `;
          if (rows[0]) accountsMap.set(id, rows[0]);
        }

        const assigner = accountsMap.get(params.actor.accountId);
        if (!assigner || assigner.status !== 'ACTIVE' || !assigner.role) {
          throw new ForbiddenError();
        }
        const replacement =
          accountsMap.get(params.input.replacementEmployeeId) ?? null;
        this.policy.assertCanAssignTo(
          { ...params.actor, role: assigner.role },
          replacement,
        );

        const openRel = await ctx.tx.assignmentRelationship.findFirst({
          where: { taskId: preTask.id, closedAt: null },
        });
        if (!openRel) {
          throw new InvalidTaskTransitionError(
            'No open assignment relationship found.',
          );
        }

        await ctx.tx.assignmentRelationship.update({
          where: { id: openRel.id },
          data: {
            closedAt: ctx.startedAt,
            closureSource: 'ORDINARY_REASSIGNMENT',
          },
        });

        await ctx.tx.assignmentRelationship.create({
          data: {
            taskId: preTask.id,
            assignerId: assigner.id,
            employeeId: replacement.id,
            createdAt: ctx.startedAt,
            creationSource: 'ORDINARY_REASSIGNMENT',
            assignerNameSnapshot: assigner.fullName,
            assignerRoleSnapshot: assigner.role!,
            employeeNameSnapshot: replacement.fullName,
            employeeRoleSnapshot: replacement.role,
          },
        });

        await ctx.tx.taskReassignmentHistory.create({
          data: {
            taskId: preTask.id,
            previousEmployeeId: preTask.currentAssigneeId,
            replacementEmployeeId: replacement.id,
            performedById: assigner.id,
            previousStatus: preTask.status,
            source: 'ORDINARY_REASSIGNMENT',
            createdAt: ctx.startedAt,
          },
        });

        await ctx.tx.task.update({
          where: { id: preTask.id },
          data: {
            ...deadlineChange(
              preTask,
              params.actor.accountId,
              params.input.deadlineAt,
              'reassign',
            ),
            currentAssigneeId: replacement.id,
            status: 'ASSIGNED',
            assignedAt: ctx.startedAt,
            lastModifiedAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        const businessEventId = randomUUID();
        if (accountsMap.has(preTask.currentAssigneeId)) {
          await this.notifications.emitInTransaction(ctx, {
            recipientAccountId: preTask.currentAssigneeId,
            recipientIdentityId: preTask.currentAssigneeId,
            businessEventId,
            eventType: 'TASK_REASSIGNED_FROM',
            category: 'TASK_MANAGEMENT',
            title: `Task Reassigned: ${preTask.readableTaskId}`,
            summary: `${preTask.entityName} — ${preTask.title} was reassigned.`,
            destinationType: 'TASK',
            destinationTaskId: preTask.id,
          });
        }

        await this.notifications.emitInTransaction(ctx, {
          recipientAccountId: replacement.id,
          recipientIdentityId: replacement.id,
          businessEventId,
          eventType: 'TASK_REASSIGNED_TO',
          category: 'TASK_MANAGEMENT',
          title: `Task Assigned to You: ${preTask.readableTaskId}`,
          summary: `${preTask.entityName} — ${preTask.title}`,
          destinationType: 'TASK',
          destinationTaskId: preTask.id,
        });

        await this.syncTaskObserversInTransaction(
          ctx,
          [assigner.id, preTask.currentAssigneeId, replacement.id],
          true,
        );

        const refreshed = await this.repository.findTaskWithHistoryById(
          preTask.id,
          ctx.tx,
        );
        return this.mapTaskDetail(params.actor, refreshed!);
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `tasks.reassign.${params.taskId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const detail = await executeReassign();
            return {
              responseStatus: 200,
              resultReference: detail.id,
              resultType: 'TASK',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeReassign();
    });
  }

  async recoverTask(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly input: RecoverTaskRequest;
    readonly idempotencyKey?: string;
  }): Promise<TaskDetail> {
    return this.transactions.run(async (ctx) => {
      const executeRecover = async (): Promise<TaskDetail> => {
        const preTask = await this.lockTaskWithVisibilityCheck(
          ctx,
          params.actor,
          params.taskId,
        );
        if (preTask.status === 'COMPLETED') {
          throw new TaskCompletedImmutableError();
        }
        if (preTask.currentAssignerId !== params.actor.accountId) {
          throw new ForbiddenError();
        }
        if (preTask.status === 'UNDER_REVIEW') {
          throw new TaskRequiresCompletionReviewError();
        }
        if (preTask.currentAssigneeId !== null) {
          throw new TaskRecoveryNotAllowedError(
            'Only unassigned tasks can be recovered.',
          );
        }
        if (preTask.version !== params.input.expectedVersion) {
          throw new VersionConflictError();
        }

        const ids = this.lockOrder.sortIdsAscending(
          Array.from(
            new Set([params.actor.accountId, params.input.assigneeId]),
          ),
        );
        const accountsMap = new Map<
          string,
          {
            id: string;
            fullName: string;
            role: EmployeeRole | null;
            status: string;
          }
        >();
        for (const id of ids) {
          const rows = await ctx.tx.$queryRaw<
            Array<{
              id: string;
              fullName: string;
              role: EmployeeRole | null;
              status: string;
            }>
          >`
            SELECT id, full_name AS "fullName", role, status
            FROM app.accounts
            WHERE id = ${id}::uuid
            FOR UPDATE
          `;
          if (rows[0]) accountsMap.set(id, rows[0]);
        }

        const assigner = accountsMap.get(params.actor.accountId);
        if (!assigner || assigner.status !== 'ACTIVE' || !assigner.role) {
          throw new ForbiddenError();
        }
        const assignee = accountsMap.get(params.input.assigneeId) ?? null;
        this.policy.assertCanAssignTo(
          { ...params.actor, role: assigner.role },
          assignee,
        );

        await ctx.tx.assignmentRelationship.create({
          data: {
            taskId: preTask.id,
            assignerId: assigner.id,
            employeeId: assignee.id,
            createdAt: ctx.startedAt,
            creationSource: 'UNASSIGNED_RECOVERY',
            assignerNameSnapshot: assigner.fullName,
            assignerRoleSnapshot: assigner.role!,
            employeeNameSnapshot: assignee.fullName,
            employeeRoleSnapshot: assignee.role,
          },
        });

        await ctx.tx.task.update({
          where: { id: preTask.id },
          data: {
            currentAssigneeId: assignee.id,
            status: 'ASSIGNED',
            assignedAt: ctx.startedAt,
            lastModifiedAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        await this.notifications.emitInTransaction(ctx, {
          recipientAccountId: assignee.id,
          recipientIdentityId: assignee.id,
          businessEventId: randomUUID(),
          eventType: 'TASK_RECOVERED',
          category: 'TASK_MANAGEMENT',
          title: `Recovered Task Assigned: ${preTask.readableTaskId}`,
          summary: `${preTask.entityName} — ${preTask.title}`,
          destinationType: 'TASK',
          destinationTaskId: preTask.id,
        });

        await this.syncTaskObserversInTransaction(ctx, [
          assigner.id,
          assignee.id,
        ]);

        const refreshed = await this.repository.findTaskWithHistoryById(
          preTask.id,
          ctx.tx,
        );
        return this.mapTaskDetail(params.actor, refreshed!);
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `tasks.recover.${params.taskId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const detail = await executeRecover();
            return {
              responseStatus: 200,
              resultReference: detail.id,
              resultType: 'TASK',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeRecover();
    });
  }

  private assertVisibleAssignerForCompletedOrActive(
    actor: AuthenticatedActor,
    task: NonNullable<
      Awaited<ReturnType<TasksRepository['findTaskWithHistoryById']>>
    >,
  ): void {
    if (task.status === 'COMPLETED') {
      const accepted = task.completionSubmissions[0];
      if (
        !accepted ||
        !accepted.completedEmployeeRole ||
        !this.policy.canViewCompletedTask(actor, {
          id: task.id,
          submittedById: accepted.submittedById,
          reviewedById: accepted.reviewedById!,
          completedEmployeeRole: accepted.completedEmployeeRole,
        })
      ) {
        throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
      }
      throw new TaskCompletedImmutableError();
    }

    const visible = this.policy.canViewActiveTask(actor, {
      id: task.id,
      status: task.status,
      currentAssignerId: task.currentAssignerId,
      currentAssigneeId: task.currentAssigneeId,
      currentAssigneeRole:
        task.currentAssignee?.account?.role ??
        task.currentAssignee?.historicalRole ??
        null,
      version: task.version,
    });
    if (!visible) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }
    if (task.currentAssignerId !== actor.accountId) {
      throw new ForbiddenError();
    }
  }

  private async lockTaskWithVisibilityCheck(
    ctx: Parameters<TasksRepository['allocateReadableTaskId']>[0],
    actor: AuthenticatedActor,
    taskId: string,
  ) {
    const rows = await ctx.tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM app.tasks WHERE id = ${taskId}::uuid FOR UPDATE
    `;
    if (rows.length === 0) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }

    const task = await ctx.tx.task.findUniqueOrThrow({
      where: { id: taskId },
      include: {
        currentAssignee: {
          select: {
            historicalRole: true,
            account: { select: { role: true } },
          },
        },
        completionSubmissions: {
          where: { status: 'ACCEPTED' },
          take: 1,
        },
      },
    });

    if (task.status === 'COMPLETED') {
      const accepted = task.completionSubmissions[0];
      if (
        !accepted ||
        !accepted.completedEmployeeRole ||
        !this.policy.canViewCompletedTask(actor, {
          id: task.id,
          submittedById: accepted.submittedById,
          reviewedById: accepted.reviewedById!,
          completedEmployeeRole: accepted.completedEmployeeRole,
        })
      ) {
        throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
      }
      return task;
    }

    if (
      !this.policy.canViewActiveTask(actor, {
        id: task.id,
        status: task.status,
        currentAssignerId: task.currentAssignerId,
        currentAssigneeId: task.currentAssigneeId,
        currentAssigneeRole:
          task.currentAssignee?.account?.role ??
          task.currentAssignee?.historicalRole ??
          null,
        version: task.version,
      })
    ) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }

    return task;
  }

  private async syncTaskObserversInTransaction(
    ctx: Parameters<TasksRepository['allocateReadableTaskId']>[0],
    participantAccountIds: readonly string[],
    includePrivateQueries = false,
  ): Promise<void> {
    const observers = await ctx.tx.account.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          { id: { in: [...participantAccountIds] } },
          { role: { in: ['ADMIN', 'HEAD', 'HOD'] } },
        ],
      },
      select: { id: true },
    });

    const domains: SynchronizationDomain[] = [
      'TASKS',
      'WORKLOAD',
      'NOTIFICATIONS',
    ];
    if (includePrivateQueries) {
      domains.push('PRIVATE_QUERIES');
    }

    await this.syncRevisions.incrementInTransaction(
      ctx,
      observers.flatMap((obs) =>
        domains.map((domain) => ({ accountId: obs.id, domain })),
      ),
    );
  }

  private mapTaskResource(
    actor: AuthenticatedActor,
    row: Awaited<
      ReturnType<TasksRepository['findActiveTasks']>
    >['rows'][number],
  ): TaskResource {
    const assignerName =
      row.currentAssigner.account?.fullName ??
      row.currentAssigner.historicalName ??
      'Employee';
    const assignerRole =
      row.currentAssigner.account?.role ??
      row.currentAssigner.historicalRole ??
      undefined;

    const assigneeName =
      row.currentAssignee?.account?.fullName ??
      row.currentAssignee?.historicalName ??
      'Deleted Employee';
    const assigneeRole =
      row.currentAssignee?.account?.role ??
      row.currentAssignee?.historicalRole ??
      undefined;

    return {
      id: row.id,
      taskId: row.readableTaskId,
      title: row.title,
      entityName: row.entityName,
      taskDate: row.taskDate.toISOString().slice(0, 10),
      deadlineAt: row.deadlineAt?.toISOString() ?? null,
      deadlineRevision: row.deadlineRevision,
      deadlineModifiedAt: row.deadlineModifiedAt?.toISOString() ?? null,
      deadlineAction: row.deadlineAction,
      deadlineCondition: deadlineCondition(row),
      description: row.description,
      priority: row.priority,
      status: row.status,
      currentAssigner: {
        id: row.currentAssignerId,
        fullName: assignerName,
        role: assignerRole,
        isDeleted: row.currentAssigner.deletedAt !== null,
      },
      currentAssignee: row.currentAssigneeId
        ? {
            id: row.currentAssigneeId,
            fullName: assigneeName,
            role: assigneeRole,
            isDeleted: row.currentAssignee?.deletedAt !== null,
          }
        : null,
      isUnassigned: row.currentAssigneeId === null,
      createdAt: row.createdAt.toISOString(),
      assignedAt: row.assignedAt.toISOString(),
      assignerResponsibilitySince:
        row.assignerResponsibilitySince.toISOString(),
      lastModifiedAt: row.lastModifiedAt.toISOString(),
      completedAt: null,
      version: String(row.version),
      availableActions: this.policy.computeAvailableActions(actor, row),
    };
  }

  private mapTaskDetail(
    actor: AuthenticatedActor,
    row: NonNullable<
      Awaited<ReturnType<TasksRepository['findTaskWithHistoryById']>>
    >,
  ): TaskDetail {
    const base = this.mapTaskResource(actor, row);
    const accepted = row.completionSubmissions[0];

    return {
      ...base,
      deadlineModifiedBy:
        row.deadlineEditor?.account?.fullName ??
        row.deadlineEditor?.historicalName ??
        null,
      completedAt: accepted?.reviewedAt
        ? accepted.reviewedAt.toISOString()
        : null,
      reassignmentHistory: row.reassignmentHistory.map((h) => ({
        id: h.id,
        previousEmployeeId: h.previousEmployeeId,
        previousEmployeeName:
          h.previousNameSnapshot ??
          h.previousEmployee.account?.fullName ??
          h.previousEmployee.historicalName ??
          'Deleted Employee',
        replacementEmployeeId: h.replacementEmployeeId,
        replacementEmployeeName:
          h.replacementNameSnapshot ??
          h.replacementEmployee.account?.fullName ??
          h.replacementEmployee.historicalName ??
          'Deleted Employee',
        performedById: h.performedById,
        previousRole: h.previousRoleSnapshot,
        replacementRole: h.replacementRoleSnapshot,
        actorName: h.actorNameSnapshot,
        actorRole: h.actorRoleSnapshot,
        previousRelationshipId: h.previousRelationshipId,
        newRelationshipId: h.newRelationshipId,
        previousStatus: h.previousStatus,
        source: h.source,
        createdAt: h.createdAt.toISOString(),
      })),
      assignmentRelationships: row.assignmentRelationships.map((rel) => ({
        id: rel.id,
        assignerId: rel.assignerId,
        assignerName: rel.assignerNameSnapshot,
        assignerRole: rel.assignerRoleSnapshot,
        employeeId: rel.employeeId,
        employeeName: rel.employeeNameSnapshot,
        employeeRole: rel.employeeRoleSnapshot,
        creationSource: rel.creationSource,
        createdAt: rel.createdAt.toISOString(),
        closedAt: rel.closedAt ? rel.closedAt.toISOString() : null,
      })),
      historicalCompletion: accepted
        ? {
            originalCreator: {
              id: row.originalCreatorId,
              fullName: row.creatorNameSnapshot,
              role: row.creatorRoleSnapshot,
              isDeleted: row.originalCreator.deletedAt !== null,
            },
            historicalAssigner: {
              id: accepted.assignmentRelationship.assignerId,
              fullName: accepted.assignerNameSnapshot!,
              role: accepted.assignerRoleSnapshot!,
              isDeleted:
                accepted.assignmentRelationship.assigner.deletedAt !== null,
            },
            completedEmployee: {
              id: accepted.submittedById,
              fullName: accepted.completedEmployeeName!,
              role: accepted.completedEmployeeRole!,
              isDeleted: accepted.submittedBy.deletedAt !== null,
            },
            reviewer: {
              id: accepted.reviewedById!,
              fullName: accepted.reviewerNameSnapshot!,
              role: accepted.reviewerRoleSnapshot!,
              isDeleted: accepted.reviewedBy?.deletedAt !== null,
            },
            completionRemarks: accepted.remarks,
            employeeSnapshotSource: accepted.employeeSnapshotSource!,
            completedAt: accepted.reviewedAt!.toISOString(),
          }
        : null,
    };
  }
}
