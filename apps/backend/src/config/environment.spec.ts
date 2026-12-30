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

  it('rejects a short JWT secret', () => {
    expect(() => readEnvironment({ ...completeVariables, JWT_SECRET: 'short' })).toThrow();
  });
});
