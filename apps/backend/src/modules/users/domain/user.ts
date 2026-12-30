import type { UserRole } from '@support-desk/shared';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

/** Needed only to check a password at sign-in. */
export interface UserWithPasswordHash extends User {
  passwordHash: string;
}
