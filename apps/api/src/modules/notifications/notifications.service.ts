import { Inject, Injectable } from '@nestjs/common';
import type {
  ClearNotificationsResponse,
  EmployeeRole,
  ListNotificationsQuery,
  MarkAllNotificationsReadResponse,
  NotificationDestinationResponse,
  NotificationDestinationType,
  NotificationItem,
  NotificationListResponse,
  NotificationSummary,
  RecentNotificationsResponse,
} from '@tasky/contracts';
import type { Notification, Prisma } from '@tasky/database';
import { InvalidCursorError, ResourceNotFoundError } from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { QueriesPolicy } from '../queries/queries.policy';
import { TasksPolicy } from '../tasks/tasks.policy';

interface NotificationCursorPayload {
  readonly v: 1;
  readonly ownerId: string;
  readonly createdAtIso: string;
  readonly id: string;
}

type NotificationWithEffects = Notification & {
  destinationTask?: { entityName: string; title: string } | null;
  effectTasks: Array<{ taskId: string }>;
};

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
    @Inject(TasksPolicy) private readonly tasksPolicy: TasksPolicy,
    @Inject(QueriesPolicy) private readonly queriesPolicy: QueriesPolicy,
  ) {}

  async listNotifications(
    actor: AuthenticatedActor,
    query: ListNotificationsQuery,
  ): Promise<NotificationListResponse> {
    const readClient = this.database.getReadClient();

    let cursorCreatedAt: Date | null = null;
    let cursorId: string | null = null;
    if (query.cursor) {
      const decoded = this.decodeCursor(query.cursor, actor.accountId);
      cursorCreatedAt = decoded.createdAt;
      cursorId = decoded.id;
    }

    const where: Prisma.NotificationWhereInput = {
      recipientAccountId: actor.accountId,
      ...(query.readState === 'UNREAD' ? { readAt: null } : {}),
      ...(query.readState === 'READ' ? { readAt: { not: null } } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            OR: [
              {
                title: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                summary: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
      ...(cursorCreatedAt && cursorId
        ? {
            OR: [
              { createdAt: { lt: cursorCreatedAt } },
              {
                AND: [{ createdAt: cursorCreatedAt }, { id: { lt: cursorId } }],
              },
            ],
          }
        : {}),
    };

    const rows = await readClient.notification.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      include: {
        destinationTask: { select: { entityName: true, title: true } },
        effectTasks: { select: { taskId: true } },
      },
    });

    const hasMore = rows.length > query.limit;
    const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow
        ? this.encodeCursor(actor.accountId, lastRow.createdAt, lastRow.id)
        : null;

    const availability = await this.computeDestinationAvailabilityMap(
      actor,
      pageRows,
    );

    return {
      items: pageRows.map((row) =>
        this.mapNotificationItem(row, availability.get(row.id) ?? false),
      ),
      pagination: {
        limit: query.limit,
        nextCursor,
        hasMore,
      },
    };
  }

  async getSummary(actor: AuthenticatedActor): Promise<NotificationSummary> {
    const readClient = this.database.getReadClient();
    // COUNT(read_at) excludes nulls. Both totals come from the same snapshot.
    const counts = await readClient.notification.count({
      where: { recipientAccountId: actor.accountId },
      select: { _all: true, readAt: true },
    });
    const totalCount = counts._all;
    const unreadCount = totalCount - counts.readAt;
    return { totalCount, unreadCount };
  }

  async getRecent(
    actor: AuthenticatedActor,
  ): Promise<RecentNotificationsResponse> {
    const rows = await this.database.getReadClient().notification.findMany({
      where: { recipientAccountId: actor.accountId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 5,
      include: {
        destinationTask: { select: { entityName: true, title: true } },
        effectTasks: { select: { taskId: true } },
      },
    });
    const availability = await this.computeDestinationAvailabilityMap(
      actor,
      rows,
    );

    return {
      items: rows.map((row) =>
        this.mapNotificationItem(row, availability.get(row.id) ?? false),
      ),
    };
  }

  async markAsRead(
    actor: AuthenticatedActor,
    notificationId: string,
  ): Promise<NotificationItem> {
    const updatedRow = await this.transactions.run(async (ctx) => {
      const locked = await ctx.tx.$queryRaw<
        Array<{ id: string; recipientAccountId: string; readAt: Date | null }>
      >`
        SELECT
          id,
          recipient_account_id AS "recipientAccountId",
          read_at AS "readAt"
        FROM app.notifications
        WHERE id = ${notificationId}::uuid
        FOR UPDATE
      `;
      const row = locked[0];
      if (!row || row.recipientAccountId !== actor.accountId) {
        throw new ResourceNotFoundError(
          'NOTIFICATION_NOT_FOUND',
          'Notification not found.',
        );
      }

      if (row.readAt === null) {
        await ctx.tx.notification.update({
          where: { id: row.id },
          data: { readAt: ctx.startedAt },
        });
        await this.syncRevisions.incrementInTransaction(ctx, [
          { accountId: actor.accountId, domain: 'NOTIFICATIONS' },
        ]);
      }

      return ctx.tx.notification.findUniqueOrThrow({
        where: { id: row.id },
        include: {
          destinationTask: { select: { entityName: true, title: true } },
          effectTasks: { select: { taskId: true } },
        },
      });
    });

    const availability = await this.computeDestinationAvailabilityMap(actor, [
      updatedRow,
    ]);
    return this.mapNotificationItem(
      updatedRow,
      availability.get(updatedRow.id) ?? false,
    );
  }

  async markAllAsRead(
    actor: AuthenticatedActor,
  ): Promise<MarkAllNotificationsReadResponse> {
    return this.transactions.run(async (ctx) => {
      const lockedUnread = await ctx.tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM app.notifications
        WHERE recipient_account_id = ${actor.accountId}::uuid
          AND read_at IS NULL
        ORDER BY id ASC
        FOR UPDATE
      `;
      if (lockedUnread.length === 0) {
        return { updatedCount: 0 };
      }

      const ids = lockedUnread.map((r) => r.id);
      const updated = await ctx.tx.notification.updateMany({
        where: { id: { in: ids }, readAt: null },
        data: { readAt: ctx.startedAt },
      });

      if (updated.count > 0) {
        await this.syncRevisions.incrementInTransaction(ctx, [
          { accountId: actor.accountId, domain: 'NOTIFICATIONS' },
        ]);
      }

      return { updatedCount: updated.count };
    });
  }

  async deleteNotification(
    actor: AuthenticatedActor,
    notificationId: string,
  ): Promise<void> {
    await this.transactions.run(async (ctx) => {
      const locked = await ctx.tx.$queryRaw<
        Array<{ id: string; recipientAccountId: string }>
      >`
        SELECT
          id,
          recipient_account_id AS "recipientAccountId"
        FROM app.notifications
        WHERE id = ${notificationId}::uuid
        FOR UPDATE
      `;
      const row = locked[0];
      if (!row || row.recipientAccountId !== actor.accountId) {
        throw new ResourceNotFoundError(
          'NOTIFICATION_NOT_FOUND',
          'Notification not found.',
        );
      }

      await ctx.tx.notification.delete({ where: { id: row.id } });
      await this.syncRevisions.incrementInTransaction(ctx, [
        { accountId: actor.accountId, domain: 'NOTIFICATIONS' },
      ]);
    });
  }

  async clearAll(
    actor: AuthenticatedActor,
  ): Promise<ClearNotificationsResponse> {
    return this.transactions.run(async (ctx) => {
      const lockedAll = await ctx.tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM app.notifications
        WHERE recipient_account_id = ${actor.accountId}::uuid
        ORDER BY id ASC
        FOR UPDATE
      `;
      if (lockedAll.length === 0) {
        return { deletedCount: 0 };
      }

      const ids = lockedAll.map((r) => r.id);
      const deleted = await ctx.tx.notification.deleteMany({
        where: { id: { in: ids } },
      });

      if (deleted.count > 0) {
        await this.syncRevisions.incrementInTransaction(ctx, [
          { accountId: actor.accountId, domain: 'NOTIFICATIONS' },
        ]);
      }

      return { deletedCount: deleted.count };
    });
  }

  async resolveDestination(
    actor: AuthenticatedActor,
    notificationId: string,
  ): Promise<NotificationDestinationResponse> {
    const row = await this.database.getReadClient().notification.findUnique({
      where: { id: notificationId },
      include: {
        destinationTask: { select: { entityName: true, title: true } },
        effectTasks: { select: { taskId: true } },
      },
    });

    if (!row || row.recipientAccountId !== actor.accountId) {
      throw new ResourceNotFoundError(
        'NOTIFICATION_NOT_FOUND',
        'Notification not found.',
      );
    }

    return this.resolveSingleDestination(actor, row);
  }

  private async computeDestinationAvailabilityMap(
    actor: AuthenticatedActor,
    rows: readonly NotificationWithEffects[],
  ): Promise<Map<string, boolean>> {
    const result = new Map<string, boolean>();
    for (const row of rows) {
      const resolved = await this.resolveSingleDestination(actor, row);
      result.set(row.id, resolved.available);
    }
    return result;
  }

  private async resolveSingleDestination(
    actor: AuthenticatedActor,
    row: NotificationWithEffects,
  ): Promise<NotificationDestinationResponse> {
    const readClient = this.database.getReadClient();
    const unavailable: NotificationDestinationResponse = {
      available: false,
      type: 'NONE',
    };

    const destType: NotificationDestinationType = row.destinationType;
    if (destType === 'NONE' || destType === 'ACCOUNT_SECURITY') {
      return unavailable;
    }

    if (destType === 'TASK' && row.destinationTaskId) {
      const visible = await this.isTaskVisible(actor, row.destinationTaskId);
      return visible
        ? {
            available: true,
            type: 'TASK',
            resourceId: row.destinationTaskId,
            taskId: row.destinationTaskId,
          }
        : unavailable;
    }

    if (destType === 'COMPLETION' && row.destinationSubmissionId) {
      const submission = await readClient.completionSubmission.findUnique({
        where: { id: row.destinationSubmissionId },
        select: { id: true, taskId: true },
      });
      if (!submission) return unavailable;
      const visible = await this.isTaskVisible(actor, submission.taskId);
      return visible
        ? {
            available: true,
            type: 'COMPLETION',
            resourceId: submission.id,
            taskId: submission.taskId,
          }
        : unavailable;
    }

    if (destType === 'QUERY' && row.destinationQueryId) {
      const query = await readClient.taskQuery.findUnique({
        where: { id: row.destinationQueryId },
        select: {
          id: true,
          taskId: true,
        },
      });
      if (!query) return unavailable;
      const taskVisible = await this.isTaskVisible(actor, query.taskId);
      return taskVisible
        ? {
            available: true,
            type: 'QUERY',
            resourceId: query.id,
            taskId: query.taskId,
          }
        : unavailable;
    }

    if (destType === 'REGISTRATION' && row.destinationRegistrationId) {
      if (actor.role !== 'ADMIN' && actor.role !== 'HEAD') {
        return unavailable;
      }
      const reg = await readClient.registrationRequest.findUnique({
        where: { id: row.destinationRegistrationId },
        select: { id: true },
      });
      return reg
        ? { available: true, type: 'REGISTRATION', resourceId: reg.id }
        : unavailable;
    }

    if (destType === 'EMPLOYEE_PROFILE' && row.destinationIdentityId) {
      const target = await readClient.account.findUnique({
        where: { id: row.destinationIdentityId },
        select: { id: true, status: true },
      });
      if (!target || target.status !== 'ACTIVE') {
        return unavailable;
      }
      const allowed =
        actor.accountId === target.id ||
        actor.role === 'ADMIN' ||
        actor.role === 'HEAD';
      return allowed
        ? { available: true, type: 'EMPLOYEE_PROFILE', resourceId: target.id }
        : unavailable;
    }

    if (destType === 'EMAIL_CHANGE' && row.destinationEmailChangeId) {
      const ec = await readClient.emailChangeRequest.findUnique({
        where: { id: row.destinationEmailChangeId },
        select: { id: true, targetIdentityId: true },
      });
      if (!ec) return unavailable;
      const allowed =
        actor.accountId === ec.targetIdentityId ||
        actor.role === 'ADMIN' ||
        actor.role === 'HEAD';
      return allowed
        ? { available: true, type: 'EMAIL_CHANGE', resourceId: ec.id }
        : unavailable;
    }

    if (destType === 'TASK_COLLECTION') {
      if (row.effectTasks.length === 0) {
        return { available: true, type: 'TASK_COLLECTION' };
      }
      for (const eff of row.effectTasks) {
        if (await this.isTaskVisible(actor, eff.taskId)) {
          return { available: true, type: 'TASK_COLLECTION' };
        }
      }
      return unavailable;
    }

    return unavailable;
  }

  private async isTaskVisible(
    actor: AuthenticatedActor,
    taskId: string,
  ): Promise<boolean> {
    const readClient = this.database.getReadClient();
    const task = await readClient.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        status: true,
        currentAssignerId: true,
        currentAssigneeId: true,
        version: true,
        currentAssignee: {
          select: {
            account: { select: { role: true } },
          },
        },
        completionSubmissions: {
          where: { status: 'ACCEPTED' },
          take: 1,
          select: {
            submittedById: true,
            reviewedById: true,
            completedEmployeeRole: true,
          },
        },
      },
    });
    if (!task) return false;

    if (task.status === 'COMPLETED') {
      const accepted = task.completionSubmissions[0];
      if (
        !accepted ||
        !accepted.reviewedById ||
        !accepted.completedEmployeeRole
      ) {
        return false;
      }
      return this.tasksPolicy.canViewCompletedTask(actor, {
        id: task.id,
        submittedById: accepted.submittedById,
        reviewedById: accepted.reviewedById,
        completedEmployeeRole: accepted.completedEmployeeRole as EmployeeRole,
      });
    }

    return this.tasksPolicy.canViewActiveTask(actor, {
      id: task.id,
      status: task.status,
      currentAssignerId: task.currentAssignerId,
      currentAssigneeId: task.currentAssigneeId,
      currentAssigneeRole: task.currentAssignee?.account?.role ?? null,
      version: task.version,
    });
  }

  private mapNotificationItem(
    row: NotificationWithEffects,
    hasAvailableDestination: boolean,
  ): NotificationItem {
    return {
      id: row.id,
      eventType: row.eventType,
      category: row.category,
      title: row.title,
      summary:
        row.eventType.startsWith('DEADLINE_') && !hasAvailableDestination
          ? 'Task no longer available.'
          : row.eventType === 'PERSONAL_TASK_REMINDER' &&
              hasAvailableDestination &&
              row.destinationTask
            ? [
                row.summary,
                row.destinationTask.entityName,
                row.destinationTask.title,
              ].join(' · ')
            : row.summary,
      destinationType: row.destinationType,
      affectedCount: row.affectedCount ?? null,
      createdAt: row.createdAt.toISOString(),
      readAt: row.readAt ? row.readAt.toISOString() : null,
      isRead: row.readAt !== null,
      hasAvailableDestination,
    };
  }

  private encodeCursor(ownerId: string, createdAt: Date, id: string): string {
    const payload: NotificationCursorPayload = {
      v: 1,
      ownerId,
      createdAtIso: createdAt.toISOString(),
      id,
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
      'base64url',
    );
    const sig = this.crypto.hmacSha256Hex(
      this.security.operationContextKey,
      `notif_cursor:${encoded}`,
      'v1',
    );
    return `${encoded}.${sig}`;
  }

  private decodeCursor(
    cursor: string,
    ownerId: string,
  ): { readonly createdAt: Date; readonly id: string } {
    const dotIdx = cursor.indexOf('.');
    if (dotIdx <= 0) {
      throw new InvalidCursorError();
    }
    const encoded = cursor.slice(0, dotIdx);
    const sig = cursor.slice(dotIdx + 1);
    if (
      !this.crypto.verifyVersionedHmac(
        this.security.operationContextKey,
        `notif_cursor:${encoded}`,
        sig,
        'v1',
      )
    ) {
      throw new InvalidCursorError();
    }
    try {
      const parsed = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as NotificationCursorPayload;
      if (
        !parsed ||
        parsed.v !== 1 ||
        parsed.ownerId !== ownerId ||
        !parsed.createdAtIso ||
        !parsed.id
      ) {
        throw new InvalidCursorError();
      }
      const createdAt = new Date(parsed.createdAtIso);
      if (Number.isNaN(createdAt.getTime())) {
        throw new InvalidCursorError();
      }
      return { createdAt, id: parsed.id };
    } catch {
      throw new InvalidCursorError();
    }
  }
}
