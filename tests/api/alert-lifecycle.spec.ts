import { test, expect } from '../fixtures';

test('resolved alert can be reopened, and the audit records each status change', async ({ api }) => {
  const alert = await test.step('Create an OPEN alert', () => api.scans.createOpenAlert());

  await test.step('Change the status along the reopen path', async () => {
    for (const status of ['IN_PROGRESS', 'RESOLVED', 'REOPEN', 'IN_PROGRESS']) {
      expect((await api.alerts.updateStatus(alert.id, status)).status).toBe(status);
    }
  });

  await test.step('Verify the audit', async () => {
    const changes = (await api.alerts.getAudit(alert.id)).map((e) => `${e.fromValue} -> ${e.toValue}`);
    expect(changes).toEqual(
      expect.arrayContaining([
        'OPEN -> IN_PROGRESS',
        'IN_PROGRESS -> RESOLVED',
        'RESOLVED -> REOPEN',
        'REOPEN -> IN_PROGRESS',
      ]),
    );
  });
});
