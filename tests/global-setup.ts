import { config } from './config';

// Stops the run with one clear message if the login is not set or the app is not running.
export default async function globalSetup() {
  if (!config.username || !config.password) {
    throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD are not set. Copy .env.example to .env');
  }
  const url = `${config.apiUrl}/api/health`;
  const response = await fetch(url, { signal: AbortSignal.timeout(config.timeouts.action) }).catch(() => null);
  if (!response?.ok) {
    throw new Error(`The app is not ready: no healthy response from ${url}. Start it with: docker compose up -d --wait`);
  }
}
