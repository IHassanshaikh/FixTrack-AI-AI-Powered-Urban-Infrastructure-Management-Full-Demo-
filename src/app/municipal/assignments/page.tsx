import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/badges";
import { formatDate } from "@/lib/utils";

export default async function MunicipalAssignmentsPage() {
  await requireRole("MUNICIPAL");
  const assignments = await prisma.assignment.findMany({
    include: {
      complaint: { select: { id: true, trackingNumber: true, title: true } },
      team: { select: { name: true } },
      worker: { select: { name: true } },
      _count: { select: { evidence: true } },
    },
    orderBy: { assignedAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Work Assignments"
        description="Track every dispatched maintenance task and uploaded repair evidence."
      />
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Complaint</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Evidence</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Assigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/municipal/complaints/${a.complaint.id}`}
                      className="font-mono text-xs font-semibold text-red-600 hover:underline"
                    >
                      {a.complaint.trackingNumber}
                    </Link>
                    <p className="text-xs text-slate-700">{a.complaint.title}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-800">{a.team.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{a.worker?.name ?? "Team queue"}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{a._count.evidence} photo(s)</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(a.assignedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
