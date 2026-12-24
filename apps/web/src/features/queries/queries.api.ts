import {
  createPrivateQueryRequestSchema,
  createQueryReplyRequestSchema,
  privateQueryListResponseSchema,
  privateQuerySchema,
  queryReplyListResponseSchema,
  queryReplySchema,
  queryVersionActionRequestSchema,
  type CreatePrivateQueryRequest,
  type CreateQueryReplyRequest,
  type PrivateQueryStatus,
  type QueryVersionActionRequest,
} from '@tasky/contracts';
import type { ApiClient } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';

export interface FetchPrivateQueriesParams {
  readonly status?: PrivateQueryStatus;
  readonly awaitingMyReply?: boolean;
  readonly cursor?: string;
  readonly limit?: number;
}

export async function fetchPrivateQueries(
  client: ApiClient,
  taskId: string,
  params: FetchPrivateQueriesParams = {},
) {
  const response = await client.get(`/tasks/${taskId}/queries`, {
    query: {
      status: params.status,
      awaitingMyReply:
        params.awaitingMyReply !== undefined
          ? String(params.awaitingMyReply)
          : undefined,
      cursor: params.cursor || undefined,
      limit: params.limit ?? 20,
    },
    responseSchema: privateQueryListResponseSchema,
  });
  return response.data;
}

export async function createPrivateQuery(
  client: ApiClient,
  taskId: string,
  input: CreatePrivateQueryRequest,
  idempotencyKey?: string,
) {
  const payload = createPrivateQueryRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(`/tasks/${taskId}/queries`, payload, {
    idempotent: true,
    idempotencyKey,
    responseSchema: privateQuerySchema,
  });
  return response.data;
}

export async function fetchQueryReplies(
  client: ApiClient,
  taskId: string,
  queryId: string,
  params: { readonly cursor?: string; readonly limit?: number } = {},
) {
  const response = await client.get(
    `/tasks/${taskId}/queries/${queryId}/replies`,
    {
      query: {
        cursor: params.cursor || undefined,
        limit: params.limit ?? 50,
      },
      responseSchema: queryReplyListResponseSchema,
    },
  );
  return response.data;
}

export async function createQueryReply(
  client: ApiClient,
  taskId: string,
  queryId: string,
  input: CreateQueryReplyRequest,
  idempotencyKey?: string,
) {
  const payload = createQueryReplyRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(
    `/tasks/${taskId}/queries/${queryId}/replies`,
    payload,
    {
      idempotent: true,
      idempotencyKey,
      responseSchema: queryReplySchema,
    },
  );
  return response.data;
}

export async function resolvePrivateQuery(
  client: ApiClient,
  taskId: string,
  queryId: string,
  input: QueryVersionActionRequest,
) {
  const payload = queryVersionActionRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(
    `/tasks/${taskId}/queries/${queryId}/resolve`,
    payload,
    {
      responseSchema: privateQuerySchema,
    },
  );
  return response.data;
}

export async function reopenPrivateQuery(
  client: ApiClient,
  taskId: string,
  queryId: string,
  input: QueryVersionActionRequest,
) {
  const payload = queryVersionActionRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(
    `/tasks/${taskId}/queries/${queryId}/reopen`,
    payload,
    {
      responseSchema: privateQuerySchema,
    },
  );
  return response.data;
}
