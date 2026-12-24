import { deadlineChange } from '../tasks/deadline';
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  AcceptCompletionRequest,
  CompletionHistoryResponse,
  CompletionSubmissionItem,
  EmployeeRole,
  RejectCompletionRequest,
  SubmitCompletionRequest,
  SubmitCompletionResponse,
  SynchronizationDomain,
} from '@tasky/contracts';
import type { TransactionContext } from '@tasky/database';
import {
  CompletionAlreadyPendingError,
  CompletionAlreadyReviewedError,
  CompletionSubmissionNotAllowedError,
  ForbiddenError,
  HistoryEvidenceMissingError,
  ResourceNotFoundError,
  SubmissionNotActiveError,
  TaskCompletedImmutableError,
  VersionConflictError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { IdempotencyService } from '../../infrastructure/idempotency/idempotency.service';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { LockOrderService } from '../../infrastructure/transactions/lock-order.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { TasksPolicy } from '../tasks/tasks.policy';

@Injectable()
export class CompletionsService {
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
    @Inject(TasksPolicy) private readonly tasksPolicy: TasksPolicy,
  ) {}

  async submitCompletion(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly input: SubmitCompletionRequest;
    readonly idempotencyKey?: string;
  }): Promise<SubmitCompletionResponse> {
    return this.transactions.run(async (ctx) => {
      const executeSubmit = async (): Promise<SubmitCompletionResponse> => {
        const task = await this.lockAndAuthorizeTaskRead(
          ctx,
          params.actor,
          params.taskId,
        );
        if (task.status === 'COMPLETED') {
          throw new TaskCompletedImmutableError();
        }
        if (task.currentAssigneeId !== params.actor.accountId) {
          throw new ForbiddenError(
            'Only the currently assigned employee can submit completion.',
          );
        }
        if (task.status === 'UNDER_REVIEW') {
          throw new CompletionAlreadyPendingError();
        }
        if (task.status !== 'IN_PROGRESS') {
          throw new CompletionSubmissionNotAllowedError();
        }
        if (task.version !== params.input.expectedVersion) {
          throw new VersionConflictError();
        }

        const openRel = await ctx.tx.assignmentRelationship.findFirst({
          where: {
            taskId: task.id,
            employeeId: params.actor.accountId,
            closedAt: null,
          },
          select: { id: true },
        });
        if (!openRel) {
          throw new CompletionSubmissionNotAllowedError(
            'No active assignment relationship exists for completion submission.',
          );
        }

        const priorRejectedCount = await ctx.tx.completionSubmission.count({
          where: { taskId: task.id, status: 'REJECTED' },
        });

        const submission = await ctx.tx.completionSubmission.create({
          data: {
            taskId: task.id,
            assignmentRelationshipId: openRel.id,
            submittedById: params.actor.accountId,
            remarks: params.input.remarks.trim(),
            status: 'PENDING',
            submittedAt: new Date(),
            version: 1,
          },
        });

        await ctx.tx.task.update({
          where: { id: task.id },
          data: {
            status: 'UNDER_REVIEW',
            lastModifiedAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        await this.notifications.emitInTransaction(ctx, {
          recipientAccountId: task.currentAssignerId,
          recipientIdentityId: task.currentAssignerId,
          businessEventId: randomUUID(),
          eventType:
            priorRejectedCount > 0
              ? 'COMPLETION_RESUBMITTED'
              : 'COMPLETION_SUBMITTED',
          category: 'COMPLETION_VERIFICATION',
          title: `Completion Submitted: ${task.readableTaskId}`,
          summary: `${task.entityName} — ${task.title} awaits verification.`,
          destinationType: 'COMPLETION',
          destinationSubmissionId: submission.id,
        });

        await this.syncCompletionObservers(ctx, [
          task.currentAssignerId,
          params.actor.accountId,
        ]);

        return {
          submissionId: submission.id,
          status: submission.status,
          taskStatus: 'UNDER_REVIEW',
          deadlineAtSubmission:
            submission.deadlineAtSubmission?.toISOString() ?? null,
          deadlineTimeliness: submission.deadlineTimeliness,
          submittedAt: submission.submittedAt.toISOString(),
          taskVersion: String(task.version + 1),
        };
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `completions.submit.${params.taskId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const res = await executeSubmit();
            return {
              responseStatus: 201,
              resultReference: res.submissionId,
              resultType: 'COMPLETION_SUBMISSION',
              safeResult: res,
            };
          },
        });
        return outcome.data;
      }

      return executeSubmit();
    });
  }

  async listCompletions(
    actor: AuthenticatedActor,
    taskId: string,
  ): Promise<CompletionHistoryResponse> {
    await this.assertTaskVisible(actor, taskId);
    const rows = await this.database
      .getReadClient()
      .completionSubmission.findMany({
        where: { taskId },
        orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
        include: {
          submittedBy: {
            select: {
              id: true,
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              account: { select: { fullName: true, role: true } },
            },
          },
          reviewedBy: {
            select: {
              id: true,
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              account: { select: { fullName: true, role: true } },
            },
          },
        },
      });

    return {
      items: rows.map((row) => this.mapSubmission(row)),
    };
  }

  async getCompletionDetail(
    actor: AuthenticatedActor,
    taskId: string,
    submissionId: string,
  ): Promise<CompletionSubmissionItem> {
    await this.assertTaskVisible(actor, taskId);
    const row = await this.database
      .getReadClient()
      .completionSubmission.findUnique({
        where: { id: submissionId },
        include: {
          submittedBy: {
            select: {
              id: true,
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              account: { select: { fullName: true, role: true } },
            },
          },
          reviewedBy: {
            select: {
              id: true,
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              account: { select: { fullName: true, role: true } },
            },
          },
        },
      });

    if (!row || row.taskId !== taskId) {
      throw new ResourceNotFoundError(
        'SUBMISSION_NOT_FOUND',
        'Completion submission not found.',
      );
    }
    return this.mapSubmission(row);
  }

  async acceptCompletion(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly submissionId: string;
    readonly input: AcceptCompletionRequest;
    readonly idempotencyKey?: string;
  }): Promise<CompletionSubmissionItem> {
    return this.transactions.run(async (ctx) => {
      const executeAccept = async (): Promise<CompletionSubmissionItem> => {
        // Lock reviewer identity, task, and submission consistently; discover submitter id first
        const preSub = await ctx.tx.completionSubmission.findUnique({
          where: { id: params.submissionId },
          select: { taskId: true, submittedById: true },
        });
        if (!preSub || preSub.taskId !== params.taskId) {
          throw new ResourceNotFoundError(
            'SUBMISSION_NOT_FOUND',
            'Completion submission not found.',
          );
        }

        const identityIds = this.lockOrder.sortIdsAscending(
          Array.from(new Set([params.actor.accountId, preSub.submittedById])),
        );
        // Take every identity lock before any account lock. These snapshots
        // need protection from updates/deletes but do not change account keys.
        // Permit concurrent foreign-key checks by other task transactions.
        const orderedIds = JSON.stringify(identityIds);
        await ctx.tx.$queryRaw`
          SELECT id FROM app.account_identities
          WHERE id IN (SELECT value::uuid FROM jsonb_array_elements_text(${orderedIds}::jsonb))
          ORDER BY id FOR NO KEY UPDATE
        `;
        await ctx.tx.$queryRaw`
          SELECT id FROM app.accounts
          WHERE id IN (SELECT value::uuid FROM jsonb_array_elements_text(${orderedIds}::jsonb))
          ORDER BY id FOR NO KEY UPDATE
        `;

        const task = await this.lockAndAuthorizeTaskRead(
          ctx,
          params.actor,
          params.taskId,
        );
        if (task.status === 'COMPLETED') {
          throw new TaskCompletedImmutableError();
        }
        if (task.currentAssignerId !== params.actor.accountId) {
          throw new ForbiddenError(
            'Only the current assigner may accept completion.',
          );
        }
        if (task.version !== params.input.expectedTaskVersion) {
          throw new VersionConflictError();
        }

        const lockedSubRows = await ctx.tx.$queryRaw<
          Array<{
            id: string;
            taskId: string;
            assignmentRelationshipId: string;
            submittedById: string;
            status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'SUPERSEDED';
            version: number;
          }>
        >`
          SELECT
            id,
            task_id AS "taskId",
            assignment_relationship_id AS "assignmentRelationshipId",
            submitted_by_id AS "submittedById",
            status,
            version
          FROM app.completion_submissions
          WHERE id = ${params.submissionId}::uuid
          FOR UPDATE
        `;
        const sub = lockedSubRows[0];
        if (!sub || sub.taskId !== task.id) {
          throw new ResourceNotFoundError(
            'SUBMISSION_NOT_FOUND',
            'Completion submission not found.',
          );
        }
        if (sub.status === 'ACCEPTED' || sub.status === 'REJECTED') {
          throw new CompletionAlreadyReviewedError();
        }
        if (sub.status !== 'PENDING' || task.status !== 'UNDER_REVIEW') {
          throw new SubmissionNotActiveError();
        }
        if (sub.version !== params.input.expectedSubmissionVersion) {
          throw new VersionConflictError();
        }

        const rel = await ctx.tx.assignmentRelationship.findUniqueOrThrow({
          where: { id: sub.assignmentRelationshipId },
          select: {
            assignerNameSnapshot: true,
            assignerRoleSnapshot: true,
          },
        });

        const reviewer = await ctx.tx.account.findUniqueOrThrow({
          where: { id: params.actor.accountId },
          select: { fullName: true, role: true },
        });
        if (!reviewer.role) {
          throw new ForbiddenError();
        }

        // Capture submitter snapshot: LIVE_AT_ACCEPTANCE if account is live, or DELETION_SNAPSHOT if deleted (CR-001).
        const submitterAccount = await ctx.tx.account.findUnique({
          where: { id: sub.submittedById },
          select: { fullName: true, role: true },
        });

        let completedEmployeeName: string;
        let completedEmployeeRole: EmployeeRole;
        let employeeSnapshotAt: Date;
        let employeeSnapshotSource: 'LIVE_AT_ACCEPTANCE' | 'DELETION_SNAPSHOT';

        if (submitterAccount && submitterAccount.role) {
          completedEmployeeName = submitterAccount.fullName;
          completedEmployeeRole = submitterAccount.role;
          employeeSnapshotAt = ctx.startedAt;
          employeeSnapshotSource = 'LIVE_AT_ACCEPTANCE';
        } else {
          const deletedIdentity = await ctx.tx.accountIdentity.findUnique({
            where: { id: sub.submittedById },
            select: {
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              historicalCapturedAt: true,
            },
          });
          if (
            !deletedIdentity ||
            !deletedIdentity.deletedAt ||
            !deletedIdentity.historicalName ||
            !deletedIdentity.historicalRole ||
            !deletedIdentity.historicalCapturedAt
          ) {
            throw new HistoryEvidenceMissingError();
          }
          completedEmployeeName = deletedIdentity.historicalName;
          completedEmployeeRole = deletedIdentity.historicalRole;
          employeeSnapshotAt = deletedIdentity.historicalCapturedAt;
          employeeSnapshotSource = 'DELETION_SNAPSHOT';
        }

        await ctx.tx.completionSubmission.update({
          where: { id: sub.id },
          data: {
            status: 'ACCEPTED',
            reviewedById: params.actor.accountId,
            reviewedAt: ctx.startedAt,
            version: { increment: 1 },
            completedEmployeeName,
            completedEmployeeRole,
            employeeSnapshotAt,
            employeeSnapshotSource,
            assignerNameSnapshot: rel.assignerNameSnapshot,
            assignerRoleSnapshot: rel.assignerRoleSnapshot,
            reviewerNameSnapshot: reviewer.fullName,
            reviewerRoleSnapshot: reviewer.role,
          },
        });

        await ctx.tx.task.update({
          where: { id: task.id },
          data: {
            status: 'COMPLETED',
            lastModifiedAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        if (submitterAccount) {
          await this.notifications.emitInTransaction(ctx, {
            recipientAccountId: sub.submittedById,
            recipientIdentityId: sub.submittedById,
            businessEventId: randomUUID(),
            eventType: 'COMPLETION_ACCEPTED',
            category: 'COMPLETION_VERIFICATION',
            title: `Completion Accepted: ${task.readableTaskId}`,
            summary: `${task.entityName} — ${task.title} has been marked completed.`,
            destinationType: 'TASK',
            destinationTaskId: task.id,
          });
        }

        await this.syncCompletionObservers(ctx, [
          params.actor.accountId,
          ...(submitterAccount ? [sub.submittedById] : []),
        ]);

        const refreshed = await ctx.tx.completionSubmission.findUniqueOrThrow({
          where: { id: sub.id },
          include: {
            submittedBy: {
              select: {
                id: true,
                deletedAt: true,
                historicalName: true,
                historicalRole: true,
                account: { select: { fullName: true, role: true } },
              },
            },
            reviewedBy: {
              select: {
                id: true,
                deletedAt: true,
                historicalName: true,
                historicalRole: true,
                account: { select: { fullName: true, role: true } },
              },
            },
          },
        });
        return this.mapSubmission(refreshed);
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `completions.accept.${params.taskId}.${params.submissionId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const detail = await executeAccept();
            return {
              responseStatus: 200,
              resultReference: detail.id,
              resultType: 'COMPLETION_SUBMISSION',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeAccept();
    });
  }

  async rejectCompletion(params: {
    readonly actor: AuthenticatedActor;
    readonly taskId: string;
    readonly submissionId: string;
    readonly input: RejectCompletionRequest;
    readonly idempotencyKey?: string;
  }): Promise<CompletionSubmissionItem> {
    return this.transactions.run(async (ctx) => {
      const executeReject = async (): Promise<CompletionSubmissionItem> => {
        const task = await this.lockAndAuthorizeTaskRead(
          ctx,
          params.actor,
          params.taskId,
        );
        if (task.status === 'COMPLETED') {
          throw new TaskCompletedImmutableError();
        }
        if (task.currentAssignerId !== params.actor.accountId) {
          throw new ForbiddenError(
            'Only the current assigner may reject completion.',
          );
        }
        if (task.version !== params.input.expectedTaskVersion) {
          throw new VersionConflictError();
        }

        const lockedSubRows = await ctx.tx.$queryRaw<
          Array<{
            id: string;
            taskId: string;
            submittedById: string;
            status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'SUPERSEDED';
            version: number;
          }>
        >`
          SELECT
            id,
            task_id AS "taskId",
            submitted_by_id AS "submittedById",
            status,
            version
          FROM app.completion_submissions
          WHERE id = ${params.submissionId}::uuid
          FOR UPDATE
        `;
        const sub = lockedSubRows[0];
        if (!sub || sub.taskId !== task.id) {
          throw new ResourceNotFoundError(
            'SUBMISSION_NOT_FOUND',
            'Completion submission not found.',
          );
        }
        if (sub.status === 'ACCEPTED' || sub.status === 'REJECTED') {
          throw new CompletionAlreadyReviewedError();
        }
        if (sub.status !== 'PENDING' || task.status !== 'UNDER_REVIEW') {
          throw new SubmissionNotActiveError();
        }
        if (sub.version !== params.input.expectedSubmissionVersion) {
          throw new VersionConflictError();
        }

        const reviewer = await ctx.tx.account.findUniqueOrThrow({
          where: { id: params.actor.accountId },
          select: { fullName: true, role: true },
        });

        await ctx.tx.completionSubmission.update({
          where: { id: sub.id },
          data: {
            status: 'REJECTED',
            reviewedById: params.actor.accountId,
            reviewedAt: ctx.startedAt,
            rejectionInstructions: params.input.instructions.trim(),
            version: { increment: 1 },
            reviewerNameSnapshot: reviewer.fullName,
            reviewerRoleSnapshot: reviewer.role!,
          },
        });

        // Preserves currentAssigneeId (stays null if unassigned before review per API §95)
        await ctx.tx.task.update({
          where: { id: task.id },
          data: {
            ...deadlineChange(
              task,
              params.actor.accountId,
              params.input.deadlineAt,
              'reject',
            ),
            status: 'REOPENED',
            lastModifiedAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        if (task.currentAssigneeId) {
          await this.notifications.emitInTransaction(ctx, {
            recipientAccountId: task.currentAssigneeId,
            recipientIdentityId: task.currentAssigneeId,
            businessEventId: randomUUID(),
            eventType: 'COMPLETION_REJECTED',
            category: 'COMPLETION_VERIFICATION',
            title: `Completion Reopened: ${task.readableTaskId}`,
            summary: `${task.entityName} — ${task.title} requires updates and reopening.`,
            destinationType: 'COMPLETION',
            destinationSubmissionId: sub.id,
          });
        }

        await this.syncCompletionObservers(ctx, [
          params.actor.accountId,
          ...(task.currentAssigneeId ? [task.currentAssigneeId] : []),
        ]);

        const refreshed = await ctx.tx.completionSubmission.findUniqueOrThrow({
          where: { id: sub.id },
          include: {
            submittedBy: {
              select: {
                id: true,
                deletedAt: true,
                historicalName: true,
                historicalRole: true,
                account: { select: { fullName: true, role: true } },
              },
            },
            reviewedBy: {
              select: {
                id: true,
                deletedAt: true,
                historicalName: true,
                historicalRole: true,
                account: { select: { fullName: true, role: true } },
              },
            },
          },
        });
        return this.mapSubmission(refreshed);
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `completions.reject.${params.taskId}.${params.submissionId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const detail = await executeReject();
            return {
              responseStatus: 200,
              resultReference: detail.id,
              resultType: 'COMPLETION_SUBMISSION',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeReject();
    });
  }

  private async assertTaskVisible(
    actor: AuthenticatedActor,
    taskId: string,
  ): Promise<void> {
    const task = await this.database.getReadClient().task.findUnique({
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
      return;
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
  }

  private async lockAndAuthorizeTaskRead(
    ctx: TransactionContext,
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

  private async syncCompletionObservers(
    ctx: TransactionContext,
    participantIds: readonly string[],
  ): Promise<void> {
    const observers = await ctx.tx.account.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          { id: { in: [...participantIds] } },
          { role: { in: ['ADMIN', 'HEAD', 'HOD'] } },
        ],
      },
      select: { id: true },
    });

    const domains: SynchronizationDomain[] = [
      'TASKS',
      'WORKLOAD',
      'COMPLETIONS',
      'NOTIFICATIONS',
    ];
    await this.syncRevisions.incrementInTransaction(
      ctx,
      observers.flatMap((o) =>
        domains.map((domain) => ({ accountId: o.id, domain })),
      ),
    );
  }

  private mapSubmission(row: {
    id: string;
    taskId: string;
    assignmentRelationshipId: string;
    submittedById: string;
    remarks: string;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'SUPERSEDED';
    deadlineAtSubmission: Date | null;
    deadlineTimeliness: string;
    submittedAt: Date;
    reviewedById: string | null;
    reviewedAt: Date | null;
    rejectionInstructions: string | null;
    supersededAt: Date | null;
    version: number;
    completedEmployeeName: string | null;
    completedEmployeeRole: EmployeeRole | null;
    reviewerNameSnapshot: string | null;
    reviewerRoleSnapshot: EmployeeRole | null;
    submittedBy: {
      deletedAt: Date | null;
      historicalName: string | null;
      historicalRole: EmployeeRole | null;
      account: { fullName: string; role: EmployeeRole | null } | null;
    };
    reviewedBy: {
      deletedAt: Date | null;
      historicalName: string | null;
      historicalRole: EmployeeRole | null;
      account: { fullName: string; role: EmployeeRole | null } | null;
    } | null;
  }): CompletionSubmissionItem {
    const submitterName =
      row.completedEmployeeName ??
      row.submittedBy.account?.fullName ??
      row.submittedBy.historicalName ??
      'Deleted Employee';
    const submitterRole =
      row.completedEmployeeRole ??
      row.submittedBy.account?.role ??
      row.submittedBy.historicalRole ??
      null;

    const reviewerName =
      row.reviewerNameSnapshot ??
      row.reviewedBy?.account?.fullName ??
      row.reviewedBy?.historicalName ??
      'Reviewer';
    const reviewerRole =
      row.reviewerRoleSnapshot ??
      row.reviewedBy?.account?.role ??
      row.reviewedBy?.historicalRole ??
      null;

    return {
      id: row.id,
      taskId: row.taskId,
      assignmentRelationshipId: row.assignmentRelationshipId,
      submittedBy: {
        id: row.submittedById,
        fullName: submitterName,
        role: submitterRole,
        isDeleted: row.submittedBy.deletedAt !== null,
      },
      remarks: row.remarks,
      status: row.status,
      deadlineAtSubmission: row.deadlineAtSubmission?.toISOString() ?? null,
      deadlineTimeliness: row.deadlineTimeliness,
      submittedAt: row.submittedAt.toISOString(),
      reviewedBy: row.reviewedById
        ? {
            id: row.reviewedById,
            fullName: reviewerName,
            role: reviewerRole,
            isDeleted: row.reviewedBy?.deletedAt !== null,
          }
        : null,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      rejectionInstructions: row.rejectionInstructions,
      supersededAt: row.supersededAt ? row.supersededAt.toISOString() : null,
      version: String(row.version),
    };
  }
}
