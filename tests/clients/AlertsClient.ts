import { config } from '../config';
import type { Alert, AlertStatus, AuditEvent } from '../utils/types';
import type { HttpClient } from './HttpClient';

/** Reads and changes one alert. */
export class AlertsClient {
  constructor(private http: HttpClient) {}

  get(id: string) {
    return this.http.get<Alert>(`/api/alerts/${id}`);
  }

  updateStatus(id: string, status: AlertStatus) {
    return this.http.patch<Alert>(`/api/alerts/${id}`, { status });
  }

  assignTo(id: string, assignedToId: string) {
    return this.http.patch<Alert>(`/api/alerts/${id}`, { assignedToId });
  }

  addComment(id: string, message: string) {
    return this.http.post(`/api/alerts/${id}/comments`, { message });
  }

  remediate(id: string) {
    return this.http.post<Alert>(`/api/alerts/${id}/remediate`);
  }

  getAudit(id: string) {
    return this.http.get<AuditEvent[]>(`/api/alerts/${id}/audit`);
  }

  waitForStatus(id: string, status: AlertStatus) {
    return this.http.waitForStatus(`alert ${id}`, `/api/alerts/${id}`, status, {
      intervals: [config.pollIntervals.remediation],
      timeout: config.timeouts.remediation,
    });
  }
}
