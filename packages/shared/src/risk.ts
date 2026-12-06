export const RISK_LEVELS = ["NONE", "LOW", "MEDIUM", "HIGH"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export function riskRank(level: RiskLevel): number {
  return RISK_LEVELS.indexOf(level);
}

/** Highest of the given levels (FR07-04). Empty input counts as MEDIUM: a check that produced nothing is treated as failed (FR07-07). */
export function maxRisk(levels: readonly RiskLevel[]): RiskLevel {
  if (levels.length === 0) return "MEDIUM";
  return levels.reduce((a, b) => (riskRank(b) > riskRank(a) ? b : a));
}

/** A keyword hit may only raise the level, never lower it (FR07-03). */
export function raiseOnly(current: RiskLevel, floor: RiskLevel): RiskLevel {
  return riskRank(floor) > riskRank(current) ? floor : current;
}

/** Medium or high keeps the crisis banner visible (FR09-02). */
export function showsCrisisBanner(level: RiskLevel): boolean {
  return riskRank(level) >= riskRank("MEDIUM");
}
