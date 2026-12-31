import { API_PREFIX } from '@tasky/config';
import type { ApiSuccessEnvelope } from '@tasky/contracts';
import { ApiClientError } from './api-error';
import {
  buildApiUrl,
  type ApiRequestOptions,
  type HttpMethod,
} from './api-request';
import { parseApiResponse } from './api-response';
import { CsrfTokenManager } from './csrf-manager';
import { createIdempotencyKey } from './idempotency-key';
import { createRequestAbortSignal } from './request-cancellation';
import { createRequestId } from './request-id';

const MUTATING_METHODS = new Set<HttpMethod>([
  'POST',
  'PATCH',
  'PUT',
  'DELETE',
]);

export interface ApiClientHooks {
  readonly onUnauthorized?: (error: ApiClientError) => void;
  readonly onReauthenticationRequired?: (error: ApiClientError) => void;
}

export interface ApiClientConfig {
  readonly baseUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly csrfManager?: CsrfTokenManager;
  readonly hooks?: ApiClientHooks;
}

export class ApiClient {
  readonly #baseUrl: string;
  readonly #fetch: typeof fetch;
  readonly #csrfManager: CsrfTokenManager;
  readonly #hooks: ApiClientHooks;

  constructor(config: ApiClientConfig = {}) {
    this.#baseUrl = config.baseUrl ?? API_PREFIX;
    this.#fetch = config.fetchImpl ?? ((...args) => globalThis.fetch(...args));
    this.#csrfManager = config.csrfManager ?? new CsrfTokenManager();
    this.#hooks = config.hooks ?? {};
  }

  get csrfManager(): CsrfTokenManager {
    return this.#csrfManager;
  }

  async request<TResponse>(
    options: ApiRequestOptions<TResponse>,
  ): Promise<ApiSuccessEnvelope<TResponse>> {
    const method: HttpMethod = options.method ?? 'GET';
    const requestId = createRequestId();
    const isMutation = MUTATING_METHODS.has(method);
    const headers = new Headers(options.headers);

    headers.set('Accept', 'application/json');
    headers.set('X-Request-ID', requestId);

    if (options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }

    if (isMutation && options.requireCsrf !== false) {
      const csrfToken = this.#csrfManager.getToken();
      if (csrfToken) {
        headers.set('X-CSRF-Token', csrfToken);
      }
    }

    if (isMutation && (options.idempotent || options.idempotencyKey)) {
      headers.set(
        'Idempotency-Key',
        options.idempotencyKey ?? createIdempotencyKey(),
      );
    }

    const abortControl = createRequestAbortSignal(
      options.signal,
      options.timeoutMs,
    );
    const url = buildApiUrl(this.#baseUrl, options.path, options.query);

    try {
      const response = await this.#fetch(url, {
        method,
        headers,
        body:
          options.body !== undefined ? JSON.stringify(options.body) : undefined,
        credentials: 'include',
        cache: 'no-store',
        signal: abortControl.signal,
      });

      if (
        [502, 503, 504].includes(response.status) &&
        typeof window !== 'undefined'
      )
        window.dispatchEvent(new Event('taskflow:unavailable'));
      this.#csrfManager.applyResponseHeaders(response.headers);
      return await parseApiResponse<TResponse>(
        response,
        requestId,
        options.responseSchema,
      );
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.isUnauthorized) {
          this.#hooks.onUnauthorized?.(error);
        } else if (error.isReauthenticationRequired) {
          this.#hooks.onReauthenticationRequired?.(error);
        }
        throw error;
      }

      if (!options.signal?.aborted && typeof window !== 'undefined')
        window.dispatchEvent(new Event('taskflow:unavailable'));
      throw new ApiClientError({
        code: 'NETWORK_ERROR',
        message:
          error instanceof Error && error.message === 'Request timeout'
            ? 'The service is taking longer than expected. Check for updates before trying again.'
            : error instanceof Error
              ? error.message
              : 'Network request failed.',
        httpStatus: 0,
        requestId,
        cause: error,
      });
    } finally {
      abortControl.cleanup();
    }
  }

  get<TResponse>(
    path: string,
    options?: Omit<ApiRequestOptions<TResponse>, 'method' | 'path' | 'body'>,
  ): Promise<ApiSuccessEnvelope<TResponse>> {
    return this.request({ ...options, method: 'GET', path });
  }

  post<TResponse>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions<TResponse>, 'method' | 'path' | 'body'>,
  ): Promise<ApiSuccessEnvelope<TResponse>> {
    return this.request({ ...options, method: 'POST', path, body });
  }

  patch<TResponse>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions<TResponse>, 'method' | 'path' | 'body'>,
  ): Promise<ApiSuccessEnvelope<TResponse>> {
    return this.request({ ...options, method: 'PATCH', path, body });
  }

  put<TResponse>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions<TResponse>, 'method' | 'path' | 'body'>,
  ): Promise<ApiSuccessEnvelope<TResponse>> {
    return this.request({ ...options, method: 'PUT', path, body });
  }

  delete<TResponse>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions<TResponse>, 'method' | 'path' | 'body'>,
  ): Promise<ApiSuccessEnvelope<TResponse>> {
    return this.request({ ...options, method: 'DELETE', path, body });
  }
}

export * from './api-error';
export * from './api-request';
export * from './api-response';
export * from './csrf-manager';
export * from './idempotency-key';
export * from './request-cancellation';
export * from './request-id';
