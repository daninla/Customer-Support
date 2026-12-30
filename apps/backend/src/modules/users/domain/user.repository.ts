import type { UserReference, UserRole } from '@support-desk/shared';
import type { User, UserWithPasswordHash } from './user.js';

export const USER_REPOSITORY = Symbol('UserRepository');

export interface NewUser {
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
}

export interface UserRepository {
  /** Newest first. */
  findAll(filter: { role?: UserRole }): Promise<User[]>;
  /** Ordered by name. Carries nothing but what everybody may know. */
  findAgentNames(): Promise<UserReference[]>;
  findById(userId: string): Promise<User | null>;
  findByEmailForSignIn(email: string): Promise<UserWithPasswordHash | null>;
  /** Throws `EmailAlreadyUsedError` when another user has this email. */
  create(newUser: NewUser): Promise<User>;
}
