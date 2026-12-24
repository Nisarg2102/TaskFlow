import { z } from 'zod';
import {
  emailAddressSchema,
  newPasswordSchema,
  verifyOtpRequestSchema,
} from '../common/validation.schema';

export const passwordRecoveryOtpRequestSchema = z
  .object({
    email: emailAddressSchema,
  })
  .strict();
export type PasswordRecoveryOtpRequest = z.infer<
  typeof passwordRecoveryOtpRequestSchema
>;

export const passwordRecoveryVerifyRequestSchema =
  verifyOtpRequestSchema.strict();
export type PasswordRecoveryVerifyRequest = z.infer<
  typeof passwordRecoveryVerifyRequestSchema
>;

export const passwordRecoveryResetRequestSchema = z
  .object({
    newPassword: newPasswordSchema,
  })
  .strict();
export type PasswordRecoveryResetRequest = z.infer<
  typeof passwordRecoveryResetRequestSchema
>;

export const passwordResetResponseSchema = z.object({
  reset: z.literal(true),
});
export type PasswordResetResponse = z.infer<typeof passwordResetResponseSchema>;
