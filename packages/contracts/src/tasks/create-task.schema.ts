import { z } from 'zod';
import { calendarDateSchema } from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import {
  entityNameSchema,
  requiredBoundedTextSchema,
} from '../common/validation.schema';
import { taskPrioritySchema } from '../enums';

// Structural validation only; assignee eligibility and assignment authority require backend checks.
export const createTaskRequestSchema = z.object({
  deadlineAt: z.iso.datetime().nullish(),
  title: requiredBoundedTextSchema(1, 200, 'Title'),
  entityName: entityNameSchema,
  taskDate: calendarDateSchema,
  description: requiredBoundedTextSchema(1, 5000, 'Description'),
  assigneeId: resourceIdSchema,
  priority: taskPrioritySchema.default('NORMAL'),
  // CR-001 rejects the removed field rather than silently discarding it.
  companyName: z.never().optional(),
});
export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;
