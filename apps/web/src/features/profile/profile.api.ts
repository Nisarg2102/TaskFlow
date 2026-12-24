import {
  emailChangeVerifiedResponseSchema,
  otpDispatchResponseSchema,
  passwordChangeResponseSchema,
  passwordOtpDispatchSchema,
  passwordOtpVerifiedSchema,
  pendingEmailChangeSchema,
  profileResponseSchema,
  type ChangePasswordRequest,
  type EmailChangeVerifyRequest,
  type InitiateEmailChangeRequest,
  type UpdateProfileNameRequest,
} from '@tasky/contracts';
import type { ApiClient } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';

export async function fetchMyProfile(client: ApiClient) {
  const response = await client.get('/profile', {
    responseSchema: profileResponseSchema,
  });
  return response.data;
}

export async function updateMyProfileName(
  client: ApiClient,
  input: UpdateProfileNameRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.patch('/profile/name', input, {
    responseSchema: profileResponseSchema,
  });
  return response.data;
}

export async function changeMyPassword(
  client: ApiClient,
  input: ChangePasswordRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/profile/password/change', input, {
    responseSchema: passwordChangeResponseSchema,
  });
  return response.data;
}

export async function initiateMyEmailChange(
  client: ApiClient,
  input: InitiateEmailChangeRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/profile/email-change', input, {
    idempotent: true,
    responseSchema: pendingEmailChangeSchema,
  });
  return response.data;
}

export async function fetchPendingEmailChange(client: ApiClient) {
  const response = await client.get('/profile/email-change', {
    responseSchema: pendingEmailChangeSchema.nullable(),
  });
  return response.data;
}

export async function resendMyEmailChangeOtp(
  client: ApiClient,
  changeId: string,
) {
  await ensureCsrfToken(client);
  const response = await client.post(
    `/profile/email-change/${changeId}/otp`,
    undefined,
    { responseSchema: otpDispatchResponseSchema },
  );
  return response.data;
}

export async function verifyMyEmailChange(
  client: ApiClient,
  changeId: string,
  input: EmailChangeVerifyRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post(
    `/profile/email-change/${changeId}/verify`,
    input,
    { responseSchema: emailChangeVerifiedResponseSchema },
  );
  return response.data;
}

export async function sendPasswordOtp(client: ApiClient) {
  await ensureCsrfToken(client);
  return (
    await client.post(
      '/profile/password/otp',
      {},
      { responseSchema: passwordOtpDispatchSchema },
    )
  ).data;
}
export async function verifyPasswordOtp(
  client: ApiClient,
  challengeId: string,
  otp: string,
) {
  await ensureCsrfToken(client);
  return (
    await client.post(
      '/profile/password/verify',
      { challengeId, otp },
      { responseSchema: passwordOtpVerifiedSchema },
    )
  ).data;
}
