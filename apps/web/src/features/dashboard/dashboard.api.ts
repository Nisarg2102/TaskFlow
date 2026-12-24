import {
  dashboardActionRequiredSchema,
  dashboardCompletionsSchema,
  dashboardDistributionsSchema,
  dashboardEmployeesSchema,
  dashboardEntitiesSchema,
  dashboardMyWorkSchema,
  dashboardOverviewSchema,
  dashboardPrivateQueriesSchema,
  dashboardRecentActivitiesSchema,
  dashboardRecentTasksSchema,
  dashboardRegistrationsSchema,
  dashboardTaskAgeSchema,
  dashboardTrendsSchema,
  individualWorkloadResponseSchema,
  workloadListResponseSchema,
  type DashboardFilterQuery,
  type DashboardRecentTasksScope,
} from '@tasky/contracts';
import type { ApiClient } from '../../lib/api/api-client';

function buildFilterQuery(filters: Partial<DashboardFilterQuery>) {
  return {
    dateType: filters.dateType,
    dateFrom: filters.dateFrom || undefined,
    dateTo: filters.dateTo || undefined,
    status: filters.status,
    priority: filters.priority,
    ownership: filters.ownership,
    search: filters.search,
    entityName: filters.entityName || undefined,
  };
}

export async function fetchDashboardOverview(
  client: ApiClient,
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get('/dashboard/overview', {
    query: buildFilterQuery(filters),
    responseSchema: dashboardOverviewSchema,
  });
  return res.data;
}

export async function fetchDashboardActionRequired(
  client: ApiClient,
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get('/dashboard/action-required', {
    query: buildFilterQuery(filters),
    responseSchema: dashboardActionRequiredSchema,
  });
  return res.data;
}

export async function fetchDashboardDistributions(
  client: ApiClient,
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get('/dashboard/distributions', {
    query: buildFilterQuery(filters),
    responseSchema: dashboardDistributionsSchema,
  });
  return res.data;
}

export async function fetchDashboardTrends(
  client: ApiClient,
  granularity: 'DAY' | 'WEEK' | 'MONTH',
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get('/dashboard/trends', {
    query: { ...buildFilterQuery(filters), granularity },
    responseSchema: dashboardTrendsSchema,
  });
  return res.data;
}

export async function fetchDashboardMyWork(
  client: ApiClient,
  taskDate?: string,
) {
  const res = await client.get('/dashboard/my-work', {
    query: { taskDate: taskDate || undefined },
    responseSchema: dashboardMyWorkSchema,
  });
  return res.data;
}

export async function fetchDashboardTaskAge(
  client: ApiClient,
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get('/dashboard/task-age', {
    query: buildFilterQuery(filters),
    responseSchema: dashboardTaskAgeSchema,
  });
  return res.data;
}

export async function fetchDashboardCompletions(client: ApiClient) {
  const res = await client.get('/dashboard/completions', {
    responseSchema: dashboardCompletionsSchema,
  });
  return res.data;
}

export async function fetchDashboardPrivateQueries(client: ApiClient) {
  const res = await client.get('/dashboard/private-queries', {
    responseSchema: dashboardPrivateQueriesSchema,
  });
  return res.data;
}

export async function fetchDashboardRegistrations(client: ApiClient) {
  const res = await client.get('/dashboard/registrations', {
    responseSchema: dashboardRegistrationsSchema,
  });
  return res.data;
}

export async function fetchDashboardEmployees(client: ApiClient) {
  const res = await client.get('/dashboard/employees', {
    responseSchema: dashboardEmployeesSchema,
  });
  return res.data;
}

export async function fetchDashboardRecentTasks(
  client: ApiClient,
  scope: DashboardRecentTasksScope,
  limit = 5,
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get('/dashboard/recent-tasks', {
    query: { scope, limit, ...buildFilterQuery(filters) },
    responseSchema: dashboardRecentTasksSchema,
  });
  return res.data;
}

export async function fetchDashboardRecentActivities(client: ApiClient) {
  const res = await client.get('/dashboard/recent-activities', {
    responseSchema: dashboardRecentActivitiesSchema,
  });
  return res.data;
}

export async function fetchDashboardEntities(
  client: ApiClient,
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get('/dashboard/entities', {
    query: buildFilterQuery(filters),
    responseSchema: dashboardEntitiesSchema,
  });
  return res.data;
}

export async function fetchWorkloadList(
  client: ApiClient,
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get('/workload', {
    query: buildFilterQuery(filters),
    responseSchema: workloadListResponseSchema,
  });
  return res.data;
}

export async function fetchIndividualWorkload(
  client: ApiClient,
  employeeId: string,
  filters: Partial<DashboardFilterQuery> = {},
) {
  const res = await client.get(`/workload/${employeeId}`, {
    query: buildFilterQuery(filters),
    responseSchema: individualWorkloadResponseSchema,
  });
  return res.data;
}
