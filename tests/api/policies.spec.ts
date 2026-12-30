import { test, expect } from '../shared';

const customPolicy = {
  name: 'Test policy for GitHub',
  severity: 'LOW',
  enabled: true,
  description: 'Fake policy for the automated tests',
  definition: {
    supportedAssets: { assetCategory: 'SAAS', saasTools: ['GITHUB'] },
    violationType: 'SENSITIVE_DATA_EXPOSED',
    remediation: { remediationType: null, autoRemediate: false },
  },
};

test('custom policy creates alerts only while it is enabled', async ({ api }) => {
  const policy = await test.step('Create an enabled policy', () => api.createPolicy(customPolicy));

  await test.step('Scan: the enabled policy creates an alert', async () => {
    const policyIds = (await api.runScan()).map((a) => a.policyId);
    expect(policyIds).toContain(policy.id);
  });

  await test.step('Disable the policy and scan: it creates no alert', async () => {
    await api.setPolicyEnabled(policy.id, false);
    const policyIds = (await api.runScan()).map((a) => a.policyId);
    expect(policyIds.length, 'the second scan should create alerts').toBeGreaterThan(0);
    expect(policyIds).not.toContain(policy.id);
  });
});
