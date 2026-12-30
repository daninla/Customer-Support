import { defineConfig, devices } from '@playwright/test';
import { e2eEnvironment, E2E_API_PORT, E2E_WEB_PORT } from './support/environment';

export default defineConfig({
  testDir: '.',
  // One database serves all scenarios, so they run one at a time.
  workers: 1,
  reporter: 'list',
  outputDir: '../test-results',
  use: { baseURL: `http://localhost:${E2E_WEB_PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: [
    {
      command: 'node e2e/prepare-database.mjs && node apps/backend/dist/main.js',
      cwd: '..',
      env: e2eEnvironment(),
      url: `http://localhost:${E2E_API_PORT}/api/auth/me`,
      reuseExistingServer: false,
    },
    {
      command: `pnpm --filter @support-desk/frontend exec vite --port ${E2E_WEB_PORT} --strictPort`,
      cwd: '..',
      env: { API_ADDRESS: `http://localhost:${E2E_API_PORT}` },
      url: `http://localhost:${E2E_WEB_PORT}`,
      reuseExistingServer: false,
    },
  ],
});
