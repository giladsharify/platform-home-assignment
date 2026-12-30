import type { Policy } from '../utils/types';
import type { HttpClient } from './HttpClient';

/** Creates policies and turns them on and off. */
export class PoliciesClient {
  constructor(private http: HttpClient) {}

  create(policy: Policy) {
    return this.http.post<{ id: string }>('/api/policies', policy);
  }

  setEnabled(id: string, enabled: boolean) {
    return this.http.patch(`/api/policies/${id}`, { enabled });
  }
}
