import type { NewUser, UserRepository } from '../../src/modules/users/domain/user.repository.js';
import type { UserWithPasswordHash } from '../../src/modules/users/domain/user.js';
import type { PasswordHasher } from '../../src/modules/users/domain/password-hasher.js';

export class InMemoryUserRepository implements UserRepository {
  readonly savedUsers: UserWithPasswordHash[] = [];

  async findAll() {
    return this.savedUsers;
  }

  async findAgentNames() {
    return this.savedUsers
      .filter((user) => user.role === 'SUPPORT_AGENT')
      .map(({ id, name }) => ({ id, name }));
  }

  async findById(userId: string) {
    return this.savedUsers.find((user) => user.id === userId) ?? null;
  }

  async findByEmailForSignIn(email: string) {
    return this.savedUsers.find((user) => user.email === email) ?? null;
  }

  async create(newUser: NewUser) {
    const user = { ...newUser, id: `user-${this.savedUsers.length + 1}`, createdAt: new Date() };
    this.savedUsers.push(user);
    return user;
  }
}

/** Readable stand-in for bcrypt. */
export const fakePasswordHasher: PasswordHasher = {
  hash: async (password) => `hashed:${password}`,
  matches: async (password, passwordHash) => passwordHash === `hashed:${password}`,
};
