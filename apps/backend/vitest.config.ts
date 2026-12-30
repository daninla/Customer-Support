import { defineConfig } from 'vitest/config';

export default defineConfig({
  // NestJS dependency injection reads the types that decorators emit.
  oxc: { decorator: { legacy: true, emitDecoratorMetadata: true } },
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts', 'prisma/**/*.spec.ts'],
    globalSetup: ['test/support/migrate-test-database.ts'],
    setupFiles: ['test/support/use-test-environment.ts'],
    // Integration tests share one database, so test files must not run at the same time.
    fileParallelism: false,
  },
});
