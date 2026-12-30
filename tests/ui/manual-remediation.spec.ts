import { test, expect } from '../fixtures';
import { config } from '../config';
import { RESOLVED_COMMENT } from '../utils/alerts';
import { log } from '../utils/logger';

test('analyst remediates and resolves an alert manually', async ({
  api,
  loginPage,
  scansPage,
  alertsPage,
  resetDialog,
}) => {
  const { drawer } = alertsPage;
  const note = 'Encryption was enabled on the asset';

  await test.step('Log in', async () => {
    await loginPage.login();
  });

  await test.step('Start a scan', async () => {
    await scansPage.goto();
    const scanId = await scansPage.startScan();
    log('info', `UI started scan ${scanId}`);
    await api.scans.waitForCompletion(scanId);
  });

  await test.step('Open an alert with status Open and Auto Remediate OFF', async () => {
    await alertsPage.goto();
    await alertsPage.openAlert({ status: 'Open', autoRemediate: 'OFF' });
    await expect(drawer.status).toHaveText('Open');
  });

  await test.step('Set In Progress and assign to Security Analyst', async () => {
    await drawer.changeStatus('In Progress');
    await expect(drawer.status).toHaveText('In Progress');
    await drawer.assignTo('Security Analyst');
    await expect(drawer.assignee).toHaveText('Security Analyst');
  });

  await test.step('Add a note and remediate', async () => {
    await drawer.remediate(note);
    await expect(drawer.status).toHaveText('Awaiting User Verification', {
      timeout: config.timeouts.remediation,
    });
    await drawer.expandRemediation();
    await expect(drawer.text(note)).toBeVisible();
  });

  await test.step('Resolve and comment', async () => {
    await drawer.changeStatus('Resolved');
    await expect(drawer.status).toHaveText('Resolved');
    await drawer.addComment(RESOLVED_COMMENT);
    // The empty box shows that the comment was saved, so the text below is the posted comment.
    await expect(drawer.commentBox).toHaveValue('');
    await expect(drawer.text(RESOLVED_COMMENT)).toBeVisible();
  });

  await test.step('Reset Data', async () => {
    await drawer.close();
    await resetDialog.reset();
    await alertsPage.goto();
    await expect(alertsPage.emptyMessage).toBeVisible();
  });
});
