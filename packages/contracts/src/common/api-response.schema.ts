import { z } from 'zod';

export const apiMetaSchema = z
  .object({ requestId: z.string().min(1) })
  .passthrough();

export function apiSuccessSchema<T extends z.ZodType>(data: T) {
  return z.object({ success: z.literal(true), data, meta: apiMetaSchema });
}

export interface ApiSuccessEnvelope<T> {
  readonly success: true;
  readonly data: T;
  readonly meta: {
    readonly requestId: string;
    readonly [key: string]: unknown;
  };
}
