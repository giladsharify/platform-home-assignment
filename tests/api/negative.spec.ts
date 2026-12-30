import { test, expect, findAlert, type ApiClient } from '../shared';

async function createOpenAlert(api: ApiClient) {
  const scan = await api.startScan();
  await api.waitForScan(scan.id);
  return findAlert(await api.getAlerts(scan.id), 'an OPEN alert', (a) => a.status === 'OPEN');
}

test.describe('invalid requests are rejected', () => {
  test('request without a token returns 401', async ({ request }) => {
    const response = await request.get('/api/alerts');
    expect(response.status()).toBe(401);
  });

  test('status change from OPEN to RESOLVED returns 400', async ({ api }) => {
    const alert = await createOpenAlert(api);
    await expect(api.updateStatus(alert.id, 'RESOLVED')).rejects.toThrow(
      /400.*Invalid status transition from OPEN to RESOLVED/,
    );
    expect((await api.getAlert(alert.id)).status).toBe('OPEN');
  });

  test('empty comment returns 400', async ({ api }) => {
    const alert = await createOpenAlert(api);
    await expect(api.addComment(alert.id, '   ')).rejects.toThrow(/400.*Message is required/);
    expect((await api.getAlert(alert.id)).comments).toEqual([]);
  });
});
