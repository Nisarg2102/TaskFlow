import { describe, expect, it } from 'vitest';
import {
  dashboardOverviewSchema,
  dashboardRecentTasksQuerySchema,
  dashboardTaskAgeSchema,
  individualWorkloadResponseSchema,
  workloadItemSchema,
} from './index';

describe('BATCH-05 Dashboard and Workload shared Zod contracts', () => {
  it('validates management vs Member overview schemas and omits management completion metrics', () => {
    const adminOverview = dashboardOverviewSchema.parse({
      role: 'ADMIN',
      totalTasks: 12,
      unfinishedTasks: 12,
      statusCounts: {
        assigned: 4,
        inProgress: 5,
        underReview: 2,
        reopened: 1,
      },
      priorityCounts: { normal: 9, urgent: 3 },
      managedByMeCount: 6,
      unassignedCount: 1,
    });
    expect(adminOverview.statusCounts.completed).toBeUndefined();
    expect(adminOverview.assignedToMeCount).toBeUndefined();

    const memberOverview = dashboardOverviewSchema.parse({
      role: 'MEMBER',
      totalTasks: 8,
      unfinishedTasks: 5,
      statusCounts: {
        assigned: 2,
        inProgress: 2,
        underReview: 1,
        reopened: 0,
        completed: 3,
      },
      priorityCounts: { normal: 4, urgent: 1 },
      assignedToMeCount: 5,
      unassignedCount: 0,
    });
    expect(memberOverview.statusCounts.completed).toBe(3);
  });

  it('validates recent tasks query defaults, approved task age buckets, and workload responses', () => {
    const parsedQuery = dashboardRecentTasksQuerySchema.parse({});
    expect(parsedQuery.scope).toBe('general');
    expect(parsedQuery.limit).toBe(5);

    const age = dashboardTaskAgeSchema.parse({
      buckets: [
        { bucket: '0-2', label: '0 to 2 days', count: 3 },
        { bucket: '3-7', label: '3 to 7 days', count: 2 },
        { bucket: '8-15', label: '8 to 15 days', count: 1 },
        { bucket: '16-30', label: '16 to 30 days', count: 0 },
        { bucket: '30+', label: 'More than 30 days', count: 0 },
      ],
      totalUnfinished: 6,
      note: 'Age is calculated from task generation date and does not indicate overdue status.',
    });
    expect(age.buckets).toHaveLength(5);

    const workload = workloadItemSchema.parse({
      employeeId: '0195f000-0000-7000-8000-000000000010',
      fullName: 'Member One',
      email: 'member1@tasky.local',
      role: 'MEMBER',
      totalTasks: 4,
      unfinishedTasks: 4,
      assigned: 1,
      inProgress: 2,
      underReview: 1,
      reopened: 0,
      urgentUnfinished: 1,
    });
    expect(workload.personalCompletedCount).toBeUndefined();

    const individual = individualWorkloadResponseSchema.parse({
      ...workload,
      activeTasks: [
        {
          id: '0195f000-0000-7000-8000-000000000101',
          taskId: 'TASK-000001',
          entityName: 'ACME CORP',
          title: 'Monthly Audit',
          priority: 'URGENT',
          status: 'IN_PROGRESS',
          taskDate: '2026-12-09',
          currentAssignerName: 'HOD One',
        },
      ],
    });
    expect(individual.activeTasks).toHaveLength(1);
  });
});
