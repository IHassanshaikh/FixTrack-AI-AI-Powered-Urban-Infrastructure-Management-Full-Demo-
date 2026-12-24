import Link from "next/link";
import { FileText, Clock, Wrench, CheckCircle2, PlusCircle } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge, SeverityBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/utils";

export default async function CitizenDashboardPage() {
  const user = await requireRole("CITIZEN");

  const complaints = await prisma.complaint.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const total = complaints.length;
  const pending = complaints.filter((c) =>
    ["SUBMITTED", "AI_PROCESSING", "PENDING_REVIEW", "APPROVED"].includes(c.status)
  ).length;
  const underRepair = complaints.filter((c) =>
    ["ASSIGNED", "IN_PROGRESS", "REPAIR_SUBMITTED", "VERIFICATION"].includes(c.status)
  ).length;
  const resolved = complaints.filter((c) => c.status === "RESOLVED").length;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user.name?.split(" ")[0] ?? "Citizen"}`}
        description="Track your reported infrastructure issues and submit new complaints."
        actions={
          <Link
            href="/citizen/report"
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            <PlusCircle className="h-4 w-4" />
            Report Problem
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Submitted" value={total} icon={FileText} accent="red" />
        <StatCard label="Pending Review" value={pending} icon={Clock} accent="amber" />
        <StatCard label="Under Repair" value={underRepair} icon={Wrench} accent="blue" />
        <StatCard label="Resolved" value={resolved} icon={CheckCircle2} accent="green" />
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Complaint Activity</h2>
          <Link href="/citizen/complaints" className="text-xs font-semibold text-red-600 hover:underline">
            View all →
          </Link>
        </div>

        {complaints.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No complaints yet"
            description="Report a pothole, broken streetlight, leak, or safety hazard to get started."
            action={
              <Link
                href="/citizen/report"
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Submit your first report
              </Link>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Tracking #</th>
                    <th className="px-4 py-3">Issue</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {complaints.slice(0, 6).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-red-600">
                        <Link href={`/citizen/complaints/${c.id}`} className="hover:underline">
                          {c.trackingNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <Link href={`/citizen/complaints/${c.id}`} className="hover:text-red-600">
                          {c.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}
                      </td>
                      <td className="px-4 py-3">
                        <SeverityBadge severity={c.severity} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatRelativeTime(c.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
