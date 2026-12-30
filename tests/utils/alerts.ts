import type { ApiClient } from '../clients/ApiClient';
import type { Alert } from './types';

export const RESOLVED_COMMENT = 'Remediation verified successfully and issue is resolved';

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
  return findAlert(await api.scans.run(), 'an OPEN alert', (a) => a.status === 'OPEN');
}
