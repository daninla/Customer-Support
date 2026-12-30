import { Inject, Injectable } from '@nestjs/common';
import { PASSWORD_HASHER, type PasswordHasher } from '../../users/domain/password-hasher.js';
import { USER_REPOSITORY, type UserRepository } from '../../users/domain/user.repository.js';
import type { User } from '../../users/domain/user.js';
import { InvalidCredentialsError } from '../domain/auth.errors.js';

export interface SignInCommand {
  email: string;
  password: string;
}

@Injectable()
export class SignInUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ email, password }: SignInCommand): Promise<User> {
    const user = await this.userRepository.findByEmailForSignIn(email);
    const isPasswordCorrect = await this.passwordHasher.matches(
      password,
      user?.passwordHash ?? null,
    );
    if (!user || !isPasswordCorrect) throw new InvalidCredentialsError();
    return user;
  }
}
