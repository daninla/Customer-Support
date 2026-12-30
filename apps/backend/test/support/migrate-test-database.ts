import { execFileSync } from 'node:child_process';
import path from 'node:path';
import './use-test-environment.js';

/** Runs once before all tests. Creates the test database when it is missing. */
export default function migrateTestDatabase(): void {
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    cwd: path.join(import.meta.dirname, '../..'),
    env: process.env,
    stdio: 'pipe',
  });
}
