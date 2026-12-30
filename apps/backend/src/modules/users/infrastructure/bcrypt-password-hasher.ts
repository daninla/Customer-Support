import { Injectable } from '@nestjs/common';
import bcrypt from 'bcrypt';
import type { PasswordHasher } from '../domain/password-hasher.js';

const PASSWORD_HASH_COST = 10;

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
  // Compared against when the email is unknown, so that the response time does not reveal
  // which emails exist.
  private readonly hashThatBelongsToNobody = bcrypt.hash('nobody', PASSWORD_HASH_COST);

  hash(password: string): Promise<string> {
    return bcrypt.hash(password, PASSWORD_HASH_COST);
  }

  async matches(password: string, passwordHash: string | null): Promise<boolean> {
    const isPasswordCorrect = await bcrypt.compare(
      password,
      passwordHash ?? (await this.hashThatBelongsToNobody),
    );
    return passwordHash !== null && isPasswordCorrect;
  }
}
