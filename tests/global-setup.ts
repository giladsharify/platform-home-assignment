import { config } from './config';

// Stops the run with one clear message if the app is not running.
export default async function globalSetup() {
  const url = `${config.apiUrl}/api/health`;
  const response = await fetch(url, { signal: AbortSignal.timeout(config.timeouts.action) }).catch(() => null);
  if (!response?.ok) {
    throw new Error(`The app is not ready: no healthy response from ${url}. Start it with: docker compose up -d --wait`);
  }
}
