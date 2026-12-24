import { z } from 'zod';
import {
  calendarDateSchema,
  offsetTimestampSchema,
} from '../common/date.schema';
import {
  readableTaskIdSchema,
  resourceIdSchema,
} from '../common/identifier.schema';
import {
  offsetPaginationQuerySchema,
  offsetPaginationSchema,
} from '../common/pagination.schema';
import {
  entityNameSchema,
  requiredBoundedTextSchema,
  searchQuerySchema,
  taskTitleSchema,
} from '../common/validation.schema';
import {
  decimalStringSchema,
  expectedVersionSchema,
} from '../common/version.schema';
import {
  assignmentCreationSourceSchema,
  employeeRoleSchema,
  reassignmentSourceSchema,
  taskPrioritySchema,
  taskStatusSchema,
} from '../enums';

export const taskOwnershipFilterSchema = z.enum([
  'INVOLVED',
  'ALL',
  'MANAGED_BY_ME',
  'ASSIGNED_TO_ME',
]);
export type TaskOwnershipFilter = z.infer<typeof taskOwnershipFilterSchema>;

export const taskAssignmentStateFilterSchema = z.enum([
  'ALL',
  'ASSIGNED',
  'UNASSIGNED',
]);
export type TaskAssignmentStateFilter = z.infer<
  typeof taskAssignmentStateFilterSchema
>;

export const activeTaskSortSchema = z.enum([
  'createdAtDesc',
  'createdAtAsc',
  'lastModifiedAtDesc',
  'taskDateAsc',
  'taskDateDesc',
  'priorityDesc',
]);

export const activeTaskListQuerySchema = offsetPaginationQuerySchema.extend({
  view: z.literal('active').default('active'),
  deadline: z.enum(['NONE', 'HAS', 'UPCOMING', 'TODAY', 'OVERDUE']).optional(),
  search: searchQuerySchema.optional(),
  status: z
    .enum(['ASSIGNED', 'IN_PROGRESS', 'UNDER_REVIEW', 'REOPENED'])
    .optional(),
  priority: taskPrioritySchema.optional(),
  ownership: taskOwnershipFilterSchema.default('ALL'),
  assignerId: resourceIdSchema.optional(),
  assigneeId: resourceIdSchema.optional(),
  entityName: entityNameSchema.optional(),
  dateType: z
    .enum(['TASK_DATE', 'CREATED_AT', 'LAST_MODIFIED_AT', 'SUBMISSION_DATE'])
    .default('TASK_DATE'),
  dateFrom: calendarDateSchema.optional(),
  dateTo: calendarDateSchema.optional(),
  assignmentState: taskAssignmentStateFilterSchema.default('ALL'),
  sort: activeTaskSortSchema.default('createdAtDesc'),
});
export type ActiveTaskListQuery = z.infer<typeof activeTaskListQuerySchema>;

export const myTasksQuerySchema = offsetPaginationQuerySchema.extend({
  deadline: z.enum(['NONE', 'HAS', 'UPCOMING', 'TODAY', 'OVERDUE']).optional(),
  search: searchQuerySchema.optional(),
  status: z
    .enum(['ASSIGNED', 'IN_PROGRESS', 'UNDER_REVIEW', 'REOPENED'])
    .optional(),
  priority: taskPrioritySchema.optional(),
  entityName: entityNameSchema.optional(),
  sort: activeTaskSortSchema.default('createdAtDesc'),
});
export type MyTasksQuery = z.infer<typeof myTasksQuerySchema>;

export const assignmentCandidateQuerySchema =
  offsetPaginationQuerySchema.extend({
    search: searchQuerySchema.optional(),
    role: employeeRoleSchema.optional(),
  });
export type AssignmentCandidateQuery = z.infer<
  typeof assignmentCandidateQuerySchema
>;

export const assignmentCandidateSchema = z.object({
  id: resourceIdSchema,
  fullName: z.string().min(1),
  email: z.email(),
  role: employeeRoleSchema,
});
export type AssignmentCandidate = z.infer<typeof assignmentCandidateSchema>;

export const assignmentCandidateListResponseSchema = z.object({
  items: z.array(assignmentCandidateSchema),
  pagination: offsetPaginationSchema,
});

export const updateTaskRequestSchema = z
  .object({
    deadlineAt: z.iso.datetime().nullish(),
    title: taskTitleSchema.optional(),
    entityName: entityNameSchema.optional(),
    taskDate: calendarDateSchema.optional(),
    description: requiredBoundedTextSchema(1, 5000, 'Description').optional(),
    priority: taskPrioritySchema.optional(),
    expectedVersion: expectedVersionSchema,
    companyName: z.never().optional(),
  })
  .strict();
export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;

export const openTaskRequestSchema = z
  .object({
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type OpenTaskRequest = z.infer<typeof openTaskRequestSchema>;

export const transferTaskRequestSchema = z
  .object({
    replacementEmployeeId: resourceIdSchema,
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type TransferTaskRequest = z.infer<typeof transferTaskRequestSchema>;
export const reassignTaskRequestSchema = transferTaskRequestSchema.extend({
  deadlineAt: z.iso.datetime().optional(),
});
export type ReassignTaskRequest = z.infer<typeof reassignTaskRequestSchema>;

export const recoverTaskRequestSchema = z
  .object({
    assigneeId: resourceIdSchema,
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type RecoverTaskRequest = z.infer<typeof recoverTaskRequestSchema>;

export const taskParticipantSummarySchema = z.object({
  id: resourceIdSchema,
  fullName: z.string().min(1),
  role: employeeRoleSchema.optional(),
  isDeleted: z.boolean().optional(),
});

export const taskAvailableActionsSchema = z.object({
  edit: z.boolean(),
  reassign: z.boolean(),
  delete: z.boolean(),
  open: z.boolean(),
  recover: z.boolean(),
  submitCompletion: z.boolean(),
  verifyCompletion: z.boolean(),
  createQuery: z.boolean(),
});

export const taskResourceSchema = z.object({
  deadlineAt: offsetTimestampSchema.nullish(),
  deadlineRevision: z.number().optional(),
  deadlineModifiedAt: offsetTimestampSchema.nullish(),
  deadlineModifiedBy: z.string().nullish(),
  deadlineAction: z.string().nullish(),
  deadlineCondition: z.string().nullish(),
  id: resourceIdSchema,
  taskId: readableTaskIdSchema,
  title: z.string().min(1),
  entityName: z.string().min(1),
  taskDate: calendarDateSchema,
  description: z.string().min(1),
  priority: taskPrioritySchema,
  status: taskStatusSchema,
  currentAssigner: taskParticipantSummarySchema,
  currentAssignee: taskParticipantSummarySchema.nullable(),
  isUnassigned: z.boolean(),
  createdAt: offsetTimestampSchema,
  assignedAt: offsetTimestampSchema,
  assignerResponsibilitySince: offsetTimestampSchema,
  lastModifiedAt: offsetTimestampSchema,
  completedAt: offsetTimestampSchema.nullable(),
  version: decimalStringSchema,
  availableActions: taskAvailableActionsSchema,
});
export type TaskResource = z.infer<typeof taskResourceSchema>;

export const taskReassignmentHistoryItemSchema = z.object({
  id: resourceIdSchema,
  previousEmployeeId: resourceIdSchema,
  previousEmployeeName: z.string().min(1),
  replacementEmployeeId: resourceIdSchema,
  replacementEmployeeName: z.string().min(1),
  performedById: resourceIdSchema,
  previousStatus: taskStatusSchema,
  previousRole: employeeRoleSchema.nullable().optional(),
  replacementRole: employeeRoleSchema.nullable().optional(),
  actorName: z.string().nullable().optional(),
  actorRole: employeeRoleSchema.nullable().optional(),
  previousRelationshipId: resourceIdSchema.nullable().optional(),
  newRelationshipId: resourceIdSchema.nullable().optional(),
  source: reassignmentSourceSchema,
  createdAt: offsetTimestampSchema,
});

export const taskAssignmentRelationshipItemSchema = z.object({
  id: resourceIdSchema,
  assignerId: resourceIdSchema,
  assignerName: z.string().min(1),
  assignerRole: employeeRoleSchema,
  employeeId: resourceIdSchema,
  employeeName: z.string().min(1),
  employeeRole: employeeRoleSchema,
  creationSource: assignmentCreationSourceSchema,
  createdAt: offsetTimestampSchema,
  closedAt: offsetTimestampSchema.nullable(),
});

export const completedTaskHistoryMetaSchema = z.object({
  originalCreator: taskParticipantSummarySchema,
  historicalAssigner: taskParticipantSummarySchema,
  completedEmployee: taskParticipantSummarySchema,
  reviewer: taskParticipantSummarySchema,
  completionRemarks: z.string(),
  employeeSnapshotSource: z.string(),
  completedAt: offsetTimestampSchema,
});

export const taskDetailSchema = taskResourceSchema.extend({
  reassignmentHistory: z.array(taskReassignmentHistoryItemSchema),
  assignmentRelationships: z.array(taskAssignmentRelationshipItemSchema),
  historicalCompletion: completedTaskHistoryMetaSchema.nullable(),
});
export type TaskDetail = z.infer<typeof taskDetailSchema>;

export const activeTaskListResponseSchema = z.object({
  summary: z
    .object({
      ASSIGNED: z.number(),
      IN_PROGRESS: z.number(),
      UNDER_REVIEW: z.number(),
      REOPENED: z.number(),
      urgent: z.number(),
    })
    .optional(),
  items: z.array(taskResourceSchema),
  pagination: offsetPaginationSchema,
});
export type ActiveTaskListResponse = z.infer<
  typeof activeTaskListResponseSchema
>;

export const completedTaskItemSchema = z.object({
  id: resourceIdSchema,
  taskId: readableTaskIdSchema,
  title: z.string().min(1),
  entityName: z.string().min(1),
  taskDate: calendarDateSchema,
  priority: taskPrioritySchema,
  deadlineAt: offsetTimestampSchema.nullish(),
  deadlineTimeliness: z.string().optional(),
  status: z.literal('COMPLETED'),
  completedAt: offsetTimestampSchema,
  originalCreator: taskParticipantSummarySchema,
  historicalAssigner: taskParticipantSummarySchema,
  completedEmployee: taskParticipantSummarySchema,
  reviewer: taskParticipantSummarySchema,
  version: decimalStringSchema,
});
export type CompletedTaskItem = z.infer<typeof completedTaskItemSchema>;
