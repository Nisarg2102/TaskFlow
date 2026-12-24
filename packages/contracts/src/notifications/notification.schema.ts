import { z } from 'zod';
import { eventTimestampSchema } from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import { cursorPaginationSchema } from '../common/pagination.schema';
import { searchQuerySchema } from '../common/validation.schema';
import {
  notificationCategorySchema,
  notificationDestinationTypeSchema,
  notificationEventTypeSchema,
} from '../enums';

export const notificationReadStateFilterSchema = z.enum([
  'ALL',
  'UNREAD',
  'READ',
]);
export type NotificationReadStateFilter = z.infer<
  typeof notificationReadStateFilterSchema
>;

export const listNotificationsQuerySchema = z.object({
  readState: notificationReadStateFilterSchema.default('ALL'),
  category: notificationCategorySchema.optional(),
  search: searchQuerySchema.optional(),
  cursor: z.string().optional(),
  limit: z
    .union([
      z.number().int(),
      z
        .string()
        .regex(/^[0-9]+$/)
        .transform(Number),
    ])
    .pipe(z.number().int().min(1).max(50))
    .default(20),
});
export type ListNotificationsQuery = z.infer<
  typeof listNotificationsQuerySchema
>;

export const notificationSummarySchema = z.object({
  totalCount: z.number().int().nonnegative(),
  unreadCount: z.number().int().nonnegative(),
});
export type NotificationSummary = z.infer<typeof notificationSummarySchema>;

export const notificationItemSchema = z.object({
  id: resourceIdSchema,
  eventType: notificationEventTypeSchema,
  category: notificationCategorySchema,
  title: z.string().min(1).max(200),
  summary: z.string().min(1).max(500),
  destinationType: notificationDestinationTypeSchema,
  affectedCount: z.number().int().positive().nullable().optional(),
  createdAt: eventTimestampSchema,
  readAt: eventTimestampSchema.nullable(),
  isRead: z.boolean(),
  hasAvailableDestination: z.boolean(),
});
export type NotificationItem = z.infer<typeof notificationItemSchema>;

export const notificationListResponseSchema = z.object({
  items: z.array(notificationItemSchema),
  pagination: cursorPaginationSchema,
});
export type NotificationListResponse = z.infer<
  typeof notificationListResponseSchema
>;

export const recentNotificationsResponseSchema = z.object({
  items: z.array(notificationItemSchema).max(5),
});
export type RecentNotificationsResponse = z.infer<
  typeof recentNotificationsResponseSchema
>;

export const markAllNotificationsReadResponseSchema = z.object({
  updatedCount: z.number().int().nonnegative(),
});
export type MarkAllNotificationsReadResponse = z.infer<
  typeof markAllNotificationsReadResponseSchema
>;

export const clearNotificationsResponseSchema = z.object({
  deletedCount: z.number().int().nonnegative(),
});
export type ClearNotificationsResponse = z.infer<
  typeof clearNotificationsResponseSchema
>;

export const notificationDestinationResponseSchema = z.object({
  available: z.boolean(),
  type: notificationDestinationTypeSchema,
  resourceId: resourceIdSchema.optional(),
  taskId: resourceIdSchema.optional(),
});
export type NotificationDestinationResponse = z.infer<
  typeof notificationDestinationResponseSchema
>;
