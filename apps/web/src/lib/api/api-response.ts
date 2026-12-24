import { apiErrorSchema, type ApiSuccessEnvelope } from '@tasky/contracts';
import type { z } from 'zod';
import { ApiClientError } from './api-error';

function parseRetryAfter(headers: Headers): number | undefined {
  const raw = headers.get('retry-after');
  if (!raw) {
    return undefined;
  }
  const numeric = Number(raw);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : undefined;
}

export async function parseApiResponse<T>(
  response: Response,
  fallbackRequestId: string,
  schema?: z.ZodType<T>,
): Promise<ApiSuccessEnvelope<T>> {
  const retryAfterSeconds = parseRetryAfter(response.headers);
  const headerRequestId =
    response.headers.get('x-request-id') ?? fallbackRequestId;

  if (response.status === 204 || response.status === 205) {
    return {
      success: true,
      data: undefined as T,
      meta: { requestId: headerRequestId },
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new ApiClientError({
      code: response.ok ? 'INVALID_RESPONSE_FORMAT' : 'INTERNAL_ERROR',
      message: response.ok
        ? 'Received an unexpected non-JSON API response.'
        : `Request failed with HTTP ${response.status}.`,
      httpStatus: response.status,
      requestId: headerRequestId,
      retryAfterSeconds,
      cause: error,
    });
  }

  const parsedError = apiErrorSchema.safeParse(payload);
  if (parsedError.success) {
    throw new ApiClientError({
      code: parsedError.data.error.code,
      message: parsedError.data.error.message,
      httpStatus: response.status,
      requestId: parsedError.data.meta.requestId,
      details: parsedError.data.error.details,
      retryAfterSeconds,
    });
  }

  if (!response.ok || typeof payload !== 'object' || payload === null) {
    throw new ApiClientError({
      code: 'INTERNAL_ERROR',
      message: `Request failed with HTTP ${response.status}.`,
      httpStatus: response.status,
      requestId: headerRequestId,
      retryAfterSeconds,
    });
  }

  const candidate = payload as {
    success?: unknown;
    data?: unknown;
    meta?: { requestId?: unknown; [key: string]: unknown };
  };

  if (
    candidate.success !== true ||
    !candidate.meta ||
    typeof candidate.meta.requestId !== 'string'
  ) {
    throw new ApiClientError({
      code: 'INVALID_RESPONSE_FORMAT',
      message: 'API response did not match the canonical success envelope.',
      httpStatus: response.status,
      requestId: headerRequestId,
      retryAfterSeconds,
    });
  }

  if (schema) {
    const validated = schema.safeParse(candidate.data);
    if (!validated.success) {
      throw new ApiClientError({
        code: 'INVALID_RESPONSE_FORMAT',
        message: 'API response payload failed client contract validation.',
        httpStatus: response.status,
        requestId: candidate.meta.requestId,
      });
    }
    return {
      success: true,
      data: validated.data,
      meta: candidate.meta as ApiSuccessEnvelope<T>['meta'],
    };
  }

  return candidate as ApiSuccessEnvelope<T>;
}
