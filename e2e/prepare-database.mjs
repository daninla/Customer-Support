// Gives every run a freshly migrated and seeded database.
import { execFileSync } from 'node:child_process';

const databaseName = new URL(process.env.DATABASE_URL).pathname.slice(1);
if (!databaseName.endsWith('_e2e')) {
  throw new Error(`Refusing to drop "${databaseName}": the name must end in _e2e`);
}

const run = (command, commandArguments) =>
  execFileSync(command, commandArguments, { stdio: 'inherit' });

run('docker', [
  'compose',
  'exec',
  '-T',
  'postgres',
  'sh',
  '-c',
  `psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c 'DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)'`,
]);
run('pnpm', ['--filter', '@support-desk/backend', 'db:migrate']);
run('pnpm', ['--filter', '@support-desk/backend', 'db:seed']);
