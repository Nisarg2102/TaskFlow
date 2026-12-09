import {
  otpDispatchResponseSchema,
  otpProofResponseSchema,
  passwordResetResponseSchema,
  type PasswordRecoveryOtpRequest,
  type PasswordRecoveryResetRequest,
  type PasswordRecoveryVerifyRequest,
} from '@tasky/contracts';
import type { ApiClient } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';

export async function requestPasswordRecoveryOtp(
  client: ApiClient,
  input: PasswordRecoveryOtpRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/auth/password-recovery/otp', input, {
    responseSchema: otpDispatchResponseSchema,
  });
  return response.data;
}

export async function verifyPasswordRecoveryOtp(
  client: ApiClient,
  input: PasswordRecoveryVerifyRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/auth/password-recovery/verify', input, {
    responseSchema: otpProofResponseSchema,
  });
  return response.data;
}

export async function resetRecoveredPassword(
  client: ApiClient,
  input: PasswordRecoveryResetRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/auth/password-recovery/reset', input, {
    responseSchema: passwordResetResponseSchema,
  });
  return response.data;
}
