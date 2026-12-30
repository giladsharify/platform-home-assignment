import { test, expect, RESOLVED_COMMENT } from '../shared';

const knownDefect = {
  type: 'expected failure',
  description: 'The app re-detects a resolved auto-remediated alert on purpose. The last step must fail.',
};

test('auto-remediated alert is not re-detected by the next scan', { annotation: knownDefect }, async ({ api }, testInfo) => {
  const alert = await test.step('Scan and find an active alert with Auto Remediate ON', async () => {
    const scan = await api.startScan();
    await api.waitForScan(scan.id);
    const found = (await api.getAlerts(scan.id)).find(
      (a) => a.policySnapshot.autoRemediate && ['OPEN', 'REMEDIATION_IN_PROGRESS'].includes(a.status),
    );
    if (!found) throw new Error('No active alert with Auto Remediate ON was found');
    return found;
  });

  await test.step('Wait until auto-remediation completes', async () => {
    await api.waitForAlertStatus(alert.id, 'REMEDIATED_WAITING_FOR_CUSTOMER');
  });

  await test.step('Resolve the alert and add a comment', async () => {
    await api.updateStatus(alert.id, 'RESOLVED');
    await api.addComment(alert.id, RESOLVED_COMMENT);
    const resolved = await api.getAlert(alert.id);
    expect(resolved.status).toBe('RESOLVED');
    expect(resolved.comments?.map((c) => c.message)).toContain(RESOLVED_COMMENT);
  });

  const secondScanAlerts = await test.step('Scan again', async () => {
    const scan = await api.startScan();
    await api.waitForScan(scan.id);
    return api.getAlerts(scan.id);
  });

  await test.step('Verify that no identical alert was created', async () => {
    const identical = secondScanAlerts.filter(
      (a) => a.policyId === alert.policyId && a.assetId === alert.assetId,
    );
    await testInfo.attach('remediated alert and identical alerts', {
      body: JSON.stringify({ remediated: alert, identical }, null, 2),
      contentType: 'application/json',
    });
    expect(identical.map((a) => a.id), `alert ${alert.id} must not be re-detected`).toEqual([]);
  });
});
