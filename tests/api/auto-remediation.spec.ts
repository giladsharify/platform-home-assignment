import { test, expect } from '../fixtures';
import { findAlert, isIdentical, RESOLVED_COMMENT } from '../utils/alerts';

const knownBug = {
  type: 'known bug',
  description: 'The app re-detects a resolved auto-remediated alert on purpose. The last step must fail.',
};

const details = { tag: '@known-bug', annotation: knownBug };

test('auto-remediated alert is not re-detected by the next scan', details, async ({ api }, testInfo) => {
  const alert = await test.step('Scan and find an active alert with Auto Remediate ON', async () => {
    const scan = await api.scans.start();
    await api.scans.waitForCompletion(scan.id);
    return findAlert(
      await api.scans.getAlerts(scan.id),
      'an OPEN or REMEDIATION_IN_PROGRESS alert with Auto Remediate ON',
      (a) => a.policySnapshot.autoRemediate && ['OPEN', 'REMEDIATION_IN_PROGRESS'].includes(a.status),
    );
  });

  await test.step('Wait until auto-remediation completes', async () => {
    await api.alerts.waitForStatus(alert.id, 'REMEDIATED_WAITING_FOR_CUSTOMER');
  });

  await test.step('Verify in the audit that the system did the remediation', async () => {
    const audit = await api.alerts.getAudit(alert.id); // newest first
    expect(audit.reverse().map((e) => `${e.actorType}: ${e.fromValue} -> ${e.toValue}`)).toEqual([
      'SYSTEM: OPEN -> REMEDIATION_IN_PROGRESS',
      'SYSTEM: REMEDIATION_IN_PROGRESS -> REMEDIATED_WAITING_FOR_CUSTOMER',
    ]);
  });

  await test.step('Resolve the alert and add a comment', async () => {
    await api.alerts.updateStatus(alert.id, 'RESOLVED');
    await api.alerts.addComment(alert.id, RESOLVED_COMMENT);
    const resolved = await api.alerts.get(alert.id);
    expect(resolved.status).toBe('RESOLVED');
    expect(resolved.comments?.map((c) => c.message)).toContain(RESOLVED_COMMENT);
  });

  const secondScanAlerts = await test.step('Scan again', async () => {
    const scan = await api.scans.start();
    await api.scans.waitForCompletion(scan.id);
    return api.scans.getAlerts(scan.id);
  });

  await test.step('Verify that no identical alert was created', async () => {
    const identical = secondScanAlerts.filter((a) => isIdentical(a, alert));
    await testInfo.attach('remediated alert and identical alerts', {
      body: JSON.stringify({ remediated: alert, identical }, null, 2),
      contentType: 'application/json',
    });
    expect(identical.map((a) => a.id), `alert ${alert.id} must not be re-detected`).toEqual([]);
  });
});
