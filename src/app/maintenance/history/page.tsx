import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDate } from "@/lib/utils";

export default async function MaintenanceHistoryPage() {
  const user = await requireRole("MAINTENANCE");
  const completed = await prisma.assignment.findMany({
    where: {
      status: { in: ["REPAIR_SUBMITTED", "VERIFIED"] },
      OR: [
        { workerId: user.id },
        ...(user.teamId ? [{ teamId: user.teamId }] : []),
      ],
    },
    include: { complaint: true, _count: { select: { evidence: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Completed Work"
        description="Submitted and verified repair tasks."
      />
      {completed.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No completed repairs yet"
          description="Submitted repairs awaiting verification and verified tasks will show here."
        />
      ) : (
        <div className="space-y-3">
          {completed.map((a) => (
            <Link
              key={a.id}
              href={`/maintenance/tasks/${a.id}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-red-300"
            >
              <div>
                <p className="font-mono text-xs font-bold text-red-600">
                  {a.complaint.trackingNumber}
                </p>
                <h3 className="text-base font-bold text-slate-900">{a.complaint.title}</h3>
                <p className="text-xs text-slate-500">
                  {a._count.evidence} evidence photo(s) • Updated {formatDate(a.updatedAt)}
                </p>
              </div>
              <StatusBadge status={a.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
