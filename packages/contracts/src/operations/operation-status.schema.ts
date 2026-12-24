import { z } from 'zod';
import { resourceIdSchema } from '../common/identifier.schema';
import { recoveryOperationStateSchema } from '../enums';

export const healthCheckResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string().min(1),
  checks: z
    .object({
      database: z.enum(['up', 'down']).optional(),
    })
    .optional(),
});
export type HealthCheckResponse = z.infer<typeof healthCheckResponseSchema>;

// OPS-03 safe recovery status contract per CONTRACT_COMPLETION.md & API-DES-001 v1.1 §38.
// Never includes deleted task payloads, private query content, or internal resource versions.
export const operationResultCodeSchema = z.enum([
  'PENDING_EXTERNAL_DURABILITY',
  'COMPLETED',
  'ABORTED',
  'RECONCILIATION_REQUIRED',
]);
export type OperationResultCode = z.infer<typeof operationResultCodeSchema>;

export const operationStatusResponseSchema = z.object({
  operationId: resourceIdSchema,
  state: recoveryOperationStateSchema,
  retryAfterSeconds: z.number().int().min(1).max(300).optional(),
  resultCode: operationResultCodeSchema,
});
export type OperationStatusResponse = z.infer<
  typeof operationStatusResponseSchema
>;

export const googleLinkResponseSchema = z.discriminatedUnion('outcome', [
  z.object({
    outcome: z.literal('VERIFY'),
    email: z.string(),
    expiresAt: z.iso.datetime(),
  }),
  z.object({ outcome: z.literal('CANCELLED') }),
  z.object({
    outcome: z.literal('LINKED'),
    operation: operationStatusResponseSchema,
  }),
  z.object({
    outcome: z.literal('PENDING'),
    operation: operationStatusResponseSchema,
  }),
]);
