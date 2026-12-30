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

  private async call<T>(method: string, path: string, data?: object): Promise<T> {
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
    log('info', summary);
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

  async waitForScan(id: string) {
    await expect
      .poll(async () => (await this.call<{ status: string }>('GET', `/api/scans/${id}`)).status, {
        message: `scan ${id} completes`,
        intervals: [config.pollIntervals.scan],
        timeout: config.timeouts.scan,
      })
      .toBe('COMPLETED');
  }

  async waitForAlertStatus(id: string, status: string) {
    await expect
      .poll(async () => (await this.getAlert(id)).status, {
        message: `alert ${id} becomes ${status}`,
        intervals: [config.pollIntervals.remediation],
        timeout: config.timeouts.remediation,
      })
      .toBe(status);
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
