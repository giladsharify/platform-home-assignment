import { test, expect } from '../fixtures';
import { createOpenAlert, isIdentical } from '../utils/alerts';

test('manually remediated alert is not re-detected by the next scan', async ({ api }) => {
  const alert = await test.step('Create an OPEN alert', () => createOpenAlert(api));

  await test.step('Remediate and resolve the alert', async () => {
    await api.alerts.updateStatus(alert.id, 'IN_PROGRESS');
    await api.alerts.remediate(alert.id);
    await api.alerts.waitForStatus(alert.id, 'REMEDIATED_WAITING_FOR_CUSTOMER');
    await api.alerts.updateStatus(alert.id, 'RESOLVED');
  });

  const secondScanAlerts = await test.step('Scan again', () => api.scans.run());

  await test.step('Verify that no identical alert was created', async () => {
    expect(secondScanAlerts.length, 'the second scan should create alerts').toBeGreaterThan(0);
    const identical = secondScanAlerts.filter((a) => isIdentical(a, alert));
    expect(identical.map((a) => a.id), `alert ${alert.id} must not be re-detected`).toEqual([]);
  });
});
