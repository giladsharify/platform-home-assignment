import type { Page } from '@playwright/test';

/** Starts scans from the Scans page. */
export class ScansPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/scans');
  }

  /** Starts a scan and returns its ID. */
  async startScan(): Promise<string> {
    const scanResponse = this.page.waitForResponse(
      (r) => r.url().endsWith('/api/scans') && r.request().method() === 'POST',
    );
    await this.page.getByRole('button', { name: 'Start new scan' }).click();
    return (await (await scanResponse).json()).id;
  }
}
