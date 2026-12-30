import { existsSync } from 'node:fs';
import { join } from 'node:path';

const envFile = join(__dirname, '..', '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const config = {
  webUrl: `http://localhost:${process.env.WEB_PORT || 3000}`,
  apiUrl: `http://localhost:${process.env.API_PORT || 8080}`,
  username: process.env.ADMIN_USERNAME ?? '',
  password: process.env.ADMIN_PASSWORD ?? '',
  // All times are in milliseconds.
  timeouts: {
    test: 150_000,
    action: 10_000,
    scan: 30_000, // the app takes 5-10s
    remediation: 90_000, // the app takes 10-50s
  },
  pollIntervals: {
    scan: 1_000,
    remediation: 2_000,
  },
};
