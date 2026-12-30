import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { ValidationFailedError } from './domain/validation-failed.error.js';

/** Checks a body, query or params object against a schema of the API contract. */
export class ZodValidationPipe<Schema extends z.ZodType> implements PipeTransform {
  constructor(private readonly schema: Schema) {}

  transform(requestInput: unknown): z.output<Schema> {
    const validation = this.schema.safeParse(requestInput);
    if (validation.success) return validation.data;

    throw new ValidationFailedError(
      validation.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      })),
    );
  }
}
