import { test, expect, createOpenAlert, isIdentical } from '../shared';

test('manually remediated alert is not re-detected by the next scan', async ({ api }) => {
  const alert = await test.step('Create an OPEN alert', () => createOpenAlert(api));

  await test.step('Remediate and resolve the alert', async () => {
    await api.updateStatus(alert.id, 'IN_PROGRESS');
    await api.remediate(alert.id);
    await api.waitForAlertStatus(alert.id, 'REMEDIATED_WAITING_FOR_CUSTOMER');
    await api.updateStatus(alert.id, 'RESOLVED');
  });

  const secondScanAlerts = await test.step('Scan again', () => api.runScan());

  await test.step('Verify that no identical alert was created', async () => {
    expect(secondScanAlerts.length, 'the second scan should create alerts').toBeGreaterThan(0);
    const identical = secondScanAlerts.filter((a) => isIdentical(a, alert));
    expect(identical.map((a) => a.id), `alert ${alert.id} must not be re-detected`).toEqual([]);
  });
});
