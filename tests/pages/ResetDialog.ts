import type { Page } from '@playwright/test';

/** Resets all data through the Reset environment dialog. */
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
