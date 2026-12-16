import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://127.0.0.1:5173',
    headless: true,
  },
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      // Standalone auth/profile service for §23 tests (test mailbox in
      // test-results/api-outbox.json, throwaway JSON database).
      command: 'npx tsx server/src/index.ts',
      url: 'http://127.0.0.1:8787/api/health',
      reuseExistingServer: true,
      timeout: 120_000,
      env: {
        PORT: '8787',
        AUTH_DB_PATH: 'test-results/api-db.json',
        AUTH_OUTBOX_PATH: 'test-results/api-outbox.json',
      },
    },
  ],
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
});
