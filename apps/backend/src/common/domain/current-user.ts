import type { UserRole } from '@support-desk/shared';

/** Who is making the request. Taken from the session, never from the request body. */
export interface CurrentUser {
  id: string;
  role: UserRole;
}
