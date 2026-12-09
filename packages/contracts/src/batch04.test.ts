import { describe, expect, it } from 'vitest';
import {
  deleteEmployeeRequestSchema,
  executeRoleChangeRequestSchema,
  listNotificationsQuerySchema,
  notificationDestinationResponseSchema,
  notificationSummarySchema,
  roleChangePreviewQuerySchema,
} from './index';

describe('BATCH-04 employee management, notification, and operation contracts', () => {
  it('validates role change preview query and execution payload strictly', () => {
    expect(
      roleChangePreviewQuerySchema.parse({ targetRole: 'MEMBER' }).targetRole,
    ).toBe('MEMBER');
    expect(() =>
      roleChangePreviewQuerySchema.parse({ targetRole: 'ADMIN' }),
    ).toThrow();

    const parsed = executeRoleChangeRequestSchema.parse({
      targetRole: 'HOD',
      expectedVersion: '3',
      previewToken: 'v1.preview-token-sample-123456',
    });
    expect(parsed.expectedVersion).toBe(3);
  });

  it('validates employee deletion transfer request and notification queries', () => {
    const deleteReq = deleteEmployeeRequestSchema.parse({
      mode: 'WITHOUT_TRANSFER',
      expectedVersion: 2,
      previewToken: 'v1.preview-token-sample-123456',
    });
    expect(deleteReq.transfers).toEqual([]);

    const notifQuery = listNotificationsQuerySchema.parse({
      readState: 'UNREAD',
      limit: '15',
    });
    expect(notifQuery.limit).toBe(15);

    expect(
      notificationSummarySchema.parse({ totalCount: 10, unreadCount: 3 }),
    ).toEqual({ totalCount: 10, unreadCount: 3 });

    expect(
      notificationDestinationResponseSchema.parse({
        available: false,
        type: 'NONE',
      }),
    ).toEqual({ available: false, type: 'NONE' });
  });
});
