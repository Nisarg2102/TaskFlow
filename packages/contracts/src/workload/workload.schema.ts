import { z } from 'zod';
import { calendarDateSchema } from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import {
  employeeRoleSchema,
  taskPrioritySchema,
  taskStatusSchema,
} from '../enums';

export const workloadItemSchema = z.object({
  employeeId: resourceIdSchema,
  fullName: z.string().min(1),
  email: z.email(),
  role: employeeRoleSchema,
  totalTasks: z.number().int().nonnegative(),
  unfinishedTasks: z.number().int().nonnegative(),
  assigned: z.number().int().nonnegative(),
  inProgress: z.number().int().nonnegative(),
  underReview: z.number().int().nonnegative(),
  reopened: z.number().int().nonnegative(),
  urgentUnfinished: z.number().int().nonnegative(),
  personalCompletedCount: z.number().int().nonnegative().optional(),
});
export type WorkloadItem = z.infer<typeof workloadItemSchema>;

export const workloadListResponseSchema = z.object({
  items: z.array(workloadItemSchema),
});
export type WorkloadListResponse = z.infer<typeof workloadListResponseSchema>;

export const workloadTaskSummarySchema = z.object({
  id: resourceIdSchema,
  taskId: z.string().min(1),
  entityName: z.string().min(1),
  title: z.string().min(1),
  priority: taskPrioritySchema,
  status: taskStatusSchema,
  taskDate: calendarDateSchema,
  currentAssignerName: z.string().min(1),
});

export const individualWorkloadResponseSchema = workloadItemSchema.extend({
  activeTasks: z.array(workloadTaskSummarySchema),
});
export type IndividualWorkloadResponse = z.infer<
  typeof individualWorkloadResponseSchema
>;
