import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const envFile = join(__dirname, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const webUrl = `http://localhost:${process.env.WEB_PORT || 3000}`;
const apiUrl = `http://localhost:${process.env.API_PORT || 8080}`;

export default defineConfig({
  // A scan takes up to 10s and a remediation up to 50s.
  timeout: 150_000,
  // Tests share one database, and reset deletes all data.
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'ui', testDir: './tests/ui', use: { ...devices['Desktop Chrome'], baseURL: webUrl } },
    { name: 'api', testDir: './tests/api', use: { baseURL: apiUrl } },
  ],
});
