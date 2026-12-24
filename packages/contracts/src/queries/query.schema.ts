import { z } from 'zod';
import { offsetTimestampSchema } from '../common/date.schema';
import { resourceIdSchema } from '../common/identifier.schema';
import { cursorPaginationSchema } from '../common/pagination.schema';
import { requiredBoundedTextSchema } from '../common/validation.schema';
import {
  decimalStringSchema,
  expectedVersionSchema,
} from '../common/version.schema';
import { employeeRoleSchema, privateQueryStatusSchema } from '../enums';

export const createPrivateQueryRequestSchema = z
  .object({
    message: requiredBoundedTextSchema(1, 5000, 'Query message'),
    expectedTaskVersion: expectedVersionSchema,
  })
  .strict();
export type CreatePrivateQueryRequest = z.infer<
  typeof createPrivateQueryRequestSchema
>;

export const createQueryReplyRequestSchema = z
  .object({
    message: requiredBoundedTextSchema(1, 5000, 'Reply message'),
    expectedQueryVersion: expectedVersionSchema,
  })
  .strict();
export type CreateQueryReplyRequest = z.infer<
  typeof createQueryReplyRequestSchema
>;

export const queryVersionActionRequestSchema = z
  .object({
    expectedQueryVersion: expectedVersionSchema,
  })
  .strict();
export type QueryVersionActionRequest = z.infer<
  typeof queryVersionActionRequestSchema
>;

export const listPrivateQueriesQuerySchema = z.object({
  status: privateQueryStatusSchema.optional(),
  awaitingMyReply: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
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
export type ListPrivateQueriesQuery = z.infer<
  typeof listPrivateQueriesQuerySchema
>;

export const listQueryRepliesQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z
    .union([
      z.number().int(),
      z
        .string()
        .regex(/^[0-9]+$/)
        .transform(Number),
    ])
    .pipe(z.number().int().min(1).max(100))
    .default(50),
});
export type ListQueryRepliesQuery = z.infer<typeof listQueryRepliesQuerySchema>;

export const privateQuerySchema = z.object({
  id: resourceIdSchema,
  queryNumber: z.number().int().min(1),
  message: z.string(),
  status: privateQueryStatusSchema,
  createdBy: z.object({
    id: resourceIdSchema,
    fullName: z.string().min(1),
    role: employeeRoleSchema,
  }),
  createdAt: offsetTimestampSchema,
  lastMessageAt: offsetTimestampSchema,
  isHistorical: z.boolean(),
  isReadOnly: z.boolean(),
  awaitingMyReply: z.boolean(),
  version: decimalStringSchema,
  availableActions: z.object({
    reply: z.boolean(),
    resolve: z.boolean(),
    reopen: z.boolean(),
  }),
});
export type PrivateQueryItem = z.infer<typeof privateQuerySchema>;

export const privateQueryListResponseSchema = z.object({
  items: z.array(privateQuerySchema),
  pagination: cursorPaginationSchema,
});
export type PrivateQueryListResponse = z.infer<
  typeof privateQueryListResponseSchema
>;

export const queryReplySchema = z.object({
  id: resourceIdSchema,
  queryId: resourceIdSchema,
  replyNumber: z.number().int().min(1),
  message: z.string(),
  author: z.object({
    id: resourceIdSchema,
    fullName: z.string().min(1),
    role: employeeRoleSchema,
  }),
  createdAt: offsetTimestampSchema,
});
export type QueryReplyItem = z.infer<typeof queryReplySchema>;

export const queryReplyListResponseSchema = z.object({
  items: z.array(queryReplySchema),
  pagination: cursorPaginationSchema,
});
export type QueryReplyListResponse = z.infer<
  typeof queryReplyListResponseSchema
>;
