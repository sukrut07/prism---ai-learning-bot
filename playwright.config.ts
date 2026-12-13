import { defineConfig } from '@playwright/test';

const built = process.env.PRISM_E2E_BUILT === '1';
const baseURL = built ? 'http://127.0.0.1:8791' : 'http://127.0.0.1:5173';

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: { baseURL, channel: 'chrome', headless: true },
  webServer: built ? {
    command: '.venv/bin/python -m backend.tests.serve',
    url: baseURL + '/api/health',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  } : undefined,
});
