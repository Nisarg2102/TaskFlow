import {
  clearNotificationsResponseSchema,
  markAllNotificationsReadResponseSchema,
  notificationDestinationResponseSchema,
  notificationItemSchema,
  notificationListResponseSchema,
  notificationSummarySchema,
  recentNotificationsResponseSchema,
  type ListNotificationsQuery,
} from '@tasky/contracts';
import type { ApiClient } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';

export async function fetchNotifications(
  client: ApiClient,
  query: Partial<ListNotificationsQuery> = {},
) {
  const response = await client.get('/notifications', {
    query: {
      readState: query.readState ?? 'ALL',
      category: query.category,
      search: query.search || undefined,
      cursor: query.cursor || undefined,
      limit: query.limit ?? 20,
    },
    responseSchema: notificationListResponseSchema,
  });
  return response.data;
}

export async function fetchNotificationSummary(client: ApiClient) {
  const response = await client.get('/notifications/summary', {
    responseSchema: notificationSummarySchema,
  });
  return response.data;
}

export async function fetchRecentNotifications(client: ApiClient) {
  const response = await client.get('/notifications/recent', {
    responseSchema: recentNotificationsResponseSchema,
  });
  return response.data;
}

export async function markNotificationAsRead(
  client: ApiClient,
  notificationId: string,
) {
  await ensureCsrfToken(client);
  const response = await client.post(
    `/notifications/${notificationId}/read`,
    undefined,
    {
      responseSchema: notificationItemSchema,
    },
  );
  return response.data;
}

export async function markAllNotificationsAsRead(client: ApiClient) {
  await ensureCsrfToken(client);
  const response = await client.post('/notifications/read-all', undefined, {
    responseSchema: markAllNotificationsReadResponseSchema,
  });
  return response.data;
}

export async function deleteNotificationById(
  client: ApiClient,
  notificationId: string,
) {
  await ensureCsrfToken(client);
  await client.delete(`/notifications/${notificationId}`);
}

export async function clearAllNotifications(client: ApiClient) {
  await ensureCsrfToken(client);
  const response = await client.post('/notifications/clear', undefined, {
    responseSchema: clearNotificationsResponseSchema,
  });
  return response.data;
}

export async function resolveNotificationDestination(
  client: ApiClient,
  notificationId: string,
) {
  const response = await client.get(
    `/notifications/${notificationId}/destination`,
    {
      responseSchema: notificationDestinationResponseSchema,
    },
  );
  return response.data;
}
