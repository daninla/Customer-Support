import { Inject, Injectable } from '@nestjs/common';
import type { UserRole } from '@support-desk/shared';
import { PASSWORD_HASHER, type PasswordHasher } from '../domain/password-hasher.js';
import { USER_REPOSITORY, type UserRepository } from '../domain/user.repository.js';
import type { User } from '../domain/user.js';

export interface CreateUserCommand {
  name: string;
  email: string;
  role: UserRole;
  password: string;
}

@Injectable()
export class CreateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ password, ...userDetails }: CreateUserCommand): Promise<User> {
    const passwordHash = await this.passwordHasher.hash(password);
    return this.userRepository.create({ ...userDetails, passwordHash });
  }
}
