import { test, expect } from '../fixtures';
import { config } from '../config';
import { createOpenAlert } from '../utils/alerts';

test.describe('invalid requests are rejected', () => {
  test('request without a token returns 401', async ({ request }) => {
    const response = await request.get('/api/alerts');
    expect(response.status()).toBe(401);
  });

  test('status change from OPEN to RESOLVED returns 400', async ({ api }) => {
    const alert = await createOpenAlert(api);
    await expect(api.alerts.updateStatus(alert.id, 'RESOLVED')).rejects.toThrow(
      /400.*Invalid status transition from OPEN to RESOLVED/,
    );
    expect((await api.alerts.get(alert.id)).status).toBe('OPEN');
  });

  test('empty comment returns 400', async ({ api }) => {
    const alert = await createOpenAlert(api);
    await expect(api.alerts.addComment(alert.id, '   ')).rejects.toThrow(/400.*Message is required/);
    expect((await api.alerts.get(alert.id)).comments).toEqual([]);
  });

  test('wrong password returns 401 and empty login returns 400', async ({ request }) => {
    const wrong = await request.post('/api/login', {
      data: { username: config.username, password: 'wrong-password' },
    });
    expect(wrong.status()).toBe(401);
    expect(await wrong.json()).toEqual({ error: 'Invalid username or password' });

    const empty = await request.post('/api/login', { data: { username: '', password: '' } });
    expect(empty.status()).toBe(400);
  });

  test('unknown alert ID returns 404', async ({ api }) => {
    const id = 'alert_does_not_exist';
    await expect(api.alerts.get(id)).rejects.toThrow(/404.*Alert not found/);
    await expect(api.alerts.updateStatus(id, 'IN_PROGRESS')).rejects.toThrow(/404.*Alert not found/);
    await expect(api.alerts.addComment(id, 'comment')).rejects.toThrow(/404.*Alert not found/);
  });

  test('forbidden actions on an OPEN alert return 400 and do not change it', async ({ api }) => {
    const alert = await createOpenAlert(api);
    await expect(api.alerts.remediate(alert.id)).rejects.toThrow(/400.*Cannot remediate alert in status OPEN/);
    await expect(api.alerts.updateStatus(alert.id, 'REMEDIATION_IN_PROGRESS')).rejects.toThrow(
      /400.*can only be set via the remediate action/,
    );
    await expect(api.alerts.assignTo(alert.id, 'unknown_user')).rejects.toThrow(/400.*Invalid assignee ID/);

    const unchanged = await api.alerts.get(alert.id);
    expect(unchanged.status).toBe('OPEN');
    expect(unchanged.assignedTo ?? null).toBeNull();
  });
});
