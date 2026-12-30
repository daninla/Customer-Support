import { describe, expect, it } from 'vitest';
import { ensureIsTestDatabaseUrl, toTestDatabaseUrl } from './support/test-database-url.js';

const developmentUrl = 'postgresql://user:password@localhost:5432/support_desk';

describe('test database', () => {
  it('refuses a database whose name does not end in _test', () => {
    expect(() => ensureIsTestDatabaseUrl(developmentUrl)).toThrow('_test');
  });

  it('is named after the development database', () => {
    expect(toTestDatabaseUrl(developmentUrl)).toBe(`${developmentUrl}_test`);
    expect(toTestDatabaseUrl(`${developmentUrl}_test`)).toBe(`${developmentUrl}_test`);
  });
});
