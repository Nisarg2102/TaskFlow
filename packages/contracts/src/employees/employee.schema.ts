import { z } from 'zod';
import { offsetTimestampSchema } from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import {
  offsetPaginationQuerySchema,
  offsetPaginationSchema,
} from '../common/pagination.schema';
import {
  emailAddressSchema,
  fullNameSchema,
  searchQuerySchema,
} from '../common/validation.schema';
import {
  decimalStringSchema,
  expectedVersionSchema,
} from '../common/version.schema';
import {
  authenticationMethodSchema,
  employeeRoleSchema,
  requestedEmployeeRoleSchema,
} from '../enums';

export const employeeListQuerySchema = offsetPaginationQuerySchema.extend({
  role: employeeRoleSchema.optional(),
  search: searchQuerySchema.optional(),
  sort: z
    .enum(['nameAsc', 'nameDesc', 'activatedAtDesc', 'activatedAtAsc'])
    .default('nameAsc'),
});
export type EmployeeListQuery = z.infer<typeof employeeListQuerySchema>;

export const employeeDirectoryItemSchema = z.object({
  id: resourceIdSchema,
  fullName: z.string().min(1),
  email: z.email(),
  role: employeeRoleSchema,
  isSystemAccount: z.boolean(),
  authenticationMethods: z.array(authenticationMethodSchema),
  activatedAt: offsetTimestampSchema,
  version: decimalStringSchema,
});
export type EmployeeDirectoryItem = z.infer<typeof employeeDirectoryItemSchema>;

export const employeeWorkloadSummarySchema = z.object({
  assigned: z.number().int().nonnegative(),
  inProgress: z.number().int().nonnegative(),
  underReview: z.number().int().nonnegative(),
  reopened: z.number().int().nonnegative(),
  activeTotal: z.number().int().nonnegative(),
  urgentCount: z.number().int().nonnegative(),
});
export type EmployeeWorkloadSummary = z.infer<
  typeof employeeWorkloadSummarySchema
>;

export const employeeDetailSchema = employeeDirectoryItemSchema.extend({
  workload: employeeWorkloadSummarySchema,
  hasPendingEmailChange: z.boolean(),
  availableActions: z.object({
    editName: z.boolean(),
    initiateEmailChange: z.boolean(),
    changeRole: z.boolean(),
    deleteEmployee: z.boolean(),
  }),
});
export type EmployeeDetail = z.infer<typeof employeeDetailSchema>;

export const employeeListResponseSchema = z.object({
  items: z.array(employeeDirectoryItemSchema),
  pagination: offsetPaginationSchema,
});
export type EmployeeListResponse = z.infer<typeof employeeListResponseSchema>;

export const updateEmployeeNameRequestSchema = z
  .object({
    fullName: fullNameSchema,
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type UpdateEmployeeNameRequest = z.infer<
  typeof updateEmployeeNameRequestSchema
>;

export const initiateEmployeeEmailChangeRequestSchema = z
  .object({
    newEmail: emailAddressSchema,
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type InitiateEmployeeEmailChangeRequest = z.infer<
  typeof initiateEmployeeEmailChangeRequestSchema
>;

export const assignableEmployeeRoleSchema = requestedEmployeeRoleSchema;

export const roleChangePreviewQuerySchema = z.object({
  targetRole: requestedEmployeeRoleSchema,
});
export type RoleChangePreviewQuery = z.infer<
  typeof roleChangePreviewQuerySchema
>;

export const roleChangePreviewSchema = z.object({
  currentRole: employeeRoleSchema,
  targetRole: requestedEmployeeRoleSchema,
  canChange: z.boolean(),
  unfinishedPersonallyAssignedCount: z.number().int().nonnegative(),
  assignerTransferCount: z.number().int().nonnegative(),
  employeeVersion: decimalStringSchema,
  previewToken: z.string().min(16).max(512),
});
export type RoleChangePreview = z.infer<typeof roleChangePreviewSchema>;

export const executeRoleChangeRequestSchema = z
  .object({
    targetRole: requestedEmployeeRoleSchema,
    expectedVersion: expectedVersionSchema,
    previewToken: z.string().min(16).max(512),
  })
  .strict();
export type ExecuteRoleChangeRequest = z.infer<
  typeof executeRoleChangeRequestSchema
>;

export const deletionModeSchema = z.enum(['WITH_TRANSFER', 'WITHOUT_TRANSFER']);
export type DeletionMode = z.infer<typeof deletionModeSchema>;

export const deletionTransferTaskPreviewSchema = z.object({
  id: resourceIdSchema,
  taskId: z.string().min(1),
  title: z.string().min(1),
  entityName: z.string().min(1),
  currentAssignerId: resourceIdSchema,
  currentAssignerRole: employeeRoleSchema,
});
export type DeletionTransferTaskPreview = z.infer<
  typeof deletionTransferTaskPreviewSchema
>;

export const employeeDeletionPreviewSchema = z.object({
  employeeId: resourceIdSchema,
  employeeRole: employeeRoleSchema,
  unfinishedPersonallyAssignedCount: z.number().int().nonnegative(),
  assignerTransferCount: z.number().int().nonnegative(),
  eligibleManagementSuccessors: z.array(
    z.object({
      id: resourceIdSchema,
      fullName: z.string().min(1),
      role: employeeRoleSchema,
    }),
  ),
  allowedDeletionModes: z.array(deletionModeSchema),
  transferTasks: z.array(deletionTransferTaskPreviewSchema),
  employeeVersion: decimalStringSchema,
  previewToken: z.string().min(16).max(512),
});
export type EmployeeDeletionPreview = z.infer<
  typeof employeeDeletionPreviewSchema
>;

export const deletionCandidateQuerySchema = offsetPaginationQuerySchema.extend({
  taskId: resourceIdSchema.optional(),
  search: searchQuerySchema.optional(),
});
export type DeletionCandidateQuery = z.infer<
  typeof deletionCandidateQuerySchema
>;

export const deletionCandidateItemSchema = z.object({
  id: resourceIdSchema,
  fullName: z.string().min(1),
  email: z.email(),
  role: employeeRoleSchema,
});
export type DeletionCandidateItem = z.infer<typeof deletionCandidateItemSchema>;

export const deletionCandidateListResponseSchema = z.object({
  items: z.array(deletionCandidateItemSchema),
  pagination: offsetPaginationSchema,
});
export type DeletionCandidateListResponse = z.infer<
  typeof deletionCandidateListResponseSchema
>;

export const employeeDeletionTransferItemSchema = z
  .object({
    taskId: resourceIdSchema,
    replacementEmployeeId: resourceIdSchema,
  })
  .strict();
export type EmployeeDeletionTransferItem = z.infer<
  typeof employeeDeletionTransferItemSchema
>;

export const deleteEmployeeRequestSchema = z
  .object({
    mode: deletionModeSchema,
    expectedVersion: expectedVersionSchema,
    previewToken: z.string().min(16).max(512),
    transfers: z.array(employeeDeletionTransferItemSchema).default([]),
    managementSuccessorId: resourceIdSchema.optional(),
  })
  .strict();
export type DeleteEmployeeRequest = z.infer<typeof deleteEmployeeRequestSchema>;

export const deleteEmployeeResultSchema = z.object({
  deletedEmployeeId: resourceIdSchema,
  transferredTaskCount: z.number().int().nonnegative(),
  unassignedTaskCount: z.number().int().nonnegative(),
  assignerTransferCount: z.number().int().nonnegative(),
  operationId: resourceIdSchema,
  state: z.enum([
    'PREPARED',
    'COMMITTED',
    'ABORTED',
    'UNRESOLVED',
    'RECONCILED',
  ]),
  resultCode: z.enum([
    'PENDING_EXTERNAL_DURABILITY',
    'COMPLETED',
    'ABORTED',
    'RECONCILIATION_REQUIRED',
  ]),
});
export type DeleteEmployeeResult = z.infer<typeof deleteEmployeeResultSchema>;
