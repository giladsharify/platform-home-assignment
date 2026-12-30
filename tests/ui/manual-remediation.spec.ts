import { test, expect, log, RESOLVED_COMMENT } from '../shared';
import { config } from '../config';

test('analyst remediates and resolves an alert manually', async ({ page, api }) => {
  const drawer = page.getByRole('dialog');
  const status = drawer.getByRole('button', { name: 'Change alert status' });
  const assignee = drawer.getByRole('button', { name: 'Assign alert' });
  const note = 'Encryption was enabled on the asset';

  await test.step('Log in', async () => {
    await page.goto('/login');
    await page.getByLabel('Email Address').fill(config.username);
    await page.getByLabel('Password').fill(config.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/policies/);
  });

  await test.step('Start a scan', async () => {
    await page.goto('/scans');
    const scanResponse = page.waitForResponse(
      (r) => r.url().endsWith('/api/scans') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Start new scan' }).click();
    const scan = await (await scanResponse).json();
    log('info', `UI started scan ${scan.id}`);
    await api.waitForScan(scan.id);
  });

  await test.step('Open an alert with status Open and Auto Remediate OFF', async () => {
    await page.goto('/alerts');
    await page
      .getByRole('row')
      .filter({ has: page.getByRole('cell', { name: 'Open', exact: true }) })
      .filter({ has: page.getByRole('cell', { name: 'OFF', exact: true }) })
      .first()
      .click();
    await expect(status).toHaveText('Open');
  });

  await test.step('Set In Progress and assign to Security Analyst', async () => {
    await status.click();
    await page.getByRole('option', { name: 'In Progress', exact: true }).click();
    await expect(status).toHaveText('In Progress');
    await assignee.click();
    await page.getByRole('option', { name: 'Security Analyst' }).click();
    await expect(assignee).toHaveText('Security Analyst');
  });

  await test.step('Add a note and remediate', async () => {
    const section = drawer.getByRole('button', { name: /^Remediation/ });
    await section.click();
    await drawer.getByLabel('Remediation note').fill(note);
    await drawer.getByRole('button', { name: 'Remediate', exact: true }).click();
    await expect(status).toHaveText('Awaiting User Verification', { timeout: config.timeouts.remediation });
    // The app closes this section after Remediate. Open it again to check the saved note.
    await expect(section).toHaveAttribute('aria-expanded', 'false');
    await section.click();
    await expect(drawer.getByText(note)).toBeVisible();
  });

  await test.step('Resolve and comment', async () => {
    await status.click();
    await page.getByRole('option', { name: 'Resolved', exact: true }).click();
    await expect(status).toHaveText('Resolved');
    await drawer.getByLabel('Comment message').fill(RESOLVED_COMMENT);
    await drawer.getByRole('button', { name: 'Post comment' }).click();
    // The empty box shows that the comment was saved, so the text below is the posted comment.
    await expect(drawer.getByLabel('Comment message')).toHaveValue('');
    await expect(drawer.getByText(RESOLVED_COMMENT)).toBeVisible();
  });

  await test.step('Reset Data', async () => {
    await drawer.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: 'Reset environment' }).click();
    const modal = page.getByRole('dialog', { name: 'Reset environment to defaults' });
    await modal.getByLabel('Type RESET to confirm').fill('RESET');
    // The app reloads the page after a successful reset.
    const reloaded = page.waitForEvent('load');
    await modal.getByRole('button', { name: 'Reset environment' }).click();
    await reloaded;
    await page.goto('/alerts');
    await expect(page.getByText('No alerts found')).toBeVisible();
  });
});
