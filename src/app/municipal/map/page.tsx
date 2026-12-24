import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { ComplaintMap } from "@/components/maps/complaint-map";

export default async function MunicipalMapPage() {
  await requireRole("MUNICIPAL");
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
    orderBy: { priorityScore: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Geographic Complaint Monitoring"
        description="City-wide live pin map colored by severity."
      />
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <ComplaintMap complaints={complaints} detailBasePath="/municipal/complaints" height="580px" />
      </div>
    </div>
  );
}
