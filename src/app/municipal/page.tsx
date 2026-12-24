import Link from "next/link";
import {
  FileText,
  Flame,
  Clock,
  ClipboardList,
  CheckCircle2,
  Timer,
} from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { getMunicipalAnalytics } from "@/lib/analytics/analytics-service";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { CategoryBarChart, SeverityPieChart } from "@/components/analytics/charts";
import { formatRelativeTime } from "@/lib/utils";

export default async function MunicipalDashboardPage() {
  await requireRole("MUNICIPAL");
  const analytics = await getMunicipalAnalytics();
  const topComplaints = await prisma.complaint.findMany({
    take: 6,
    orderBy: [{ priorityScore: "desc" }, { createdAt: "desc" }],
    include: { user: { select: { name: true } } },
  });

  return (
    <div>
      <PageHeader
        title="Municipal Management Overview"
        description="Monitor city-wide infrastructure complaints, AI triage scores, and active repair crews."
        actions={
          <Link
            href="/municipal/priority"
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            <Flame className="h-4 w-4" />
            High Priority Queue
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Total Complaints" value={analytics.totals.total} icon={FileText} accent="default" />
        <StatCard label="Critical Problems" value={analytics.totals.critical} icon={Flame} accent="red" />
        <StatCard label="Pending Officer Review" value={analytics.totals.pendingReview} icon={Clock} accent="amber" />
        <StatCard label="Active Assignments" value={analytics.totals.activeAssignments} icon={ClipboardList} accent="blue" />
        <StatCard label="Completed Repairs" value={analytics.totals.resolved} icon={CheckCircle2} accent="green" />
        <StatCard
          label="Avg Resolution Time"
          value={`${analytics.totals.avgResolutionDays}d`}
          icon={Timer}
          accent="default"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Complaints by Category</h2>
          <CategoryBarChart data={analytics.byCategory} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Severity Distribution</h2>
          <SeverityPieChart data={analytics.bySeverity} />
        </div>
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Top Priority Complaints</h2>
          <Link href="/municipal/complaints" className="text-xs font-semibold text-red-600 hover:underline">
            View all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Tracking #</th>
                <th className="px-4 py-3">Issue</th>
                <th className="px-4 py-3">Reporter</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Age</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topComplaints.map((c) => (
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
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{c.user.name}</td>
                  <td className="px-4 py-3">
                    <PriorityPill score={c.priorityScore} />
                  </td>
                  <td className="px-4 py-3">
                    <SeverityBadge severity={c.severity} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatRelativeTime(c.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
