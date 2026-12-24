import { z } from 'zod';
import { offsetTimestampSchema } from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import { emailAddressSchema } from '../common/validation.schema';
import {
  accountStatusSchema,
  authenticationMethodSchema,
  employeeRoleSchema,
  sessionScopeSchema,
} from '../enums';

export const csrfTokenResponseSchema = z.object({
  csrfToken: z.string().min(1),
});
export type CsrfTokenResponse = z.infer<typeof csrfTokenResponseSchema>;

export const googleOAuthIntentSchema = z.enum(['LOGIN', 'REGISTRATION']);
export type GoogleOAuthIntent = z.infer<typeof googleOAuthIntentSchema>;

export const loginRequestSchema = z
  .object({
    email: emailAddressSchema,
    password: z
      .string()
      .min(1, 'Password is required')
      .max(256, 'Password length exceeds maximum limit')
      .transform((value) => value.normalize('NFC')),
  })
  .strict();
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const sessionAccountSchema = z.object({
  id: resourceIdSchema,
  fullName: z.string().min(1),
  email: z.email(),
  role: employeeRoleSchema.nullable(),
  status: accountStatusSchema,
});
export type SessionAccount = z.infer<typeof sessionAccountSchema>;

export const loginResponseSchema = z.object({
  account: sessionAccountSchema.omit({ email: true }),
  sessionScope: sessionScopeSchema,
  csrfToken: z.string().min(1).optional(),
});
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export const sessionResponseSchema = z.object({
  account: sessionAccountSchema,
  sessionScope: sessionScopeSchema,
  authenticationMethod: authenticationMethodSchema,
  expiresAt: offsetTimestampSchema,
  reauthenticatedAt: offsetTimestampSchema.nullable(),
});
export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const reauthenticateRequestSchema = z
  .object({
    password: z
      .string()
      .min(1, 'Password is required')
      .max(256)
      .transform((value) => value.normalize('NFC')),
  })
  .strict();
export type ReauthenticateRequest = z.infer<typeof reauthenticateRequestSchema>;

export const reauthenticateResponseSchema = z.object({
  reauthenticatedAt: offsetTimestampSchema,
});
export type ReauthenticateResponse = z.infer<
  typeof reauthenticateResponseSchema
>;

export const googleLinkStartSchema = z
  .object({ intent: z.literal('LINK') })
  .strict();
export const googleLinkStartResponseSchema = z.object({ redirectUrl: z.url() });
export const googleLinkDecisionSchema = z
  .object({
    attemptId: resourceIdSchema,
    action: z.enum(['PREVIEW', 'CANCEL', 'CONFIRM']),
  })
  .strict();
export type GoogleLinkDecision = z.infer<typeof googleLinkDecisionSchema>;
