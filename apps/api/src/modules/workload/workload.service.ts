import { Inject, Injectable } from '@nestjs/common';
import type {
  DashboardFilterQuery,
  EmployeeRole,
  IndividualWorkloadResponse,
  WorkloadItem,
  WorkloadListResponse,
} from '@tasky/contracts';
import { ResourceNotFoundError } from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { DashboardPolicy } from '../dashboard/dashboard.policy';
import { TasksPolicy } from '../tasks/tasks.policy';

@Injectable()
export class WorkloadService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(DashboardPolicy) private readonly dashboard: DashboardPolicy,
    @Inject(TasksPolicy) private readonly tasksPolicy: TasksPolicy,
  ) {}

  async listWorkload(
    actor: AuthenticatedActor,
    query: DashboardFilterQuery = {},
  ): Promise<WorkloadListResponse> {
    const readClient = this.database.getReadClient();
    this.dashboard.validateFilterQuery(actor, query);
    const targetEmployees = await this.findAuthorizedTargetAccounts(actor);
    if (targetEmployees.length === 0) {
      return { items: [] };
    }

    const targetIds = targetEmployees.map((emp) => emp.id);
    // Only management peers need the current role for task-level visibility.
    const needsAssigneeRole = actor.role === 'HEAD' || actor.role === 'HOD';
    const where = {
      status: { not: 'COMPLETED' as const },
      AND: [this.dashboard.buildCommonFilterWhere(actor, query, false)],
      currentAssigneeId: { in: targetIds },
    };
    const select = {
      id: true,
      status: true,
      priority: true,
      currentAssignerId: true,
      currentAssigneeId: true,
      version: true,
    } as const;
    const activeTasks = needsAssigneeRole
      ? await readClient.task.findMany({
          where,
          select: {
            ...select,
            currentAssignee: {
              select: { account: { select: { role: true } } },
            },
          },
        })
      : (await readClient.task.findMany({ where, select })).map((task) => ({
          ...task,
          currentAssignee: null,
        }));

    const personalCompletedCount =
      actor.role === 'MEMBER'
        ? await readClient.completionSubmission.count({
            where: {
              submittedById: actor.accountId,
              status: 'ACCEPTED',
              task: { status: 'COMPLETED' },
            },
          })
        : undefined;

    const counters = new Map<
      string,
      {
        assigned: number;
        inProgress: number;
        underReview: number;
        reopened: number;
        urgentUnfinished: number;
      }
    >();

    for (const emp of targetEmployees) {
      counters.set(emp.id, {
        assigned: 0,
        inProgress: 0,
        underReview: 0,
        reopened: 0,
        urgentUnfinished: 0,
      });
    }

    for (const task of activeTasks) {
      if (!task.currentAssigneeId) continue;
      if (
        !this.tasksPolicy.canViewActiveTask(actor, {
          id: task.id,
          status: task.status,
          currentAssignerId: task.currentAssignerId,
          currentAssigneeId: task.currentAssigneeId,
          currentAssigneeRole: task.currentAssignee?.account?.role ?? null,
          version: task.version,
        })
      ) {
        continue;
      }

      const bucket = counters.get(task.currentAssigneeId);
      if (!bucket) continue;

      if (task.status === 'ASSIGNED') bucket.assigned += 1;
      else if (task.status === 'IN_PROGRESS') bucket.inProgress += 1;
      else if (task.status === 'UNDER_REVIEW') bucket.underReview += 1;
      else if (task.status === 'REOPENED') bucket.reopened += 1;

      if (task.priority === 'URGENT') {
        bucket.urgentUnfinished += 1;
      }
    }

    const items: WorkloadItem[] = targetEmployees.map((emp) => {
      const c = counters.get(emp.id)!;
      const unfinishedTasks =
        c.assigned + c.inProgress + c.underReview + c.reopened;
      const totalTasks =
        actor.role === 'MEMBER' && personalCompletedCount !== undefined
          ? unfinishedTasks + personalCompletedCount
          : unfinishedTasks;

      return {
        employeeId: emp.id,
        fullName: emp.fullName,
        email: emp.email,
        role: emp.role as EmployeeRole,
        totalTasks,
        unfinishedTasks,
        assigned: c.assigned,
        inProgress: c.inProgress,
        underReview: c.underReview,
        reopened: c.reopened,
        urgentUnfinished: c.urgentUnfinished,
        ...(actor.role === 'MEMBER' && personalCompletedCount !== undefined
          ? { personalCompletedCount }
          : {}),
      };
    });

    items.sort((a, b) => {
      if (b.unfinishedTasks !== a.unfinishedTasks) {
        return b.unfinishedTasks - a.unfinishedTasks;
      }
      return a.fullName.localeCompare(b.fullName);
    });

    return { items };
  }

  async getIndividualWorkload(
    actor: AuthenticatedActor,
    employeeId: string,
    query: DashboardFilterQuery = {},
  ): Promise<IndividualWorkloadResponse> {
    const readClient = this.database.getReadClient();
    const target = await readClient.account.findUnique({
      where: { id: employeeId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
      },
    });

    if (
      !target ||
      target.status !== 'ACTIVE' ||
      !target.role ||
      !this.canViewTargetWorkload(actor, {
        id: target.id,
        role: target.role,
      })
    ) {
      throw new ResourceNotFoundError(
        'EMPLOYEE_NOT_FOUND',
        'Employee workload record not found.',
      );
    }

    this.dashboard.validateFilterQuery(actor, query);
    const tasks = await readClient.task.findMany({
      where: {
        status: { not: 'COMPLETED' },
        AND: [this.dashboard.buildCommonFilterWhere(actor, query, false)],
        currentAssigneeId: target.id,
      },
      orderBy: [{ priority: 'desc' }, { assignedAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        readableTaskId: true,
        entityName: true,
        title: true,
        priority: true,
        status: true,
        taskDate: true,
        currentAssignerId: true,
        currentAssigneeId: true,
        version: true,
        currentAssigner: {
          select: {
            historicalName: true,
            account: { select: { fullName: true } },
          },
        },
        currentAssignee: {
          select: {
            account: { select: { role: true } },
          },
        },
      },
    });

    const visibleTasks = tasks.filter((task) =>
      this.tasksPolicy.canViewActiveTask(actor, {
        id: task.id,
        status: task.status,
        currentAssignerId: task.currentAssignerId,
        currentAssigneeId: task.currentAssigneeId,
        currentAssigneeRole: task.currentAssignee?.account?.role ?? null,
        version: task.version,
      }),
    );

    let assigned = 0;
    let inProgress = 0;
    let underReview = 0;
    let reopened = 0;
    let urgentUnfinished = 0;

    for (const task of visibleTasks) {
      if (task.status === 'ASSIGNED') assigned += 1;
      else if (task.status === 'IN_PROGRESS') inProgress += 1;
      else if (task.status === 'UNDER_REVIEW') underReview += 1;
      else if (task.status === 'REOPENED') reopened += 1;
      if (task.priority === 'URGENT') urgentUnfinished += 1;
    }

    const unfinishedTasks = assigned + inProgress + underReview + reopened;
    const personalCompletedCount =
      actor.role === 'MEMBER'
        ? await readClient.completionSubmission.count({
            where: {
              submittedById: actor.accountId,
              status: 'ACCEPTED',
              task: { status: 'COMPLETED' },
            },
          })
        : undefined;

    return {
      employeeId: target.id,
      fullName: target.fullName,
      email: target.email,
      role: target.role,
      totalTasks:
        actor.role === 'MEMBER' && personalCompletedCount !== undefined
          ? unfinishedTasks + personalCompletedCount
          : unfinishedTasks,
      unfinishedTasks,
      assigned,
      inProgress,
      underReview,
      reopened,
      urgentUnfinished,
      ...(actor.role === 'MEMBER' && personalCompletedCount !== undefined
        ? { personalCompletedCount }
        : {}),
      activeTasks: visibleTasks.map((task) => ({
        id: task.id,
        taskId: task.readableTaskId,
        entityName: task.entityName,
        title: task.title,
        priority: task.priority,
        status: task.status,
        taskDate: task.taskDate.toISOString().slice(0, 10),
        currentAssignerName:
          task.currentAssigner.account?.fullName ??
          task.currentAssigner.historicalName ??
          'Employee',
      })),
    };
  }

  private canViewTargetWorkload(
    actor: AuthenticatedActor,
    target: { readonly id: string; readonly role: EmployeeRole },
  ): boolean {
    if (actor.status !== 'ACTIVE' || !actor.role) return false;

    if (actor.role !== 'ADMIN' && target.id === actor.accountId) return true;
    return (
      actor.role !== 'MEMBER' &&
      this.tasksPolicy.getAllowedTargetRoles(actor.role).includes(target.role)
    );
  }

  private async findAuthorizedTargetAccounts(actor: AuthenticatedActor) {
    if (actor.status !== 'ACTIVE' || !actor.role) return [];
    const roles =
      actor.role === 'MEMBER'
        ? []
        : [...this.tasksPolicy.getAllowedTargetRoles(actor.role)];
    return this.database.getReadClient().account.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          ...(actor.role === 'ADMIN' ? [] : [{ id: actor.accountId }]),
          { role: { in: roles } },
        ],
      },
      select: { id: true, fullName: true, email: true, role: true },
    });
  }
}
