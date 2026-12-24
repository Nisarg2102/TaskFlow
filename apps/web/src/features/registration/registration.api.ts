import {
  applicantRegistrationStatusSchema,
  registrationOtpResponseSchema,
  otpProofResponseSchema,
  registrationCreateResponseSchema,
  registrationDetailSchema,
  registrationHistoryResponseSchema,
  registrationListResponseSchema,
  type ApproveRegistrationRequest,
  type GoogleRegistrationCompleteRequest,
  type LocalRegistrationRequest,
  type RegistrationListQuery,
  type RegistrationOtpRequest,
  type RegistrationOtpVerifyRequest,
  type RegistrationReapplyRequest,
  type RejectRegistrationRequest,
} from '@tasky/contracts';
import type { ApiClient } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';

export async function requestRegistrationOtp(
  client: ApiClient,
  input: RegistrationOtpRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/registration/email/otp', input, {
    responseSchema: registrationOtpResponseSchema,
  });
  return response.data;
}

export async function verifyRegistrationOtp(
  client: ApiClient,
  input: RegistrationOtpVerifyRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/registration/email/verify', input, {
    responseSchema: otpProofResponseSchema,
  });
  return response.data;
}

export async function registerLocalAccount(
  client: ApiClient,
  input: LocalRegistrationRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/registration', input, {
    idempotent: true,
    responseSchema: registrationCreateResponseSchema,
  });
  return response.data;
}

export async function completeGoogleAccountRegistration(
  client: ApiClient,
  input: GoogleRegistrationCompleteRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/registration/google/complete', input, {
    responseSchema: registrationCreateResponseSchema,
  });
  return response.data;
}

export async function fetchMyRegistrationStatus(client: ApiClient) {
  const response = await client.get('/registration/me', {
    responseSchema: applicantRegistrationStatusSchema,
  });
  return response.data;
}

export async function reapplyForRegistration(
  client: ApiClient,
  input: RegistrationReapplyRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/registration/reapply', input, {
    responseSchema: registrationCreateResponseSchema,
  });
  return response.data;
}

export async function fetchRegistrationRequests(
  client: ApiClient,
  query: Partial<RegistrationListQuery>,
) {
  const response = await client.get('/registration-requests', {
    query: {
      status: query.status,
      requestedRole: query.requestedRole,
      search: query.search || undefined,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 25,
      sort: query.sort ?? 'createdAtDesc',
    },
    responseSchema: registrationListResponseSchema,
  });
  return response.data;
}

export async function fetchRegistrationDetail(
  client: ApiClient,
  requestId: string,
) {
  const response = await client.get(`/registration-requests/${requestId}`, {
    responseSchema: registrationDetailSchema,
  });
  return response.data;
}

export async function fetchRegistrationHistory(
  client: ApiClient,
  requestId: string,
) {
  const response = await client.get(
    `/registration-requests/${requestId}/history`,
    { responseSchema: registrationHistoryResponseSchema },
  );
  return response.data;
}

export async function approveRegistrationRequest(
  client: ApiClient,
  requestId: string,
  input: ApproveRegistrationRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post(
    `/registration-requests/${requestId}/approve`,
    input,
    { idempotent: true, responseSchema: registrationDetailSchema },
  );
  return response.data;
}

export async function rejectRegistrationRequest(
  client: ApiClient,
  requestId: string,
  input: RejectRegistrationRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post(
    `/registration-requests/${requestId}/reject`,
    input,
    { idempotent: true, responseSchema: registrationDetailSchema },
  );
  return response.data;
}
