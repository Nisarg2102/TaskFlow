import { describe, expect, it } from 'vitest';
import {
  apiErrorSchema,
  apiSuccessSchema,
  calendarDateSchema,
  decimalStringSchema,
  employeeRoleSchema,
  eventTimestampSchema,
  taskStatusSchema,
  entityNameSchema,
  createTaskRequestSchema,
  offsetPaginationSchema,
  cursorPaginationSchema,
} from './index';
import { z } from 'zod';

describe('shared API contracts', () => {
  it('preserves large revisions as strings without number conversion', () => {
    expect(decimalStringSchema.parse('9007199254740993')).toBe(
      '9007199254740993',
    );
    expect(decimalStringSchema.safeParse('1.2').success).toBe(false);
  });
  it('accepts approved roles and statuses and rejects unknown values', () => {
    expect(employeeRoleSchema.parse('HEAD')).toBe('HEAD');
    expect(employeeRoleSchema.safeParse('OWNER').success).toBe(false);
    expect(taskStatusSchema.safeParse('DELETED').success).toBe(false);
  });
  it('keeps date-only values separate from UTC timestamps', () => {
    expect(calendarDateSchema.parse('2026-12-09')).toBe('2026-12-09');
    expect(calendarDateSchema.safeParse('2026-02-30').success).toBe(false);
    expect(
      eventTimestampSchema.safeParse('2026-12-09T05:30:00.000Z').success,
    ).toBe(true);
    expect(eventTimestampSchema.safeParse('2026-12-09').success).toBe(false);
  });
  it('validates success and safe error envelopes', () => {
    expect(
      apiSuccessSchema(z.string()).safeParse({
        success: true,
        data: 'ok',
        meta: { requestId: 'req', pagination: { limit: 25 } },
      }).success,
    ).toBe(true);
    expect(
      apiErrorSchema.safeParse({
        success: false,
        error: { code: 'VALIDATION_FAILED', message: 'Fix input' },
        meta: { requestId: 'req' },
      }).success,
    ).toBe(true);
    expect(
      apiErrorSchema.safeParse({
        success: false,
        error: { message: 'missing code' },
        meta: { requestId: 'req' },
      }).success,
    ).toBe(false);
  });
  it('validates pagination metadata without treating cursors as authority', () => {
    expect(
      offsetPaginationSchema.safeParse({
        page: 0,
        pageSize: 25,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      }).success,
    ).toBe(false);
    expect(
      offsetPaginationSchema.safeParse({
        page: 1,
        pageSize: 25,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      }).success,
    ).toBe(true);
    expect(
      cursorPaginationSchema.safeParse({
        limit: 25,
        nextCursor: 'opaque',
        hasMore: true,
      }).success,
    ).toBe(true);
  });
  it('normalizes entity names and enforces the permitted length', () => {
    expect(entityNameSchema.parse('  acme   services ')).toBe('ACME SERVICES');
    expect(entityNameSchema.safeParse('   ').success).toBe(false);
    expect(entityNameSchema.safeParse('a'.repeat(151)).success).toBe(false);
    expect(entityNameSchema.safeParse('a'.repeat(150)).success).toBe(true);
  });
  it('validates task generation input and defaults the priority', () => {
    const input = {
      title: 'Inspection',
      entityName: ' acme  services ',
      taskDate: '2026-12-09',
      description: 'Inspect',
      assigneeId: '019c1234-5678-7000-8000-123456789abc',
    };
    // CR-001 requires rejecting the removed companyName field, even when entityName is present.
    expect(
      createTaskRequestSchema.safeParse({
        ...input,
        companyName: 'legacy value',
      }).success,
    ).toBe(false);
    expect(createTaskRequestSchema.parse(input)).toMatchObject({
      priority: 'NORMAL',
      entityName: 'ACME SERVICES',
    });
    expect(
      createTaskRequestSchema.safeParse({ ...input, description: '  ' })
        .success,
    ).toBe(false);
    expect(
      createTaskRequestSchema.safeParse({ ...input, title: 'a'.repeat(201) })
        .success,
    ).toBe(false);
    expect(
      createTaskRequestSchema.safeParse({ ...input, taskDate: '2026-02-30' })
        .success,
    ).toBe(false);
  });
});
