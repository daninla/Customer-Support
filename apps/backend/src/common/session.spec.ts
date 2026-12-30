import type { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { warnWhenSessionCookieIsNotSecure } from './session.js';

describe('warnWhenSessionCookieIsNotSecure', () => {
  afterEach(() => vi.unstubAllEnvs());

  function warningsFor(nodeEnvironment: string): unknown[] {
    vi.stubEnv('NODE_ENV', nodeEnvironment);
    const warn = vi.fn();
    warnWhenSessionCookieIsNotSecure({ warn } as unknown as Logger);
    return warn.mock.calls;
  }

  it('warns outside production, where the cookie also travels over plain HTTP', () => {
    expect(warningsFor('development')).toEqual([[expect.stringContaining('not Secure')]]);
  });

  it('says nothing in production', () => {
    expect(warningsFor('production')).toEqual([]);
  });
});
