import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * Loads the repository's `.env` when it exists. In Docker there is no file and the variables come
 * from Compose. Variables that are already set are never overwritten.
 */
export function loadRootEnvironmentFile(): void {
  const rootEnvironmentFilePath = path.join(import.meta.dirname, '../../../.env');
  if (existsSync(rootEnvironmentFilePath)) process.loadEnvFile(rootEnvironmentFilePath);
}
