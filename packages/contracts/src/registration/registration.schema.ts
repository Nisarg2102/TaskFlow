import { z } from 'zod';
import { offsetTimestampSchema } from '../common/date.schema';
import {
  readableRequestIdSchema,
  resourceIdSchema,
} from '../common/identifier.schema';
import {
  offsetPaginationQuerySchema,
  offsetPaginationSchema,
} from '../common/pagination.schema';
import {
  emailAddressSchema,
  fullNameSchema,
  newPasswordSchema,
  registrationRejectionReasonSchema,
  searchQuerySchema,
  verifyOtpRequestSchema,
} from '../common/validation.schema';
import {
  decimalStringSchema,
  expectedVersionSchema,
} from '../common/version.schema';
import {
  registrationStatusSchema,
  requestedEmployeeRoleSchema,
} from '../enums';

export const registrationOtpRequestSchema = z
  .object({
    email: emailAddressSchema,
  })
  .strict();
export type RegistrationOtpRequest = z.infer<
  typeof registrationOtpRequestSchema
>;

export const otpDispatchResponseSchema = z.object({
  accepted: z.literal(true),
  expiresInSeconds: z.number().int().positive(),
  resendCooldownSeconds: z.number().int().positive(),
});
export type OtpDispatchResponse = z.infer<typeof otpDispatchResponseSchema>;

export const registrationOtpResponseSchema = z.discriminatedUnion('accepted', [
  otpDispatchResponseSchema,
  z.object({
    accepted: z.literal(false),
    status: z.enum(['ACTIVE', 'PENDING', 'REJECTED']),
  }),
]);
export type RegistrationOtpResponse = z.infer<
  typeof registrationOtpResponseSchema
>;

export const registrationOtpVerifyRequestSchema =
  verifyOtpRequestSchema.strict();
export type RegistrationOtpVerifyRequest = z.infer<
  typeof registrationOtpVerifyRequestSchema
>;

export const otpProofResponseSchema = z.object({
  verified: z.literal(true),
  proofExpiresAt: offsetTimestampSchema,
});
export type OtpProofResponse = z.infer<typeof otpProofResponseSchema>;

export const localRegistrationRequestSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailAddressSchema,
    password: newPasswordSchema,
    requestedRole: requestedEmployeeRoleSchema,
  })
  .strict();
export type LocalRegistrationRequest = z.infer<
  typeof localRegistrationRequestSchema
>;

export const googleRegistrationCompleteRequestSchema = z
  .object({
    fullName: fullNameSchema,
    requestedRole: requestedEmployeeRoleSchema,
  })
  .strict();
export type GoogleRegistrationCompleteRequest = z.infer<
  typeof googleRegistrationCompleteRequestSchema
>;

export const registrationReapplyRequestSchema = z
  .object({
    fullName: fullNameSchema,
    requestedRole: requestedEmployeeRoleSchema,
  })
  .strict();
export type RegistrationReapplyRequest = z.infer<
  typeof registrationReapplyRequestSchema
>;

export const registrationSubmissionSummarySchema = z.object({
  id: resourceIdSchema,
  requestId: readableRequestIdSchema,
  status: registrationStatusSchema,
  requestedRole: requestedEmployeeRoleSchema,
});
export type RegistrationSubmissionSummary = z.infer<
  typeof registrationSubmissionSummarySchema
>;

export const registrationCreateResponseSchema = z.object({
  registration: registrationSubmissionSummarySchema,
});
export type RegistrationCreateResponse = z.infer<
  typeof registrationCreateResponseSchema
>;

export const applicantRegistrationStatusSchema = z.object({
  id: resourceIdSchema,
  requestId: readableRequestIdSchema,
  fullName: z.string().min(1),
  email: z.email(),
  requestedRole: requestedEmployeeRoleSchema,
  status: registrationStatusSchema,
  rejectionReason: z.string().nullable(),
  createdAt: offsetTimestampSchema,
  reviewedAt: offsetTimestampSchema.nullable(),
  canReapply: z.boolean(),
});
export type ApplicantRegistrationStatus = z.infer<
  typeof applicantRegistrationStatusSchema
>;

export const registrationListQuerySchema = offsetPaginationQuerySchema.extend({
  status: registrationStatusSchema.optional(),
  requestedRole: requestedEmployeeRoleSchema.optional(),
  search: searchQuerySchema.optional(),
  createdFrom: offsetTimestampSchema.optional(),
  createdTo: offsetTimestampSchema.optional(),
  reviewedFrom: offsetTimestampSchema.optional(),
  reviewedTo: offsetTimestampSchema.optional(),
  sort: z
    .enum(['createdAtDesc', 'createdAtAsc', 'reviewedAtDesc', 'reviewedAtAsc'])
    .default('createdAtDesc'),
});
export type RegistrationListQuery = z.infer<typeof registrationListQuerySchema>;

export const registrationReviewerSummarySchema = z.object({
  id: resourceIdSchema,
  fullName: z.string().min(1),
});

export const registrationRequestItemSchema = z.object({
  id: resourceIdSchema,
  requestId: readableRequestIdSchema,
  applicantIdentityId: resourceIdSchema,
  fullName: z.string().min(1),
  email: z.email(),
  requestedRole: requestedEmployeeRoleSchema,
  status: registrationStatusSchema,
  createdAt: offsetTimestampSchema,
  reviewedBy: registrationReviewerSummarySchema.nullable(),
  reviewedAt: offsetTimestampSchema.nullable(),
  rejectionReason: z.string().nullable(),
  version: decimalStringSchema,
});
export type RegistrationRequestItem = z.infer<
  typeof registrationRequestItemSchema
>;

export const registrationDetailSchema = registrationRequestItemSchema.extend({
  availableActions: z.object({
    approve: z.boolean(),
    reject: z.boolean(),
  }),
});
export type RegistrationDetail = z.infer<typeof registrationDetailSchema>;

export const registrationListResponseSchema = z.object({
  items: z.array(registrationRequestItemSchema),
  pagination: offsetPaginationSchema,
});
export type RegistrationListResponse = z.infer<
  typeof registrationListResponseSchema
>;

export const approveRegistrationRequestSchema = z
  .object({
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type ApproveRegistrationRequest = z.infer<
  typeof approveRegistrationRequestSchema
>;

export const rejectRegistrationRequestSchema = z
  .object({
    expectedVersion: expectedVersionSchema,
    reason: registrationRejectionReasonSchema.optional(),
  })
  .strict();
export type RejectRegistrationRequest = z.infer<
  typeof rejectRegistrationRequestSchema
>;

export const registrationHistoryResponseSchema = z.object({
  items: z.array(registrationRequestItemSchema),
});
export type RegistrationHistoryResponse = z.infer<
  typeof registrationHistoryResponseSchema
>;
