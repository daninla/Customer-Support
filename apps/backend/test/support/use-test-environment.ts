import { loadRootEnvironmentFile } from '../../prisma/load-root-environment-file.js';
import { toTestDatabaseUrl } from './test-database-url.js';

/** Points this process at the test database, before the application reads its configuration. */
loadRootEnvironmentFile();

const developmentDatabaseUrl = process.env.DATABASE_URL;
if (!developmentDatabaseUrl) throw new Error('DATABASE_URL is not set.');

process.env.DATABASE_URL = toTestDatabaseUrl(developmentDatabaseUrl);
process.env.JWT_SECRET = 'a-secret-that-only-the-tests-use-0123456789';
process.env.NODE_ENV = 'test';
// Suites sign in far more often than a person would; the limit has its own test.
process.env.LOGIN_ATTEMPTS_PER_MINUTE = '1000';
