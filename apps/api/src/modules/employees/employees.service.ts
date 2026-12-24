import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  AuthenticationMethod,
  EmployeeDetail,
  EmployeeDirectoryItem,
  EmployeeListQuery,
  EmployeeListResponse,
  PendingEmailChange,
  SynchronizationDomain,
} from '@tasky/contracts';
import { calculateOffsetPaginationMeta } from '@tasky/utils';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { EmailChangeCoordinator } from '../../workflows/email-change.coordinator';
import { EmployeesPolicy } from './employees.policy';
import { EmployeesRepository } from './employees.repository';

@Injectable()
export class EmployeesService {
  constructor(
    @Inject(EmployeesRepository)
    private readonly repository: EmployeesRepository,
    @Inject(EmployeesPolicy) private readonly policy: EmployeesPolicy,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(EmailChangeCoordinator)
    private readonly emailChange: EmailChangeCoordinator,
  ) {}

  async listEmployees(query: EmployeeListQuery): Promise<EmployeeListResponse> {
    const { totalItems, items } =
      await this.repository.listActiveEmployees(query);
    return {
      items: items.map((row) => this.mapDirectoryItem(row)),
      pagination: calculateOffsetPaginationMeta(
        query.page,
        query.pageSize,
        totalItems,
      ),
    };
  }

  async getEmployeeDetail(employeeId: string): Promise<EmployeeDetail> {
    const raw = await this.repository.findActiveEmployeeById(employeeId);
    const employee = this.policy.assertActiveEmployeeExists(raw);
    const [workload, hasPendingEmailChange] = await Promise.all([
      this.repository.getActiveWorkloadSummary(employee.id),
      this.repository.hasPendingEmailChange(employee.id),
    ]);

    const directory = this.mapDirectoryItem(employee);
    const mutable = !employee.isSystemAccount;

    return {
      ...directory,
      workload,
      hasPendingEmailChange,
      availableActions: {
        editName: mutable,
        initiateEmailChange: mutable,
        changeRole: mutable,
        deleteEmployee: mutable,
      },
    };
  }

  async updateEmployeeName(params: {
    readonly actor: AuthenticatedActor;
    readonly employeeId: string;
    readonly fullName: string;
    readonly expectedVersion: number;
  }): Promise<EmployeeDetail> {
    await this.transactions.run(async (ctx) => {
      const rows = await ctx.tx.$queryRaw<
        Array<{
          id: string;
          full_name: string;
          status: string;
          role: 'ADMIN' | 'HEAD' | 'HOD' | 'MEMBER' | null;
          is_system_account: boolean;
          version: number;
        }>
      >`
        SELECT id, full_name, status, role, is_system_account, version
        FROM app.accounts
        WHERE id = ${params.employeeId}::uuid
        FOR UPDATE
      `;
      const row = this.policy.assertActiveEmployeeExists(rows[0] ?? null);
      this.policy.assertMutableManagedEmployee(row.is_system_account);
      this.policy.assertVersionMatches(row.version, params.expectedVersion);

      if (row.full_name === params.fullName) {
        return;
      }

      await ctx.tx.account.update({
        where: { id: row.id },
        data: {
          fullName: params.fullName,
          updatedAt: ctx.startedAt,
          version: { increment: 1 },
        },
      });

      const businessEventId = randomUUID();
      await this.notifications.emitInTransaction(ctx, {
        recipientAccountId: row.id,
        recipientIdentityId: row.id,
        businessEventId,
        eventType: 'EMPLOYEE_NAME_MODIFIED',
        category: 'EMPLOYEE_MANAGEMENT',
        title: 'Profile Name Updated',
        summary: 'Your account display name was updated by an administrator.',
        destinationType: 'EMPLOYEE_PROFILE',
        destinationIdentityId: row.id,
      });

      const managers = await ctx.tx.account.findMany({
        where: { status: 'ACTIVE', role: { in: ['ADMIN', 'HEAD'] } },
        select: { id: true },
      });

      const syncTargets: Array<{
        accountId: string;
        domain: SynchronizationDomain;
      }> = [
        { accountId: row.id, domain: 'PROFILE' },
        { accountId: row.id, domain: 'NOTIFICATIONS' },
        ...managers.map((m) => ({
          accountId: m.id,
          domain: 'EMPLOYEES' as const,
        })),
      ];
      await this.syncRevisions.incrementInTransaction(ctx, syncTargets);
    });

    return this.getEmployeeDetail(params.employeeId);
  }

  initiateEmployeeEmailChange(params: {
    readonly actor: AuthenticatedActor;
    readonly employeeId: string;
    readonly newEmail: string;
    readonly expectedVersion: number;
    readonly idempotencyKey?: string;
  }): Promise<PendingEmailChange> {
    return this.emailChange.initiateEmailChange({
      actor: params.actor,
      targetAccountId: params.employeeId,
      newEmail: params.newEmail,
      expectedVersion: params.expectedVersion,
      isSelfService: false,
      idempotencyKey: params.idempotencyKey,
    });
  }

  findAssignmentCandidates(assignerRole: 'ADMIN' | 'HEAD' | 'HOD') {
    return this.repository.findAssignmentCandidates(assignerRole);
  }

  private mapDirectoryItem(
    row: NonNullable<
      Awaited<ReturnType<EmployeesRepository['findActiveEmployeeById']>>
    >,
  ): EmployeeDirectoryItem {
    const authMethods: AuthenticationMethod[] = [];
    if (row.passwordCredential) authMethods.push('LOCAL');
    if (row.googleIdentity) authMethods.push('GOOGLE');

    return {
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      role: row.role!,
      isSystemAccount: row.isSystemAccount,
      authenticationMethods: authMethods,
      activatedAt: (row.activatedAt ?? row.createdAt).toISOString(),
      version: String(row.version),
    };
  }
}
