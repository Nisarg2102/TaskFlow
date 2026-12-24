import { deadlineFilter } from './deadline';
import { Inject, Injectable } from '@nestjs/common';
import type {
  ActiveTaskListQuery,
  AssignmentCandidateQuery,
  CompletedTaskQuery,
  EmployeeRole,
  MyTasksQuery,
} from '@tasky/contracts';
import { Prisma, type TransactionContext } from '@tasky/database';
import {
  asiaKolkataDateRangeToUtcBounds,
  formatReadableIdentifier,
} from '@tasky/utils';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { assignmentRoles, TasksPolicy } from './tasks.policy';

export interface CompletedTaskRow {
  readonly id: string;
  readonly readableTaskId: string;
  readonly title: string;
  readonly entityName: string;
  readonly deadlineAt: Date | null;
  readonly deadlineTimeliness: string;
  readonly taskDate: Date;
  readonly priority: 'NORMAL' | 'URGENT';
  readonly version: number;
  readonly completedAt: Date;
  readonly originalCreatorId: string;
  readonly creatorNameSnapshot: string;
  readonly creatorRoleSnapshot: EmployeeRole;
  readonly creatorDeleted: boolean;
  readonly historicalAssignerId: string;
  readonly assignerNameSnapshot: string;
  readonly assignerRoleSnapshot: EmployeeRole;
  readonly assignerDeleted: boolean;
  readonly completedEmployeeId: string;
  readonly completedEmployeeName: string;
  readonly completedEmployeeRole: EmployeeRole;
  readonly employeeDeleted: boolean;
  readonly reviewerId: string;
  readonly reviewerNameSnapshot: string;
  readonly reviewerRoleSnapshot: EmployeeRole;
  readonly reviewerDeleted: boolean;
}

@Injectable()
export class TasksRepository {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TasksPolicy) private readonly policy: TasksPolicy,
  ) {}

  async allocateReadableTaskId(ctx: TransactionContext): Promise<string> {
    const rows = await ctx.tx.$queryRaw<Array<{ seq: bigint }>>`
      SELECT nextval('app.task_readable_id_seq')::bigint AS seq
    `;
    return formatReadableIdentifier('TASK', rows[0]!.seq);
  }

  private buildActiveVisibilityWhere(
    actor: AuthenticatedActor,
  ): Prisma.TaskWhereInput {
    const baseActive: Prisma.TaskWhereInput = { status: { not: 'COMPLETED' } };
    if (actor.role === 'ADMIN') {
      return baseActive;
    }
    if (actor.role === 'MEMBER') {
      return {
        ...baseActive,
        OR: [
          { currentAssigneeId: actor.accountId },
          { currentAssignerId: actor.accountId },
        ],
      };
    }
    // HEAD or HOD
    return {
      ...baseActive,
      OR: [
        { currentAssigneeId: actor.accountId },
        { currentAssignerId: actor.accountId },
        {
          currentAssignee: {
            account: {
              role: { in: actor.role ? assignmentRoles(actor.role) : [] },
              status: 'ACTIVE',
            },
          },
        },
      ],
    };
  }

  private buildSortOrder(
    sort: ActiveTaskListQuery['sort'],
  ): Prisma.TaskOrderByWithRelationInput[] {
    switch (sort) {
      case 'createdAtAsc':
        return [{ createdAt: 'asc' }, { id: 'asc' }];
      case 'lastModifiedAtDesc':
        return [{ lastModifiedAt: 'desc' }, { id: 'desc' }];
      case 'taskDateAsc':
        return [{ taskDate: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }];
      case 'taskDateDesc':
        return [{ taskDate: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }];
      case 'priorityDesc':
        return [{ priority: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }];
      case 'createdAtDesc':
      default:
        return [{ createdAt: 'desc' }, { id: 'desc' }];
    }
  }

  async findActiveTasks(actor: AuthenticatedActor, query: ActiveTaskListQuery) {
    const andClauses: Prisma.TaskWhereInput[] = [
      this.buildActiveVisibilityWhere(actor),
    ];

    if (query.status) {
      andClauses.push({ status: query.status });
    }
    if (query.priority) {
      andClauses.push({ priority: query.priority });
    }
    if (query.entityName) {
      andClauses.push({ entityName: query.entityName });
    }
    if (query.assignerId) {
      andClauses.push({ currentAssignerId: query.assignerId });
    }
    if (query.assigneeId) {
      andClauses.push({ currentAssigneeId: query.assigneeId });
    }
    if (query.ownership === 'INVOLVED') {
      andClauses.push({
        OR: [
          { currentAssignerId: actor.accountId },
          { currentAssigneeId: actor.accountId },
        ],
      });
    } else if (query.ownership === 'MANAGED_BY_ME') {
      andClauses.push({ currentAssignerId: actor.accountId });
    } else if (query.ownership === 'ASSIGNED_TO_ME') {
      andClauses.push({ currentAssigneeId: actor.accountId });
    }
    if (query.assignmentState === 'ASSIGNED') {
      andClauses.push({ currentAssigneeId: { not: null } });
    } else if (query.assignmentState === 'UNASSIGNED') {
      andClauses.push({ currentAssigneeId: null });
    }
    if (query.search) {
      andClauses.push({
        OR: [
          {
            currentAssigner: {
              account: {
                fullName: { contains: query.search, mode: 'insensitive' },
              },
            },
          },
          {
            currentAssignee: {
              account: {
                fullName: { contains: query.search, mode: 'insensitive' },
              },
            },
          },
          { title: { contains: query.search, mode: 'insensitive' } },
          { entityName: { contains: query.search, mode: 'insensitive' } },
          { readableTaskId: { contains: query.search, mode: 'insensitive' } },
        ],
      });
    }
    if (query.dateFrom || query.dateTo) {
      if (query.dateType === 'TASK_DATE') {
        andClauses.push({
          taskDate: {
            ...(query.dateFrom
              ? { gte: new Date(`${query.dateFrom}T00:00:00.000Z`) }
              : {}),
            ...(query.dateTo
              ? { lte: new Date(`${query.dateTo}T00:00:00.000Z`) }
              : {}),
          },
        });
      } else {
        const from = query.dateFrom ?? '1970-01-01';
        const to = query.dateTo ?? '2999-12-31';
        const bounds = asiaKolkataDateRangeToUtcBounds(from, to);
        const range = {
          gte: bounds.startInclusive,
          lt: bounds.endExclusive,
        };
        andClauses.push(
          query.dateType === 'SUBMISSION_DATE'
            ? { completionSubmissions: { some: { submittedAt: range } } }
            : query.dateType === 'LAST_MODIFIED_AT'
              ? { lastModifiedAt: range }
              : { createdAt: range },
        );
      }
    }

    andClauses.push(deadlineFilter(query.deadline));
    const where: Prisma.TaskWhereInput = { AND: andClauses };
    const readClient = this.database.getReadClient();
    const skip = (query.page - 1) * query.pageSize;

    const [groups, rows] = await Promise.all([
      readClient.task.groupBy({
        by: ['status', 'priority'],
        where,
        _count: { _all: true },
      }),
      readClient.task.findMany({
        where,
        orderBy: this.buildSortOrder(query.sort),
        skip,
        take: query.pageSize,
        include: {
          currentAssigner: {
            select: {
              id: true,
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              account: { select: { fullName: true, role: true } },
            },
          },
          currentAssignee: {
            select: {
              id: true,
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              account: { select: { fullName: true, role: true } },
            },
          },
        },
      }),
    ]);

    const summary = {
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      UNDER_REVIEW: 0,
      REOPENED: 0,
      urgent: 0,
    };
    let totalItems = 0;
    for (const group of groups) {
      if (group.status === 'COMPLETED') continue;
      totalItems += group._count._all;
      summary[group.status] += group._count._all;
      if (group.priority === 'URGENT') summary.urgent += group._count._all;
    }
    return { totalItems, rows, summary };
  }

  async findMyTasks(actor: AuthenticatedActor, query: MyTasksQuery) {
    const andClauses: Prisma.TaskWhereInput[] = [
      { status: { not: 'COMPLETED' } },
      { currentAssigneeId: actor.accountId },
    ];
    if (query.status) {
      andClauses.push({ status: query.status });
    }
    if (query.priority) {
      andClauses.push({ priority: query.priority });
    }
    if (query.entityName) {
      andClauses.push({ entityName: query.entityName });
    }
    if (query.search) {
      andClauses.push({
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { entityName: { contains: query.search, mode: 'insensitive' } },
          { readableTaskId: { contains: query.search, mode: 'insensitive' } },
        ],
      });
    }

    andClauses.push(deadlineFilter(query.deadline));
    const where: Prisma.TaskWhereInput = { AND: andClauses };
    const readClient = this.database.getReadClient();
    const skip = (query.page - 1) * query.pageSize;

    const [totalItems, rows] = await Promise.all([
      readClient.task.count({ where }),
      readClient.task.findMany({
        where,
        orderBy: this.buildSortOrder(query.sort),
        skip,
        take: query.pageSize,
        include: {
          currentAssigner: {
            select: {
              id: true,
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              account: { select: { fullName: true, role: true } },
            },
          },
          currentAssignee: {
            select: {
              id: true,
              deletedAt: true,
              historicalName: true,
              historicalRole: true,
              account: { select: { fullName: true, role: true } },
            },
          },
        },
      }),
    ]);

    return { totalItems, rows };
  }

  async findCompletedTasks(
    actor: AuthenticatedActor,
    query: CompletedTaskQuery,
    cursorBound: { reviewedAt: Date; taskId: string } | null,
  ): Promise<CompletedTaskRow[]> {
    const conditions: Prisma.Sql[] = [
      Prisma.sql`t.status = 'COMPLETED'::app.task_status`,
      Prisma.sql`s.status = 'ACCEPTED'::app.completion_submission_status`,
    ];

    if (query.deadline)
      conditions.push(
        Prisma.sql`s.deadline_timeliness=${query.deadline === 'NONE' ? 'NOT_APPLICABLE' : query.deadline}`,
      );
    if (actor.role !== 'ADMIN') {
      if (actor.role === 'HEAD' || actor.role === 'HOD') {
        conditions.push(Prisma.sql`(
          s.submitted_by_id = ${actor.accountId}::uuid
          OR s.completed_employee_role = 'MEMBER'::app.employee_role
          OR s.reviewed_by_id = ${actor.accountId}::uuid
        )`);
      } else {
        conditions.push(
          Prisma.sql`(s.submitted_by_id = ${actor.accountId}::uuid OR s.reviewed_by_id = ${actor.accountId}::uuid)`,
        );
      }
    }

    if (query.entityName) {
      conditions.push(Prisma.sql`t.entity_name = ${query.entityName}`);
    }
    if (query.historicalAssignerId) {
      conditions.push(
        Prisma.sql`r.assigner_id = ${query.historicalAssignerId}::uuid`,
      );
    }
    if (query.completedEmployeeId) {
      conditions.push(
        Prisma.sql`s.submitted_by_id = ${query.completedEmployeeId}::uuid`,
      );
    }
    if (query.priority) {
      conditions.push(
        Prisma.sql`t.priority = ${query.priority}::app.task_priority`,
      );
    }
    if (query.taskDateFrom) {
      conditions.push(Prisma.sql`t.task_date >= ${query.taskDateFrom}::date`);
    }
    if (query.taskDateTo) {
      conditions.push(Prisma.sql`t.task_date <= ${query.taskDateTo}::date`);
    }
    if (query.completedFrom) {
      conditions.push(
        Prisma.sql`s.reviewed_at >= ${new Date(query.completedFrom)}`,
      );
    }
    if (query.completedTo) {
      conditions.push(
        Prisma.sql`s.reviewed_at < ${new Date(query.completedTo)}`,
      );
    }
    if (query.search && query.search.trim().length > 0) {
      const pattern = `%${query.search.trim().replace(/[%_\\]/g, '\\$&')}%`;
      conditions.push(Prisma.sql`(
        lower(t.entity_name) LIKE lower(${pattern}) ESCAPE '\\'
        OR lower(t.title) LIKE lower(${pattern}) ESCAPE '\\'
        OR lower(t.task_id) LIKE lower(${pattern}) ESCAPE '\\'
      )`);
    }
    if (cursorBound) {
      conditions.push(
        Prisma.sql`(s.reviewed_at, t.id) < (${cursorBound.reviewedAt}, ${cursorBound.taskId}::uuid)`,
      );
    }

    const whereClause = Prisma.join(conditions, ' AND ');
    const fetchLimit = query.limit + 1;

    return this.database.getReadClient().$queryRaw<CompletedTaskRow[]>`
      SELECT
        t.id,
        t.task_id AS "readableTaskId",
        t.title,
        t.entity_name AS "entityName",
        s.deadline_at_submission AS "deadlineAt",s.deadline_timeliness AS "deadlineTimeliness",
        t.task_date AS "taskDate",
        t.priority,
        t.version,
        s.reviewed_at AS "completedAt",
        t.original_creator_id AS "originalCreatorId",
        t.creator_name_snapshot AS "creatorNameSnapshot",
        t.creator_role_snapshot AS "creatorRoleSnapshot",
        (ic.deleted_at IS NOT NULL) AS "creatorDeleted",
        r.assigner_id AS "historicalAssignerId",
        s.assigner_name_snapshot AS "assignerNameSnapshot",
        s.assigner_role_snapshot AS "assignerRoleSnapshot",
        (ia.deleted_at IS NOT NULL) AS "assignerDeleted",
        s.submitted_by_id AS "completedEmployeeId",
        s.completed_employee_name AS "completedEmployeeName",
        s.completed_employee_role AS "completedEmployeeRole",
        (ie.deleted_at IS NOT NULL) AS "employeeDeleted",
        s.reviewed_by_id AS "reviewerId",
        s.reviewer_name_snapshot AS "reviewerNameSnapshot",
        s.reviewer_role_snapshot AS "reviewerRoleSnapshot",
        (ir.deleted_at IS NOT NULL) AS "reviewerDeleted"
      FROM app.tasks t
      INNER JOIN app.completion_submissions s
        ON s.task_id = t.id AND s.status = 'ACCEPTED'::app.completion_submission_status
      INNER JOIN app.assignment_relationships r
        ON r.id = s.assignment_relationship_id
      INNER JOIN app.account_identities ic ON ic.id = t.original_creator_id
      INNER JOIN app.account_identities ia ON ia.id = r.assigner_id
      INNER JOIN app.account_identities ie ON ie.id = s.submitted_by_id
      INNER JOIN app.account_identities ir ON ir.id = s.reviewed_by_id
      WHERE ${whereClause}
      ORDER BY s.reviewed_at DESC, t.id DESC
      LIMIT ${fetchLimit}
    `;
  }

  async findTaskWithHistoryById(taskId: string, tx?: Prisma.TransactionClient) {
    return (tx ?? this.database.getReadClient()).task.findUnique({
      where: { id: taskId },
      include: {
        deadlineEditor: {
          select: {
            historicalName: true,
            account: { select: { fullName: true } },
          },
        },
        originalCreator: {
          select: { id: true, deletedAt: true },
        },
        currentAssigner: {
          select: {
            id: true,
            deletedAt: true,
            historicalName: true,
            historicalRole: true,
            account: { select: { fullName: true, role: true } },
          },
        },
        currentAssignee: {
          select: {
            id: true,
            deletedAt: true,
            historicalName: true,
            historicalRole: true,
            account: { select: { fullName: true, role: true } },
          },
        },
        assignmentRelationships: {
          orderBy: { createdAt: 'asc' },
          include: {
            assigner: { select: { deletedAt: true } },
            employee: { select: { deletedAt: true } },
          },
        },
        reassignmentHistory: {
          orderBy: { createdAt: 'asc' },
          include: {
            previousEmployee: {
              select: {
                historicalName: true,
                account: { select: { fullName: true } },
              },
            },
            replacementEmployee: {
              select: {
                historicalName: true,
                account: { select: { fullName: true } },
              },
            },
          },
        },
        completionSubmissions: {
          where: { status: 'ACCEPTED' },
          take: 1,
          include: {
            submittedBy: { select: { deletedAt: true } },
            reviewedBy: { select: { deletedAt: true } },
            assignmentRelationship: {
              select: {
                assignerId: true,
                assigner: { select: { deletedAt: true } },
              },
            },
          },
        },
      },
    });
  }

  async listCandidates(
    assigner: AuthenticatedActor,
    query: AssignmentCandidateQuery,
    excludeEmployeeId?: string,
  ) {
    const allowedRoles = assigner.role
      ? [...this.policy.getAllowedTargetRoles(assigner.role)]
      : [];
    const targetRoles = query.role
      ? allowedRoles.filter((r) => r === query.role)
      : allowedRoles;

    if (targetRoles.length === 0) {
      return { totalItems: 0, items: [] };
    }

    const excludedIds = [assigner.accountId];
    if (excludeEmployeeId) excludedIds.push(excludeEmployeeId);

    const where: Prisma.AccountWhereInput = {
      status: 'ACTIVE',
      role: { in: targetRoles },
      id: { notIn: excludedIds },
      ...(query.search
        ? {
            OR: [
              { fullName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const readClient = this.database.getReadClient();
    const skip = (query.page - 1) * query.pageSize;
    const [totalItems, items] = await Promise.all([
      readClient.account.count({ where }),
      readClient.account.findMany({
        where,
        orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
        skip,
        take: query.pageSize,
        select: { id: true, fullName: true, email: true, role: true },
      }),
    ]);
    return { totalItems, items };
  }
}
