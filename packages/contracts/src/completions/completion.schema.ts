import { z } from 'zod';
import { offsetTimestampSchema } from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import { requiredBoundedTextSchema } from '../common/validation.schema';
import {
  decimalStringSchema,
  expectedVersionSchema,
} from '../common/version.schema';
import {
  completionStatusSchema,
  employeeRoleSchema,
  taskStatusSchema,
} from '../enums';

export const submitCompletionRequestSchema = z
  .object({
    remarks: requiredBoundedTextSchema(1, 5000, 'Completion remarks'),
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type SubmitCompletionRequest = z.infer<
  typeof submitCompletionRequestSchema
>;

export const submitCompletionResponseSchema = z.object({
  submissionId: resourceIdSchema,
  status: completionStatusSchema,
  taskStatus: taskStatusSchema,
  deadlineAtSubmission: offsetTimestampSchema.nullish(),
  deadlineTimeliness: z.string().optional(),
  submittedAt: offsetTimestampSchema,
  taskVersion: decimalStringSchema,
});
export type SubmitCompletionResponse = z.infer<
  typeof submitCompletionResponseSchema
>;

export const acceptCompletionRequestSchema = z
  .object({
    expectedTaskVersion: expectedVersionSchema,
    expectedSubmissionVersion: expectedVersionSchema,
  })
  .strict();
export type AcceptCompletionRequest = z.infer<
  typeof acceptCompletionRequestSchema
>;

export const rejectCompletionRequestSchema = z
  .object({
    deadlineAt: z.iso.datetime().optional(),
    instructions: requiredBoundedTextSchema(1, 5000, 'Rejection instructions'),
    expectedTaskVersion: expectedVersionSchema,
    expectedSubmissionVersion: expectedVersionSchema,
  })
  .strict();
export type RejectCompletionRequest = z.infer<
  typeof rejectCompletionRequestSchema
>;

export const completionSubmissionSchema = z.object({
  id: resourceIdSchema,
  taskId: resourceIdSchema,
  assignmentRelationshipId: resourceIdSchema,
  submittedBy: z.object({
    id: resourceIdSchema,
    fullName: z.string().min(1),
    role: employeeRoleSchema.nullable(),
    isDeleted: z.boolean(),
  }),
  remarks: z.string(),
  status: completionStatusSchema,
  deadlineAtSubmission: offsetTimestampSchema.nullish(),
  deadlineTimeliness: z.string().optional(),
  submittedAt: offsetTimestampSchema,
  reviewedBy: z
    .object({
      id: resourceIdSchema,
      fullName: z.string().min(1),
      role: employeeRoleSchema.nullable(),
      isDeleted: z.boolean(),
    })
    .nullable(),
  reviewedAt: offsetTimestampSchema.nullable(),
  rejectionInstructions: z.string().nullable(),
  supersededAt: offsetTimestampSchema.nullable(),
  version: decimalStringSchema,
});
export type CompletionSubmissionItem = z.infer<
  typeof completionSubmissionSchema
>;

export const completionHistoryResponseSchema = z.object({
  items: z.array(completionSubmissionSchema),
});
export type CompletionHistoryResponse = z.infer<
  typeof completionHistoryResponseSchema
>;
