import { Inject, Injectable } from '@nestjs/common';
import type { UserReference } from '@support-desk/shared';
import { USER_REPOSITORY, type UserRepository } from '../domain/user.repository.js';

@Injectable()
export class ListAgentNamesUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly userRepository: UserRepository) {}

  execute(): Promise<UserReference[]> {
    return this.userRepository.findAgentNames();
  }
}
