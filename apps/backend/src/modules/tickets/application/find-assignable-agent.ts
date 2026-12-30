import type { UserReference } from '@support-desk/shared';
import { UserNotFoundError } from '../../users/domain/user.errors.js';
import type { UserRepository } from '../../users/domain/user.repository.js';
import { ensureRoleCanBeAssigned } from '../domain/ticket-permissions.js';

export async function findAssignableAgent(
  userRepository: UserRepository,
  userId: string,
): Promise<UserReference> {
  const user = await userRepository.findById(userId);
  if (!user) throw new UserNotFoundError();
  ensureRoleCanBeAssigned(user.role);
  return { id: user.id, name: user.name };
}
