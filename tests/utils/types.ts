export type AlertStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'REMEDIATION_IN_PROGRESS'
  | 'REMEDIATED_WAITING_FOR_CUSTOMER'
  | 'RESOLVED'
  | 'REOPEN';

export type Alert = {
  id: string;
  policyId: string;
  assetId: string;
  status: AlertStatus;
  policySnapshot: { autoRemediate: boolean };
  assignedTo?: { id: string } | null;
  comments?: { message: string }[];
};

/** The data that the API needs to create a policy. */
export type Policy = {
  name: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  enabled: boolean;
  description: string;
  definition: {
    supportedAssets: { assetCategory: string; saasTools: string[] };
    violationType: string;
    remediation: { remediationType: string | null; autoRemediate: boolean };
  };
};

export type AuditEvent = { fromValue: string; toValue: string; actorType: 'USER' | 'SYSTEM' };
