import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  EmployeeRole,
  ExecuteRoleChangeRequest,
  RoleChangePreview,
  SynchronizationDomain,
} from '@tasky/contracts';
import type { AuthenticatedActor } from '../common/policies/authorization-context';
import {
  InvalidRoleTransitionError,
  ProtectedAccountError,
  ResourceNotFoundError,
  RoleChangeBlockedError,
  VersionConflictError,
} from '../common/errors';
import { DatabaseService } from '../infrastructure/database/database.service';
import { NotificationEventService } from '../infrastructure/notifications/notification-event.service';
import { RecoveryJournalCoordinator } from '../infrastructure/recovery-journal/recovery-journal-coordinator';
import { SynchronizationRevisionService } from '../infrastructure/synchronization/synchronization-revision.service';
import { LockOrderService } from '../infrastructure/transactions/lock-order.service';
import { TransactionCoordinator } from '../infrastructure/transactions/transaction-coordinator';
import { EmployeePreviewTokenService } from '../modules/employees/employee-preview-token.service';

@Injectable()
export class RoleChangeCoordinator {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(LockOrderService) private readonly lockOrder: LockOrderService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(RecoveryJournalCoordinator)
    private readonly recoveryJournal: RecoveryJournalCoordinator,
    @Inject(EmployeePreviewTokenService)
    private readonly previewTokens: EmployeePreviewTokenService,
  ) {}

  async previewRoleChange(params: {
    readonly actor: AuthenticatedActor;
    readonly employeeId: string;
    readonly targetRole: 'HOD' | 'MEMBER';
  }): Promise<RoleChangePreview> {
    const readClient = this.database.getReadClient();
    const account = await readClient.account.findUnique({
      where: { id: params.employeeId },
      select: {
        id: true,
        role: true,
        status: true,
        isSystemAccount: true,
        version: true,
      },
    });

    if (!account || account.status !== 'ACTIVE' || !account.role) {
      throw new ResourceNotFoundError(
        'EMPLOYEE_NOT_FOUND',
        'Employee not found.',
      );
    }
    if (account.isSystemAccount) {
      throw new ProtectedAccountError(
        'Protected Admin and Head accounts cannot change roles.',
      );
    }
    if (
      (account.role !== 'HOD' && account.role !== 'MEMBER') ||
      account.role === params.targetRole
    ) {
      throw new InvalidRoleTransitionError();
    }

    const [assignedTasks, assignerTasks] = await Promise.all([
      readClient.task.findMany({
        where: {
          currentAssigneeId: account.id,
          status: { not: 'COMPLETED' },
        },
        orderBy: { id: 'asc' },
        select: { id: true, version: true },
      }),
      readClient.task.findMany({
        where: {
          currentAssignerId: account.id,
          status: { not: 'COMPLETED' },
        },
        orderBy: { id: 'asc' },
        select: { id: true, version: true },
      }),
    ]);

    const assignerTransferCount =
      account.role === 'HOD' && params.targetRole === 'MEMBER'
        ? assignerTasks.length
        : 0;

    const stateDigest = this.previewTokens.computeStateDigest({
      currentRole: account.role,
      targetRole: params.targetRole,
      assigned: assignedTasks.map((t) => `${t.id}:${t.version}`),
      assignerOwned: assignerTasks.map((t) => `${t.id}:${t.version}`),
    });

    const previewToken = this.previewTokens.signToken({
      op: 'ROLE_CHANGE',
      actorIdentityId: params.actor.accountId,
      employeeId: account.id,
      employeeVersion: account.version,
      targetRole: params.targetRole,
      stateDigest,
    });

    return {
      currentRole: account.role,
      targetRole: params.targetRole,
      canChange: assignedTasks.length === 0,
      unfinishedPersonallyAssignedCount: assignedTasks.length,
      assignerTransferCount,
      employeeVersion: String(account.version),
      previewToken,
    };
  }

  async executeRoleChange(params: {
    readonly actor: AuthenticatedActor;
    readonly employeeId: string;
    readonly input: ExecuteRoleChangeRequest;
  }): Promise<{
    readonly employeeId: string;
    readonly previousRole: EmployeeRole;
    readonly currentRole: EmployeeRole;
    readonly assignerTransferCount: number;
    readonly version: string;
  }> {
    const operationId = randomUUID();
    const requestDigest = this.previewTokens.computeStateDigest({
      employeeId: params.employeeId,
      targetRole: params.input.targetRole,
      expectedVersion: params.input.expectedVersion,
    });

    const outcome = await this.recoveryJournal.executeProtectedOperation({
      prepareInput: {
        operationId,
        recordType: 'SECURITY_STATE_CHANGE',
        actorIdentityId: params.actor.accountId,
        requestDigest,
        planRevision: 1,
        planDigest: requestDigest,
        targetIds: [params.employeeId],
        expectedVersions: { [params.employeeId]: params.input.expectedVersion },
      },
      executeLocal: () =>
        this.transactions.run(async (ctx) => {
          const headAccount = await ctx.tx.account.findFirst({
            where: { role: 'HEAD', isSystemAccount: true, status: 'ACTIVE' },
            select: { id: true },
          });

          const accountIdsToLock = this.lockOrder.sortIdsAscending(
            Array.from(
              new Set([
                params.actor.accountId,
                params.employeeId,
                ...(headAccount ? [headAccount.id] : []),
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
              'Protected Admin and Head accounts cannot change roles.',
            );
          }
          if (target.version !== params.input.expectedVersion) {
            throw new VersionConflictError();
          }
          if (
            (target.role !== 'HOD' && target.role !== 'MEMBER') ||
            target.role === params.input.targetRole
          ) {
            throw new InvalidRoleTransitionError();
          }

          const unfinishedIds = await ctx.tx.$queryRaw<Array<{ id: string }>>`
            SELECT id
            FROM app.tasks
            WHERE status <> 'COMPLETED'
              AND (current_assignee_id = ${target.id}::uuid OR current_assigner_id = ${target.id}::uuid)
            ORDER BY id ASC
          `;

          const lockedTasks: Array<{
            id: string;
            currentAssignerId: string;
            currentAssigneeId: string | null;
            status: string;
            version: number;
          }> = [];
          for (const row of unfinishedIds) {
            const locked = await ctx.tx.$queryRaw<
              Array<{
                id: string;
                currentAssignerId: string;
                currentAssigneeId: string | null;
                status: string;
                version: number;
              }>
            >`
              SELECT
                id,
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

          const assignedTasks = lockedTasks.filter(
            (t) => t.currentAssigneeId === target.id,
          );
          const assignerTasks = lockedTasks.filter(
            (t) => t.currentAssignerId === target.id,
          );

          const liveStateDigest = this.previewTokens.computeStateDigest({
            currentRole: target.role,
            targetRole: params.input.targetRole,
            assigned: assignedTasks.map((t) => `${t.id}:${t.version}`),
            assignerOwned: assignerTasks.map((t) => `${t.id}:${t.version}`),
          });

          this.previewTokens.verifyToken({
            token: params.input.previewToken,
            op: 'ROLE_CHANGE',
            actorIdentityId: params.actor.accountId,
            employeeId: target.id,
            expectedVersion: params.input.expectedVersion,
            targetRole: params.input.targetRole,
            expectedStateDigest: liveStateDigest,
          });

          if (assignedTasks.length > 0) {
            throw new RoleChangeBlockedError();
          }

          let assignerTransferCount = 0;
          const affectedTaskIds: string[] = [];
          const affectedObserverIds = new Set<string>([target.id]);

          if (
            target.role === 'HOD' &&
            params.input.targetRole === 'MEMBER' &&
            assignerTasks.length > 0
          ) {
            const head = headAccount
              ? lockedAccounts.get(headAccount.id)
              : undefined;
            if (!head || !head.role) {
              throw new ResourceNotFoundError(
                'EMPLOYEE_NOT_FOUND',
                'System Head account not found.',
              );
            }
            affectedObserverIds.add(head.id);

            const assigneeIds = Array.from(
              new Set(
                assignerTasks
                  .map((t) => t.currentAssigneeId)
                  .filter((id): id is string => id !== null),
              ),
            );
            const assignees = assigneeIds.length
              ? await ctx.tx.account.findMany({
                  where: { id: { in: assigneeIds } },
                  select: { id: true, fullName: true, role: true },
                })
              : [];
            const assigneeMap = new Map(assignees.map((a) => [a.id, a]));

            for (const task of assignerTasks) {
              if (task.currentAssigneeId) {
                affectedObserverIds.add(task.currentAssigneeId);
                await ctx.tx.assignmentRelationship.updateMany({
                  where: { taskId: task.id, closedAt: null },
                  data: {
                    closedAt: ctx.startedAt,
                    closureSource: 'ASSIGNER_TRANSFER',
                  },
                });
                const assignee = assigneeMap.get(task.currentAssigneeId);
                if (assignee && assignee.role) {
                  await ctx.tx.assignmentRelationship.create({
                    data: {
                      taskId: task.id,
                      assignerId: head.id,
                      employeeId: assignee.id,
                      createdAt: ctx.startedAt,
                      creationSource: 'ASSIGNER_TRANSFER',
                      assignerNameSnapshot: head.fullName,
                      assignerRoleSnapshot: head.role,
                      employeeNameSnapshot: assignee.fullName,
                      employeeRoleSnapshot: assignee.role,
                    },
                  });
                }
              }

              await ctx.tx.task.update({
                where: { id: task.id },
                data: {
                  currentAssignerId: head.id,
                  assignerResponsibilitySince: ctx.startedAt,
                  lastModifiedAt: ctx.startedAt,
                  updatedAt: ctx.startedAt,
                  version: { increment: 1 },
                },
              });

              assignerTransferCount += 1;
              affectedTaskIds.push(task.id);
            }

            await this.notifications.emitInTransaction(ctx, {
              recipientAccountId: head.id,
              recipientIdentityId: head.id,
              businessEventId: randomUUID(),
              eventType: 'ASSIGNER_RESPONSIBILITIES_TRANSFERRED',
              category: 'TASK_MANAGEMENT',
              title: 'Assigner Responsibilities Transferred',
              summary: `${assignerTransferCount} unfinished task(s) from ${target.fullName} transferred to Head.`,
              destinationType: 'TASK_COLLECTION',
              affectedCount: assignerTransferCount,
              affectedTaskIds,
            });
          }

          const updatedAccount = await ctx.tx.account.update({
            where: { id: target.id },
            data: {
              role: params.input.targetRole,
              version: { increment: 1 },
              updatedAt: ctx.startedAt,
            },
            select: { version: true, role: true },
          });

          await this.notifications.emitInTransaction(ctx, {
            recipientAccountId: target.id,
            recipientIdentityId: target.id,
            businessEventId: randomUUID(),
            eventType: 'EMPLOYEE_ROLE_MODIFIED',
            category: 'EMPLOYEE_MANAGEMENT',
            title: 'Account Role Updated',
            summary: `Your workspace role has changed from ${target.role} to ${params.input.targetRole}.`,
            destinationType: 'EMPLOYEE_PROFILE',
            destinationIdentityId: target.id,
          });

          const managers = await ctx.tx.account.findMany({
            where: { status: 'ACTIVE', role: { in: ['ADMIN', 'HEAD'] } },
            select: { id: true },
          });

          const syncTargets: Array<{
            accountId: string;
            domain: SynchronizationDomain;
          }> = [
            { accountId: target.id, domain: 'AUTHORIZATION' },
            { accountId: target.id, domain: 'PROFILE' },
            { accountId: target.id, domain: 'NOTIFICATIONS' },
            ...managers.map((m) => ({
              accountId: m.id,
              domain: 'EMPLOYEES' as const,
            })),
            ...Array.from(affectedObserverIds).flatMap((id) => [
              { accountId: id, domain: 'TASKS' as const },
              { accountId: id, domain: 'WORKLOAD' as const },
              { accountId: id, domain: 'NOTIFICATIONS' as const },
            ]),
          ];
          await this.syncRevisions.incrementInTransaction(ctx, syncTargets);

          return {
            employeeId: target.id,
            previousRole: target.role,
            currentRole: updatedAccount.role!,
            assignerTransferCount,
            version: String(updatedAccount.version),
          };
        }),
    });

    return outcome.localResult;
  }
}
