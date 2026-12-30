import { defineConfig, devices } from '@playwright/test';
import { config } from './tests/config';

export default defineConfig({
  globalSetup: './tests/global-setup.ts',
  timeout: config.timeouts.test,
  // Tests share one database, and reset deletes all data.
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: config.timeouts.action,
  },
  projects: [
    { name: 'ui', testDir: './tests/ui', use: { ...devices['Desktop Chrome'], baseURL: config.webUrl } },
    { name: 'api', testDir: './tests/api', use: { baseURL: config.apiUrl } },
  ],
});
