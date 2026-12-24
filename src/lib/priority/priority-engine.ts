import type { LocationImpact, SeverityLevel } from "../constants";

export interface PriorityInput {
  severity: SeverityLevel | string;
  publicSafetyRisk: boolean;
  locationImpact?: LocationImpact | string;
  duplicateCount?: number;
  daysPending?: number;
}

export interface PriorityResult {
  score: number;
  level: SeverityLevel;
  breakdown: {
    severityPoints: number;
    safetyPoints: number;
    locationPoints: number;
    frequencyPoints: number;
    agingPoints: number;
  };
  reason: string;
}

const SEVERITY_POINTS: Record<string, number> = {
  CRITICAL: 40,
  HIGH: 30,
  MEDIUM: 20,
  LOW: 10,
};

const LOCATION_POINTS: Record<string, number> = {
  CRITICAL: 15,
  HIGH: 12,
  MODERATE: 8,
  LOW: 4,
};

/**
 * Deterministic complaint priority engine (0-100 points).
 * Triage aid only — municipal officers may override with a recorded reason.
 */
export function calculatePriority(input: PriorityInput): PriorityResult {
  const severityPoints = SEVERITY_POINTS[input.severity] ?? 20;
  const safetyPoints = input.publicSafetyRisk ? 25 : 0;
  const locationPoints = LOCATION_POINTS[input.locationImpact ?? "MODERATE"] ?? 8;
  const frequencyPoints = Math.min(10, Math.max(0, (input.duplicateCount ?? 0) * 3));
  const agingPoints = Math.min(10, Math.max(0, Math.floor(input.daysPending ?? 0)));

  const score = Math.min(
    100,
    severityPoints + safetyPoints + locationPoints + frequencyPoints + agingPoints
  );

  let level: SeverityLevel = "LOW";
  if (score >= 80) level = "CRITICAL";
  else if (score >= 60) level = "HIGH";
  else if (score >= 35) level = "MEDIUM";

  const parts = [
    `Severity ${input.severity} (${severityPoints})`,
    input.publicSafetyRisk ? `Safety risk (${safetyPoints})` : null,
    `Location ${input.locationImpact ?? "MODERATE"} (${locationPoints})`,
    frequencyPoints > 0 ? `Frequency (${frequencyPoints})` : null,
    agingPoints > 0 ? `Pending ${Math.floor(input.daysPending ?? 0)}d (${agingPoints})` : null,
  ].filter(Boolean);

  return {
    score,
    level,
    breakdown: {
      severityPoints,
      safetyPoints,
      locationPoints,
      frequencyPoints,
      agingPoints,
    },
    reason: parts.join(" + "),
  };
}
