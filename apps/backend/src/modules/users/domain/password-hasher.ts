export const PASSWORD_HASHER = Symbol('PasswordHasher');

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  /** Pass `null` when there is no such user: the answer is `false` after the same amount of work. */
  matches(password: string, passwordHash: string | null): Promise<boolean>;
}
