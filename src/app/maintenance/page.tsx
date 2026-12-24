import Link from "next/link";
import { Wrench, Play, Send, CheckCircle2 } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";

export default async function MaintenanceDashboardPage() {
  const user = await requireRole("MAINTENANCE");
  const assignments = await prisma.assignment.findMany({
    where: {
      OR: [
        { workerId: user.id },
        ...(user.teamId ? [{ teamId: user.teamId }] : []),
      ],
    },
    include: {
      complaint: true,
      team: true,
    },
    orderBy: { assignedAt: "desc" },
  });

  const assigned = assignments.filter((a) => a.status === "ASSIGNED").length;
  const inProgress = assignments.filter((a) => a.status === "IN_PROGRESS").length;
  const submitted = assignments.filter((a) => a.status === "REPAIR_SUBMITTED").length;
  const verified = assignments.filter((a) => a.status === "VERIFIED").length;

  return (
    <div>
      <PageHeader
        title={`Field Operations — ${user.name?.split(" ")[0] ?? "Crew"}`}
        description="View your assigned repair tasks, upload completion evidence, and submit for officer verification."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Assigned" value={assigned} icon={Wrench} accent="red" />
        <StatCard label="In Progress" value={inProgress} icon={Play} accent="amber" />
        <StatCard label="Awaiting Verification" value={submitted} icon={Send} accent="blue" />
        <StatCard label="Verified Complete" value={verified} icon={CheckCircle2} accent="green" />
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Active Repair Queue</h2>
          <Link href="/maintenance/tasks" className="text-xs font-semibold text-red-600 hover:underline">
            View all →
          </Link>
        </div>

        {assignments.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No tasks assigned"
            description="When a municipal officer dispatches work to you or your team, it will appear here."
          />
        ) : (
          <div className="space-y-3">
            {assignments.slice(0, 6).map((a) => (
              <Link
                key={a.id}
                href={`/maintenance/tasks/${a.id}`}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-red-300 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-red-600">
                      {a.complaint.trackingNumber}
                    </span>
                    <PriorityPill score={a.complaint.priorityScore} />
                    <SeverityBadge severity={a.complaint.severity} />
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    {a.complaint.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {a.complaint.address} • Team: {a.team.name}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
