import { z } from 'zod';
import { offsetTimestampSchema } from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import {
  emailAddressSchema,
  fullNameSchema,
  newPasswordSchema,
  verifyOtpRequestSchema,
} from '../common/validation.schema';
import {
  decimalStringSchema,
  expectedVersionSchema,
} from '../common/version.schema';
import {
  accountStatusSchema,
  authenticationMethodSchema,
  emailChangeStatusSchema,
  employeeRoleSchema,
} from '../enums';

export const profileResponseSchema = z.object({
  id: resourceIdSchema,
  fullName: z.string().min(1),
  email: z.email(),
  role: employeeRoleSchema.nullable(),
  status: accountStatusSchema,
  authenticationMethods: z.array(authenticationMethodSchema),
  activatedAt: offsetTimestampSchema.nullable(),
  version: decimalStringSchema,
  availableActions: z.object({
    editName: z.boolean(),
    changeEmail: z.boolean(),
    changePassword: z.boolean(),
  }),
});
export type ProfileResponse = z.infer<typeof profileResponseSchema>;

export const updateProfileNameRequestSchema = z
  .object({
    fullName: fullNameSchema,
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type UpdateProfileNameRequest = z.infer<
  typeof updateProfileNameRequestSchema
>;

export const passwordOtpDispatchSchema = z.object({
  challengeId: resourceIdSchema,
  expiresAt: offsetTimestampSchema,
});
export const passwordOtpVerifySchema = verifyOtpRequestSchema
  .extend({ challengeId: resourceIdSchema })
  .strict();
export const passwordOtpVerifiedSchema = z.object({
  proofExpiresAt: offsetTimestampSchema,
});
export const changePasswordRequestSchema = z
  .object({
    challengeId: resourceIdSchema,
    newPassword: newPasswordSchema,
    confirmNewPassword: newPasswordSchema,
  })
  .strict()
  .refine((v) => v.newPassword === v.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'Passwords must match.',
  });
export const demoPasswordChangeSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1)
      .max(256)
      .transform((value) => value.normalize('NFC')),
    newPassword: newPasswordSchema,
  })
  .strict();
export type ChangePasswordRequest =
  | z.infer<typeof changePasswordRequestSchema>
  | z.infer<typeof demoPasswordChangeSchema>;

export const initiateEmailChangeRequestSchema = z
  .object({
    newEmail: emailAddressSchema,
    expectedVersion: expectedVersionSchema,
  })
  .strict();
export type InitiateEmailChangeRequest = z.infer<
  typeof initiateEmailChangeRequestSchema
>;

export const pendingEmailChangeSchema = z.object({
  id: resourceIdSchema,
  proposedEmail: z.email(),
  status: emailChangeStatusSchema,
  expiresAt: offsetTimestampSchema,
  canRequestOtp: z.boolean(),
});
export type PendingEmailChange = z.infer<typeof pendingEmailChangeSchema>;

export const emailChangeVerifyRequestSchema = verifyOtpRequestSchema.strict();
export type EmailChangeVerifyRequest = z.infer<
  typeof emailChangeVerifyRequestSchema
>;

export const passwordChangeResponseSchema = z.object({
  changed: z.literal(true),
});
export type PasswordChangeResponse = z.infer<
  typeof passwordChangeResponseSchema
>;

export const emailChangeVerifiedResponseSchema = z.object({
  emailChanged: z.literal(true),
  email: z.email(),
});
export type EmailChangeVerifiedResponse = z.infer<
  typeof emailChangeVerifiedResponseSchema
>;
