import { z } from 'zod';
import {
  calendarDateSchema,
  offsetTimestampSchema,
} from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import { entityNameSchema } from '../common/validation.schema';
import { taskPrioritySchema } from '../enums';

// HISTORICAL_TASK_CONTRACTS, API and pagination: structural validation only.
// Authentication, cursor integrity, normalization to UTC, and authorized filtering
// are server responsibilities and must be checked on every request.
const queryLimit = z
  .union([
    z.number().int(),
    z
      .string()
      .regex(/^[0-9]+$/)
      .transform(Number),
  ])
  .pipe(z.number().int().min(1).max(100))
  .default(25);

export const completedTaskQuerySchema = z
  .strictObject({
    view: z.literal('completed'),
    deadline: z.enum(['NONE', 'ON_TIME', 'LATE']).optional(),
    search: z.string().optional(),
    entityName: entityNameSchema.optional(),
    historicalAssignerId: resourceIdSchema.optional(),
    completedEmployeeId: resourceIdSchema.optional(),
    taskDateFrom: calendarDateSchema.optional(),
    taskDateTo: calendarDateSchema.optional(),
    completedFrom: offsetTimestampSchema.optional(),
    completedTo: offsetTimestampSchema.optional(),
    priority: taskPrioritySchema.optional(),
    limit: queryLimit,
    cursor: z.string().optional(),
  })
  .refine(
    ({ taskDateFrom, taskDateTo }) =>
      !taskDateFrom || !taskDateTo || taskDateFrom <= taskDateTo,
    'taskDateFrom must not follow taskDateTo',
  )
  .refine(
    ({ completedFrom, completedTo }) =>
      !completedFrom ||
      !completedTo ||
      new Date(completedFrom).getTime() < new Date(completedTo).getTime(),
    'completedFrom must precede completedTo',
  );
export type CompletedTaskQuery = z.infer<typeof completedTaskQuerySchema>;
