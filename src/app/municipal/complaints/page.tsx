import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export default async function MunicipalComplaintsPage() {
  await requireRole("MUNICIPAL");
  const complaints = await prisma.complaint.findMany({
    include: {
      user: { select: { name: true } },
      assignments: {
        take: 1,
        orderBy: { assignedAt: "desc" },
        include: { team: { select: { name: true } } },
      },
      _count: { select: { duplicateOf: true, duplicates: true } },
    },
    orderBy: [{ priorityScore: "desc" }, { createdAt: "desc" }],
  });

  return (
    <div>
      <PageHeader
        title="All Complaints"
        description={`${complaints.length} registered infrastructure reports sorted by priority score.`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Tracking #</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {complaints.map((c) => {
                const dupCount = c._count.duplicates + c._count.duplicateOf;
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-red-600">
                      <Link href={`/municipal/complaints/${c.id}`} className="hover:underline">
                        {c.trackingNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <Link href={`/municipal/complaints/${c.id}`} className="hover:text-red-600">
                        {c.title}
                      </Link>
                      {dupCount > 0 && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          {dupCount} dup
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}
                    </td>
                    <td className="px-4 py-3">
                      <PriorityPill score={c.priorityScore} />
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity={c.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.assignments[0]?.team.name ?? "Unassigned"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDate(c.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
