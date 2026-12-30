import { expect, type Locator, type Page } from '@playwright/test';
import { config } from '../config';
import { AlertDrawer } from './AlertDrawer';

/** Shows the alerts table and opens an alert in the drawer. */
export class AlertsPage {
  readonly emptyMessage: Locator;
  readonly drawer: AlertDrawer;

  constructor(private page: Page) {
    this.emptyMessage = page.getByText('No alerts found');
    this.drawer = new AlertDrawer(page);
  }

  async goto() {
    await this.page.goto('/alerts');
  }

  /** Opens the first alert that matches both column values. */
  async openAlert({ status, autoRemediate }: { status: string; autoRemediate: 'ON' | 'OFF' }) {
    const row = this.page
      .getByRole('row')
      .filter({ has: this.page.getByRole('cell', { name: status, exact: true }) })
      .filter({ has: this.page.getByRole('cell', { name: autoRemediate, exact: true }) })
      .first();
    await expect(row, `table should have an alert: ${status}, Auto Remediate ${autoRemediate}`).toBeVisible({
      timeout: config.timeouts.action,
    });
    await row.click();
  }
}
