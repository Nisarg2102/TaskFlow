import { assignmentRoles } from '../tasks/tasks.policy';
import { Injectable } from '@nestjs/common';
import type {
  DashboardFilterQuery,
  EmployeeRole,
  TaskAgeBucketKey,
} from '@tasky/contracts';
import type { Prisma } from '@tasky/database';
import {
  asiaKolkataDateRangeToUtcBounds,
  compareCalendarDates,
  normalizeEntityName,
} from '@tasky/utils';
import { DomainError } from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';

const MS_PER_DAY = 86_400_000;
const KOLKATA_OFFSET_MS = (5 * 60 + 30) * 60_000;

@Injectable()
export class DashboardPolicy {
  getTodayKolkataCalendarDate(now: Date = new Date()): string {
    return new Date(now.getTime() + KOLKATA_OFFSET_MS)
      .toISOString()
      .slice(0, 10);
  }

  getKolkataCalendarDate(value: Date): string {
    return new Date(value.getTime() + KOLKATA_OFFSET_MS)
      .toISOString()
      .slice(0, 10);
  }

  validateFilterQuery(
    actor: AuthenticatedActor,
    query: DashboardFilterQuery,
  ): void {
    const role: EmployeeRole = actor.role!;

    if (
      query.dateFrom &&
      query.dateTo &&
      compareCalendarDates(query.dateFrom, query.dateTo) > 0
    ) {
      throw new DomainError({
        code: 'VALIDATION_FAILED',
        message: 'dateFrom must not be later than dateTo.',
      });
    }

    if ((query.dateFrom || query.dateTo) && !query.dateType) {
      // Allow default GENERATION_DATE or explicit dateType; keep consistent if only date range supplied
    }

    if (role !== 'MEMBER') {
      if (query.status === 'COMPLETED' || query.dateType === 'APPROVAL_DATE') {
        throw new DomainError({
          code: 'VALIDATION_FAILED',
          message:
            'Completed-task filters and completion analytics are excluded from operational management dashboards.',
        });
      }
    }

    if (role === 'ADMIN' && query.ownership === 'ASSIGNED_TO_ME') {
      throw new DomainError({
        code: 'VALIDATION_FAILED',
        message: 'Admin accounts cannot hold personally assigned tasks.',
      });
    }
  }

  buildActiveVisibilityWhere(actor: AuthenticatedActor): Prisma.TaskWhereInput {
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

  buildMemberAllAuthorizedWhere(
    actor: AuthenticatedActor,
  ): Prisma.TaskWhereInput {
    return {
      OR: [
        {
          status: { not: 'COMPLETED' },
          OR: [
            { currentAssigneeId: actor.accountId },
            { currentAssignerId: actor.accountId },
          ],
        },
        {
          status: 'COMPLETED',
          completionSubmissions: {
            some: {
              status: 'ACCEPTED',
              submittedById: actor.accountId,
            },
          },
        },
      ],
    };
  }

  buildCommonFilterWhere(
    actor: AuthenticatedActor,
    query: DashboardFilterQuery,
    includeCompletedForMember: boolean,
  ): Prisma.TaskWhereInput {
    const visibility =
      includeCompletedForMember && actor.role === 'MEMBER'
        ? this.buildMemberAllAuthorizedWhere(actor)
        : this.buildActiveVisibilityWhere(actor);

    const clauses: Prisma.TaskWhereInput[] = [visibility];

    if (query.ownership === 'INVOLVED') {
      clauses.push({
        OR: [
          { currentAssigneeId: actor.accountId },
          { currentAssignerId: actor.accountId },
        ],
      });
    }
    if (query.search) {
      const match = { contains: query.search, mode: 'insensitive' as const };
      clauses.push({
        OR: [
          { title: match },
          { entityName: match },
          { readableTaskId: match },
          { currentAssignee: { account: { fullName: match } } },
          { currentAssigner: { account: { fullName: match } } },
        ],
      });
    }
    if (query.status) {
      clauses.push({ status: query.status });
    }
    if (query.priority) {
      clauses.push({ priority: query.priority });
    }
    if (query.ownership === 'ASSIGNED_TO_ME') {
      clauses.push({ currentAssigneeId: actor.accountId });
    } else if (query.ownership === 'ASSIGNED_BY_ME') {
      clauses.push({ currentAssignerId: actor.accountId });
    } else if (query.ownership === 'UNASSIGNED') {
      clauses.push({ currentAssigneeId: null });
    }
    if (query.assignerId) {
      clauses.push({ currentAssignerId: query.assignerId });
    }
    if (query.assigneeId) {
      clauses.push({ currentAssigneeId: query.assigneeId });
    }
    if (query.entityName) {
      const normalized = normalizeEntityName(query.entityName);
      if (normalized) {
        clauses.push({
          entityName: { contains: normalized, mode: 'insensitive' },
        });
      }
    }

    if (query.dateFrom || query.dateTo) {
      const effectiveDateType = query.dateType ?? 'GENERATION_DATE';
      const from = query.dateFrom ?? '1970-01-01';
      const to = query.dateTo ?? '2999-12-31';

      if (effectiveDateType === 'TASK_DATE') {
        clauses.push({
          taskDate: {
            gte: new Date(`${from}T00:00:00.000Z`),
            lte: new Date(`${to}T00:00:00.000Z`),
          },
        });
      } else {
        const bounds = asiaKolkataDateRangeToUtcBounds(from, to);
        if (effectiveDateType === 'GENERATION_DATE') {
          clauses.push({
            createdAt: {
              gte: bounds.startInclusive,
              lt: bounds.endExclusive,
            },
          });
        } else if (effectiveDateType === 'SUBMISSION_DATE') {
          clauses.push({
            completionSubmissions: {
              some: {
                submittedAt: {
                  gte: bounds.startInclusive,
                  lt: bounds.endExclusive,
                },
              },
            },
          });
        } else if (effectiveDateType === 'APPROVAL_DATE') {
          clauses.push({
            status: 'COMPLETED',
            completionSubmissions: {
              some: {
                status: 'ACCEPTED',
                reviewedAt: {
                  gte: bounds.startInclusive,
                  lt: bounds.endExclusive,
                },
              },
            },
          });
        }
      }
    }

    return clauses.length === 1 ? clauses[0]! : { AND: clauses };
  }

  getAgeBucket(createdAt: Date, now: Date = new Date()): TaskAgeBucketKey {
    const todayDate = this.getKolkataCalendarDate(now);
    const createdDate = this.getKolkataCalendarDate(createdAt);
    const todayMs = Date.parse(`${todayDate}T00:00:00.000Z`);
    const createdMs = Date.parse(`${createdDate}T00:00:00.000Z`);
    const ageDays = Math.max(0, Math.floor((todayMs - createdMs) / MS_PER_DAY));

    if (ageDays <= 2) return '0-2';
    if (ageDays <= 7) return '3-7';
    if (ageDays <= 15) return '8-15';
    if (ageDays <= 30) return '16-30';
    return '30+';
  }

  formatTrendBucket(
    value: Date,
    granularity: 'DAY' | 'WEEK' | 'MONTH',
  ): string {
    const kolkataDate = this.getKolkataCalendarDate(value);
    if (granularity === 'DAY') {
      return kolkataDate;
    }
    if (granularity === 'MONTH') {
      return kolkataDate.slice(0, 7);
    }
    // ISO week start Monday in YYYY-MM-DD (UTC calculation on shifted calendar date)
    const parsed = new Date(`${kolkataDate}T00:00:00.000Z`);
    const dayOfWeek = parsed.getUTCDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    parsed.setUTCDate(parsed.getUTCDate() + diffToMonday);
    return parsed.toISOString().slice(0, 10);
  }
}
