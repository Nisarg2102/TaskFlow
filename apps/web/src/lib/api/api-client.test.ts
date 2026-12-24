import { describe, expect, it, vi } from 'vitest';
import { ApiClient, ApiClientError } from './api-client';

function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: {
      'content-type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
}

describe('ApiClient', () => {
  it('sends canonical headers, captures CSRF tokens, and unwraps success envelopes', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse(
        {
          success: true,
          data: { status: 'ok' },
          meta: { requestId: 'srv-req-1' },
        },
        {
          status: 200,
          headers: { 'x-csrf-token': 'csrf-token-123' },
        },
      ),
    );

    const client = new ApiClient({
      baseUrl: '/api/v1',
      fetchImpl: fetchMock,
    });

    const result = await client.get<{ status: string }>('/health/live', {
      query: { verbose: true, skipped: undefined },
    });

    expect(result.data.status).toBe('ok');
    expect(result.meta.requestId).toBe('srv-req-1');
    expect(client.csrfManager.getToken()).toBe('csrf-token-123');

    const [url, requestInit] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v1/health/live?verbose=true');
    expect(requestInit?.credentials).toBe('include');
    expect(requestInit?.cache).toBe('no-store');
    const headers = requestInit?.headers as Headers;
    expect(headers.get('X-Request-ID')).toBeTruthy();
    expect(headers.get('X-CSRF-Token')).toBeNull();
  });

  it('attaches X-CSRF-Token and Idempotency-Key on idempotent mutations', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        success: true,
        data: { created: true },
        meta: { requestId: 'srv-req-2' },
      }),
    );

    const client = new ApiClient({
      baseUrl: '/api/v1',
      fetchImpl: fetchMock,
    });
    client.csrfManager.setToken('csrf-abc');

    await client.post(
      '/tasks',
      { title: 'Prepare compliance filing' },
      { idempotent: true },
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, requestInit] = fetchMock.mock.calls[0]!;
    const headers = requestInit?.headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('csrf-abc');
    expect(headers.get('Idempotency-Key')).toBeTruthy();
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('throws structured ApiClientError and triggers security hooks on 401 and 403 reauth', async () => {
    const onUnauthorized = vi.fn();
    const onReauth = vi.fn();
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            error: {
              code: 'SESSION_EXPIRED',
              message: 'Session has expired.',
              details: [
                { field: 'session', code: 'EXPIRED', message: 'Expired' },
              ],
            },
            meta: { requestId: 'req-401' },
          },
          { status: 401, headers: { 'retry-after': '30' } },
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            error: {
              code: 'REAUTHENTICATION_REQUIRED',
              message: 'Fresh verification required.',
            },
            meta: { requestId: 'req-403' },
          },
          { status: 403 },
        ),
      );

    const client = new ApiClient({
      baseUrl: '/api/v1',
      fetchImpl: fetchMock,
      hooks: {
        onUnauthorized,
        onReauthenticationRequired: onReauth,
      },
    });

    await expect(client.get('/auth/me')).rejects.toMatchObject({
      name: 'ApiClientError',
      code: 'SESSION_EXPIRED',
      httpStatus: 401,
      requestId: 'req-401',
      retryAfterSeconds: 30,
      isUnauthorized: true,
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    try {
      await client.post('/profile/email-change', { newEmail: 'a@example.com' });
      expect.unreachable('Expected reauthentication error');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiClientError);
      expect((error as ApiClientError).isReauthenticationRequired).toBe(true);
    }
    expect(onReauth).toHaveBeenCalledTimes(1);
  });

  it('handles 204 No Content responses cleanly without JSON parsing errors', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, {
        status: 204,
        headers: { 'x-request-id': 'srv-req-204' },
      }),
    );

    const client = new ApiClient({
      baseUrl: '/api/v1',
      fetchImpl: fetchMock,
    });
    client.csrfManager.setToken('csrf-logout');

    const result = await client.post('/auth/logout');
    expect(result).toEqual({
      success: true,
      data: undefined,
      meta: { requestId: 'srv-req-204' },
    });
  });
});
