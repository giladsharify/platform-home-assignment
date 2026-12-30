import { expect, type Locator, type Page } from '@playwright/test';

/** Reads and changes the alert that is open in the side drawer. */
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
