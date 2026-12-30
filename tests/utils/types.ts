export type Alert = {
  id: string;
  policyId: string;
  assetId: string;
  status: string;
  policySnapshot: { autoRemediate: boolean };
  assignedTo?: { id: string } | null;
  comments?: { message: string }[];
};

export type AuditEvent = { fromValue: string; toValue: string; actorType: 'USER' | 'SYSTEM' };
