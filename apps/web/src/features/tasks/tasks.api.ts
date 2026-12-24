import {
  acceptCompletionRequestSchema,
  activeTaskListResponseSchema,
  assignmentCandidateListResponseSchema,
  completedTaskItemSchema,
  completionHistoryResponseSchema,
  completionSubmissionSchema,
  createTaskRequestSchema,
  cursorPaginationSchema,
  openTaskRequestSchema,
  transferTaskRequestSchema,
  type TransferTaskRequest,
  reassignTaskRequestSchema,
  recoverTaskRequestSchema,
  rejectCompletionRequestSchema,
  submitCompletionRequestSchema,
  submitCompletionResponseSchema,
  taskDetailSchema,
  taskResourceSchema,
  updateTaskRequestSchema,
  type AcceptCompletionRequest,
  type ActiveTaskListQuery,
  type AssignmentCandidateQuery,
  type CompletedTaskItem,
  type CompletedTaskQuery,
  type CreateTaskRequest,
  type MyTasksQuery,
  type OpenTaskRequest,
  type ReassignTaskRequest,
  type RecoverTaskRequest,
  type RejectCompletionRequest,
  type SubmitCompletionRequest,
  type UpdateTaskRequest,
} from '@tasky/contracts';
import { z } from 'zod';
import type { ApiClient } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';

export interface CompletedTaskCursorPage {
  readonly items: CompletedTaskItem[];
  readonly pagination: {
    readonly limit: number;
    readonly nextCursor: string | null;
    readonly hasMore: boolean;
  };
}

const completedTasksResponseArraySchema = z.array(completedTaskItemSchema);

export async function fetchAssignmentCandidates(
  client: ApiClient,
  query: Partial<AssignmentCandidateQuery> = {},
) {
  const response = await client.get('/tasks/assignment-candidates', {
    query: {
      search: query.search || undefined,
      role: query.role,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 50,
    },
    responseSchema: assignmentCandidateListResponseSchema,
  });
  return response.data;
}

export async function createTask(
  client: ApiClient,
  input: CreateTaskRequest,
  idempotencyKey?: string,
) {
  const payload = createTaskRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post('/tasks', payload, {
    idempotent: true,
    idempotencyKey,
    responseSchema: taskResourceSchema,
  });
  return response.data;
}

export async function fetchActiveTasks(
  client: ApiClient,
  query: Partial<ActiveTaskListQuery> = {},
) {
  const response = await client.get('/tasks', {
    query: {
      view: 'active',
      search: query.search || undefined,
      status: query.status,
      deadline: query.deadline,
      priority: query.priority,
      ownership: query.ownership ?? 'ALL',
      assignerId: query.assignerId,
      assigneeId: query.assigneeId,
      entityName: query.entityName || undefined,
      dateType: query.dateType ?? 'TASK_DATE',
      dateFrom: query.dateFrom || undefined,
      dateTo: query.dateTo || undefined,
      assignmentState: query.assignmentState ?? 'ALL',
      sort: query.sort ?? 'createdAtDesc',
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 25,
    },
    responseSchema: activeTaskListResponseSchema,
  });
  return response.data;
}

export async function fetchCompletedTasks(
  client: ApiClient,
  query: Omit<Partial<CompletedTaskQuery>, 'view'> = {},
): Promise<CompletedTaskCursorPage> {
  const response = await client.get('/tasks', {
    query: {
      view: 'completed',
      search: query.search || undefined,
      entityName: query.entityName || undefined,
      historicalAssignerId: query.historicalAssignerId,
      completedEmployeeId: query.completedEmployeeId,
      taskDateFrom: query.taskDateFrom || undefined,
      taskDateTo: query.taskDateTo || undefined,
      completedFrom: query.completedFrom || undefined,
      completedTo: query.completedTo || undefined,
      deadline: query.deadline,
      priority: query.priority,
      limit: query.limit ?? 25,
      cursor: query.cursor || undefined,
    },
    responseSchema: completedTasksResponseArraySchema,
  });

  const parsedPagination = cursorPaginationSchema.safeParse(
    response.meta.pagination,
  );
  const cursorMeta = parsedPagination.success
    ? {
        limit: parsedPagination.data.limit,
        nextCursor: parsedPagination.data.nextCursor ?? null,
        hasMore: parsedPagination.data.hasMore,
      }
    : {
        limit: query.limit ?? 25,
        nextCursor: null,
        hasMore: false,
      };

  return {
    items: response.data,
    pagination: cursorMeta,
  };
}

export async function fetchMyTasks(
  client: ApiClient,
  query: Partial<MyTasksQuery> = {},
) {
  const response = await client.get('/tasks/my', {
    query: {
      search: query.search || undefined,
      status: query.status,
      deadline: query.deadline,
      priority: query.priority,
      entityName: query.entityName || undefined,
      sort: query.sort ?? 'createdAtDesc',
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 25,
    },
    responseSchema: activeTaskListResponseSchema,
  });
  return response.data;
}

export async function fetchTaskDetail(client: ApiClient, taskId: string) {
  const response = await client.get(`/tasks/${taskId}`, {
    responseSchema: taskDetailSchema,
  });
  return response.data;
}

export async function updateTask(
  client: ApiClient,
  taskId: string,
  input: UpdateTaskRequest,
) {
  const payload = updateTaskRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.patch(`/tasks/${taskId}`, payload, {
    responseSchema: taskResourceSchema,
  });
  return response.data;
}

export async function openTask(
  client: ApiClient,
  taskId: string,
  input: OpenTaskRequest,
) {
  const payload = openTaskRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(`/tasks/${taskId}/open`, payload, {
    responseSchema: taskResourceSchema,
  });
  return response.data;
}

export async function fetchReassignmentCandidates(
  client: ApiClient,
  taskId: string,
  query: Partial<AssignmentCandidateQuery> = {},
) {
  const response = await client.get(
    `/tasks/${taskId}/reassignment-candidates`,
    {
      query: {
        search: query.search || undefined,
        role: query.role,
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 50,
      },
      responseSchema: assignmentCandidateListResponseSchema,
    },
  );
  return response.data;
}

export async function reassignTask(
  client: ApiClient,
  taskId: string,
  input: ReassignTaskRequest,
  idempotencyKey?: string,
) {
  const payload = reassignTaskRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(`/tasks/${taskId}/reassign`, payload, {
    idempotent: true,
    idempotencyKey,
    responseSchema: taskResourceSchema,
  });
  return response.data;
}

export async function fetchRecoveryCandidates(
  client: ApiClient,
  taskId: string,
  query: Partial<AssignmentCandidateQuery> = {},
) {
  const response = await client.get(`/tasks/${taskId}/recovery-candidates`, {
    query: {
      search: query.search || undefined,
      role: query.role,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 50,
    },
    responseSchema: assignmentCandidateListResponseSchema,
  });
  return response.data;
}

export async function recoverTask(
  client: ApiClient,
  taskId: string,
  input: RecoverTaskRequest,
  idempotencyKey?: string,
) {
  const payload = recoverTaskRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(`/tasks/${taskId}/recover`, payload, {
    idempotent: true,
    idempotencyKey,
    responseSchema: taskResourceSchema,
  });
  return response.data;
}

export async function fetchCompletionHistory(
  client: ApiClient,
  taskId: string,
) {
  const response = await client.get(`/tasks/${taskId}/completions`, {
    responseSchema: completionHistoryResponseSchema,
  });
  return response.data;
}

export async function submitCompletion(
  client: ApiClient,
  taskId: string,
  input: SubmitCompletionRequest,
  idempotencyKey?: string,
) {
  const payload = submitCompletionRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(`/tasks/${taskId}/completions`, payload, {
    idempotent: true,
    idempotencyKey,
    responseSchema: submitCompletionResponseSchema,
  });
  return response.data;
}

export async function acceptCompletion(
  client: ApiClient,
  taskId: string,
  submissionId: string,
  input: AcceptCompletionRequest,
  idempotencyKey?: string,
) {
  const payload = acceptCompletionRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(
    `/tasks/${taskId}/completions/${submissionId}/accept`,
    payload,
    {
      idempotent: true,
      idempotencyKey,
      responseSchema: completionSubmissionSchema,
    },
  );
  return response.data;
}

export async function rejectCompletion(
  client: ApiClient,
  taskId: string,
  submissionId: string,
  input: RejectCompletionRequest,
  idempotencyKey?: string,
) {
  const payload = rejectCompletionRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(
    `/tasks/${taskId}/completions/${submissionId}/reject`,
    payload,
    {
      idempotent: true,
      idempotencyKey,
      responseSchema: completionSubmissionSchema,
    },
  );
  return response.data;
}

export async function deleteTask(
  client: ApiClient,
  taskId: string,
  expectedVersion: number,
  idempotencyKey?: string,
) {
  await ensureCsrfToken(client);
  await client.delete(`/tasks/${taskId}`, undefined, {
    headers: {
      'If-Match': `"${expectedVersion}"`,
    },
    idempotent: true,
    idempotencyKey,
  });
}

export async function fetchTransferCandidates(
  client: ApiClient,
  taskId: string,
) {
  const response = await client.get(`/tasks/${taskId}/transfer-candidates`, {
    responseSchema: z.object({
      items: z.array(
        z.object({
          id: z.string(),
          fullName: z.string(),
          email: z.string(),
          role: z.string(),
        }),
      ),
    }),
  });
  return response.data;
}

export async function transferTask(
  client: ApiClient,
  taskId: string,
  input: TransferTaskRequest,
  idempotencyKey: string,
) {
  await ensureCsrfToken(client);
  const response = await client.post(
    `/tasks/${taskId}/transfer`,
    transferTaskRequestSchema.parse(input),
    {
      idempotent: true,
      idempotencyKey,
      responseSchema: z.object({ transferred: z.literal(true) }),
    },
  );
  return response.data;
}
