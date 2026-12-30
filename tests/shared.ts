import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { config } from './config';

export const RESOLVED_COMMENT = 'Remediation verified successfully and issue is resolved';

export type Alert = {
  id: string;
  policyId: string;
  assetId: string;
  status: string;
  policySnapshot: { autoRemediate: boolean };
  comments?: { message: string }[];
};

export function log(level: 'info' | 'error', message: string) {
  console[level](`${new Date().toISOString()} [${level.toUpperCase()}] ${message}`);
}

export class ApiClient {
  private token = '';

  constructor(private request: APIRequestContext) {}

  private async call<T>(method: string, path: string, data?: object, quiet = false): Promise<T> {
    const headers = this.token ? { Authorization: `Bearer ${this.token}` } : undefined;
    const response = await this.request.fetch(path, { method, headers, data }).catch((error) => {
      log('error', `${method} ${path} -> no response`);
      throw error;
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

  async login() {
    const { username, password } = config;
    if (!username || !password) {
      throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD (see .env.example)');
    }
    const { token } = await this.call<{ token: string }>('POST', '/api/login', { username, password });
    this.token = token;
  }

  reset() {
    return this.call('POST', '/api/admin/reset');
  }

  startScan() {
    return this.call<{ id: string }>('POST', '/api/scans');
  }

  getAlerts(runId: string) {
    return this.call<Alert[]>('GET', `/api/alerts?runId=${runId}`);
  }

  getAlert(id: string) {
    return this.call<Alert>('GET', `/api/alerts/${id}`);
  }

  updateStatus(id: string, status: string) {
    return this.call<Alert>('PATCH', `/api/alerts/${id}`, { status });
  }

  addComment(id: string, message: string) {
    return this.call('POST', `/api/alerts/${id}/comments`, { message });
  }

  waitForScan(id: string) {
    return this.waitForStatus(`scan ${id}`, `/api/scans/${id}`, 'COMPLETED', {
      intervals: [config.pollIntervals.scan],
      timeout: config.timeouts.scan,
    });
  }

  waitForAlertStatus(id: string, status: string) {
    return this.waitForStatus(`alert ${id}`, `/api/alerts/${id}`, status, {
      intervals: [config.pollIntervals.remediation],
      timeout: config.timeouts.remediation,
    });
  }

  // Logs only when the status changes, to keep the report short.
  private async waitForStatus(
    name: string,
    path: string,
    expected: string,
    options: { intervals: number[]; timeout: number },
  ) {
    let lastStatus = '';
    await expect
      .poll(
        async () => {
          const { status } = await this.call<{ status: string }>('GET', path, undefined, true);
          if (status !== lastStatus) log('info', `${name} is ${status}`);
          lastStatus = status;
          return status;
        },
        { message: `${name} becomes ${expected}`, ...options },
      )
      .toBe(expected);
  }
}

// Logs in and gives each test clean data. The last reset also runs if the test fails.
export const test = base.extend<{ api: ApiClient }>({
  api: async ({ request }, use, testInfo) => {
    const api = new ApiClient(request);
    await api.login();
    await api.reset();
    await use(api);
    if (testInfo.status !== testInfo.expectedStatus) log('error', `Test failed: ${testInfo.title}`);
    await api.reset();
  },
});

export { expect };
