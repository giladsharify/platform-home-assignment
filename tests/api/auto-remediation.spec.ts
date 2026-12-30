import { test, expect, RESOLVED_COMMENT } from '../shared';

// This test is expected to fail at the last assertion: the app re-detects the issue on purpose.
test('auto-remediated alert is not re-detected by the next scan', async ({ api }) => {
  const firstScan = await api.startScan();
  await api.waitForScan(firstScan.id);

  const alert = (await api.getAlerts(firstScan.id)).find(
    (a) => a.policySnapshot.autoRemediate && ['OPEN', 'REMEDIATION_IN_PROGRESS'].includes(a.status),
  );
  if (!alert) throw new Error('No active alert with Auto Remediate ON was found');

  await api.waitForAlertStatus(alert.id, 'REMEDIATED_WAITING_FOR_CUSTOMER');
  await api.updateStatus(alert.id, 'RESOLVED');
  await api.addComment(alert.id, RESOLVED_COMMENT);

  const resolved = await api.getAlert(alert.id);
  expect(resolved.status).toBe('RESOLVED');
  expect(resolved.comments?.map((c) => c.message)).toContain(RESOLVED_COMMENT);

  const secondScan = await api.startScan();
  await api.waitForScan(secondScan.id);

  const identicalAlertIds = (await api.getAlerts(secondScan.id))
    .filter((a) => a.policyId === alert.policyId && a.assetId === alert.assetId)
    .map((a) => a.id);
  expect(identicalAlertIds, `alert ${alert.id} must not be re-detected`).toEqual([]);
});
