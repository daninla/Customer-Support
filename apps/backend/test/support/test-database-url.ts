const TEST_DATABASE_SUFFIX = '_test';

/** Tests delete data, so they may only ever touch a database whose name says it is for tests. */
export function ensureIsTestDatabaseUrl(databaseUrl: string): void {
  const databaseName = new URL(databaseUrl).pathname.slice(1);
  if (!databaseName.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(
      `Refusing to run tests against "${databaseName}": the name must end in ${TEST_DATABASE_SUFFIX}.`,
    );
  }
}

/** The test database lives next to the development one, under the same name plus `_test`. */
export function toTestDatabaseUrl(developmentDatabaseUrl: string): string {
  const testDatabaseUrl = new URL(developmentDatabaseUrl);
  if (!testDatabaseUrl.pathname.endsWith(TEST_DATABASE_SUFFIX)) {
    testDatabaseUrl.pathname += TEST_DATABASE_SUFFIX;
  }
  ensureIsTestDatabaseUrl(testDatabaseUrl.href);
  return testDatabaseUrl.href;
}
