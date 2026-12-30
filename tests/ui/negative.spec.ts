import { test, expect } from '../fixtures';
import { config } from '../config';

test('wrong password shows an error and stays on the login page', async ({ page, loginPage }) => {
  await loginPage.goto();
  await loginPage.submit(config.username, 'wrong-password');
  await expect(loginPage.error).toHaveText('Invalid username or password');
  await expect(page).toHaveURL(/login/);
});

test('Remediate button is disabled while the alert is Open', async ({ api, loginPage, alertsPage }) => {
  const { drawer } = alertsPage;

  await test.step('Create alerts and open one with status Open', async () => {
    await api.scans.run();
    await loginPage.login();
    await alertsPage.goto();
    await alertsPage.openAlert({ status: 'Open', autoRemediate: 'OFF' });
  });

  await test.step('Verify that Remediate is disabled and the reason is shown', async () => {
    await drawer.expandRemediation();
    await expect(drawer.remediateButton).toBeDisabled();
    await expect(drawer.text('Remediation is only available when status is In Progress.')).toBeVisible();
  });
});
