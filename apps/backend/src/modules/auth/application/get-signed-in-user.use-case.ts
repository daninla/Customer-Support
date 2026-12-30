import { Inject, Injectable } from '@nestjs/common';
import { NotAuthenticatedError } from '../../../common/domain/access.errors.js';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { USER_REPOSITORY, type UserRepository } from '../../users/domain/user.repository.js';
import type { User } from '../../users/domain/user.js';

@Injectable()
export class GetSignedInUserUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly userRepository: UserRepository) {}

  async execute(currentUser: CurrentUser): Promise<User> {
    const user = await this.userRepository.findById(currentUser.id);
    // A valid session for a user who no longer exists is no session.
    if (!user) throw new NotAuthenticatedError();
    return user;
  }
}
