import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  EmployeeRole,
  OperationStatusResponse,
  SynchronizationDomain,
  TaskStatus,
} from '@tasky/contracts';
import {
  DomainError,
  IdempotencyPayloadConflictError,
  TaskDeletionNotAllowedError,
  VersionConflictError,
} from '../common/errors';
import type { AuthenticatedActor } from '../common/policies/authorization-context';
import { DatabaseService } from '../infrastructure/database/database.service';
import { IdempotencyService } from '../infrastructure/idempotency/idempotency.service';
import { RequestFingerprintService } from '../infrastructure/idempotency/request-fingerprint.service';
import { NotificationEventService } from '../infrastructure/notifications/notification-event.service';
import { DeletionReconciliationRepository } from '../infrastructure/recovery-journal/deletion-reconciliation.repository';
import { RecoveryJournalCoordinator } from '../infrastructure/recovery-journal/recovery-journal-coordinator';
import { SynchronizationRevisionService } from '../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../infrastructure/transactions/transaction-coordinator';
import { TasksPolicy } from '../modules/tasks/tasks.policy';

@Injectable()
export class TaskDeletionCoordinator {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(IdempotencyService)
    private readonly idempotency: IdempotencyService,
    @Inject(RequestFingerprintService)
    private readonly fingerprints: RequestFingerprintService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(DeletionReconciliationRepository)
    private readonly reconciliation: DeletionReconciliationRepository,
    @Inject(RecoveryJournalCoordinator)
    private readonly recoveryJournal: RecoveryJournalCoordinator,
    @Inject(TasksPolicy) private readonly tasksPolicy: TasksPolicy,
  ) {}

  async deleteTask(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly expectedVersion: number;
    readonly idempotencyKey?: string;
  }): Promise<{
    readonly httpStatus: 204 | 202;
    readonly operationStatus: OperationStatusResponse;
  }> {
    if (!params.idempotencyKey) {
      throw new DomainError({
        code: 'IDEMPOTENCY_KEY_REQUIRED',
        message: 'Idempotency-Key header is required for task deletion.',
      });
    }

    const operation = `tasks.delete.${params.taskId}`;
    const canonicalPayload = { expectedVersion: params.expectedVersion };
    const requestFingerprint = this.fingerprints.computeFingerprint(
      operation,
      canonicalPayload,
    );

    const existingReplay = await this.database
      .getReadClient()
      .idempotencyRecord.findUnique({
        where: {
          scopeType_scopeFingerprint_operation_idempotencyKey: {
            scopeType: 'ACCOUNT',
            scopeFingerprint: params.actor.accountId,
            operation,
            idempotencyKey: params.idempotencyKey,
          },
        },
        select: {
          requestFingerprint: true,
          responseStatus: true,
          safeResult: true,
          expiresAt: true,
        },
      });
    if (existingReplay && existingReplay.expiresAt > new Date()) {
      if (existingReplay.requestFingerprint !== requestFingerprint) {
        throw new IdempotencyPayloadConflictError();
      }
      const replayed = existingReplay.safeResult as OperationStatusResponse;
      return {
        httpStatus: existingReplay.responseStatus === 202 ? 202 : 204,
        operationStatus: replayed,
      };
    }

    const operationId = randomUUID();
    const outcome = await this.recoveryJournal.executeProtectedOperation({
      prepareInput: {
        operationId,
        recordType: 'TASK_DELETION',
        actorIdentityId: params.actor.accountId,
        requestDigest: requestFingerprint,
        planRevision: 1,
        planDigest: requestFingerprint,
        targetIds: [params.taskId],
        expectedVersions: { [params.taskId]: params.expectedVersion },
      },
      executeLocal: () =>
        this.transactions.run(async (ctx) => {
          const idempOutcome = await this.idempotency.execute({
            ctx,
            actorIdentityId: params.actor.accountId,
            scopeType: 'ACCOUNT',
            scopeFingerprint: params.actor.accountId,
            operation,
            idempotencyKey: params.idempotencyKey!,
            canonicalPayload,
            revalidateAuthorization: async () => undefined,
            execute: async () => {
              const lockedRows = await ctx.tx.$queryRaw<
                Array<{
                  id: string;
                  readableTaskId: string;
                  title: string;
                  status: TaskStatus;
                  currentAssignerId: string;
                  currentAssigneeId: string | null;
                  version: number;
                }>
              >`
                SELECT
                  id,
                  task_id AS "readableTaskId",
                  title,
                  status,
                  current_assigner_id AS "currentAssignerId",
                  current_assignee_id AS "currentAssigneeId",
                  version
                FROM app.tasks
                WHERE id = ${params.taskId}::uuid
                FOR UPDATE
              `;
              const task = lockedRows[0];
              if (!task) {
                this.tasksPolicy.assertAssignerMutationAllowed(
                  params.actor,
                  null,
                  params.expectedVersion,
                );
              }

              let assigneeRole: EmployeeRole | null = null;
              if (task.currentAssigneeId) {
                const assigneeAcc = await ctx.tx.account.findUnique({
                  where: { id: task.currentAssigneeId },
                  select: { role: true },
                });
                assigneeRole = assigneeAcc?.role ?? null;
              }

              this.tasksPolicy.assertAssignerMutationAllowed(
                params.actor,
                {
                  id: task.id,
                  status: task.status,
                  currentAssignerId: task.currentAssignerId,
                  currentAssigneeId: task.currentAssigneeId,
                  currentAssigneeRole: assigneeRole,
                  version: task.version,
                },
                params.expectedVersion,
              );

              if (
                task.status !== 'ASSIGNED' &&
                task.status !== 'IN_PROGRESS' &&
                task.status !== 'REOPENED'
              ) {
                throw new TaskDeletionNotAllowedError();
              }

              if (task.version !== params.expectedVersion) {
                throw new VersionConflictError();
              }

              // Gather all participant IDs who had queries or submissions to invalidate notifications safely
              const [submissionIds, queryIds, relParticipants] =
                await Promise.all([
                  ctx.tx.completionSubmission.findMany({
                    where: { taskId: task.id },
                    select: { id: true },
                  }),
                  ctx.tx.taskQuery.findMany({
                    where: { taskId: task.id },
                    select: { id: true },
                  }),
                  ctx.tx.assignmentRelationship.findMany({
                    where: { taskId: task.id },
                    select: { assignerId: true, employeeId: true },
                  }),
                ]);

              const subIdList = submissionIds.map((s) => s.id);
              const qIdList = queryIds.map((q) => q.id);

              // Clear notification destinations referencing the deleted task, its submissions, or its queries
              await ctx.tx.notification.updateMany({
                where: {
                  OR: [
                    { destinationTaskId: task.id },
                    ...(subIdList.length
                      ? [{ destinationSubmissionId: { in: subIdList } }]
                      : []),
                    ...(qIdList.length
                      ? [{ destinationQueryId: { in: qIdList } }]
                      : []),
                  ],
                },
                data: {
                  destinationType: 'NONE',
                  destinationTaskId: null,
                  destinationSubmissionId: null,
                  destinationQueryId: null,
                  destinationRegistrationId: null,
                  destinationIdentityId: null,
                  destinationEmailChangeId: null,
                },
              });

              // Delete task (DB cascades relationships, history, submissions, queries, replies, effect_tasks)
              await ctx.tx.task.delete({
                where: { id: task.id },
              });

              // Accountability & Reconciliation Records
              const taskDeletion = await ctx.tx.taskDeletionRecord.create({
                data: {
                  deletedTaskUuid: task.id,
                  deletedTaskId: task.readableTaskId,
                  taskTitle: task.title,
                  currentAssignerId: task.currentAssignerId,
                  currentAssigneeId: task.currentAssigneeId,
                  taskStatus: task.status,
                  deletedById: params.actor.accountId,
                  deletedAt: ctx.startedAt,
                },
                select: { id: true },
              });

              await this.reconciliation.createPendingInTransaction(ctx, {
                businessEventId: operationId,
                deletionType: 'TASK',
                taskDeletionId: taskDeletion.id,
              });

              // Notify live current assignee if present
              if (task.currentAssigneeId) {
                const liveAssignee = await ctx.tx.account.findUnique({
                  where: { id: task.currentAssigneeId },
                  select: { id: true, status: true },
                });
                if (liveAssignee && liveAssignee.status === 'ACTIVE') {
                  await this.notifications.emitInTransaction(ctx, {
                    recipientAccountId: liveAssignee.id,
                    recipientIdentityId: liveAssignee.id,
                    businessEventId: operationId,
                    eventType: 'TASK_DELETED',
                    category: 'TASK_MANAGEMENT',
                    title: `Task Deleted: ${task.readableTaskId}`,
                    summary: `"${task.title}" was permanently removed by its assigner.`,
                    destinationType: 'NONE',
                  });
                }
              }

              const observerSet = new Set<string>([
                task.currentAssignerId,
                ...(task.currentAssigneeId ? [task.currentAssigneeId] : []),
                ...relParticipants.flatMap((r) => [r.assignerId, r.employeeId]),
              ]);
              const activeObservers = await ctx.tx.account.findMany({
                where: {
                  status: 'ACTIVE',
                  id: { in: Array.from(observerSet) },
                },
                select: { id: true },
              });

              const syncTargets: Array<{
                accountId: string;
                domain: SynchronizationDomain;
              }> = activeObservers.flatMap((o) => [
                { accountId: o.id, domain: 'TASKS' as const },
                { accountId: o.id, domain: 'WORKLOAD' as const },
                { accountId: o.id, domain: 'COMPLETIONS' as const },
                { accountId: o.id, domain: 'PRIVATE_QUERIES' as const },
                { accountId: o.id, domain: 'NOTIFICATIONS' as const },
              ]);
              await this.syncRevisions.incrementInTransaction(ctx, syncTargets);

              const statusPayload: OperationStatusResponse = {
                operationId,
                state: 'COMMITTED',
                resultCode: 'COMPLETED',
              };

              return {
                responseStatus: 204,
                businessEventId: operationId,
                resultReference: taskDeletion.id,
                resultType: 'TASK_DELETION',
                safeResult: statusPayload,
              };
            },
          });

          return idempOutcome.data;
        }),
    });

    if (outcome.durableConfirmed) {
      await this.transactions
        .run((ctx) =>
          this.reconciliation.markPersistedInTransaction(
            ctx,
            operationId,
            process.env.NODE_ENV === 'production'
              ? `postgres:${operationId}`
              : `journal:${operationId}`,
          ),
        )
        .catch(() => undefined);
    }

    return {
      httpStatus: outcome.durableConfirmed ? 204 : 202,
      operationStatus: outcome.operationStatus,
    };
  }
}
