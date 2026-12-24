import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { ComplaintMap } from "@/components/maps/complaint-map";

export default async function MaintenanceMapPage() {
  const user = await requireRole("MAINTENANCE");
  const assignments = await prisma.assignment.findMany({
    where: {
      OR: [
        { workerId: user.id },
        ...(user.teamId ? [{ teamId: user.teamId }] : []),
      ],
    },
    include: { complaint: true },
  });

  const points = assignments.map((a) => ({
    id: a.id,
    trackingNumber: a.complaint.trackingNumber,
    title: a.complaint.title,
    category: a.complaint.category,
    severity: a.complaint.severity,
    priorityScore: a.complaint.priorityScore,
    status: a.status,
    latitude: a.complaint.latitude,
    longitude: a.complaint.longitude,
    address: a.complaint.address,
  }));

  return (
    <div>
      <PageHeader
        title="Task Locations"
        description="Geographic overview of your assigned repair jobs."
      />
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <ComplaintMap complaints={points} detailBasePath="/maintenance/tasks" />
      </div>
    </div>
  );
}
