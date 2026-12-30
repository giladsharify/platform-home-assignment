import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { config } from './config';

export const RESOLVED_COMMENT = 'Remediation verified successfully and issue is resolved';

export type Alert = {
  id: string;
  policyId: string;
  assetId: string;
  status: string;
  policySnapshot: { autoRemediate: boolean };
  assignedTo?: { id: string } | null;
  comments?: { message: string }[];
};

export type AuditEvent = { fromValue: string; toValue: string; actorType: 'USER' | 'SYSTEM' };

export function log(level: 'info' | 'error', message: string) {
  console[level](`${new Date().toISOString()} [${level.toUpperCase()}] ${message}`);
}

/** Returns the first alert that matches. If there is none, the error lists the alerts that exist. */
export function findAlert(alerts: Alert[], expected: string, matches: (alert: Alert) => boolean) {
  const alert = alerts.find(matches);
  if (alert) return alert;
  const actual = alerts.map(
    (a) => `  ${a.id}: ${a.status}, Auto Remediate ${a.policySnapshot.autoRemediate ? 'ON' : 'OFF'}`,
  );
  throw new Error(`Expected ${expected}, but found:\n${actual.join('\n') || '  no alerts'}`);
}

/** Two alerts are identical if they report the same policy violation on the same asset. */
export function isIdentical(a: Alert, b: Alert) {
  return a.policyId === b.policyId && a.assetId === b.assetId;
}

/** Runs a scan and returns one of its OPEN alerts. */
export async function createOpenAlert(api: ApiClient) {
  return findAlert(await api.runScan(), 'an OPEN alert', (a) => a.status === 'OPEN');
}

export class ApiClient {
  private token = '';

  constructor(private request: APIRequestContext) {}

  private async call<T>(method: string, path: string, data?: object, quiet = false): Promise<T> {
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

  async login() {
    const { username, password } = config;
    const { token } = await this.call<{ token: string }>('POST', '/api/login', { username, password });
    this.token = token;
  }

  reset() {
    return this.call('POST', '/api/admin/reset');
  }

  startScan() {
    return this.call<{ id: string }>('POST', '/api/scans');
  }

  /** Starts a scan, waits until it completes and returns its alerts. */
  async runScan() {
    const scan = await this.startScan();
    await this.waitForScan(scan.id);
    return this.getAlerts(scan.id);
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

  assignTo(id: string, assignedToId: string) {
    return this.call<Alert>('PATCH', `/api/alerts/${id}`, { assignedToId });
  }

  remediate(id: string) {
    return this.call<Alert>('POST', `/api/alerts/${id}/remediate`);
  }

  getAudit(id: string) {
    return this.call<AuditEvent[]>('GET', `/api/alerts/${id}/audit`);
  }

  createPolicy(policy: object) {
    return this.call<{ id: string }>('POST', '/api/policies', policy);
  }

  setPolicyEnabled(id: string, enabled: boolean) {
    return this.call('PATCH', `/api/policies/${id}`, { enabled });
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
        { message: `${name} should become ${expected}`, ...options },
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
