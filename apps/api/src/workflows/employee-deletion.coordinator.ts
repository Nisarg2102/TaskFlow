import { ChatStore } from '@tasky/database';
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  DeleteEmployeeRequest,
  DeleteEmployeeResult,
  DeletionCandidateListResponse,
  DeletionCandidateQuery,
  DeletionMode,
  EmployeeDeletionPreview,
  EmployeeRole,
  SynchronizationDomain,
} from '@tasky/contracts';
import { calculateOffsetPaginationMeta } from '@tasky/utils';
import {
  DomainError,
  IdempotencyPayloadConflictError,
  InvalidDeletionModeError,
  InvalidTransferPlanError,
  ProtectedAccountError,
  ResourceNotFoundError,
  TransferCandidateIneligibleError,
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
import { LockOrderService } from '../infrastructure/transactions/lock-order.service';
import { TransactionCoordinator } from '../infrastructure/transactions/transaction-coordinator';
import { EmployeePreviewTokenService } from '../modules/employees/employee-preview-token.service';

@Injectable()
export class EmployeeDeletionCoordinator {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(LockOrderService) private readonly lockOrder: LockOrderService,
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
    @Inject(EmployeePreviewTokenService)
    private readonly previewTokens: EmployeePreviewTokenService,
    @Inject(ChatStore) private readonly chat: ChatStore,
  ) {}

  async previewDeletion(params: {
    readonly actor: AuthenticatedActor;
    readonly employeeId: string;
  }): Promise<EmployeeDeletionPreview> {
    const readClient = this.database.getReadClient();
    const target = await readClient.account.findUnique({
      where: { id: params.employeeId },
      select: {
        id: true,
        role: true,
        status: true,
        isSystemAccount: true,
        version: true,
      },
    });
    if (!target || target.status !== 'ACTIVE' || !target.role) {
      throw new ResourceNotFoundError(
        'EMPLOYEE_NOT_FOUND',
        'Employee not found.',
      );
    }
    if (target.isSystemAccount) {
      throw new ProtectedAccountError(
        'Protected Admin and Head accounts cannot be deleted.',
      );
    }

    const [assignedTasks, assignerTasks] = await Promise.all([
      readClient.task.findMany({
        where: {
          currentAssigneeId: target.id,
          status: { not: 'COMPLETED' },
        },
        orderBy: { id: 'asc' },
        select: {
          id: true,
          readableTaskId: true,
          title: true,
          entityName: true,
          currentAssignerId: true,
          version: true,
          currentAssigner: {
            select: {
              account: { select: { role: true } },
            },
          },
        },
      }),
      readClient.task.findMany({
        where: {
          currentAssignerId: target.id,
          status: { not: 'COMPLETED' },
        },
        orderBy: { id: 'asc' },
        select: { id: true, version: true, currentAssigneeId: true },
      }),
    ]);

    const pendingSubmissions = assignerTasks.length
      ? await readClient.completionSubmission.findMany({
          where: {
            taskId: { in: assignerTasks.map((task) => task.id) },
            status: 'PENDING',
          },
          select: { submittedById: true },
        })
      : [];
    const excludedSuccessorIds = [
      target.id,
      ...assignerTasks.flatMap((task) =>
        task.currentAssigneeId ? [task.currentAssigneeId] : [],
      ),
      ...pendingSubmissions.map((submission) => submission.submittedById),
    ];
    const eligibleManagementSuccessors = assignerTasks.length
      ? await readClient.account.findMany({
          where: {
            status: 'ACTIVE',
            role: { not: null },
            id: { notIn: excludedSuccessorIds },
          },
          select: { id: true, fullName: true, role: true },
          orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
        })
      : [];

    const headDeletingHod =
      params.actor.role === 'HEAD' && target.role === 'HOD';
    const allowedDeletionModes: DeletionMode[] = headDeletingHod
      ? ['WITHOUT_TRANSFER']
      : ['WITH_TRANSFER', 'WITHOUT_TRANSFER'];

    // API-DES-001 §73: Head deleting HOD receives aggregate counts only, never HOD task details.
    const transferTasks = headDeletingHod
      ? []
      : assignedTasks.map((t) => ({
          id: t.id,
          taskId: t.readableTaskId,
          title: t.title,
          entityName: t.entityName,
          currentAssignerId: t.currentAssignerId,
          currentAssignerRole: t.currentAssigner.account?.role ?? 'ADMIN',
        }));

    const stateDigest = this.previewTokens.computeStateDigest({
      employeeRole: target.role,
      assigned: assignedTasks.map((t) => `${t.id}:${t.version}`),
      assignerOwned: assignerTasks.map((t) => `${t.id}:${t.version}`),
    });

    const previewToken = this.previewTokens.signToken({
      op: 'EMPLOYEE_DELETE',
      actorIdentityId: params.actor.accountId,
      employeeId: target.id,
      employeeVersion: target.version,
      stateDigest,
    });

    return {
      employeeId: target.id,
      employeeRole: target.role,
      unfinishedPersonallyAssignedCount: assignedTasks.length,
      assignerTransferCount: assignerTasks.length,
      eligibleManagementSuccessors: eligibleManagementSuccessors.map(
        (employee) => ({ ...employee, role: employee.role! }),
      ),
      allowedDeletionModes,
      transferTasks,
      employeeVersion: String(target.version),
      previewToken,
    };
  }

  async listDeletionCandidates(params: {
    readonly actor: AuthenticatedActor;
    readonly employeeId: string;
    readonly query: DeletionCandidateQuery;
  }): Promise<DeletionCandidateListResponse> {
    const readClient = this.database.getReadClient();
    const target = await readClient.account.findUnique({
      where: { id: params.employeeId },
      select: {
        id: true,
        role: true,
        status: true,
        isSystemAccount: true,
      },
    });
    if (!target || target.status !== 'ACTIVE' || !target.role) {
      throw new ResourceNotFoundError(
        'EMPLOYEE_NOT_FOUND',
        'Employee not found.',
      );
    }
    if (target.isSystemAccount) {
      throw new ProtectedAccountError(
        'Protected Admin and Head accounts cannot be deleted.',
      );
    }
    if (params.actor.role === 'HEAD' && target.role === 'HOD') {
      throw new InvalidDeletionModeError(
        'Head cannot transfer tasks when deleting an HOD.',
      );
    }

    let assignerRoleForTask: EmployeeRole | null = null;
    if (params.query.taskId) {
      const task = await readClient.task.findUnique({
        where: { id: params.query.taskId },
        select: {
          currentAssigneeId: true,
          status: true,
          currentAssigner: {
            select: { account: { select: { role: true } } },
          },
        },
      });
      if (
        !task ||
        task.status === 'COMPLETED' ||
        task.currentAssigneeId !== target.id
      ) {
        throw new InvalidTransferPlanError(
          'Specified task is not eligible for deletion transfer.',
        );
      }
      assignerRoleForTask = task.currentAssigner.account?.role ?? 'ADMIN';
    }

    const allowedRoles = this.allowedReplacementRoles({
      actorRole: params.actor.role!,
      deletedRole: target.role,
      finalAssignerRole: assignerRoleForTask,
    });

    const where = {
      id: { not: target.id },
      status: 'ACTIVE' as const,
      role: { in: [...allowedRoles] },
      ...(params.query.search
        ? {
            OR: [
              {
                fullName: {
                  contains: params.query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                normalizedEmail: {
                  contains: params.query.search.toLowerCase(),
                },
              },
            ],
          }
        : {}),
    };

    const [totalItems, items] = await Promise.all([
      readClient.account.count({ where }),
      readClient.account.findMany({
        where,
        orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
        skip: (params.query.page - 1) * params.query.pageSize,
        take: params.query.pageSize,
        select: { id: true, fullName: true, email: true, role: true },
      }),
    ]);

    return {
      items: items.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        role: row.role!,
      })),
      pagination: calculateOffsetPaginationMeta(
        params.query.page,
        params.query.pageSize,
        totalItems,
      ),
    };
  }

  async executeDeletion(params: {
    readonly actor: AuthenticatedActor;
    readonly employeeId: string;
    readonly input: DeleteEmployeeRequest;
    readonly idempotencyKey?: string;
  }): Promise<{
    readonly httpStatus: 200 | 202;
    readonly result: DeleteEmployeeResult;
  }> {
    if (!params.idempotencyKey) {
      throw new DomainError({
        code: 'IDEMPOTENCY_KEY_REQUIRED',
        message: 'Idempotency-Key header is required for employee deletion.',
      });
    }

    const operation = `employees.delete.${params.employeeId}`;
    const requestFingerprint = this.fingerprints.computeFingerprint(
      operation,
      params.input,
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
      const replayed = existingReplay.safeResult as DeleteEmployeeResult;
      const status = existingReplay.responseStatus === 202 ? 202 : 200;
      return { httpStatus: status, result: replayed };
    }

    // Validate duplicate task IDs in transfer plan upfront
    const transferMap = new Map<string, string>();
    for (const item of params.input.transfers) {
      if (transferMap.has(item.taskId)) {
        throw new InvalidTransferPlanError(
          'Duplicate task entry in transfer plan.',
        );
      }
      transferMap.set(item.taskId, item.replacementEmployeeId);
    }

    if (params.input.mode === 'WITHOUT_TRANSFER' && transferMap.size > 0) {
      throw new InvalidDeletionModeError(
        'Transfer list must be empty when mode is WITHOUT_TRANSFER.',
      );
    }

    const operationId = randomUUID();
    const outcome = await this.recoveryJournal.executeProtectedOperation({
      prepareInput: {
        operationId,
        recordType: 'EMPLOYEE_DELETION',
        actorIdentityId: params.actor.accountId,
        requestDigest: requestFingerprint,
        planRevision: 1,
        planDigest: this.previewTokens.computeStateDigest({
          employeeId: params.employeeId,
          mode: params.input.mode,
          transfers: params.input.transfers,
          managementSuccessorId: params.input.managementSuccessorId,
        }),
        targetIds: [params.employeeId],
        expectedVersions: { [params.employeeId]: params.input.expectedVersion },
      },
      executeLocal: () =>
        this.transactions.run(async (ctx) => {
          const outcomeIdem = await this.idempotency.execute({
            ctx,
            actorIdentityId: params.actor.accountId,
            scopeType: 'ACCOUNT',
            scopeFingerprint: params.actor.accountId,
            operation,
            idempotencyKey: params.idempotencyKey!,
            canonicalPayload: params.input,
            revalidateAuthorization: async () => undefined,
            execute: async () => {
              const headRow = await ctx.tx.account.findFirst({
                where: {
                  role: 'HEAD',
                  isSystemAccount: true,
                  status: 'ACTIVE',
                },
                select: { id: true },
              });

              const replacementIds = Array.from(new Set(transferMap.values()));
              const accountIdsToLock = this.lockOrder.sortIdsAscending(
                Array.from(
                  new Set([
                    params.actor.accountId,
                    params.employeeId,
                    ...(headRow ? [headRow.id] : []),
                    ...(params.input.managementSuccessorId
                      ? [params.input.managementSuccessorId]
                      : []),
                    ...replacementIds,
                  ]),
                ),
              );

              const lockedAccounts = new Map<
                string,
                {
                  id: string;
                  fullName: string;
                  role: EmployeeRole | null;
                  status: string;
                  isSystemAccount: boolean;
                  version: number;
                }
              >();
              for (const id of accountIdsToLock) {
                const rows = await ctx.tx.$queryRaw<
                  Array<{
                    id: string;
                    fullName: string;
                    role: EmployeeRole | null;
                    status: string;
                    isSystemAccount: boolean;
                    version: number;
                  }>
                >`
                  SELECT
                    id,
                    full_name AS "fullName",
                    role,
                    status,
                    is_system_account AS "isSystemAccount",
                    version
                  FROM app.accounts
                  WHERE id = ${id}::uuid
                  FOR UPDATE
                `;
                if (rows[0]) lockedAccounts.set(id, rows[0]);
              }

              const target = lockedAccounts.get(params.employeeId);
              if (!target || target.status !== 'ACTIVE' || !target.role) {
                throw new ResourceNotFoundError(
                  'EMPLOYEE_NOT_FOUND',
                  'Employee not found.',
                );
              }
              if (target.isSystemAccount) {
                throw new ProtectedAccountError(
                  'Protected Admin and Head accounts cannot be deleted.',
                );
              }
              if (target.version !== params.input.expectedVersion) {
                throw new VersionConflictError();
              }

              if (
                params.actor.role === 'HEAD' &&
                target.role === 'HOD' &&
                params.input.mode === 'WITH_TRANSFER'
              ) {
                throw new InvalidDeletionModeError(
                  'Head must delete HOD accounts using WITHOUT_TRANSFER.',
                );
              }

              // Discover and lock unfinished & completed affected tasks deterministically
              const allTaskIds = await ctx.tx.$queryRaw<Array<{ id: string }>>`
                SELECT id
                FROM app.tasks
                WHERE current_assignee_id = ${target.id}::uuid
                   OR current_assigner_id = ${target.id}::uuid
                ORDER BY id ASC
              `;

              const lockedTasks: Array<{
                id: string;
                readableTaskId: string;
                title: string;
                entityName: string;
                currentAssignerId: string;
                currentAssigneeId: string | null;
                status:
                  | 'ASSIGNED'
                  | 'IN_PROGRESS'
                  | 'UNDER_REVIEW'
                  | 'REOPENED'
                  | 'COMPLETED';
                version: number;
              }> = [];
              for (const row of allTaskIds) {
                const locked = await ctx.tx.$queryRaw<
                  Array<{
                    id: string;
                    readableTaskId: string;
                    title: string;
                    entityName: string;
                    currentAssignerId: string;
                    currentAssigneeId: string | null;
                    status:
                      | 'ASSIGNED'
                      | 'IN_PROGRESS'
                      | 'UNDER_REVIEW'
                      | 'REOPENED'
                      | 'COMPLETED';
                    version: number;
                  }>
                >`
                  SELECT
                    id,
                    task_id AS "readableTaskId",
                    title,
                    entity_name AS "entityName",
                    current_assigner_id AS "currentAssignerId",
                    current_assignee_id AS "currentAssigneeId",
                    status,
                    version
                  FROM app.tasks
                  WHERE id = ${row.id}::uuid
                  FOR UPDATE
                `;
                if (locked[0]) lockedTasks.push(locked[0]);
              }

              const unfinishedAssigned = lockedTasks.filter(
                (t) =>
                  t.status !== 'COMPLETED' && t.currentAssigneeId === target.id,
              );
              const unfinishedAssignerOwned = lockedTasks.filter(
                (t) =>
                  t.status !== 'COMPLETED' && t.currentAssignerId === target.id,
              );
              const completedAssigned = lockedTasks.filter(
                (t) =>
                  t.status === 'COMPLETED' && t.currentAssigneeId === target.id,
              );

              const stateDigest = this.previewTokens.computeStateDigest({
                employeeRole: target.role,
                assigned: unfinishedAssigned.map((t) => `${t.id}:${t.version}`),
                assignerOwned: unfinishedAssignerOwned.map(
                  (t) => `${t.id}:${t.version}`,
                ),
              });
              this.previewTokens.verifyToken({
                token: params.input.previewToken,
                op: 'EMPLOYEE_DELETE',
                actorIdentityId: params.actor.accountId,
                employeeId: target.id,
                expectedVersion: params.input.expectedVersion,
                expectedStateDigest: stateDigest,
              });

              const successor = params.input.managementSuccessorId
                ? lockedAccounts.get(params.input.managementSuccessorId)
                : undefined;
              if (unfinishedAssignerOwned.length > 0) {
                if (
                  !successor ||
                  successor.status !== 'ACTIVE' ||
                  !successor.role ||
                  successor.id === target.id
                ) {
                  throw new InvalidTransferPlanError(
                    'Select an active management successor other than the deleted employee.',
                  );
                }
                if (
                  unfinishedAssignerOwned.some(
                    (task) =>
                      task.currentAssigneeId === successor.id ||
                      transferMap.get(task.id) === successor.id,
                  )
                ) {
                  throw new InvalidTransferPlanError(
                    'The management successor cannot be an assignee of a managed task.',
                  );
                }
                const pendingSelfReview =
                  await ctx.tx.completionSubmission.findFirst({
                    where: {
                      taskId: {
                        in: unfinishedAssignerOwned.map((task) => task.id),
                      },
                      status: 'PENDING',
                      submittedById: successor.id,
                    },
                    select: { id: true },
                  });
                if (pendingSelfReview) {
                  throw new InvalidTransferPlanError(
                    'The management successor cannot review their own pending completion.',
                  );
                }
              }

              const assignedIdSet = new Set(
                unfinishedAssigned.map((t) => t.id),
              );
              if (
                params.input.mode === 'WITH_TRANSFER' &&
                unfinishedAssigned.length > 0 &&
                transferMap.size === 0
              ) {
                throw new InvalidTransferPlanError(
                  'At least one eligible transfer is required in WITH_TRANSFER mode.',
                );
              }
              for (const taskId of transferMap.keys()) {
                if (!assignedIdSet.has(taskId)) {
                  throw new InvalidTransferPlanError(
                    'Transfer plan references a task that is completed or not currently assigned to this employee.',
                  );
                }
              }

              // Fetch assigner roles for tasks assigned to target
              const assignerIds = Array.from(
                new Set(unfinishedAssigned.map((t) => t.currentAssignerId)),
              );
              const assigners = assignerIds.length
                ? await ctx.tx.account.findMany({
                    where: { id: { in: assignerIds } },
                    select: { id: true, fullName: true, role: true },
                  })
                : [];
              const assignerMap = new Map(assigners.map((a) => [a.id, a]));

              // Validate every replacement employee eligibility per task
              for (const task of unfinishedAssigned) {
                const replacementId = transferMap.get(task.id);
                if (!replacementId) continue;

                if (replacementId === target.id) {
                  throw new TransferCandidateIneligibleError(
                    'Deleted employee cannot be selected as replacement.',
                  );
                }
                const replacement = lockedAccounts.get(replacementId);
                if (
                  !replacement ||
                  replacement.status !== 'ACTIVE' ||
                  !replacement.role
                ) {
                  throw new TransferCandidateIneligibleError();
                }
                if (replacement.id === task.currentAssignerId) {
                  throw new TransferCandidateIneligibleError(
                    'Current assigner cannot be assigned as replacement on the same task.',
                  );
                }
                const currentAssigner = assignerMap.get(task.currentAssignerId);
                const allowedRoles = this.allowedReplacementRoles({
                  actorRole: params.actor.role!,
                  deletedRole: target.role,
                  finalAssignerRole: currentAssigner?.role ?? 'ADMIN',
                });
                if (!allowedRoles.includes(replacement.role)) {
                  throw new TransferCandidateIneligibleError();
                }
              }

              // Track notification groups
              const transfersByReplacement = new Map<string, string[]>();
              const unassignmentsByAssigner = new Map<string, string[]>();
              const syncObserverIds = new Set<string>([params.actor.accountId]);
              let transferredTaskCount = 0;
              let unassignedTaskCount = 0;

              // 1. Handle unfinished tasks personally assigned to deleted employee
              for (const task of unfinishedAssigned) {
                syncObserverIds.add(task.currentAssignerId);
                const replacementId = transferMap.get(task.id);
                if (replacementId) {
                  const replacement = lockedAccounts.get(replacementId)!;
                  const assigner = assignerMap.get(task.currentAssignerId)!;
                  syncObserverIds.add(replacement.id);

                  if (task.status === 'UNDER_REVIEW') {
                    await ctx.tx.completionSubmission.updateMany({
                      where: { taskId: task.id, status: 'PENDING' },
                      data: {
                        status: 'SUPERSEDED',
                        supersededAt: ctx.startedAt,
                        version: { increment: 1 },
                      },
                    });
                  }

                  await ctx.tx.assignmentRelationship.updateMany({
                    where: { taskId: task.id, closedAt: null },
                    data: {
                      closedAt: ctx.startedAt,
                      closureSource: 'EMPLOYEE_DELETION_TRANSFER',
                    },
                  });

                  await ctx.tx.taskReassignmentHistory.create({
                    data: {
                      taskId: task.id,
                      previousEmployeeId: target.id,
                      replacementEmployeeId: replacement.id,
                      performedById: params.actor.accountId,
                      previousStatus: task.status,
                      source: 'EMPLOYEE_DELETION_TRANSFER',
                      createdAt: ctx.startedAt,
                    },
                  });

                  await ctx.tx.assignmentRelationship.create({
                    data: {
                      taskId: task.id,
                      assignerId: task.currentAssignerId,
                      employeeId: replacement.id,
                      createdAt: ctx.startedAt,
                      creationSource: 'EMPLOYEE_DELETION_TRANSFER',
                      assignerNameSnapshot: assigner.fullName,
                      assignerRoleSnapshot: assigner.role!,
                      employeeNameSnapshot: replacement.fullName,
                      employeeRoleSnapshot: replacement.role!,
                    },
                  });

                  await ctx.tx.task.update({
                    where: { id: task.id },
                    data: {
                      currentAssigneeId: replacement.id,
                      status: 'ASSIGNED',
                      assignedAt: ctx.startedAt,
                      lastModifiedAt: ctx.startedAt,
                      updatedAt: ctx.startedAt,
                      version: { increment: 1 },
                    },
                  });

                  transferredTaskCount += 1;
                  const list = transfersByReplacement.get(replacement.id) ?? [];
                  list.push(task.id);
                  transfersByReplacement.set(replacement.id, list);
                } else {
                  // Unassign cleanly; preserve any PENDING completion submission for DELETION_SNAPSHOT acceptance.
                  await ctx.tx.assignmentRelationship.updateMany({
                    where: { taskId: task.id, closedAt: null },
                    data: {
                      closedAt: ctx.startedAt,
                      closureSource: 'EMPLOYEE_DELETION_UNASSIGNMENT',
                    },
                  });

                  await ctx.tx.task.update({
                    where: { id: task.id },
                    data: {
                      currentAssigneeId: null,
                      lastModifiedAt: ctx.startedAt,
                      updatedAt: ctx.startedAt,
                      version: { increment: 1 },
                    },
                  });

                  unassignedTaskCount += 1;
                  const list =
                    unassignmentsByAssigner.get(task.currentAssignerId) ?? [];
                  list.push(task.id);
                  unassignmentsByAssigner.set(task.currentAssignerId, list);
                }
              }

              // 2. Transfer management responsibility to the selected successor.
              let assignerTransferCount = 0;
              const assignerTransferTaskIds: string[] = [];
              if (
                unfinishedAssignerOwned.length > 0 &&
                successor &&
                successor.role
              ) {
                syncObserverIds.add(successor.id);
                const ownedAssigneeIds = Array.from(
                  new Set(
                    unfinishedAssignerOwned
                      .map((t) => t.currentAssigneeId)
                      .filter((id): id is string => id !== null),
                  ),
                );
                const ownedAssignees = ownedAssigneeIds.length
                  ? await ctx.tx.account.findMany({
                      where: { id: { in: ownedAssigneeIds } },
                      select: { id: true, fullName: true, role: true },
                    })
                  : [];
                const ownedAssigneeMap = new Map(
                  ownedAssignees.map((a) => [a.id, a]),
                );

                for (const task of unfinishedAssignerOwned) {
                  if (task.currentAssigneeId) {
                    syncObserverIds.add(task.currentAssigneeId);
                    await ctx.tx.assignmentRelationship.updateMany({
                      where: { taskId: task.id, closedAt: null },
                      data: {
                        closedAt: ctx.startedAt,
                        closureSource: 'ASSIGNER_TRANSFER',
                      },
                    });
                    const assignee = ownedAssigneeMap.get(
                      task.currentAssigneeId,
                    );
                    if (assignee && assignee.role) {
                      await ctx.tx.assignmentRelationship.create({
                        data: {
                          taskId: task.id,
                          assignerId: successor.id,
                          employeeId: assignee.id,
                          createdAt: ctx.startedAt,
                          creationSource: 'ASSIGNER_TRANSFER',
                          assignerNameSnapshot: successor.fullName,
                          assignerRoleSnapshot: successor.role,
                          employeeNameSnapshot: assignee.fullName,
                          employeeRoleSnapshot: assignee.role,
                        },
                      });
                    }
                  }

                  await ctx.tx.task.update({
                    where: { id: task.id },
                    data: {
                      currentAssignerId: successor.id,
                      assignerResponsibilitySince: ctx.startedAt,
                      lastModifiedAt: ctx.startedAt,
                      updatedAt: ctx.startedAt,
                      version: { increment: 1 },
                    },
                  });

                  assignerTransferCount += 1;
                  assignerTransferTaskIds.push(task.id);
                }
              }

              // 3. Invalidate pending security artifacts, delete live auth/account row, then mark permanent identity deleted
              await ctx.tx.emailChangeRequest.updateMany({
                where: { targetIdentityId: target.id, status: 'PENDING' },
                data: {
                  status: 'INVALIDATED',
                  invalidatedAt: ctx.startedAt,
                  version: { increment: 1 },
                },
              });
              await ctx.tx.otpChallenge.updateMany({
                where: { accountIdentityId: target.id, status: 'ACTIVE' },
                data: {
                  status: 'INVALIDATED',
                  invalidatedAt: ctx.startedAt,
                },
              });
              await ctx.tx.emailOutbox.updateMany({
                where: {
                  recipientIdentityId: target.id,
                  status: { in: ['PENDING', 'RETRY_SCHEDULED'] },
                },
                data: {
                  status: 'CANCELLED',
                  lastErrorCode: 'EMPLOYEE_DELETED',
                  terminalAt: ctx.startedAt,
                  protectedPayload: null,
                  nextAttemptAt: null,
                  updatedAt: ctx.startedAt,
                },
              });

              await ctx.tx.session.deleteMany({
                where: { accountId: target.id },
              });
              await ctx.tx.passwordCredential.deleteMany({
                where: { accountId: target.id },
              });
              await ctx.tx.googleIdentity.deleteMany({
                where: { accountId: target.id },
              });
              await ctx.tx.synchronizationRevision.deleteMany({
                where: { accountId: target.id },
              });
              await ctx.tx.notification.deleteMany({
                where: { recipientAccountId: target.id },
              });
              await ctx.tx.account.delete({
                where: { id: target.id },
              });

              await ctx.tx.accountIdentity.update({
                where: { id: target.id },
                data: {
                  deletedAt: ctx.startedAt,
                  historicalName: target.fullName,
                  historicalRole: target.role,
                  historicalCapturedAt: ctx.startedAt,
                },
              });

              // 4. Maintain completed tasks assigned to deleted identity under narrow trigger exception (migration 0003 lines 609-700)
              for (const cTask of completedAssigned) {
                await ctx.tx.$executeRaw`
                  UPDATE app.assignment_relationships
                  SET closed_at = ${ctx.startedAt},
                      closure_source = 'COMPLETED_ASSIGNEE_DELETION'
                  WHERE task_id = ${cTask.id}::uuid
                    AND employee_id = ${target.id}::uuid
                    AND closed_at IS NULL
                `;
                await ctx.tx.$executeRaw`
                  UPDATE app.tasks
                  SET current_assignee_id = NULL,
                      version = version + 1,
                      updated_at = ${ctx.startedAt}
                  WHERE id = ${cTask.id}::uuid
                `;
              }

              // 5. Accountability + Local Reconciliation
              const deletionRecord = await ctx.tx.employeeDeletionRecord.create(
                {
                  data: {
                    deletedIdentityId: target.id,
                    employeeName: target.fullName,
                    employeeRole: target.role,
                    deletedById: params.actor.accountId,
                    transferredTaskCount,
                    unassignedTaskCount,
                    assignerTransferCount,
                    deletedAt: ctx.startedAt,
                  },
                  select: { id: true },
                },
              );

              await this.reconciliation.createPendingInTransaction(ctx, {
                businessEventId: operationId,
                deletionType: 'EMPLOYEE',
                employeeDeletionId: deletionRecord.id,
              });

              // 6. Notifications & Synchronization Revisions
              for (const [replacementId, taskIds] of transfersByReplacement) {
                const isSingle = taskIds.length === 1;
                await this.notifications.emitInTransaction(ctx, {
                  recipientAccountId: replacementId,
                  recipientIdentityId: replacementId,
                  businessEventId: operationId,
                  eventType: 'EMPLOYEE_DELETION_TASK_TRANSFER',
                  category: 'TASK_MANAGEMENT',
                  title: isSingle
                    ? 'Task Transferred Following Employee Deletion'
                    : `${taskIds.length} Tasks Transferred Following Employee Deletion`,
                  summary: `${taskIds.length} task(s) from ${target.fullName} were assigned to you.`,
                  destinationType: isSingle ? 'TASK' : 'TASK_COLLECTION',
                  destinationTaskId: isSingle ? taskIds[0] : null,
                  affectedCount: isSingle ? null : taskIds.length,
                  affectedTaskIds: taskIds,
                });
              }

              for (const [assignerId, taskIds] of unassignmentsByAssigner) {
                const isSingle = taskIds.length === 1;
                await this.notifications.emitInTransaction(ctx, {
                  recipientAccountId: assignerId,
                  recipientIdentityId: assignerId,
                  businessEventId: operationId,
                  eventType: 'EMPLOYEE_DELETION_TASK_UNASSIGNMENT',
                  category: 'TASK_MANAGEMENT',
                  title: isSingle
                    ? 'Task Requires Recovery After Employee Deletion'
                    : `${taskIds.length} Tasks Require Recovery After Employee Deletion`,
                  summary: `${target.fullName} was deleted. ${taskIds.length} task(s) now require reassignment recovery.`,
                  destinationType: isSingle ? 'TASK' : 'TASK_COLLECTION',
                  destinationTaskId: isSingle ? taskIds[0] : null,
                  affectedCount: isSingle ? null : taskIds.length,
                  affectedTaskIds: taskIds,
                });
              }

              if (assignerTransferCount > 0 && successor) {
                await this.notifications.emitInTransaction(ctx, {
                  recipientAccountId: successor.id,
                  recipientIdentityId: successor.id,
                  businessEventId: operationId,
                  eventType: 'ASSIGNER_RESPONSIBILITIES_TRANSFERRED',
                  category: 'TASK_MANAGEMENT',
                  title: 'Assigner Responsibilities Transferred',
                  summary: `${assignerTransferCount} unfinished task(s) from deleted employee ${target.fullName} transferred to you.`,
                  destinationType: 'TASK_COLLECTION',
                  affectedCount: assignerTransferCount,
                  affectedTaskIds: assignerTransferTaskIds,
                });
              }

              const managers = await ctx.tx.account.findMany({
                where: { status: 'ACTIVE', role: { in: ['ADMIN', 'HEAD'] } },
                select: { id: true },
              });
              const managerIds = managers.map((m) => m.id);
              const syncTargets: Array<{
                accountId: string;
                domain: SynchronizationDomain;
              }> = [
                ...managerIds.map((id) => ({
                  accountId: id,
                  domain: 'EMPLOYEES' as const,
                })),
                ...Array.from(syncObserverIds).flatMap((id) => [
                  { accountId: id, domain: 'TASKS' as const },
                  { accountId: id, domain: 'WORKLOAD' as const },
                  { accountId: id, domain: 'COMPLETIONS' as const },
                  { accountId: id, domain: 'NOTIFICATIONS' as const },
                ]),
              ];
              await this.syncRevisions.incrementInTransaction(ctx, syncTargets);

              const resultPayload: DeleteEmployeeResult = {
                deletedEmployeeId: target.id,
                transferredTaskCount,
                unassignedTaskCount,
                assignerTransferCount,
                operationId,
                state: 'COMMITTED',
                resultCode: 'COMPLETED',
              };

              return {
                responseStatus: 200,
                businessEventId: operationId,
                resultReference: deletionRecord.id,
                resultType: 'EMPLOYEE_DELETION',
                safeResult: resultPayload,
              };
            },
          });

          return outcomeIdem.data;
        }),
    });

    // Cleanup failure cannot roll back an already committed account deletion.
    if (this.chat.enabled)
      await this.chat
        .purge(params.employeeId)
        .catch(() => console.warn('Chat purge pending worker reconciliation'));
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

    const finalResult: DeleteEmployeeResult = {
      ...outcome.localResult,
      state: outcome.operationStatus.state,
      resultCode: outcome.operationStatus.resultCode,
    };

    return {
      httpStatus: outcome.httpStatus,
      result: finalResult,
    };
  }

  private allowedReplacementRoles(params: {
    readonly actorRole: EmployeeRole;
    readonly deletedRole: EmployeeRole;
    readonly finalAssignerRole: EmployeeRole | null;
  }): readonly EmployeeRole[] {
    if (params.actorRole === 'HEAD') {
      return params.deletedRole === 'MEMBER' ? ['MEMBER'] : [];
    }
    // Acting Admin
    if (params.deletedRole === 'HOD') {
      return ['HOD', 'MEMBER'];
    }
    if (params.finalAssignerRole === 'ADMIN') {
      return ['HOD', 'MEMBER'];
    }
    return ['MEMBER'];
  }
}
