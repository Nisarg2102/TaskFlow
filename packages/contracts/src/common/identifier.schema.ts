import { z } from 'zod';
import { isValidReadableIdentifier } from '@tasky/utils';

// API-DES-001 v1.1 §14: internal UUIDs are distinct from formatted readable IDs.
export const resourceIdSchema = z.uuid();

export const readableTaskIdSchema = z
  .string()
  .refine(
    (value) => isValidReadableIdentifier(value, 'TASK'),
    'Invalid readable Task ID',
  );

export const readableRequestIdSchema = z
  .string()
  .refine(
    (value) => isValidReadableIdentifier(value, 'REQ'),
    'Invalid readable Request ID',
  );
