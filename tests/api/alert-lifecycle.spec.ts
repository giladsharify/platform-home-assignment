import { test, expect } from '../fixtures';
import { createOpenAlert } from '../utils/alerts';

test('resolved alert can be reopened, and the audit records each status change', async ({ api }) => {
  const alert = await test.step('Create an OPEN alert', () => createOpenAlert(api));

  await test.step('Change the status along the reopen path', async () => {
    for (const status of ['IN_PROGRESS', 'RESOLVED', 'REOPEN', 'IN_PROGRESS'] as const) {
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
