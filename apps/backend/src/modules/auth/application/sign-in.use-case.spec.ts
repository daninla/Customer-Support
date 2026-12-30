import { describe, expect, it } from 'vitest';
import {
  fakePasswordHasher,
  InMemoryUserRepository,
} from '../../../../test/support/in-memory-user-repository.js';
import { InvalidCredentialsError } from '../domain/auth.errors.js';
import { SignInUseCase } from './sign-in.use-case.js';

async function createSignInWithOneUser(): Promise<SignInUseCase> {
  const userRepository = new InMemoryUserRepository();
  await userRepository.create({
    name: 'Agent',
    email: 'agent@example.com',
    role: 'SUPPORT_AGENT',
    passwordHash: await fakePasswordHasher.hash('correct-password'),
  });
  return new SignInUseCase(userRepository, fakePasswordHasher);
}

describe('SignInUseCase', () => {
  it('returns the user for the right email and password', async () => {
    const signIn = await createSignInWithOneUser();

    const user = await signIn.execute({
      email: 'agent@example.com',
      password: 'correct-password',
    });

    expect(user.email).toBe('agent@example.com');
  });

  it.each([
    ['a wrong password', 'agent@example.com', 'wrong-password'],
    ['an unknown email', 'nobody@example.com', 'correct-password'],
  ])('rejects %s', async (_case, email, password) => {
    const signIn = await createSignInWithOneUser();

    await expect(signIn.execute({ email, password })).rejects.toThrow(InvalidCredentialsError);
  });
});
