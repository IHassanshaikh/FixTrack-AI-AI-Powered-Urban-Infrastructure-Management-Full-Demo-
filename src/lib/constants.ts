export const ROLES = ["CITIZEN", "MUNICIPAL", "MAINTENANCE"] as const;
export type UserRole = (typeof ROLES)[number];

export const CATEGORIES = [
  "ROAD_DAMAGE",
  "WATER_INFRASTRUCTURE",
  "DRAINAGE",
  "PUBLIC_SAFETY",
  "WASTE_MANAGEMENT",
  "ELECTRICITY",
] as const;
export type ComplaintCategory = (typeof CATEGORIES)[number];

export const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type SeverityLevel = (typeof SEVERITIES)[number];

export const LOCATION_IMPACTS = ["LOW", "MODERATE", "HIGH", "CRITICAL"] as const;
export type LocationImpact = (typeof LOCATION_IMPACTS)[number];

export const COMPLAINT_STATUSES = [
  "SUBMITTED",
  "AI_PROCESSING",
  "PENDING_REVIEW",
  "APPROVED",
  "REJECTED",
  "ASSIGNED",
  "IN_PROGRESS",
  "REPAIR_SUBMITTED",
  "VERIFICATION",
  "RESOLVED",
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const CATEGORY_LABELS: Record<ComplaintCategory, string> = {
  ROAD_DAMAGE: "Road Damage",
  WATER_INFRASTRUCTURE: "Water Infrastructure",
  DRAINAGE: "Drainage",
  PUBLIC_SAFETY: "Public Safety",
  WASTE_MANAGEMENT: "Waste Management",
  ELECTRICITY: "Electricity",
};

export const CATEGORY_TARGETS: Record<ComplaintCategory, string> = {
  ROAD_DAMAGE: "Potholes, cracks, broken surfaces",
  WATER_INFRASTRUCTURE: "Pipe leaks, water leakage",
  DRAINAGE: "Blocked drains, overflowing sewage",
  PUBLIC_SAFETY: "Open manholes, damaged sidewalks",
  WASTE_MANAGEMENT: "Garbage accumulation, illegal dumping",
  ELECTRICITY: "Damaged streetlights, exposed wiring",
};

export const STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "Submitted",
  AI_PROCESSING: "AI Processing",
  PENDING_REVIEW: "Pending Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  REPAIR_SUBMITTED: "Repair Submitted",
  VERIFICATION: "Verification",
  RESOLVED: "Resolved",
};

export const STATUS_COLORS: Record<string, string> = {
  SUBMITTED: "bg-slate-100 text-slate-700 border-slate-200",
  AI_PROCESSING: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PENDING_REVIEW: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-blue-50 text-blue-700 border-blue-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
  ASSIGNED: "bg-sky-50 text-sky-700 border-sky-200",
  IN_PROGRESS: "bg-orange-50 text-orange-700 border-orange-200",
  REPAIR_SUBMITTED: "bg-purple-50 text-purple-700 border-purple-200",
  VERIFICATION: "bg-violet-50 text-violet-700 border-violet-200",
  RESOLVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export const SEVERITY_COLORS: Record<string, string> = {
  LOW: "bg-slate-100 text-slate-700 border-slate-200",
  MEDIUM: "bg-amber-50 text-amber-700 border-amber-200",
  HIGH: "bg-orange-50 text-orange-700 border-orange-200",
  CRITICAL: "bg-red-100 text-red-700 border-red-200",
};

export const ROLE_LABELS: Record<string, string> = {
  CITIZEN: "Citizen",
  MUNICIPAL: "Municipal Officer",
  MAINTENANCE: "Maintenance Worker",
};

export const ROLE_HOME: Record<string, string> = {
  CITIZEN: "/citizen",
  MUNICIPAL: "/municipal",
  MAINTENANCE: "/maintenance",
};

export const DEFAULT_MAP_CENTER: [number, number] = [31.5204, 74.3587];
