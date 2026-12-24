import { z } from 'zod';
import {
  calendarDateSchema,
  offsetTimestampSchema,
} from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import { searchQuerySchema } from '../common/validation.schema';
import {
  employeeRoleSchema,
  taskPrioritySchema,
  taskStatusSchema,
} from '../enums';

export const dashboardDateTypeSchema = z.enum([
  'TASK_DATE',
  'GENERATION_DATE',
  'SUBMISSION_DATE',
  'APPROVAL_DATE',
]);
export type DashboardDateType = z.infer<typeof dashboardDateTypeSchema>;

export const dashboardOwnershipFilterSchema = z.enum([
  'ALL',
  'INVOLVED',
  'ASSIGNED_TO_ME',
  'ASSIGNED_BY_ME',
  'UNASSIGNED',
]);
export type DashboardOwnershipFilter = z.infer<
  typeof dashboardOwnershipFilterSchema
>;

export const dashboardFilterQuerySchema = z.object({
  dateType: dashboardDateTypeSchema.optional(),
  dateFrom: calendarDateSchema.optional(),
  dateTo: calendarDateSchema.optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  ownership: dashboardOwnershipFilterSchema.optional(),
  assignerId: resourceIdSchema.optional(),
  assigneeId: resourceIdSchema.optional(),
  entityName: searchQuerySchema.optional(),
  search: searchQuerySchema.optional(),
});
export type DashboardFilterQuery = z.infer<typeof dashboardFilterQuerySchema>;

export const dashboardTrendsQuerySchema = dashboardFilterQuerySchema.extend({
  granularity: z.enum(['DAY', 'WEEK', 'MONTH']).default('DAY'),
});
export type DashboardTrendsQuery = z.infer<typeof dashboardTrendsQuerySchema>;

export const dashboardMyWorkQuerySchema = z.object({
  taskDate: calendarDateSchema.optional(),
});
export type DashboardMyWorkQuery = z.infer<typeof dashboardMyWorkQuerySchema>;

export const dashboardRecentTasksScopeSchema = z.enum([
  'general',
  'assigned-to-me',
  'assigned-by-me',
]);
export type DashboardRecentTasksScope = z.infer<
  typeof dashboardRecentTasksScopeSchema
>;

export const dashboardRecentTasksQuerySchema =
  dashboardFilterQuerySchema.extend({
    scope: dashboardRecentTasksScopeSchema.default('general'),
    limit: z
      .union([
        z.number().int(),
        z
          .string()
          .regex(/^[0-9]+$/)
          .transform(Number),
      ])
      .pipe(z.number().int().min(1).max(20))
      .default(5),
  });
export type DashboardRecentTasksQuery = z.infer<
  typeof dashboardRecentTasksQuerySchema
>;

export const dashboardOverviewStatusCountsSchema = z.object({
  assigned: z.number().int().nonnegative(),
  inProgress: z.number().int().nonnegative(),
  underReview: z.number().int().nonnegative(),
  reopened: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative().optional(),
});
export type DashboardOverviewStatusCounts = z.infer<
  typeof dashboardOverviewStatusCountsSchema
>;

export const dashboardOverviewSchema = z.object({
  role: employeeRoleSchema,
  totalTasks: z.number().int().nonnegative(),
  unfinishedTasks: z.number().int().nonnegative(),
  statusCounts: dashboardOverviewStatusCountsSchema,
  priorityCounts: z.object({
    normal: z.number().int().nonnegative(),
    urgent: z.number().int().nonnegative(),
  }),
  assignedToMeCount: z.number().int().nonnegative().optional(),
  managedByMeCount: z.number().int().nonnegative().optional(),
  unassignedCount: z.number().int().nonnegative(),
});
export type DashboardOverview = z.infer<typeof dashboardOverviewSchema>;

export const dashboardActionRequiredSchema = z.object({
  newlyAssignedPersonalCount: z.number().int().nonnegative(),
  urgentUnfinishedCount: z.number().int().nonnegative(),
  personallyReopenedCount: z.number().int().nonnegative(),
  completionApprovalsAwaitingMeCount: z.number().int().nonnegative(),
  pendingRegistrationsCount: z.number().int().nonnegative().optional(),
  replyTasks: z
    .array(
      z.object({
        id: resourceIdSchema,
        title: z.string(),
        entityName: z.string(),
      }),
    )
    .optional(),
  privateQueriesAwaitingReplyCount: z.number().int().nonnegative(),
  unassignedTasksCount: z.number().int().nonnegative(),
});
export type DashboardActionRequired = z.infer<
  typeof dashboardActionRequiredSchema
>;

export const dashboardDistributionItemSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  count: z.number().int().nonnegative(),
});

export const dashboardStatusPriorityItemSchema = z.object({
  key: z.enum(['ASSIGNED', 'IN_PROGRESS', 'UNDER_REVIEW', 'REOPENED']),
  label: z.string().min(1),
  normal: z.number().int().nonnegative(),
  urgent: z.number().int().nonnegative(),
});
export type DashboardStatusPriorityItem = z.infer<
  typeof dashboardStatusPriorityItemSchema
>;

export const dashboardDistributionsSchema = z.object({
  statusDistribution: z.array(dashboardDistributionItemSchema),
  priorityDistribution: z.array(dashboardDistributionItemSchema),
  statusPriorityDistribution: z
    .array(dashboardStatusPriorityItemSchema)
    .optional(),
});
export type DashboardDistributions = z.infer<
  typeof dashboardDistributionsSchema
>;

export const dashboardTrendPointSchema = z.object({
  bucket: z.string().min(1),
  generatedCount: z.number().int().nonnegative(),
  completedCount: z.number().int().nonnegative().optional(),
});

export const dashboardTrendsSchema = z.object({
  granularity: z.enum(['DAY', 'WEEK', 'MONTH']),
  points: z.array(dashboardTrendPointSchema),
});
export type DashboardTrends = z.infer<typeof dashboardTrendsSchema>;

export const dashboardMyWorkSchema = z.object({
  selectedTaskDate: calendarDateSchema,
  forSelectedDateCount: z.number().int().nonnegative(),
  personallyAssignedUnfinishedCount: z.number().int().nonnegative(),
  managedByMeUnfinishedCount: z.number().int().nonnegative(),
  awaitingMyReviewCount: z.number().int().nonnegative(),
  myPendingSubmissionsCount: z.number().int().nonnegative(),
});
export type DashboardMyWork = z.infer<typeof dashboardMyWorkSchema>;

export const taskAgeBucketKeySchema = z.enum([
  '0-2',
  '3-7',
  '8-15',
  '16-30',
  '30+',
]);
export type TaskAgeBucketKey = z.infer<typeof taskAgeBucketKeySchema>;

export const dashboardTaskAgeSchema = z.object({
  buckets: z.array(
    z.object({
      bucket: taskAgeBucketKeySchema,
      label: z.string().min(1),
      count: z.number().int().nonnegative(),
    }),
  ),
  totalUnfinished: z.number().int().nonnegative(),
  note: z.string().min(1),
});
export type DashboardTaskAge = z.infer<typeof dashboardTaskAgeSchema>;

export const pendingVerificationPreviewSchema = z.object({
  taskId: resourceIdSchema,
  readableTaskId: z.string().min(1),
  submissionId: resourceIdSchema,
  entityName: z.string().min(1),
  title: z.string().min(1),
  submittedByName: z.string().min(1),
  submittedAt: offsetTimestampSchema,
});

export const dashboardCompletionsSchema = z.object({
  pendingVerificationCount: z.number().int().nonnegative(),
  pendingVerificationItems: z.array(pendingVerificationPreviewSchema),
  personalAcceptedTotal: z.number().int().nonnegative().optional(),
  personalRejectedTotal: z.number().int().nonnegative().optional(),
  personalPendingTotal: z.number().int().nonnegative().optional(),
});
export type DashboardCompletions = z.infer<typeof dashboardCompletionsSchema>;

export const dashboardPrivateQueriesSchema = z.object({
  queriesRaised: z.number().int().nonnegative(),
  queriesReceived: z.number().int().nonnegative(),
  openQueries: z.number().int().nonnegative(),
  resolvedQueries: z.number().int().nonnegative(),
  awaitingMyReply: z.number().int().nonnegative(),
});
export type DashboardPrivateQueries = z.infer<
  typeof dashboardPrivateQueriesSchema
>;

export const dashboardRegistrationsSchema = z.object({
  pendingAttempts: z.number().int().nonnegative(),
  approvedAttempts: z.number().int().nonnegative(),
  rejectedAttempts: z.number().int().nonnegative(),
  totalAttempts: z.number().int().nonnegative(),
});
export type DashboardRegistrations = z.infer<
  typeof dashboardRegistrationsSchema
>;

export const dashboardEmployeesSchema = z.object({
  totalActiveEmployees: z.number().int().nonnegative(),
  roleDistribution: z.object({
    ADMIN: z.number().int().nonnegative(),
    HEAD: z.number().int().nonnegative(),
    HOD: z.number().int().nonnegative(),
    MEMBER: z.number().int().nonnegative(),
  }),
});
export type DashboardEmployees = z.infer<typeof dashboardEmployeesSchema>;

export const dashboardRecentTaskItemSchema = z.object({
  id: resourceIdSchema,
  taskId: z.string().min(1),
  entityName: z.string().min(1),
  title: z.string().min(1),
  assignedByName: z.string().min(1),
  assigneeName: z.string().nullable(),
  isUnassigned: z.boolean(),
  taskDate: calendarDateSchema,
  relevantTimestamp: offsetTimestampSchema,
  priority: taskPrioritySchema,
  status: taskStatusSchema,
});
export type DashboardRecentTaskItem = z.infer<
  typeof dashboardRecentTaskItemSchema
>;

export const dashboardRecentTasksSchema = z.object({
  scope: dashboardRecentTasksScopeSchema,
  items: z.array(dashboardRecentTaskItemSchema),
});
export type DashboardRecentTasks = z.infer<typeof dashboardRecentTasksSchema>;

export const dashboardRecentActivityItemSchema = z.object({
  id: z.string().min(1),
  activityType: z.enum([
    'TASK_CREATED',
    'TASK_REASSIGNED',
    'COMPLETION_SUBMITTED',
    'COMPLETION_DECIDED',
    'PRIVATE_QUERY_ACTIVITY',
  ]),
  taskId: resourceIdSchema,
  readableTaskId: z.string().min(1),
  entityName: z.string().min(1),
  summary: z.string().min(1),
  occurredAt: offsetTimestampSchema,
});

export const dashboardRecentActivitiesSchema = z.object({
  items: z.array(dashboardRecentActivityItemSchema),
});
export type DashboardRecentActivities = z.infer<
  typeof dashboardRecentActivitiesSchema
>;

export const dashboardEntityItemSchema = z.object({
  entityName: z.string().min(1),
  totalTasks: z.number().int().nonnegative(),
  unfinishedTasks: z.number().int().nonnegative(),
  normalCount: z.number().int().nonnegative().optional(),
  urgentCount: z.number().int().nonnegative(),
  assignedCount: z.number().int().nonnegative().optional(),
  inProgressCount: z.number().int().nonnegative().optional(),
  underReviewCount: z.number().int().nonnegative().optional(),
  reopenedCount: z.number().int().nonnegative().optional(),
  completedCount: z.number().int().nonnegative().optional(),
});

export const dashboardEntitiesSchema = z.object({
  items: z.array(dashboardEntityItemSchema),
});
export type DashboardEntities = z.infer<typeof dashboardEntitiesSchema>;
