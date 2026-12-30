import { expect, type APIRequestContext } from '@playwright/test';
import { config } from '../config';
import { log } from '../utils/logger';

/** Sends requests to the backend, writes them to the log and throws a clear error if one fails. */
export class HttpClient {
  private token = '';

  constructor(private request: APIRequestContext) {}

  setToken(token: string) {
    this.token = token;
  }

  get<T>(path: string) {
    return this.send<T>('GET', path);
  }

  post<T>(path: string, data?: object) {
    return this.send<T>('POST', path, data);
  }

  patch<T>(path: string, data: object) {
    return this.send<T>('PATCH', path, data);
  }

  /** Reads the path until its status is correct. Logs only when the status changes, to keep the report short. */
  async waitForStatus(
    name: string,
    path: string,
    expected: string,
    options: { intervals: number[]; timeout: number },
  ) {
    let lastStatus = '';
    await expect
      .poll(
        async () => {
          const { status } = await this.send<{ status: string }>('GET', path, undefined, true);
          if (status !== lastStatus) log('info', `${name} is ${status}`);
          lastStatus = status;
          return status;
        },
        { message: `${name} should become ${expected}`, ...options },
      )
      .toBe(expected);
  }

  private async send<T>(method: string, path: string, data?: object, quiet = false): Promise<T> {
    const headers = this.token ? { Authorization: `Bearer ${this.token}` } : undefined;
    // The full URL goes directly to the backend. In UI tests, baseURL is the web server.
    const response = await this.request.fetch(`${config.apiUrl}${path}`, { method, headers, data }).catch((error) => {
      const message = `${method} ${path} -> no response. Is the app running? (docker compose up -d)`;
      log('error', message);
      throw new Error(`${message}\n${error.message}`);
    });
    const summary = `${method} ${path} -> ${response.status()}`;
    if (!response.ok()) {
      const message = `${summary}: ${await response.text()}`;
      log('error', message);
      throw new Error(message);
    }
    if (!quiet) log('info', summary);
    return response.json();
  }
}
