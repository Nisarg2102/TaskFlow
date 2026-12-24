import {
  csrfTokenResponseSchema,
  reauthenticateResponseSchema,
  sessionResponseSchema,
  type LoginRequest,
  type LoginResponse,
  type ReauthenticateRequest,
} from '@tasky/contracts';
import type { ApiClient } from '../../lib/api/api-client';

export async function ensureCsrfToken(client: ApiClient): Promise<string> {
  const existing = client.csrfManager.getToken();
  if (existing) {
    return existing;
  }
  const response = await client.get('/auth/csrf', {
    responseSchema: csrfTokenResponseSchema,
  });
  client.csrfManager.setToken(response.data.csrfToken);
  return response.data.csrfToken;
}

export async function loginWithPassword(
  client: ApiClient,
  input: LoginRequest,
): Promise<LoginResponse> {
  await ensureCsrfToken(client);
  const response = await client.post<LoginResponse>('/auth/login', input);
  if (response.data.csrfToken) {
    client.csrfManager.setToken(response.data.csrfToken);
  }
  return response.data;
}

export async function fetchCurrentSession(client: ApiClient) {
  const response = await client.get('/auth/session', {
    responseSchema: sessionResponseSchema,
  });
  return response.data;
}

export async function logoutSession(client: ApiClient): Promise<void> {
  await ensureCsrfToken(client);
  await client.post('/auth/logout');
  client.csrfManager.clear();
}

export async function reauthenticateWithPassword(
  client: ApiClient,
  input: ReauthenticateRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post('/auth/reauthenticate', input, {
    responseSchema: reauthenticateResponseSchema,
  });
  return response.data;
}
