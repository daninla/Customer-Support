import type { CurrentUser } from './domain/current-user.js';

/** The parts of an HTTP request that authentication reads and writes. */
export interface AuthenticatedRequest {
  cookies: Record<string, unknown>;
  /** Set by `AuthGuard`, so it is present on every route that is not public. */
  currentUser?: CurrentUser;
}
