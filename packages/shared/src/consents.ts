export const CONSENT_TYPES = ["TERMS", "DATA_PROCESSING", "CRISIS_ESCALATION", "RESEARCH"] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

/** FR05-01: three required consents, one optional. */
export const CONSENTS: Record<ConsentType, { required: boolean }> = {
  TERMS: { required: true },
  DATA_PROCESSING: { required: true },
  CRISIS_ESCALATION: { required: true },
  RESEARCH: { required: false },
};

export const REQUIRED_CONSENTS = CONSENT_TYPES.filter((c) => CONSENTS[c].required);

/** True when every required consent is granted. */
export function hasRequiredConsents(current: Partial<Record<ConsentType, boolean>>): boolean {
  return REQUIRED_CONSENTS.every((c) => current[c] === true);
}
