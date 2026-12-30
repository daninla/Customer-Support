import type { ApiErrorResponse, ErrorCode } from '@support-desk/shared';

/** A broken rule. It knows its code from the API contract but nothing about HTTP. */
export abstract class DomainError extends Error {
  abstract readonly code: ErrorCode;
  readonly details: ApiErrorResponse['details'] = null;
}
