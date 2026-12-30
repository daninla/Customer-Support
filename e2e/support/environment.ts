import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const E2E_API_PORT = 3100;
export const E2E_WEB_PORT = 5174;

/** The scenarios get their own database, so that they never touch the development one. */
export function e2eEnvironment(): Record<string, string> {
  const environmentFile = fileURLToPath(new URL('../../.env', import.meta.url));
  if (existsSync(environmentFile)) process.loadEnvFile(environmentFile);

  const { DATABASE_URL, JWT_SECRET } = process.env;
  if (!DATABASE_URL || !JWT_SECRET) throw new Error('DATABASE_URL and JWT_SECRET must be set');

  const e2eDatabaseUrl = new URL(DATABASE_URL);
  e2eDatabaseUrl.pathname = `${e2eDatabaseUrl.pathname}_e2e`;

  return {
    DATABASE_URL: e2eDatabaseUrl.href,
    JWT_SECRET,
    PORT: String(E2E_API_PORT),
    // Every scenario signs in from the same address.
    LOGIN_ATTEMPTS_PER_MINUTE: '1000',
  };
}
