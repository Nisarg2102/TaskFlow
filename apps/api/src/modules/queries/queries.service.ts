import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  CreatePrivateQueryRequest,
  CreateQueryReplyRequest,
  EmployeeRole,
  ListPrivateQueriesQuery,
  ListQueryRepliesQuery,
  PrivateQueryItem,
  PrivateQueryListResponse,
  QueryReplyItem,
  QueryReplyListResponse,
  PrivateQueryStatus,
  SynchronizationDomain,
  TaskStatus,
} from '@tasky/contracts';
import {
  ForbiddenError,
  InvalidCursorError,
  QueryAlreadyOpenError,
  QueryAlreadyResolvedError,
  QueryCreationNotAllowedError,
  QueryReadOnlyError,
  ResourceNotFoundError,
  TaskCompletedImmutableError,
  VersionConflictError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { IdempotencyService } from '../../infrastructure/idempotency/idempotency.service';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { TasksPolicy } from '../tasks/tasks.policy';
import { QueriesPolicy } from './queries.policy';

@Injectable()
export class QueriesService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(IdempotencyService)
    private readonly idempotency: IdempotencyService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(TasksPolicy) private readonly tasksPolicy: TasksPolicy,
    @Inject(QueriesPolicy) private readonly queriesPolicy: QueriesPolicy,
  ) {}

  async createQuery(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly input: CreatePrivateQueryRequest;
    readonly idempotencyKey?: string;
  }): Promise<PrivateQueryItem> {
    return this.transactions.run(async (ctx) => {
      const executeCreate = async (): Promise<PrivateQueryItem> => {
        const taskRows = await ctx.tx.$queryRaw<
          Array<{
            id: string;
            readableTaskId: string;
            status: TaskStatus;
            currentAssignerId: string;
            currentAssigneeId: string | null;
            queryCounter: number;
            version: number;
          }>
        >`
          SELECT
            id,
            task_id AS "readableTaskId",
            status,
            current_assigner_id AS "currentAssignerId",
            current_assignee_id AS "currentAssigneeId",
            query_counter AS "queryCounter",
            version
          FROM app.tasks
          WHERE id = ${params.taskId}::uuid
          FOR UPDATE
        `;
        const task = taskRows[0];
        if (!task) {
          throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
        }

        await this.assertTaskVisibleForQuery(
          ctx.tx,
          params.actor,
          task.id,
          task.status,
          task.currentAssignerId,
          task.currentAssigneeId,
        );

        if (task.status === 'COMPLETED') {
          throw new TaskCompletedImmutableError();
        }
        if (task.currentAssigneeId !== params.actor.accountId) {
          throw new ForbiddenError(
            'Only the currently assigned employee can create a private query.',
          );
        }
        if (!this.queriesPolicy.isWritable(task.status, null)) {
          throw new QueryCreationNotAllowedError();
        }
        if (task.version !== params.input.expectedTaskVersion) {
          throw new VersionConflictError();
        }

        const openRel = await ctx.tx.assignmentRelationship.findFirst({
          where: {
            taskId: task.id,
            employeeId: params.actor.accountId,
            closedAt: null,
          },
          select: { id: true, assignerId: true, employeeId: true },
        });
        if (!openRel) {
          throw new QueryCreationNotAllowedError();
        }

        const creatorAccount = await ctx.tx.account.findUniqueOrThrow({
          where: { id: params.actor.accountId },
          select: { fullName: true, role: true },
        });

        const nextQueryNumber = task.queryCounter + 1;
        await ctx.tx.task.update({
          where: { id: task.id },
          data: {
            queryCounter: nextQueryNumber,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        const query = await ctx.tx.taskQuery.create({
          data: {
            taskId: task.id,
            assignmentRelationshipId: openRel.id,
            queryNumber: nextQueryNumber,
            createdById: params.actor.accountId,
            message: params.input.message.trim(),
            status: 'OPEN',
            lastMessageAuthorId: params.actor.accountId,
            lastMessageAt: ctx.startedAt,
            createdAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: 1,
            authorNameSnapshot: creatorAccount.fullName,
            authorRoleSnapshot: creatorAccount.role!,
          },
        });

        // Confidentiality rule (AGENTS.md §16): Private-query notification must omit query text.
        await this.notifications.emitInTransaction(ctx, {
          recipientAccountId: openRel.assignerId,
          recipientIdentityId: openRel.assignerId,
          businessEventId: randomUUID(),
          eventType: 'PRIVATE_QUERY_CREATED',
          category: 'PRIVATE_QUERIES',
          title: `New Private Query #${query.queryNumber} on ${task.readableTaskId}`,
          summary: 'A new private query requires your attention.',
          destinationType: 'QUERY',
          destinationQueryId: query.id,
        });

        await this.syncQueryParticipants(ctx, [
          openRel.assignerId,
          openRel.employeeId,
        ]);

        return this.mapQueryItem(params.actor, query, task.status, null);
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `queries.create.${params.taskId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const detail = await executeCreate();
            return {
              responseStatus: 201,
              resultReference: detail.id,
              resultType: 'TASK_QUERY',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeCreate();
    });
  }

  async listQueries(
    actor: AuthenticatedActor,
    taskId: string,
    queryParams: ListPrivateQueriesQuery,
  ): Promise<PrivateQueryListResponse> {
    const task = await this.getVisibleTaskForQueryOrThrow(actor, taskId);
    const readClient = this.database.getReadClient();

    let afterNumber = 0;
    if (queryParams.cursor) {
      const n = Number(queryParams.cursor);
      if (!Number.isInteger(n) || n < 0) {
        throw new InvalidCursorError();
      }
      afterNumber = n;
    }

    const allAccessible = await readClient.taskQuery.findMany({
      where: {
        taskId: task.id,
        assignmentRelationship: {
          OR: [
            { assignerId: actor.accountId },
            { employeeId: actor.accountId },
          ],
        },
        ...(queryParams.status ? { status: queryParams.status } : {}),
        ...(afterNumber > 0 ? { queryNumber: { gt: afterNumber } } : {}),
      },
      orderBy: { queryNumber: 'asc' },
      include: {
        assignmentRelationship: {
          select: { assignerId: true, employeeId: true, closedAt: true },
        },
      },
    });

    const mapped = allAccessible.map((row) =>
      this.mapQueryItem(
        actor,
        row,
        task.status,
        row.assignmentRelationship.closedAt,
      ),
    );
    const filtered =
      queryParams.awaitingMyReply !== undefined
        ? mapped.filter(
            (q) => q.awaitingMyReply === queryParams.awaitingMyReply,
          )
        : mapped;

    const hasMore = filtered.length > queryParams.limit;
    const items = hasMore ? filtered.slice(0, queryParams.limit) : filtered;
    const last = items[items.length - 1];

    return {
      items,
      pagination: {
        limit: queryParams.limit,
        nextCursor: hasMore && last ? String(last.queryNumber) : null,
        hasMore,
      },
    };
  }

  async getQueryDetail(
    actor: AuthenticatedActor,
    taskId: string,
    queryId: string,
  ): Promise<PrivateQueryItem> {
    const task = await this.getVisibleTaskForQueryOrThrow(actor, taskId);
    const row = await this.database.getReadClient().taskQuery.findUnique({
      where: { id: queryId },
      include: {
        assignmentRelationship: {
          select: { assignerId: true, employeeId: true, closedAt: true },
        },
      },
    });
    if (
      !row ||
      row.taskId !== task.id ||
      !this.queriesPolicy.isRelationshipParticipant(
        actor,
        row.assignmentRelationship,
      )
    ) {
      throw new ResourceNotFoundError(
        'QUERY_NOT_FOUND',
        'Private query not found.',
      );
    }
    return this.mapQueryItem(
      actor,
      row,
      task.status,
      row.assignmentRelationship.closedAt,
    );
  }

  async listReplies(
    actor: AuthenticatedActor,
    taskId: string,
    queryId: string,
    queryParams: ListQueryRepliesQuery,
  ): Promise<QueryReplyListResponse> {
    await this.getQueryDetail(actor, taskId, queryId);
    let afterReply = 0;
    if (queryParams.cursor) {
      const n = Number(queryParams.cursor);
      if (!Number.isInteger(n) || n < 0) {
        throw new InvalidCursorError();
      }
      afterReply = n;
    }

    const rows = await this.database.getReadClient().queryReply.findMany({
      where: {
        queryId,
        ...(afterReply > 0 ? { replyNumber: { gt: afterReply } } : {}),
      },
      orderBy: { replyNumber: 'asc' },
      take: queryParams.limit + 1,
    });

    const hasMore = rows.length > queryParams.limit;
    const pageRows = hasMore ? rows.slice(0, queryParams.limit) : rows;
    const last = pageRows[pageRows.length - 1];

    return {
      items: pageRows.map((r) => ({
        id: r.id,
        queryId: r.queryId,
        replyNumber: r.replyNumber,
        message: r.message,
        author: {
          id: r.authorId,
          fullName: r.authorNameSnapshot,
          role: r.authorRoleSnapshot,
        },
        createdAt: r.createdAt.toISOString(),
      })),
      pagination: {
        limit: queryParams.limit,
        nextCursor: hasMore && last ? String(last.replyNumber) : null,
        hasMore,
      },
    };
  }

  async createReply(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly queryId: string;
    readonly input: CreateQueryReplyRequest;
    readonly idempotencyKey?: string;
  }): Promise<QueryReplyItem> {
    return this.transactions.run(async (ctx) => {
      const executeReply = async (): Promise<QueryReplyItem> => {
        const lockedQueryRows = await ctx.tx.$queryRaw<
          Array<{
            id: string;
            taskId: string;
            assignmentRelationshipId: string;
            queryNumber: number;
            status: PrivateQueryStatus;
            version: number;
          }>
        >`
          SELECT
            id,
            task_id AS "taskId",
            assignment_relationship_id AS "assignmentRelationshipId",
            query_number AS "queryNumber",
            status,
            version
          FROM app.task_queries
          WHERE id = ${params.queryId}::uuid
          FOR UPDATE
        `;
        const q = lockedQueryRows[0];
        if (!q || q.taskId !== params.taskId) {
          throw new ResourceNotFoundError(
            'QUERY_NOT_FOUND',
            'Private query not found.',
          );
        }

        const task = await ctx.tx.task.findUniqueOrThrow({
          where: { id: q.taskId },
          select: {
            id: true,
            readableTaskId: true,
            status: true,
            currentAssignerId: true,
            currentAssigneeId: true,
          },
        });

        const rel = await ctx.tx.assignmentRelationship.findUniqueOrThrow({
          where: { id: q.assignmentRelationshipId },
          select: { assignerId: true, employeeId: true, closedAt: true },
        });

        await this.assertTaskVisibleForQuery(
          ctx.tx,
          params.actor,
          task.id,
          task.status,
          task.currentAssignerId,
          task.currentAssigneeId,
        );
        if (!this.queriesPolicy.isRelationshipParticipant(params.actor, rel)) {
          throw new ResourceNotFoundError(
            'QUERY_NOT_FOUND',
            'Private query not found.',
          );
        }

        if (task.status === 'COMPLETED') {
          throw new TaskCompletedImmutableError();
        }
        if (!this.queriesPolicy.isWritable(task.status, rel.closedAt)) {
          throw new QueryReadOnlyError();
        }
        if (q.status !== 'OPEN') {
          throw new QueryAlreadyResolvedError(
            'Reopen this resolved query before adding a reply.',
          );
        }
        if (q.version !== params.input.expectedQueryVersion) {
          throw new VersionConflictError();
        }

        // Atomic reply numbering under locked parent query (QUERY-001; no reply_counter column).
        const maxRows = await ctx.tx.$queryRaw<Array<{ next_num: number }>>`
          SELECT COALESCE(MAX(reply_number), 0)::int + 1 AS next_num
          FROM app.query_replies
          WHERE query_id = ${q.id}::uuid
        `;
        const nextReplyNumber = maxRows[0]!.next_num;

        const author = await ctx.tx.account.findUniqueOrThrow({
          where: { id: params.actor.accountId },
          select: { fullName: true, role: true },
        });

        const reply = await ctx.tx.queryReply.create({
          data: {
            queryId: q.id,
            authorId: params.actor.accountId,
            replyNumber: nextReplyNumber,
            message: params.input.message.trim(),
            createdAt: ctx.startedAt,
            authorNameSnapshot: author.fullName,
            authorRoleSnapshot: author.role!,
          },
        });

        await ctx.tx.taskQuery.update({
          where: { id: q.id },
          data: {
            lastMessageAuthorId: params.actor.accountId,
            lastMessageAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        const counterpartId =
          params.actor.accountId === rel.assignerId
            ? rel.employeeId
            : rel.assignerId;

        await this.notifications.emitInTransaction(ctx, {
          recipientAccountId: counterpartId,
          recipientIdentityId: counterpartId,
          businessEventId: randomUUID(),
          eventType:
            params.actor.accountId === rel.assignerId
              ? 'PRIVATE_QUERY_ASSIGNER_REPLY'
              : 'PRIVATE_QUERY_EMPLOYEE_REPLY',
          category: 'PRIVATE_QUERIES',
          title: `New Reply on Query #${q.queryNumber} (${task.readableTaskId})`,
          summary: 'A counterpart replied to your private query.',
          destinationType: 'QUERY',
          destinationQueryId: q.id,
        });

        await this.syncQueryParticipants(ctx, [rel.assignerId, rel.employeeId]);

        return {
          id: reply.id,
          queryId: reply.queryId,
          replyNumber: reply.replyNumber,
          message: reply.message,
          author: {
            id: reply.authorId,
            fullName: reply.authorNameSnapshot,
            role: reply.authorRoleSnapshot,
          },
          createdAt: reply.createdAt.toISOString(),
        };
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `queries.reply.${params.queryId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const detail = await executeReply();
            return {
              responseStatus: 201,
              resultReference: detail.id,
              resultType: 'QUERY_REPLY',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeReply();
    });
  }

  async resolveQuery(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly queryId: string;
    readonly expectedQueryVersion: number;
  }): Promise<PrivateQueryItem> {
    return this.transitionPrivateQueryStatus({
      ...params,
      targetStatus: 'RESOLVED',
    });
  }

  async reopenQuery(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly queryId: string;
    readonly expectedQueryVersion: number;
  }): Promise<PrivateQueryItem> {
    return this.transitionPrivateQueryStatus({
      ...params,
      targetStatus: 'OPEN',
    });
  }

  private async transitionPrivateQueryStatus(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly queryId: string;
    readonly expectedQueryVersion: number;
    readonly targetStatus: PrivateQueryStatus;
  }): Promise<PrivateQueryItem> {
    return this.transactions.run(async (ctx) => {
      const lockedQueryRows = await ctx.tx.$queryRaw<
        Array<{
          id: string;
          taskId: string;
          assignmentRelationshipId: string;
          queryNumber: number;
          status: PrivateQueryStatus;
          version: number;
        }>
      >`
        SELECT
          id,
          task_id AS "taskId",
          assignment_relationship_id AS "assignmentRelationshipId",
          query_number AS "queryNumber",
          status,
          version
        FROM app.task_queries
        WHERE id = ${params.queryId}::uuid
        FOR UPDATE
      `;
      const q = lockedQueryRows[0];
      if (!q || q.taskId !== params.taskId) {
        throw new ResourceNotFoundError(
          'QUERY_NOT_FOUND',
          'Private query not found.',
        );
      }

      const task = await ctx.tx.task.findUniqueOrThrow({
        where: { id: q.taskId },
        select: {
          id: true,
          readableTaskId: true,
          status: true,
          currentAssignerId: true,
          currentAssigneeId: true,
        },
      });
      const rel = await ctx.tx.assignmentRelationship.findUniqueOrThrow({
        where: { id: q.assignmentRelationshipId },
        select: { assignerId: true, employeeId: true, closedAt: true },
      });

      await this.assertTaskVisibleForQuery(
        ctx.tx,
        params.actor,
        task.id,
        task.status,
        task.currentAssignerId,
        task.currentAssigneeId,
      );
      if (!this.queriesPolicy.isRelationshipParticipant(params.actor, rel)) {
        throw new ResourceNotFoundError(
          'QUERY_NOT_FOUND',
          'Private query not found.',
        );
      }

      if (task.status === 'COMPLETED') {
        throw new TaskCompletedImmutableError();
      }
      if (!this.queriesPolicy.isWritable(task.status, rel.closedAt)) {
        throw new QueryReadOnlyError();
      }
      if (params.targetStatus === 'RESOLVED' && q.status === 'RESOLVED') {
        throw new QueryAlreadyResolvedError();
      }
      if (params.targetStatus === 'OPEN' && q.status === 'OPEN') {
        throw new QueryAlreadyOpenError();
      }
      if (q.version !== params.expectedQueryVersion) {
        throw new VersionConflictError();
      }

      const updated = await ctx.tx.taskQuery.update({
        where: { id: q.id },
        data: {
          status: params.targetStatus,
          ...(params.targetStatus === 'RESOLVED'
            ? {
                lastResolvedById: params.actor.accountId,
                lastResolvedAt: ctx.startedAt,
              }
            : {
                lastReopenedById: params.actor.accountId,
                lastReopenedAt: ctx.startedAt,
              }),
          updatedAt: ctx.startedAt,
          version: { increment: 1 },
        },
      });

      const counterpartId =
        params.actor.accountId === rel.assignerId
          ? rel.employeeId
          : rel.assignerId;

      await this.notifications.emitInTransaction(ctx, {
        recipientAccountId: counterpartId,
        recipientIdentityId: counterpartId,
        businessEventId: randomUUID(),
        eventType:
          params.targetStatus === 'RESOLVED'
            ? 'PRIVATE_QUERY_RESOLVED'
            : 'PRIVATE_QUERY_REOPENED',
        category: 'PRIVATE_QUERIES',
        title: `Query #${q.queryNumber} ${params.targetStatus === 'RESOLVED' ? 'Resolved' : 'Reopened'} (${task.readableTaskId})`,
        summary: `Private query status changed to ${params.targetStatus.toLowerCase()}.`,
        destinationType: 'QUERY',
        destinationQueryId: q.id,
      });

      await this.syncQueryParticipants(ctx, [rel.assignerId, rel.employeeId]);

      return this.mapQueryItem(
        params.actor,
        updated,
        task.status,
        rel.closedAt,
      );
    });
  }

  private async getVisibleTaskForQueryOrThrow(
    actor: AuthenticatedActor,
    taskId: string,
  ) {
    const task = await this.database.getReadClient().task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        status: true,
        currentAssignerId: true,
        currentAssigneeId: true,
        version: true,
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
    if (!task) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }

    if (task.status === 'COMPLETED') {
      const accepted = task.completionSubmissions[0];
      if (
        !accepted ||
        !accepted.completedEmployeeRole ||
        !this.tasksPolicy.canViewCompletedTask(actor, {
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
      !this.tasksPolicy.canViewActiveTask(actor, {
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

  private async assertTaskVisibleForQuery(
    tx: Parameters<Parameters<TransactionCoordinator['run']>[0]>[0]['tx'],
    actor: AuthenticatedActor,
    taskId: string,
    status: TaskStatus,
    currentAssignerId: string,
    currentAssigneeId: string | null,
  ): Promise<void> {
    if (status === 'COMPLETED') {
      const accepted = await tx.completionSubmission.findFirst({
        where: { taskId, status: 'ACCEPTED' },
      });
      if (
        !accepted ||
        !accepted.completedEmployeeRole ||
        !this.tasksPolicy.canViewCompletedTask(actor, {
          id: taskId,
          submittedById: accepted.submittedById,
          reviewedById: accepted.reviewedById!,
          completedEmployeeRole: accepted.completedEmployeeRole,
        })
      ) {
        throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
      }
      return;
    }

    let assigneeRole: EmployeeRole | null = null;
    if (currentAssigneeId) {
      const acc = await tx.account.findUnique({
        where: { id: currentAssigneeId },
        select: { role: true },
      });
      assigneeRole = acc?.role ?? null;
    }
    if (
      !this.tasksPolicy.canViewActiveTask(actor, {
        id: taskId,
        status,
        currentAssignerId,
        currentAssigneeId,
        currentAssigneeRole: assigneeRole,
        version: 1,
      })
    ) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }
  }

  private async syncQueryParticipants(
    ctx: Parameters<
      Parameters<TransactionCoordinator['run']>[0]
    >[0]['tx'] extends never
      ? never
      : Parameters<SynchronizationRevisionService['incrementInTransaction']>[0],
    participantIds: readonly string[],
  ): Promise<void> {
    const active = await ctx.tx.account.findMany({
      where: { status: 'ACTIVE', id: { in: [...participantIds] } },
      select: { id: true },
    });
    const domains: SynchronizationDomain[] = [
      'PRIVATE_QUERIES',
      'NOTIFICATIONS',
    ];
    await this.syncRevisions.incrementInTransaction(
      ctx,
      active.flatMap((a) =>
        domains.map((domain) => ({ accountId: a.id, domain })),
      ),
    );
  }

  private mapQueryItem(
    actor: AuthenticatedActor,
    row: {
      id: string;
      queryNumber: number;
      createdById: string;
      message: string;
      status: PrivateQueryStatus;
      lastMessageAuthorId: string;
      lastMessageAt: Date;
      createdAt: Date;
      version: number;
      authorNameSnapshot: string;
      authorRoleSnapshot: EmployeeRole;
    },
    taskStatus: TaskStatus,
    relationshipClosedAt: Date | null,
  ): PrivateQueryItem {
    const writable = this.queriesPolicy.isWritable(
      taskStatus,
      relationshipClosedAt,
    );
    const isHistorical =
      relationshipClosedAt !== null || taskStatus === 'COMPLETED';
    const awaitingMyReply =
      row.status === 'OPEN' &&
      writable &&
      row.lastMessageAuthorId !== actor.accountId;

    return {
      id: row.id,
      queryNumber: row.queryNumber,
      message: row.message,
      status: row.status,
      createdBy: {
        id: row.createdById,
        fullName: row.authorNameSnapshot,
        role: row.authorRoleSnapshot,
      },
      createdAt: row.createdAt.toISOString(),
      lastMessageAt: row.lastMessageAt.toISOString(),
      isHistorical,
      isReadOnly: !writable,
      awaitingMyReply,
      version: String(row.version),
      availableActions: {
        reply: writable && row.status === 'OPEN',
        resolve: writable && row.status === 'OPEN',
        reopen: writable && row.status === 'RESOLVED',
      },
    };
  }
}
