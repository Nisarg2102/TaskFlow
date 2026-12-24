import { describe, expect, it } from 'vitest';
import { completedTaskQuerySchema } from './index';

describe('completed task query contract', () => {
  it('defaults limit and normalizes the exact entity filter', () => {
    expect(
      completedTaskQuerySchema.parse({
        view: 'completed',
        entityName: ' acme  ltd ',
      }),
    ).toMatchObject({
      view: 'completed',
      entityName: 'ACME LTD',
      limit: 25,
    });
  });
  it('accepts numeric query limits and offset timestamps', () => {
    const result = completedTaskQuerySchema.parse({
      view: 'completed',
      limit: '100',
      completedFrom: '2026-12-09T00:00:00+05:30',
      completedTo: '2026-12-10T00:00:00+05:30',
    });
    expect(result.limit).toBe(100);
  });
  it('rejects active-only fields rather than silently ignoring them', () => {
    expect(
      completedTaskQuerySchema.safeParse({
        view: 'completed',
        ownership: 'ALL',
      }).success,
    ).toBe(false);
    expect(
      completedTaskQuerySchema.safeParse({
        view: 'completed',
        status: 'ASSIGNED',
      }).success,
    ).toBe(false);
  });
  it('rejects invalid limit, calendar dates and timestamps without offsets', () => {
    for (const value of ['0', '101', '1.5', '-1']) {
      expect(
        completedTaskQuerySchema.safeParse({ view: 'completed', limit: value })
          .success,
      ).toBe(false);
    }
    expect(
      completedTaskQuerySchema.safeParse({
        view: 'completed',
        taskDateFrom: '2026-02-30',
      }).success,
    ).toBe(false);
    expect(
      completedTaskQuerySchema.safeParse({
        view: 'completed',
        completedFrom: '2026-12-09T00:00:00',
      }).success,
    ).toBe(false);
  });
});
