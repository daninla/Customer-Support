import { defineConfig } from 'prisma/config';
import { loadRootEnvironmentFile } from './prisma/load-root-environment-file.js';

loadRootEnvironmentFile();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Not Prisma's `env()`: it throws when the variable is missing, and generating the client
  // (Docker build, clean checkout) needs no database.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
