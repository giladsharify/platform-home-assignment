import { test as base, expect } from '@playwright/test';
import { ApiClient } from './clients/ApiClient';
import { AlertsPage } from './pages/AlertsPage';
import { LoginPage } from './pages/LoginPage';
import { ResetDialog } from './pages/ResetDialog';
import { ScansPage } from './pages/ScansPage';
import { log } from './utils/logger';

type Fixtures = {
  api: ApiClient;
  loginPage: LoginPage;
  scansPage: ScansPage;
  alertsPage: AlertsPage;
  resetDialog: ResetDialog;
};

/** Playwright creates a fixture only for a test that asks for it, so API tests do not open a browser. */
export const test = base.extend<Fixtures>({
  // Logs in and gives each test clean data. The last reset also runs if the test fails.
  api: async ({ request }, use, testInfo) => {
    const api = new ApiClient(request);
    await api.login();
    await api.reset();
    await use(api);
    if (testInfo.status !== testInfo.expectedStatus) log('error', `Test failed: ${testInfo.title}`);
    await api.reset();
  },
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  scansPage: async ({ page }, use) => use(new ScansPage(page)),
  alertsPage: async ({ page }, use) => use(new AlertsPage(page)),
  resetDialog: async ({ page }, use) => use(new ResetDialog(page)),
});

export { expect };
