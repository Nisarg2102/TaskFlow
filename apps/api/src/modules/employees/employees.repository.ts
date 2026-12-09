import { Inject, Injectable } from '@nestjs/common';
import type {
  EmployeeListQuery,
  EmployeeWorkloadSummary,
} from '@tasky/contracts';
import type { Prisma } from '@tasky/database';
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class EmployeesRepository {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  async listActiveEmployees(query: EmployeeListQuery) {
    const where: Prisma.AccountWhereInput = {
      status: 'ACTIVE',
      role: query.role ? query.role : { not: null },
    };
    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const orderBy: Prisma.AccountOrderByWithRelationInput[] =
      query.sort === 'nameDesc'
        ? [{ fullName: 'desc' }, { id: 'desc' }]
        : query.sort === 'activatedAtDesc'
          ? [{ activatedAt: 'desc' }, { id: 'desc' }]
          : query.sort === 'activatedAtAsc'
            ? [{ activatedAt: 'asc' }, { id: 'asc' }]
            : [{ fullName: 'asc' }, { id: 'asc' }];

    const readClient = this.database.getReadClient();
    const skip = (query.page - 1) * query.pageSize;

    const [totalItems, items] = await Promise.all([
      readClient.account.count({ where }),
      readClient.account.findMany({
        where,
        orderBy,
        skip,
        take: query.pageSize,
        include: {
          passwordCredential: { select: { accountId: true } },
          googleIdentity: { select: { id: true } },
        },
      }),
    ]);

    return { totalItems, items };
  }

  async findActiveEmployeeById(employeeId: string) {
    return this.database.getReadClient().account.findUnique({
      where: { id: employeeId },
      include: {
        passwordCredential: { select: { accountId: true } },
        googleIdentity: { select: { id: true } },
      },
    });
  }

  /**
   * Computes active-only workload summary excluding COMPLETED tasks (CR-001).
   */
  async getActiveWorkloadSummary(
    employeeId: string,
  ): Promise<EmployeeWorkloadSummary> {
    const rows = await this.database.getReadClient().task.groupBy({
      by: ['status', 'priority'],
      where: {
        currentAssigneeId: employeeId,
        status: { not: 'COMPLETED' },
      },
      _count: { _all: true },
    });

    let assigned = 0;
    let inProgress = 0;
    let underReview = 0;
    let reopened = 0;
    let urgentCount = 0;

    for (const row of rows) {
      const count = row._count._all;
      if (row.status === 'ASSIGNED') assigned += count;
      else if (row.status === 'IN_PROGRESS') inProgress += count;
      else if (row.status === 'UNDER_REVIEW') underReview += count;
      else if (row.status === 'REOPENED') reopened += count;

      if (row.priority === 'URGENT') urgentCount += count;
    }

    return {
      assigned,
      inProgress,
      underReview,
      reopened,
      activeTotal: assigned + inProgress + underReview + reopened,
      urgentCount,
    };
  }

  async hasPendingEmailChange(employeeId: string): Promise<boolean> {
    const count = await this.database.getReadClient().emailChangeRequest.count({
      where: {
        targetIdentityId: employeeId,
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
    });
    return count > 0;
  }

  /**
   * Eligible task assignment candidate lookup foundation per Master LLD v1.1 §8.5 / SEC-DES-001 §67:
   * - ADMIN -> HEAD | HOD | MEMBER
   * - HEAD -> MEMBER
   * - HOD -> MEMBER
   */
  async findAssignmentCandidates(assignerRole: 'ADMIN' | 'HEAD' | 'HOD') {
    const allowedTargetRoles =
      assignerRole === 'ADMIN'
        ? (['HEAD', 'HOD', 'MEMBER'] as const)
        : (['MEMBER'] as const);

    return this.database.getReadClient().account.findMany({
      where: {
        status: 'ACTIVE',
        role: { in: [...allowedTargetRoles] },
      },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
      },
    });
  }
}
