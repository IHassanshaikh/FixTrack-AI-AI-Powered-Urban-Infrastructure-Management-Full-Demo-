import Link from "next/link";
import { Flame } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";

export default async function MunicipalPriorityPage() {
  await requireRole("MUNICIPAL");
  const complaints = await prisma.complaint.findMany({
    where: { priorityScore: { gte: 60 }, status: { notIn: ["RESOLVED", "REJECTED"] } },
    include: { user: { select: { name: true } } },
    orderBy: { priorityScore: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="High Priority Queue"
        description="Open complaints with priority score 60 or higher (High & Critical)."
      />
      {complaints.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No critical complaints open"
          description="All high-priority issues have been addressed or resolved."
        />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <Link
              key={c.id}
              href={`/municipal/complaints/${c.id}`}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-red-300 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-red-600">
                    {c.trackingNumber}
                  </span>
                  <PriorityPill score={c.priorityScore} />
                  <SeverityBadge severity={c.severity} />
                </div>
                <h3 className="mt-1.5 text-base font-bold text-slate-900">{c.title}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {c.address} • {c.priorityReason}
                </p>
              </div>
              <StatusBadge status={c.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
