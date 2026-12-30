import { test, expect } from '../shared';
import { config } from '../config';
import { AlertDrawer, AlertsTable, login, loginError, submitLogin } from './components';

test('wrong password shows an error and stays on the login page', async ({ page }) => {
  await submitLogin(page, config.username, 'wrong-password');
  await expect(loginError(page)).toHaveText('Invalid username or password');
  await expect(page).toHaveURL(/login/);
});

test('Remediate button is disabled while the alert is Open', async ({ page, api }) => {
  const alertsTable = new AlertsTable(page);
  const drawer = new AlertDrawer(page);

  await test.step('Create alerts and open one with status Open', async () => {
    await api.runScan();
    await login(page);
    await alertsTable.goto();
    await alertsTable.openAlert({ status: 'Open', autoRemediate: 'OFF' });
  });

  await test.step('Verify that Remediate is disabled and the reason is shown', async () => {
    await drawer.expandRemediation();
    await expect(drawer.remediateButton).toBeDisabled();
    await expect(drawer.text('Remediation is only available when status is In Progress.')).toBeVisible();
  });
});
