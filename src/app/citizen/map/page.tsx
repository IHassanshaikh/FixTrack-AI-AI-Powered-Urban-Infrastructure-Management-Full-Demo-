import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { ComplaintMap } from "@/components/maps/complaint-map";

export default async function CitizenMapPage() {
  await requireRole("CITIZEN");
  const complaints = await prisma.complaint.findMany({
    select: {
      id: true,
      trackingNumber: true,
      title: true,
      category: true,
      severity: true,
      priorityScore: true,
      status: true,
      latitude: true,
      longitude: true,
      address: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Infrastructure Issue Map"
        description="Explore reported infrastructure issues across the community."
      />
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <ComplaintMap complaints={complaints} detailBasePath="/citizen/complaints" />
      </div>
    </div>
  );
}
