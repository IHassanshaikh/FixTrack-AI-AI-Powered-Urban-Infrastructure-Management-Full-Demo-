import { prisma } from "../prisma";
import { CATEGORY_LABELS, STATUS_LABELS } from "../constants";

export async function getMunicipalAnalytics() {
  const complaints = await prisma.complaint.findMany({
    select: {
      id: true,
      category: true,
      severity: true,
      status: true,
      priorityScore: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const byCategoryMap: Record<string, number> = {};
  const bySeverityMap: Record<string, number> = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    CRITICAL: 0,
  };
  const byStatusMap: Record<string, number> = {};

  let resolvedCount = 0;
  let totalResolutionDays = 0;

  for (const c of complaints) {
    byCategoryMap[c.category] = (byCategoryMap[c.category] ?? 0) + 1;
    bySeverityMap[c.severity] = (bySeverityMap[c.severity] ?? 0) + 1;
    byStatusMap[c.status] = (byStatusMap[c.status] ?? 0) + 1;

    if (c.status === "RESOLVED") {
      resolvedCount++;
      const diffMs = Math.max(0, c.updatedAt.getTime() - c.createdAt.getTime());
      totalResolutionDays += diffMs / (1000 * 60 * 60 * 24);
    }
  }

  const byCategory = Object.entries(byCategoryMap).map(([key, value]) => ({
    name: CATEGORY_LABELS[key as keyof typeof CATEGORY_LABELS] ?? key,
    key,
    count: value,
  }));

  const bySeverity = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((key) => ({
    name: key.charAt(0) + key.slice(1).toLowerCase(),
    key,
    count: bySeverityMap[key] ?? 0,
  }));

  const byStatus = Object.entries(byStatusMap).map(([key, value]) => ({
    name: STATUS_LABELS[key] ?? key,
    key,
    count: value,
  }));

  const activeAssignments = await prisma.assignment.count({
    where: { status: { in: ["ASSIGNED", "IN_PROGRESS", "REPAIR_SUBMITTED"] } },
  });

  const totalTeams = await prisma.team.count();
  const totalUsers = await prisma.user.count();

  return {
    totals: {
      total: complaints.length,
      critical: bySeverityMap.CRITICAL ?? 0,
      pendingReview: byStatusMap.PENDING_REVIEW ?? 0,
      activeAssignments,
      resolved: resolvedCount,
      avgResolutionDays:
        resolvedCount > 0 ? Number((totalResolutionDays / resolvedCount).toFixed(1)) : 0,
      totalTeams,
      totalUsers,
    },
    byCategory,
    bySeverity,
    byStatus,
  };
}
