import { test, expect, log, RESOLVED_COMMENT } from '../shared';
import { config } from '../config';
import { AlertDrawer, AlertsTable, ResetDialog, login, startScan } from './components';

test('analyst remediates and resolves an alert manually', async ({ page, api }) => {
  const alertsTable = new AlertsTable(page);
  const drawer = new AlertDrawer(page);
  const note = 'Encryption was enabled on the asset';

  await test.step('Log in', async () => {
    await login(page);
  });

  await test.step('Start a scan', async () => {
    const scanId = await startScan(page);
    log('info', `UI started scan ${scanId}`);
    await api.waitForScan(scanId);
  });

  await test.step('Open an alert with status Open and Auto Remediate OFF', async () => {
    await alertsTable.goto();
    await alertsTable.openAlert({ status: 'Open', autoRemediate: 'OFF' });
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
    await new ResetDialog(page).reset();
    await alertsTable.goto();
    await expect(alertsTable.emptyMessage).toBeVisible();
  });
});
