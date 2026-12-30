import { expect, type Locator, type Page } from '@playwright/test';
import { config } from '../config';

export async function submitLogin(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

export async function login(page: Page) {
  await submitLogin(page, config.username, config.password);
  await expect(page).toHaveURL(/policies/);
}

export function loginError(page: Page) {
  return page.getByRole('alert');
}

/** Starts a scan from the Scans page and returns its ID. */
export async function startScan(page: Page): Promise<string> {
  await page.goto('/scans');
  const scanResponse = page.waitForResponse(
    (r) => r.url().endsWith('/api/scans') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Start new scan' }).click();
  return (await (await scanResponse).json()).id;
}

export class AlertsTable {
  readonly emptyMessage: Locator;

  constructor(private page: Page) {
    this.emptyMessage = page.getByText('No alerts found');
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

export class AlertDrawer {
  readonly status: Locator;
  readonly assignee: Locator;
  readonly commentBox: Locator;
  readonly remediateButton: Locator;
  private root: Locator;

  constructor(private page: Page) {
    this.root = page.getByRole('dialog');
    this.status = this.root.getByRole('button', { name: 'Change alert status' });
    this.assignee = this.root.getByRole('button', { name: 'Assign alert' });
    this.commentBox = this.root.getByLabel('Comment message');
    this.remediateButton = this.root.getByRole('button', { name: 'Remediate', exact: true });
  }

  text(text: string) {
    return this.root.getByText(text);
  }

  async changeStatus(status: string) {
    await this.choose(this.status, status);
  }

  async assignTo(name: string) {
    await this.choose(this.assignee, name);
  }

  async remediate(note: string) {
    await this.expandRemediation();
    await this.root.getByLabel('Remediation note').fill(note);
    await this.remediateButton.click();
  }

  /** The app closes this section after Remediate, so wait until it is closed before the click. */
  async expandRemediation() {
    const section = this.root.getByRole('button', { name: /^Remediation/ });
    await expect(section).toHaveAttribute('aria-expanded', 'false');
    await section.click();
  }

  async addComment(comment: string) {
    await this.commentBox.fill(comment);
    await this.root.getByRole('button', { name: 'Post comment' }).click();
  }

  async close() {
    await this.root.getByRole('button', { name: 'Close', exact: true }).click();
  }

  private async choose(dropdown: Locator, option: string) {
    await dropdown.click();
    await this.page.getByRole('option', { name: option, exact: true }).click();
  }
}

export class ResetDialog {
  constructor(private page: Page) {}

  async reset() {
    await this.page.getByRole('button', { name: 'Reset environment' }).click();
    const dialog = this.page.getByRole('dialog', { name: 'Reset environment to defaults' });
    await dialog.getByLabel('Type RESET to confirm').fill('RESET');
    // The app reloads the page after a successful reset.
    const reloaded = this.page.waitForEvent('load');
    await dialog.getByRole('button', { name: 'Reset environment' }).click();
    await reloaded;
  }
}
