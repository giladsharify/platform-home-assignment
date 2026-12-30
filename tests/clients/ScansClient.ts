import { config } from '../config';
import { findAlert } from '../utils/alerts';
import type { Alert } from '../utils/types';
import type { HttpClient } from './HttpClient';

/** Starts scans, waits for them and reads their alerts. */
export class ScansClient {
  constructor(private http: HttpClient) {}

  start() {
    return this.http.post<{ id: string }>('/api/scans');
  }

  waitForCompletion(id: string) {
    return this.http.waitForStatus(`scan ${id}`, `/api/scans/${id}`, 'COMPLETED', {
      intervals: [config.pollIntervals.scan],
      timeout: config.timeouts.scan,
    });
  }

  getAlerts(id: string) {
    return this.http.get<Alert[]>(`/api/alerts?runId=${id}`);
  }

  /** Starts a scan, waits until it completes and returns its alerts. */
  async run() {
    const scan = await this.start();
    await this.waitForCompletion(scan.id);
    return this.getAlerts(scan.id);
  }

  /** Runs a scan and returns one of its OPEN alerts. */
  async createOpenAlert() {
    return findAlert(await this.run(), 'an OPEN alert', (a) => a.status === 'OPEN');
  }
}
