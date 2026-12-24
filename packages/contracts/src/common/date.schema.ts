import { z } from 'zod';

// API-DES-001 v1.1 §§16, 144: calendar dates (YYYY-MM-DD) remain distinct from UTC timestamps.
export const calendarDateSchema = z.iso.date();
export const eventTimestampSchema = z.iso.datetime();
export const offsetTimestampSchema = z.iso.datetime({ offset: true });

export const calendarDateRangeSchema = z
  .object({
    from: calendarDateSchema.optional(),
    to: calendarDateSchema.optional(),
  })
  .refine(
    ({ from, to }) => !from || !to || from <= to,
    'Start date must not follow end date',
  );
