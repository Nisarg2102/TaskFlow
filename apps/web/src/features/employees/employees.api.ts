import {
  deleteEmployeeRequestSchema,
  deleteEmployeeResultSchema,
  deletionCandidateListResponseSchema,
  employeeDeletionPreviewSchema,
  employeeDetailSchema,
  employeeListResponseSchema,
  executeRoleChangeRequestSchema,
  operationStatusResponseSchema,
  pendingEmailChangeSchema,
  roleChangePreviewSchema,
  type DeleteEmployeeRequest,
  type DeletionCandidateQuery,
  type EmployeeListQuery,
  type ExecuteRoleChangeRequest,
  type InitiateEmployeeEmailChangeRequest,
  type UpdateEmployeeNameRequest,
} from '@tasky/contracts';
import { z } from 'zod';
import type { ApiClient } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';

const roleChangeResultSchema = z.object({
  employeeId: z.string(),
  previousRole: z.enum(['ADMIN', 'HEAD', 'HOD', 'MEMBER']),
  currentRole: z.enum(['ADMIN', 'HEAD', 'HOD', 'MEMBER']),
  assignerTransferCount: z.number().int().nonnegative(),
  version: z.string(),
});

export async function fetchEmployees(
  client: ApiClient,
  query: Partial<EmployeeListQuery>,
) {
  const response = await client.get('/employees', {
    query: {
      role: query.role,
      search: query.search || undefined,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 25,
      sort: query.sort ?? 'nameAsc',
    },
    responseSchema: employeeListResponseSchema,
  });
  return response.data;
}

export async function fetchEmployeeDetail(
  client: ApiClient,
  employeeId: string,
) {
  const response = await client.get(`/employees/${employeeId}`, {
    responseSchema: employeeDetailSchema,
  });
  return response.data;
}

export async function updateEmployeeName(
  client: ApiClient,
  employeeId: string,
  input: UpdateEmployeeNameRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.patch(`/employees/${employeeId}/name`, input, {
    responseSchema: employeeDetailSchema,
  });
  return response.data;
}

export async function initiateEmployeeEmailChange(
  client: ApiClient,
  employeeId: string,
  input: InitiateEmployeeEmailChangeRequest,
) {
  await ensureCsrfToken(client);
  const response = await client.post(
    `/employees/${employeeId}/email-change`,
    input,
    { idempotent: true, responseSchema: pendingEmailChangeSchema },
  );
  return response.data;
}

export async function fetchRoleChangePreview(
  client: ApiClient,
  employeeId: string,
  targetRole: 'HOD' | 'MEMBER',
) {
  const response = await client.get(
    `/employees/${employeeId}/role-change-preview`,
    {
      query: { targetRole },
      responseSchema: roleChangePreviewSchema,
    },
  );
  return response.data;
}

export async function executeRoleChange(
  client: ApiClient,
  employeeId: string,
  input: ExecuteRoleChangeRequest,
) {
  const payload = executeRoleChangeRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(
    `/employees/${employeeId}/role-change`,
    payload,
    { responseSchema: roleChangeResultSchema },
  );
  return response.data;
}

export async function fetchEmployeeDeletionPreview(
  client: ApiClient,
  employeeId: string,
) {
  const response = await client.get(
    `/employees/${employeeId}/deletion-preview`,
    { responseSchema: employeeDeletionPreviewSchema },
  );
  return response.data;
}

export async function fetchDeletionCandidates(
  client: ApiClient,
  employeeId: string,
  query: Partial<DeletionCandidateQuery> = {},
) {
  const response = await client.get(
    `/employees/${employeeId}/deletion-candidates`,
    {
      query: {
        taskId: query.taskId,
        search: query.search || undefined,
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 50,
      },
      responseSchema: deletionCandidateListResponseSchema,
    },
  );
  return response.data;
}

export async function executeEmployeeDeletion(
  client: ApiClient,
  employeeId: string,
  input: DeleteEmployeeRequest,
  idempotencyKey?: string,
) {
  const payload = deleteEmployeeRequestSchema.parse(input);
  await ensureCsrfToken(client);
  const response = await client.post(
    `/employees/${employeeId}/delete`,
    payload,
    {
      idempotent: true,
      idempotencyKey,
      responseSchema: deleteEmployeeResultSchema,
    },
  );
  return response.data;
}

export async function fetchOperationStatus(
  client: ApiClient,
  operationId: string,
) {
  const response = await client.get(`/operations/${operationId}`, {
    responseSchema: operationStatusResponseSchema,
  });
  return response.data;
}
