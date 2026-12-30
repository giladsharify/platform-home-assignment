import { expect, type Locator, type Page } from '@playwright/test';
import { config } from '../config';

/** Logs in through the login form. */
export class LoginPage {
  readonly error: Locator;

  constructor(private page: Page) {
    this.error = page.getByRole('alert');
  }

  async goto() {
    await this.page.goto('/login');
  }

  /** Sends the form. It does not check the result, so a test can also use it for a failed login. */
  async submit(username: string, password: string) {
    await this.page.getByLabel('Email Address').fill(username);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Sign in' }).click();
  }

  /** Opens the page, logs in with the configured user and checks that it worked. */
  async login() {
    await this.goto();
    await this.submit(config.username, config.password);
    await expect(this.page).toHaveURL(/policies/);
  }
}
