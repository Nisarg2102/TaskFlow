import { Inject, Injectable } from '@nestjs/common';
import type {
  DashboardActionRequired,
  DashboardCompletions,
  DashboardDistributions,
  DashboardEmployees,
  DashboardEntities,
  DashboardFilterQuery,
  DashboardMyWork,
  DashboardMyWorkQuery,
  DashboardOverview,
  DashboardPrivateQueries,
  DashboardRecentActivities,
  DashboardRecentTasks,
  DashboardRecentTasksQuery,
  DashboardRegistrations,
  DashboardTaskAge,
  DashboardTrends,
  DashboardTrendsQuery,
} from '@tasky/contracts';
import { DomainError } from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { QueriesPolicy } from '../queries/queries.policy';
import { TasksPolicy } from '../tasks/tasks.policy';
import { DashboardPolicy } from './dashboard.policy';

@Injectable()
export class DashboardService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(DashboardPolicy) private readonly policy: DashboardPolicy,
    @Inject(TasksPolicy) private readonly tasksPolicy: TasksPolicy,
    @Inject(QueriesPolicy) private readonly queriesPolicy: QueriesPolicy,
  ) {}

  async getOverview(
    actor: AuthenticatedActor,
    query: DashboardFilterQuery,
  ): Promise<DashboardOverview> {
    this.policy.validateFilterQuery(actor, query);
    const readClient = this.database.getReadClient();
    const role = actor.role!;

    const where = this.policy.buildCommonFilterWhere(actor, query, true);
    const tasks = await readClient.task.findMany({
      where,
      select: {
        status: true,
        priority: true,
        currentAssigneeId: true,
        currentAssignerId: true,
      },
    });

    let assigned = 0;
    let inProgress = 0;
    let underReview = 0;
    let reopened = 0;
    let completed = 0;
    let normal = 0;
    let urgent = 0;
    let assignedToMeCount = 0;
    let managedByMeCount = 0;
    let unassignedCount = 0;

    for (const task of tasks) {
      if (task.status === 'COMPLETED') {
        if (role === 'MEMBER') completed += 1;
        continue;
      }

      if (task.status === 'ASSIGNED') assigned += 1;
      else if (task.status === 'IN_PROGRESS') inProgress += 1;
      else if (task.status === 'UNDER_REVIEW') underReview += 1;
      else if (task.status === 'REOPENED') reopened += 1;

      if (task.priority === 'URGENT') urgent += 1;
      else normal += 1;

      if (task.currentAssigneeId === actor.accountId) assignedToMeCount += 1;
      if (task.currentAssignerId === actor.accountId) managedByMeCount += 1;
      if (task.currentAssigneeId === null) unassignedCount += 1;
    }

    const unfinishedTasks = assigned + inProgress + underReview + reopened;
    const totalTasks =
      role === 'MEMBER' ? unfinishedTasks + completed : unfinishedTasks;

    return {
      role,
      totalTasks,
      unfinishedTasks,
      statusCounts: {
        assigned,
        inProgress,
        underReview,
        reopened,
        ...(role === 'MEMBER' ? { completed } : {}),
      },
      priorityCounts: { normal, urgent },
      ...(role !== 'ADMIN' ? { assignedToMeCount } : {}),
      managedByMeCount,
      unassignedCount,
    };
  }

  async getActionRequired(
    actor: AuthenticatedActor,
    query: DashboardFilterQuery = {},
  ): Promise<DashboardActionRequired> {
    this.policy.validateFilterQuery(actor, query);
    const readClient = this.database.getReadClient();
    const role = actor.role!;
    const activeWhere = this.policy.buildCommonFilterWhere(actor, query, false);

    const [activeTasks, pendingRegistrationsCount, openQueries] =
      await Promise.all([
        readClient.task.findMany({
          where: activeWhere,
          select: {
            status: true,
            priority: true,
            currentAssigneeId: true,
            currentAssignerId: true,
          },
        }),
        role === 'ADMIN' || role === 'HEAD'
          ? readClient.registrationRequest.count({
              where: { status: 'PENDING' },
            })
          : Promise.resolve(undefined),
        readClient.taskQuery.findMany({
          where: {
            status: 'OPEN',
            task: activeWhere,
            assignmentRelationship: {
              closedAt: null,
              OR: [
                { assignerId: actor.accountId },
                { employeeId: actor.accountId },
              ],
            },
          },
          select: {
            task: { select: { id: true, title: true, entityName: true } },
            lastMessageAuthorId: true,
            assignmentRelationship: {
              select: { assignerId: true, employeeId: true },
            },
          },
        }),
      ]);

    let newlyAssignedPersonalCount = 0;
    let urgentUnfinishedCount = 0;
    let personallyReopenedCount = 0;
    let completionApprovalsAwaitingMeCount = 0;
    let unassignedTasksCount = 0;

    for (const task of activeTasks) {
      if (
        task.currentAssigneeId === actor.accountId &&
        task.status === 'ASSIGNED'
      ) {
        newlyAssignedPersonalCount += 1;
      }
      if (task.priority === 'URGENT') {
        urgentUnfinishedCount += 1;
      }
      if (
        task.currentAssigneeId === actor.accountId &&
        task.status === 'REOPENED'
      ) {
        personallyReopenedCount += 1;
      }
      if (
        task.currentAssignerId === actor.accountId &&
        task.status === 'UNDER_REVIEW'
      ) {
        completionApprovalsAwaitingMeCount += 1;
      }
      if (task.currentAssigneeId === null) {
        unassignedTasksCount += 1;
      }
    }

    const replyTasks = new Map<string, (typeof openQueries)[number]['task']>();
    let privateQueriesAwaitingReplyCount = 0;
    for (const query of openQueries) {
      if (
        !this.queriesPolicy.isRelationshipParticipant(
          actor,
          query.assignmentRelationship,
        )
      ) {
        continue;
      }
      if (query.lastMessageAuthorId !== actor.accountId) {
        replyTasks.set(query.task.id, query.task);
        privateQueriesAwaitingReplyCount += 1;
      }
    }

    return {
      newlyAssignedPersonalCount,
      urgentUnfinishedCount,
      personallyReopenedCount,
      completionApprovalsAwaitingMeCount,
      ...(pendingRegistrationsCount !== undefined
        ? { pendingRegistrationsCount }
        : {}),
      replyTasks: [...replyTasks.values()],
      privateQueriesAwaitingReplyCount,
      unassignedTasksCount,
    };
  }

  async getDistributions(
    actor: AuthenticatedActor,
    query: DashboardFilterQuery,
  ): Promise<DashboardDistributions> {
    this.policy.validateFilterQuery(actor, query);
    const readClient = this.database.getReadClient();
    const role = actor.role!;

    const where = this.policy.buildCommonFilterWhere(actor, query, true);
    const tasks = await readClient.task.findMany({
      where,
      select: { status: true, priority: true },
    });

    let assigned = 0;
    let inProgress = 0;
    let underReview = 0;
    let reopened = 0;
    let completed = 0;
    let normal = 0;
    let urgent = 0;
    const statusPriority = {
      ASSIGNED: { normal: 0, urgent: 0 },
      IN_PROGRESS: { normal: 0, urgent: 0 },
      UNDER_REVIEW: { normal: 0, urgent: 0 },
      REOPENED: { normal: 0, urgent: 0 },
    };

    for (const task of tasks) {
      if (task.status === 'COMPLETED') {
        if (role === 'MEMBER') {
          completed += 1;
          if (task.priority === 'URGENT') urgent += 1;
          else normal += 1;
        }
        continue;
      }
      if (task.status === 'ASSIGNED') assigned += 1;
      else if (task.status === 'IN_PROGRESS') inProgress += 1;
      else if (task.status === 'UNDER_REVIEW') underReview += 1;
      else if (task.status === 'REOPENED') reopened += 1;

      if (task.priority === 'URGENT') {
        urgent += 1;
        statusPriority[task.status].urgent += 1;
      } else {
        normal += 1;
        statusPriority[task.status].normal += 1;
      }
    }

    const statusDistribution = [
      { key: 'ASSIGNED', label: 'Assigned', count: assigned },
      { key: 'IN_PROGRESS', label: 'In Progress', count: inProgress },
      { key: 'UNDER_REVIEW', label: 'Under Review', count: underReview },
      { key: 'REOPENED', label: 'Reopened', count: reopened },
    ];
    if (role === 'MEMBER') {
      statusDistribution.push({
        key: 'COMPLETED',
        label: 'Completed',
        count: completed,
      });
    }

    return {
      statusDistribution,
      priorityDistribution: [
        { key: 'NORMAL', label: 'Normal', count: normal },
        { key: 'URGENT', label: 'Urgent', count: urgent },
      ],
      statusPriorityDistribution: [
        { key: 'ASSIGNED', label: 'Assigned', ...statusPriority.ASSIGNED },
        {
          key: 'IN_PROGRESS',
          label: 'In Progress',
          ...statusPriority.IN_PROGRESS,
        },
        {
          key: 'UNDER_REVIEW',
          label: 'Under Review',
          ...statusPriority.UNDER_REVIEW,
        },
        { key: 'REOPENED', label: 'Reopened', ...statusPriority.REOPENED },
      ],
    };
  }

  async getTrends(
    actor: AuthenticatedActor,
    query: DashboardTrendsQuery,
  ): Promise<DashboardTrends> {
    this.policy.validateFilterQuery(actor, query);
    const readClient = this.database.getReadClient();
    const role = actor.role!;

    const where = this.policy.buildCommonFilterWhere(
      actor,
      query,
      role === 'MEMBER',
    );
    const tasks = await readClient.task.findMany({
      where,
      orderBy: [{ createdAt: 'asc' }],
      select: {
        status: true,
        createdAt: true,
        completionSubmissions:
          role === 'MEMBER'
            ? {
                where: { status: 'ACCEPTED' },
                take: 1,
                select: { reviewedAt: true },
              }
            : false,
      },
    });

    const buckets = new Map<
      string,
      { generatedCount: number; completedCount: number }
    >();

    const ensureBucket = (bucket: string) => {
      let item = buckets.get(bucket);
      if (!item) {
        item = { generatedCount: 0, completedCount: 0 };
        buckets.set(bucket, item);
      }
      return item;
    };

    for (const task of tasks) {
      const genBucket = this.policy.formatTrendBucket(
        task.createdAt,
        query.granularity,
      );
      ensureBucket(genBucket).generatedCount += 1;

      if (role === 'MEMBER' && task.status === 'COMPLETED') {
        const accepted = Array.isArray(task.completionSubmissions)
          ? task.completionSubmissions[0]
          : undefined;
        if (accepted?.reviewedAt) {
          const compBucket = this.policy.formatTrendBucket(
            accepted.reviewedAt,
            query.granularity,
          );
          ensureBucket(compBucket).completedCount += 1;
        }
      }
    }

    const sortedKeys = Array.from(buckets.keys()).sort();
    return {
      granularity: query.granularity,
      points: sortedKeys.map((bucket) => {
        const entry = buckets.get(bucket)!;
        return {
          bucket,
          generatedCount: entry.generatedCount,
          ...(role === 'MEMBER'
            ? { completedCount: entry.completedCount }
            : {}),
        };
      }),
    };
  }

  async getMyWork(
    actor: AuthenticatedActor,
    query: DashboardMyWorkQuery,
  ): Promise<DashboardMyWork> {
    const readClient = this.database.getReadClient();
    const selectedTaskDate =
      query.taskDate ?? this.policy.getTodayKolkataCalendarDate();
    const selectedDateObj = new Date(`${selectedTaskDate}T00:00:00.000Z`);

    const activeWhere = this.policy.buildActiveVisibilityWhere(actor);
    const activeTasks = await readClient.task.findMany({
      where: activeWhere,
      select: {
        status: true,
        taskDate: true,
        currentAssigneeId: true,
        currentAssignerId: true,
      },
    });

    let forSelectedDateCount = 0;
    let personallyAssignedUnfinishedCount = 0;
    let managedByMeUnfinishedCount = 0;
    let awaitingMyReviewCount = 0;
    let myPendingSubmissionsCount = 0;

    for (const task of activeTasks) {
      const isMine = task.currentAssigneeId === actor.accountId;
      const isManaged = task.currentAssignerId === actor.accountId;
      const matchesDate =
        task.taskDate.toISOString().slice(0, 10) ===
        selectedDateObj.toISOString().slice(0, 10);

      if (matchesDate) {
        if (actor.role === 'ADMIN' ? isManaged : isMine) {
          forSelectedDateCount += 1;
        }
      }
      if (isMine) {
        personallyAssignedUnfinishedCount += 1;
        if (task.status === 'UNDER_REVIEW') {
          myPendingSubmissionsCount += 1;
        }
      }
      if (isManaged) {
        managedByMeUnfinishedCount += 1;
        if (task.status === 'UNDER_REVIEW') {
          awaitingMyReviewCount += 1;
        }
      }
    }

    return {
      selectedTaskDate,
      forSelectedDateCount,
      personallyAssignedUnfinishedCount,
      managedByMeUnfinishedCount,
      awaitingMyReviewCount,
      myPendingSubmissionsCount,
    };
  }

  async getTaskAge(
    actor: AuthenticatedActor,
    query: DashboardFilterQuery,
  ): Promise<DashboardTaskAge> {
    this.policy.validateFilterQuery(actor, query);
    const readClient = this.database.getReadClient();
    const where = this.policy.buildCommonFilterWhere(actor, query, false);
    const tasks = await readClient.task.findMany({
      where: { AND: [where, { status: { not: 'COMPLETED' } }] },
      select: { createdAt: true },
    });

    const counts: Record<'0-2' | '3-7' | '8-15' | '16-30' | '30+', number> = {
      '0-2': 0,
      '3-7': 0,
      '8-15': 0,
      '16-30': 0,
      '30+': 0,
    };

    const now = new Date();
    for (const task of tasks) {
      const bucket = this.policy.getAgeBucket(task.createdAt, now);
      counts[bucket] += 1;
    }

    return {
      buckets: [
        { bucket: '0-2', label: '0 to 2 days', count: counts['0-2'] },
        { bucket: '3-7', label: '3 to 7 days', count: counts['3-7'] },
        { bucket: '8-15', label: '8 to 15 days', count: counts['8-15'] },
        { bucket: '16-30', label: '16 to 30 days', count: counts['16-30'] },
        { bucket: '30+', label: 'More than 30 days', count: counts['30+'] },
      ],
      totalUnfinished: tasks.length,
      note: 'Age is calculated from task generation date and does not indicate overdue status.',
    };
  }

  async getCompletionsDashboard(
    actor: AuthenticatedActor,
  ): Promise<DashboardCompletions> {
    const readClient = this.database.getReadClient();
    const role = actor.role!;

    const pendingWhere = {
      status: 'PENDING' as const,
      task: {
        status: 'UNDER_REVIEW' as const,
        currentAssignerId: actor.accountId,
      },
    };

    const [pendingVerificationCount, pendingRows] = await Promise.all([
      readClient.completionSubmission.count({ where: pendingWhere }),
      readClient.completionSubmission.findMany({
        where: pendingWhere,
        orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
        take: 5,
        select: {
          id: true,
          submittedAt: true,
          submittedBy: {
            select: {
              historicalName: true,
              account: { select: { fullName: true } },
            },
          },
          task: {
            select: {
              id: true,
              readableTaskId: true,
              entityName: true,
              title: true,
            },
          },
        },
      }),
    ]);

    const pendingVerificationItems = pendingRows.map((row) => ({
      taskId: row.task.id,
      readableTaskId: row.task.readableTaskId,
      submissionId: row.id,
      entityName: row.task.entityName,
      title: row.task.title,
      submittedByName:
        row.submittedBy.account?.fullName ??
        row.submittedBy.historicalName ??
        'Deleted Employee',
      submittedAt: row.submittedAt.toISOString(),
    }));

    if (role !== 'MEMBER') {
      return {
        pendingVerificationCount,
        pendingVerificationItems,
      };
    }

    const [personalAcceptedTotal, personalRejectedTotal, personalPendingTotal] =
      await Promise.all([
        readClient.completionSubmission.count({
          where: { submittedById: actor.accountId, status: 'ACCEPTED' },
        }),
        readClient.completionSubmission.count({
          where: { submittedById: actor.accountId, status: 'REJECTED' },
        }),
        readClient.completionSubmission.count({
          where: { submittedById: actor.accountId, status: 'PENDING' },
        }),
      ]);

    return {
      pendingVerificationCount,
      pendingVerificationItems,
      personalAcceptedTotal,
      personalRejectedTotal,
      personalPendingTotal,
    };
  }

  async getPrivateQueriesDashboard(
    actor: AuthenticatedActor,
  ): Promise<DashboardPrivateQueries> {
    const readClient = this.database.getReadClient();
    const queries = await readClient.taskQuery.findMany({
      where: {
        assignmentRelationship: {
          OR: [
            { assignerId: actor.accountId },
            { employeeId: actor.accountId },
          ],
        },
      },
      select: {
        status: true,
        createdById: true,
        lastMessageAuthorId: true,
        assignmentRelationship: {
          select: { assignerId: true, employeeId: true },
        },
      },
    });

    let queriesRaised = 0;
    let queriesReceived = 0;
    let openQueries = 0;
    let resolvedQueries = 0;
    let awaitingMyReply = 0;

    for (const q of queries) {
      if (
        !this.queriesPolicy.isRelationshipParticipant(
          actor,
          q.assignmentRelationship,
        )
      ) {
        continue;
      }

      if (q.createdById === actor.accountId) queriesRaised += 1;
      else queriesReceived += 1;

      if (q.status === 'OPEN') {
        openQueries += 1;
        if (q.lastMessageAuthorId !== actor.accountId) {
          awaitingMyReply += 1;
        }
      } else {
        resolvedQueries += 1;
      }
    }

    return {
      queriesRaised,
      queriesReceived,
      openQueries,
      resolvedQueries,
      awaitingMyReply,
    };
  }

  async getRegistrationsDashboard(): Promise<DashboardRegistrations> {
    const readClient = this.database.getReadClient();
    const [pendingAttempts, approvedAttempts, rejectedAttempts] =
      await Promise.all([
        readClient.registrationRequest.count({ where: { status: 'PENDING' } }),
        readClient.registrationRequest.count({ where: { status: 'APPROVED' } }),
        readClient.registrationRequest.count({ where: { status: 'REJECTED' } }),
      ]);

    return {
      pendingAttempts,
      approvedAttempts,
      rejectedAttempts,
      totalAttempts: pendingAttempts + approvedAttempts + rejectedAttempts,
    };
  }

  async getEmployeesDashboard(): Promise<DashboardEmployees> {
    const readClient = this.database.getReadClient();
    const activeAccounts = await readClient.account.findMany({
      where: { status: 'ACTIVE', role: { not: null } },
      select: { role: true },
    });

    const roleDistribution = { ADMIN: 0, HEAD: 0, HOD: 0, MEMBER: 0 };
    for (const acc of activeAccounts) {
      if (acc.role) {
        roleDistribution[acc.role] += 1;
      }
    }

    return {
      totalActiveEmployees: activeAccounts.length,
      roleDistribution,
    };
  }

  async getRecentTasks(
    actor: AuthenticatedActor,
    query: DashboardRecentTasksQuery,
  ): Promise<DashboardRecentTasks> {
    const role = actor.role!;
    const readClient = this.database.getReadClient();

    if (query.scope === 'assigned-to-me' && role === 'ADMIN') {
      throw new DomainError({
        code: 'VALIDATION_FAILED',
        message: 'Recently Assigned to Me is not applicable to Admin accounts.',
      });
    }
    this.policy.validateFilterQuery(actor, query);
    const activeWhere = this.policy.buildCommonFilterWhere(actor, query, false);

    if (query.scope === 'assigned-to-me') {
      const rows = await readClient.task.findMany({
        where: {
          AND: [
            activeWhere,
            {
              status: { not: 'COMPLETED' },
              currentAssigneeId: actor.accountId,
            },
          ],
        },
        orderBy: [{ assignedAt: 'desc' }, { id: 'desc' }],
        take: query.limit,
        include: {
          currentAssigner: {
            select: {
              historicalName: true,
              account: { select: { fullName: true } },
            },
          },
          currentAssignee: {
            select: {
              historicalName: true,
              account: { select: { fullName: true } },
            },
          },
        },
      });

      return {
        scope: query.scope,
        items: rows.map((row) => ({
          id: row.id,
          taskId: row.readableTaskId,
          entityName: row.entityName,
          title: row.title,
          assignedByName:
            row.currentAssigner.account?.fullName ??
            row.currentAssigner.historicalName ??
            'Employee',
          assigneeName:
            row.currentAssignee?.account?.fullName ??
            row.currentAssignee?.historicalName ??
            null,
          isUnassigned: row.currentAssigneeId === null,
          taskDate: row.taskDate.toISOString().slice(0, 10),
          relevantTimestamp: row.assignedAt.toISOString(),
          priority: row.priority,
          status: row.status,
        })),
      };
    }

    if (query.scope === 'assigned-by-me') {
      const candidates = await readClient.task.findMany({
        where: {
          AND: [
            activeWhere,
            {
              status: { not: 'COMPLETED' },
              currentAssignerId: actor.accountId,
            },
          ],
        },
        include: {
          currentAssigner: {
            select: {
              historicalName: true,
              account: { select: { fullName: true } },
            },
          },
          currentAssignee: {
            select: {
              historicalName: true,
              account: { select: { fullName: true } },
            },
          },
        },
      });

      const ranked = candidates
        .map((row) => {
          const effectiveMs = Math.max(
            row.assignedAt.getTime(),
            row.assignerResponsibilitySince.getTime(),
          );
          return { row, effectiveMs };
        })
        .sort((a, b) => {
          if (b.effectiveMs !== a.effectiveMs) {
            return b.effectiveMs - a.effectiveMs;
          }
          return b.row.id.localeCompare(a.row.id);
        })
        .slice(0, query.limit);

      return {
        scope: query.scope,
        items: ranked.map(({ row, effectiveMs }) => ({
          id: row.id,
          taskId: row.readableTaskId,
          entityName: row.entityName,
          title: row.title,
          assignedByName:
            row.currentAssigner.account?.fullName ??
            row.currentAssigner.historicalName ??
            'Employee',
          assigneeName: row.currentAssigneeId
            ? (row.currentAssignee?.account?.fullName ??
              row.currentAssignee?.historicalName ??
              null)
            : null,
          isUnassigned: row.currentAssigneeId === null,
          taskDate: row.taskDate.toISOString().slice(0, 10),
          relevantTimestamp: new Date(effectiveMs).toISOString(),
          priority: row.priority,
          status: row.status,
        })),
      };
    }

    // general scope: active tasks for management; authorized tasks for Member
    const generalWhere =
      role === 'MEMBER'
        ? this.policy.buildMemberAllAuthorizedWhere(actor)
        : activeWhere;
    const rows = await readClient.task.findMany({
      where: generalWhere,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit,
      include: {
        currentAssigner: {
          select: {
            historicalName: true,
            account: { select: { fullName: true } },
          },
        },
        currentAssignee: {
          select: {
            historicalName: true,
            account: { select: { fullName: true } },
          },
        },
      },
    });

    return {
      scope: 'general',
      items: rows.map((row) => ({
        id: row.id,
        taskId: row.readableTaskId,
        entityName: row.entityName,
        title: row.title,
        assignedByName:
          row.currentAssigner.account?.fullName ??
          row.currentAssigner.historicalName ??
          'Employee',
        assigneeName: row.currentAssigneeId
          ? (row.currentAssignee?.account?.fullName ??
            row.currentAssignee?.historicalName ??
            null)
          : null,
        isUnassigned: row.currentAssigneeId === null,
        taskDate: row.taskDate.toISOString().slice(0, 10),
        relevantTimestamp: row.createdAt.toISOString(),
        priority: row.priority,
        status: row.status,
      })),
    };
  }

  async getRecentActivities(
    actor: AuthenticatedActor,
  ): Promise<DashboardRecentActivities> {
    const readClient = this.database.getReadClient();
    const visibleWhere =
      actor.role === 'MEMBER'
        ? this.policy.buildMemberAllAuthorizedWhere(actor)
        : this.policy.buildActiveVisibilityWhere(actor);

    const [recentTasks, recentCompletions, recentQueries] = await Promise.all([
      readClient.task.findMany({
        where: visibleWhere,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 6,
        select: {
          id: true,
          readableTaskId: true,
          entityName: true,
          title: true,
          createdAt: true,
        },
      }),
      readClient.completionSubmission.findMany({
        where: { task: visibleWhere },
        orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
        take: 6,
        select: {
          id: true,
          status: true,
          submittedAt: true,
          reviewedAt: true,
          task: {
            select: {
              id: true,
              readableTaskId: true,
              entityName: true,
              title: true,
            },
          },
        },
      }),
      readClient.taskQuery.findMany({
        where: {
          assignmentRelationship: {
            OR: [
              { assignerId: actor.accountId },
              { employeeId: actor.accountId },
            ],
          },
        },
        orderBy: [{ lastMessageAt: 'desc' }, { id: 'desc' }],
        take: 6,
        select: {
          id: true,
          lastMessageAt: true,
          task: {
            select: {
              id: true,
              readableTaskId: true,
              entityName: true,
            },
          },
        },
      }),
    ]);

    const combined: Array<{
      id: string;
      activityType: DashboardRecentActivities['items'][number]['activityType'];
      taskId: string;
      readableTaskId: string;
      entityName: string;
      summary: string;
      occurredAt: Date;
    }> = [];

    for (const t of recentTasks) {
      combined.push({
        id: `task-created-${t.id}`,
        activityType: 'TASK_CREATED',
        taskId: t.id,
        readableTaskId: t.readableTaskId,
        entityName: t.entityName,
        summary: `Created ${t.readableTaskId} (${t.entityName}): ${t.title}`,
        occurredAt: t.createdAt,
      });
    }

    for (const c of recentCompletions) {
      if (
        c.reviewedAt &&
        (c.status === 'ACCEPTED' || c.status === 'REJECTED')
      ) {
        combined.push({
          id: `comp-decided-${c.id}`,
          activityType: 'COMPLETION_DECIDED',
          taskId: c.task.id,
          readableTaskId: c.task.readableTaskId,
          entityName: c.task.entityName,
          summary: `Completion ${c.status.toLowerCase()} on ${c.task.readableTaskId} (${c.task.entityName})`,
          occurredAt: c.reviewedAt,
        });
      } else {
        combined.push({
          id: `comp-sub-${c.id}`,
          activityType: 'COMPLETION_SUBMITTED',
          taskId: c.task.id,
          readableTaskId: c.task.readableTaskId,
          entityName: c.task.entityName,
          summary: `Completion submitted on ${c.task.readableTaskId} (${c.task.entityName})`,
          occurredAt: c.submittedAt,
        });
      }
    }

    for (const q of recentQueries) {
      combined.push({
        id: `pq-${q.id}`,
        activityType: 'PRIVATE_QUERY_ACTIVITY',
        taskId: q.task.id,
        readableTaskId: q.task.readableTaskId,
        entityName: q.task.entityName,
        summary: `Query update on ${q.task.readableTaskId} (${q.task.entityName})`,
        occurredAt: q.lastMessageAt,
      });
    }

    combined.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());

    return {
      items: combined.slice(0, 10).map((item) => ({
        ...item,
        occurredAt: item.occurredAt.toISOString(),
      })),
    };
  }

  async getEntitiesDistribution(
    actor: AuthenticatedActor,
    query: DashboardFilterQuery,
  ): Promise<DashboardEntities> {
    this.policy.validateFilterQuery(actor, query);
    const readClient = this.database.getReadClient();
    const role = actor.role!;

    const where = this.policy.buildCommonFilterWhere(actor, query, true);
    const tasks = await readClient.task.findMany({
      where,
      select: {
        entityName: true,
        status: true,
        priority: true,
      },
    });

    const map = new Map<
      string,
      {
        totalTasks: number;
        unfinishedTasks: number;
        normalCount: number;
        urgentCount: number;
        assignedCount: number;
        inProgressCount: number;
        underReviewCount: number;
        reopenedCount: number;
        completedCount: number;
      }
    >();

    for (const task of tasks) {
      if (task.status === 'COMPLETED' && role !== 'MEMBER') {
        continue;
      }
      let bucket = map.get(task.entityName);
      if (!bucket) {
        bucket = {
          totalTasks: 0,
          unfinishedTasks: 0,
          normalCount: 0,
          urgentCount: 0,
          assignedCount: 0,
          inProgressCount: 0,
          underReviewCount: 0,
          reopenedCount: 0,
          completedCount: 0,
        };
        map.set(task.entityName, bucket);
      }
      bucket.totalTasks += 1;
      if (task.status === 'COMPLETED') {
        bucket.completedCount += 1;
      } else {
        bucket.unfinishedTasks += 1;
        if (task.priority === 'URGENT') bucket.urgentCount += 1;
        else bucket.normalCount += 1;

        if (task.status === 'ASSIGNED') bucket.assignedCount += 1;
        else if (task.status === 'IN_PROGRESS') bucket.inProgressCount += 1;
        else if (task.status === 'UNDER_REVIEW') bucket.underReviewCount += 1;
        else if (task.status === 'REOPENED') bucket.reopenedCount += 1;
      }
    }

    const items = Array.from(map.entries())
      .map(([entityName, stats]) => ({
        entityName,
        totalTasks: stats.totalTasks,
        unfinishedTasks: stats.unfinishedTasks,
        normalCount: stats.normalCount,
        urgentCount: stats.urgentCount,
        assignedCount: stats.assignedCount,
        inProgressCount: stats.inProgressCount,
        underReviewCount: stats.underReviewCount,
        reopenedCount: stats.reopenedCount,
        ...(role === 'MEMBER' ? { completedCount: stats.completedCount } : {}),
      }))
      .sort((a, b) => {
        if (b.unfinishedTasks !== a.unfinishedTasks) {
          return b.unfinishedTasks - a.unfinishedTasks;
        }
        if (b.totalTasks !== a.totalTasks) return b.totalTasks - a.totalTasks;
        return a.entityName.localeCompare(b.entityName);
      });

    return { items };
  }
}
