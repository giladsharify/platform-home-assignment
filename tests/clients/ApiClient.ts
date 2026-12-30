import type { APIRequestContext } from '@playwright/test';
import { config } from '../config';
import { AlertsClient } from './AlertsClient';
import { HttpClient } from './HttpClient';
import { PoliciesClient } from './PoliciesClient';
import { ScansClient } from './ScansClient';

/** The entry point to the API: logs in, resets the data and gives one client for each area. */
export class ApiClient {
  readonly scans: ScansClient;
  readonly alerts: AlertsClient;
  readonly policies: PoliciesClient;
  private http: HttpClient;

  constructor(request: APIRequestContext) {
    this.http = new HttpClient(request);
    this.scans = new ScansClient(this.http);
    this.alerts = new AlertsClient(this.http);
    this.policies = new PoliciesClient(this.http);
  }

  async login() {
    const { username, password } = config;
    const { token } = await this.http.post<{ token: string }>('/api/login', { username, password });
    this.http.setToken(token);
  }

  reset() {
    return this.http.post('/api/admin/reset');
  }
}
