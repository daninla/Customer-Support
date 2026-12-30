import { describe, expect, it } from 'vitest';
import { readEnvironment } from './environment.js';

const completeVariables = {
  DATABASE_URL: 'postgresql://user:password@localhost:5432/database',
  JWT_SECRET: 'a'.repeat(32),
};

describe('readEnvironment', () => {
  it('listens on port 3000 unless told otherwise', () => {
    expect(readEnvironment(completeVariables).PORT).toBe(3000);
  });

  it('allows 10 sign-in attempts per minute unless told otherwise', () => {
    expect(readEnvironment(completeVariables).LOGIN_ATTEMPTS_PER_MINUTE).toBe(10);
  });

  it('rejects a short JWT secret', () => {
    expect(() => readEnvironment({ ...completeVariables, JWT_SECRET: 'short' })).toThrow();
  });

  it('rejects the JWT secret placeholder of .env.example', () => {
    const placeholderSecret = 'replace-me-with-a-random-secret-of-32-characters';

    expect(() =>
      readEnvironment({ ...completeVariables, JWT_SECRET: placeholderSecret }),
    ).toThrow();
  });
});
