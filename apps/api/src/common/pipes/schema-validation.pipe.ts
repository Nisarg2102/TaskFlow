import type { PipeTransform } from '@nestjs/common';
import type { ApiErrorDetail } from '@tasky/contracts';
import type { z } from 'zod';
import { ValidationFailedError } from '../errors';

/**
 * Validates request payloads/queries/params with a Zod schema and emits safe 422 details.
 */
export class SchemaValidationPipe<TOutput> implements PipeTransform<
  unknown,
  TOutput
> {
  constructor(private readonly schema: z.ZodType<TOutput>) {}

  transform(value: unknown): TOutput {
    const parsed = this.schema.safeParse(value);
    if (parsed.success) {
      return parsed.data;
    }

    const details: ApiErrorDetail[] = parsed.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : 'root',
      code: issue.code,
      message: issue.message,
    }));
    throw new ValidationFailedError('Request validation failed.', details);
  }
}
