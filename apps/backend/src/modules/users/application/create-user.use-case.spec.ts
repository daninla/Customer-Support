import { describe, expect, it } from 'vitest';
import {
  fakePasswordHasher,
  InMemoryUserRepository,
} from '../../../../test/support/in-memory-user-repository.js';
import { CreateUserUseCase } from './create-user.use-case.js';

describe('CreateUserUseCase', () => {
  it('saves the hash of the password, never the password itself', async () => {
    const userRepository = new InMemoryUserRepository();

    await new CreateUserUseCase(userRepository, fakePasswordHasher).execute({
      name: 'New Agent',
      email: 'agent@example.com',
      role: 'SUPPORT_AGENT',
      password: 'first-password',
    });

    expect(userRepository.savedUsers[0]).toMatchObject({ passwordHash: 'hashed:first-password' });
    expect(userRepository.savedUsers[0]).not.toHaveProperty('password');
  });
});
