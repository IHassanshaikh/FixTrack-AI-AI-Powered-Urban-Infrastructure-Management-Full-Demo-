import Link from "next/link";
import { Wrench } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";

export default async function MaintenanceTasksPage() {
  const user = await requireRole("MAINTENANCE");
  const assignments = await prisma.assignment.findMany({
    where: {
      status: { not: "VERIFIED" },
      OR: [
        { workerId: user.id },
        ...(user.teamId ? [{ teamId: user.teamId }] : []),
      ],
    },
    include: { complaint: true, team: true },
    orderBy: { assignedAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Assigned Repair Tasks"
        description="Active tasks assigned to you or your squad."
      />
      {assignments.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="All caught up"
          description="There are no open repair tasks in your queue right now."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map((a) => (
            <Link
              key={a.id}
              href={`/maintenance/tasks/${a.id}`}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-red-300"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs font-bold text-red-600">
                  {a.complaint.trackingNumber}
                </span>
                <StatusBadge status={a.status} />
              </div>
              <h3 className="mt-2 text-base font-bold text-slate-900">{a.complaint.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{a.complaint.address}</p>
              <div className="mt-4 flex items-center gap-2">
                <PriorityPill score={a.complaint.priorityScore} />
                <SeverityBadge severity={a.complaint.severity} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
