import { z } from 'zod';

// API-DES-001 v1.1 §15 & §137: BIGINT revisions and versions serialize safely as decimal strings.
export const decimalStringSchema = z.string().regex(/^[0-9]+$/);

export const positiveDecimalStringSchema = z
  .string()
  .regex(/^[1-9][0-9]*$/, 'Expected a positive decimal string');

export const expectedVersionSchema = z.union([
  z.number().int().min(1),
  positiveDecimalStringSchema.transform((value) => Number(value)),
]);
