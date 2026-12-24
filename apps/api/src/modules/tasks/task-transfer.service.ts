import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  transferTaskRequestSchema,
  transferRoles,
  transferableStatus,
  type EmployeeRole,
} from '@tasky/contracts';
import type {
  TransferTaskRequest,
  SynchronizationDomain,
} from '@tasky/contracts';
import {
  ValidationFailedError,
  ForbiddenError,
  InvalidTaskTransitionError,
  ResourceNotFoundError,
  SameAssigneeNotAllowedError,
  TaskCompletedImmutableError,
  VersionConflictError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { IdempotencyService } from '../../infrastructure/idempotency/idempotency.service';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';

@Injectable()
export class TaskTransferService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(IdempotencyService)
    private readonly idempotency: IdempotencyService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(SynchronizationRevisionService)
    private readonly revisions: SynchronizationRevisionService,
  ) {}

  async candidates(actor: AuthenticatedActor, taskId: string) {
    const db = this.database.getReadClient();
    const task = await db.task.findUnique({
      where: { id: taskId },
      select: {
        currentAssigneeId: true,
        currentAssignerId: true,
        status: true,
      },
    });
    if (
      !task ||
      !transferRoles(actor.role).length ||
      actor.status !== 'ACTIVE' ||
      task.currentAssigneeId !== actor.accountId ||
      !transferableStatus(task.status)
    ) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }
    const items = await db.account.findMany({
      where: {
        status: 'ACTIVE',
        role: { in: [...transferRoles(actor.role)] },
        id: { notIn: [actor.accountId, task.currentAssignerId] },
      },
      select: { id: true, fullName: true, email: true, role: true },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
    });
    return { items };
  }

  async transfer(
    actor: AuthenticatedActor,
    taskId: string,
    input: TransferTaskRequest,
    idempotencyKey?: string,
  ) {
    return this.transactions.run(async (ctx) => {
      if (!transferTaskRequestSchema.safeParse(input).success)
        throw new ValidationFailedError();
      const execute = async () => {
        const observed = await ctx.tx.task.findUnique({
          where: { id: taskId },
          select: { currentAssignerId: true },
        });
        if (!observed)
          throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
        const ids = [
          ...new Set([
            actor.accountId,
            input.replacementEmployeeId,
            observed.currentAssignerId,
          ]),
        ].sort();
        const accounts = new Map<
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
            SELECT id, full_name AS "fullName", role, status FROM app.accounts WHERE id = ${id}::uuid FOR UPDATE
          `;
          if (rows[0]) accounts.set(id, rows[0]);
        }
        const rows = await ctx.tx.$queryRaw<
          Array<{
            id: string;
            readableTaskId: string;
            currentAssigneeId: string | null;
            currentAssignerId: string;
            status:
              | 'ASSIGNED'
              | 'IN_PROGRESS'
              | 'REOPENED'
              | 'UNDER_REVIEW'
              | 'COMPLETED';
            version: number;
          }>
        >`
          SELECT id, task_id AS "readableTaskId", current_assignee_id AS "currentAssigneeId", current_assigner_id AS "currentAssignerId", status, version
          FROM app.tasks WHERE id = ${taskId}::uuid FOR UPDATE
        `;
        const task = rows[0];
        const sender = accounts.get(actor.accountId);
        const receiver = accounts.get(input.replacementEmployeeId);
        const assigner = accounts.get(observed.currentAssignerId);
        if (
          !task ||
          !sender ||
          !sender.role ||
          sender.role !== actor.role ||
          sender.status !== 'ACTIVE' ||
          !transferRoles(sender.role).length ||
          actor.status !== 'ACTIVE' ||
          task.currentAssigneeId !== actor.accountId
        ) {
          throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
        }
        if (
          task.currentAssignerId !== observed.currentAssignerId ||
          task.version !== input.expectedVersion
        )
          throw new VersionConflictError();
        if (task.status === 'COMPLETED')
          throw new TaskCompletedImmutableError();
        if (!transferableStatus(task.status))
          throw new InvalidTaskTransitionError(
            'This task cannot be transferred in its current status.',
          );
        if (input.replacementEmployeeId === actor.accountId)
          throw new SameAssigneeNotAllowedError();
        if (
          !receiver ||
          receiver.status !== 'ACTIVE' ||
          !receiver.role ||
          !transferRoles(sender.role).includes(receiver.role) ||
          receiver.id === task.currentAssignerId ||
          !assigner ||
          assigner.status !== 'ACTIVE' ||
          !assigner.role
        ) {
          throw new ForbiddenError(
            'The selected employee is not eligible for this transfer.',
          );
        }
        const oldRelationship = await ctx.tx.assignmentRelationship.findFirst({
          where: { taskId: task.id, closedAt: null },
        });
        if (
          !oldRelationship ||
          oldRelationship.employeeId !== sender.id ||
          oldRelationship.assignerId !== assigner.id
        )
          throw new InvalidTaskTransitionError('Assignment has changed.');
        await ctx.tx.assignmentRelationship.update({
          where: { id: oldRelationship.id },
          data: { closedAt: ctx.startedAt, closureSource: 'MEMBER_TRANSFER' },
        });
        const newRelationship = await ctx.tx.assignmentRelationship.create({
          data: {
            taskId: task.id,
            assignerId: assigner.id,
            employeeId: receiver.id,
            createdAt: ctx.startedAt,
            creationSource: 'MEMBER_TRANSFER',
            assignerNameSnapshot: assigner.fullName,
            assignerRoleSnapshot: assigner.role,
            employeeNameSnapshot: receiver.fullName,
            employeeRoleSnapshot: receiver.role,
          },
        });
        await ctx.tx.taskReassignmentHistory.create({
          data: {
            taskId: task.id,
            previousEmployeeId: sender.id,
            replacementEmployeeId: receiver.id,
            performedById: sender.id,
            previousRelationshipId: oldRelationship.id,
            newRelationshipId: newRelationship.id,
            previousNameSnapshot: sender.fullName,
            previousRoleSnapshot: sender.role,
            replacementNameSnapshot: receiver.fullName,
            replacementRoleSnapshot: receiver.role,
            actorNameSnapshot: sender.fullName,
            actorRoleSnapshot: sender.role,
            previousStatus: task.status,
            source: 'MEMBER_TRANSFER',
            createdAt: ctx.startedAt,
          },
        });
        await ctx.tx.task.update({
          where: { id: task.id },
          data: {
            currentAssigneeId: receiver.id,
            status: 'ASSIGNED',
            assignedAt: ctx.startedAt,
            lastModifiedAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });
        const eventId = randomUUID();
        for (const recipient of [receiver, assigner]) {
          await this.notifications.emitInTransaction(ctx, {
            recipientAccountId: recipient.id,
            recipientIdentityId: recipient.id,
            businessEventId: eventId,
            eventType: 'TASK_REASSIGNED_TO',
            category: 'TASK_MANAGEMENT',
            title: 'Task transferred',
            summary:
              recipient.id === receiver.id
                ? 'A task has been transferred to you.'
                : `A task you manage has been transferred from ${sender.fullName} to ${receiver.fullName}.`,
            destinationType: 'TASK',
            destinationTaskId: task.id,
          });
        }
        const observers = await ctx.tx.account.findMany({
          where: {
            status: 'ACTIVE',
            OR: [
              { id: { in: ids } },
              { role: { in: ['ADMIN', 'HEAD', 'HOD'] } },
            ],
          },
          select: { id: true },
        });
        const domains: SynchronizationDomain[] = [
          'TASKS',
          'WORKLOAD',
          'NOTIFICATIONS',
          'PRIVATE_QUERIES',
        ];
        await this.revisions.incrementInTransaction(
          ctx,
          observers.flatMap(({ id }) =>
            domains.map((domain) => ({ accountId: id, domain })),
          ),
        );
        return { transferred: true };
      };
      if (!idempotencyKey) return execute();
      const result = await this.idempotency.execute({
        ctx,
        actorIdentityId: actor.accountId,
        scopeType: 'ACCOUNT',
        scopeFingerprint: actor.accountId,
        operation: `tasks.transfer.${taskId}`,
        idempotencyKey,
        canonicalPayload: input,
        revalidateAuthorization: async () => {
          const account = await ctx.tx.account.findUnique({
            where: { id: actor.accountId },
            select: { status: true },
          });
          if (!account || account.status !== 'ACTIVE')
            throw new ForbiddenError();
        },
        execute: async () => ({
          responseStatus: 200,
          resultType: 'TASK_TRANSFER',
          resultReference: taskId,
          safeResult: await execute(),
        }),
      });
      return result.data;
    });
  }
}
