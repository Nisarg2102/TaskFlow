import { describe, expect, it } from 'vitest';
import {
  ERROR_HTTP_STATUS_MAP,
  apiErrorCodeSchema,
  completedTaskQuerySchema,
  emailAddressSchema,
  fullNameSchema,
  healthCheckResponseSchema,
  notificationEventTypeSchema,
  operationStatusResponseSchema,
  readableTaskIdSchema,
  searchQuerySchema,
  synchronizationDataSchema,
  synchronizationDomainSchema,
} from './index';

describe('CD-02 extended shared contracts', () => {
  it('exposes canonical error codes and status mappings', () => {
    expect(apiErrorCodeSchema.parse('TASK_COMPLETED_IMMUTABLE')).toBe(
      'TASK_COMPLETED_IMMUTABLE',
    );
    expect(ERROR_HTTP_STATUS_MAP.TASK_COMPLETED_IMMUTABLE).toBe(409);
    expect(ERROR_HTTP_STATUS_MAP.VALIDATION_FAILED).toBe(422);
    expect(ERROR_HTTP_STATUS_MAP.INVALID_CURSOR).toBe(400);
    expect(ERROR_HTTP_STATUS_MAP.INTERNAL_ERROR).toBe(500);
  });

  it('validates all notification event types and synchronization domains', () => {
    expect(notificationEventTypeSchema.options).toHaveLength(38);
    expect(notificationEventTypeSchema.options).toContain(
      'GOOGLE_ACCOUNT_LINKED',
    );
    expect(synchronizationDomainSchema.options).toHaveLength(9);
    expect(
      synchronizationDataSchema.parse({
        revisions: { TASKS: '120', NOTIFICATIONS: '91' },
      }),
    ).toEqual({
      revisions: { TASKS: '120', NOTIFICATIONS: '91' },
    });
  });

  it('validates OPS-03 operation status and health contracts safely', () => {
    expect(
      healthCheckResponseSchema.parse({
        status: 'ok',
        service: 'api',
        checks: { database: 'up' },
      }),
    ).toEqual({
      status: 'ok',
      service: 'api',
      checks: { database: 'up' },
    });
    expect(
      operationStatusResponseSchema.parse({
        operationId: '019c1234-5678-7000-8000-123456789abc',
        state: 'PREPARED',
        retryAfterSeconds: 5,
        resultCode: 'PENDING_EXTERNAL_DURABILITY',
      }),
    ).toMatchObject({ state: 'PREPARED' });
  });

  it('validates names, emails, readable IDs, search, and inverted ranges', () => {
    expect(fullNameSchema.parse('  Jane Doe  ')).toBe('Jane Doe');
    expect(fullNameSchema.safeParse('Jane\u0000Doe').success).toBe(false);
    expect(emailAddressSchema.parse('  USER+tag@Example.COM ')).toBe(
      'user+tag@example.com',
    );
    expect(readableTaskIdSchema.safeParse('TASK-000042').success).toBe(true);
    expect(readableTaskIdSchema.safeParse('TASK-000000').success).toBe(false);
    expect(searchQuerySchema.parse('  alpha   beta  ')).toBe('alpha beta');
    expect(
      completedTaskQuerySchema.safeParse({
        view: 'completed',
        taskDateFrom: '2026-12-10',
        taskDateTo: '2026-12-09',
      }).success,
    ).toBe(false);
    expect(
      completedTaskQuerySchema.safeParse({
        view: 'completed',
        completedFrom: '2026-12-10T00:00:00+05:30',
        completedTo: '2026-12-10T00:00:00+05:30',
      }).success,
    ).toBe(false);
  });
});
