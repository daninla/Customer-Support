import type { FieldError } from '@support-desk/shared';
import { DomainError } from './domain-error.js';

export class ValidationFailedError extends DomainError {
  readonly code = 'VALIDATION_FAILED';
  override readonly details: FieldError[];

  constructor(fieldErrors: FieldError[]) {
    super('The request is not valid.');
    this.details = fieldErrors;
  }
}
