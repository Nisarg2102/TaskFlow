import { z } from 'zod';

// API-DES-001 v1.1 §§139–141: totals are scoped to authorized, filtered data.
export const offsetPaginationSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});
export type OffsetPaginationMeta = z.infer<typeof offsetPaginationSchema>;

export const cursorPaginationSchema = z.object({
  limit: z.number().int().min(1),
  nextCursor: z.string().nullable().optional(),
  hasMore: z.boolean(),
});
export type CursorPaginationMeta = z.infer<typeof cursorPaginationSchema>;

export const offsetPaginationQuerySchema = z.object({
  page: z
    .union([
      z.number().int(),
      z
        .string()
        .regex(/^[0-9]+$/)
        .transform(Number),
    ])
    .pipe(z.number().int().min(1))
    .default(1),
  pageSize: z
    .union([
      z.number().int(),
      z
        .string()
        .regex(/^[0-9]+$/)
        .transform(Number),
    ])
    .pipe(z.number().int().min(1).max(100))
    .default(25),
});
