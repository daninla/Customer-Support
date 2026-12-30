import type { ErrorCode, FieldError } from '@support-desk/shared';

/** Failures that happen before the API can answer in its own format. */
export type ClientErrorCode = 'SERVER_UNREACHABLE' | 'UNEXPECTED_RESPONSE';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode | ClientErrorCode,
    message: string,
    readonly details: unknown = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get fieldErrors(): FieldError[] {
    return this.code === 'VALIDATION_FAILED' && Array.isArray(this.details)
      ? (this.details as FieldError[])
      : [];
  }
}

/** Text for the user. Server messages are never shown as they are. */
export function describeFailure(error: unknown): string {
  const code = error instanceof ApiError ? error.code : undefined;

  if (code === 'INVALID_CREDENTIALS') return 'Wrong email or password.';
  if (code === 'SERVER_UNREACHABLE') {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  return 'Something went wrong on our side. Try again.';
}
