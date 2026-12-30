import type { User, UserRole } from '@support-desk/shared';

interface UserToRespondWith {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

/** Copies field by field, so that nothing private such as a password hash can slip through. */
export function toUserResponse(user: UserToRespondWith): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}
