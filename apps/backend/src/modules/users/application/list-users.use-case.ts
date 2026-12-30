import { Inject, Injectable } from '@nestjs/common';
import type { UserRole } from '@support-desk/shared';
import { USER_REPOSITORY, type UserRepository } from '../domain/user.repository.js';
import type { User } from '../domain/user.js';

@Injectable()
export class ListUsersUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly userRepository: UserRepository) {}

  execute(filter: { role?: UserRole }): Promise<User[]> {
    return this.userRepository.findAll(filter);
  }
}
