import Link from "next/link";
import { FileText, PlusCircle } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export default async function CitizenComplaintsPage() {
  const user = await requireRole("CITIZEN");
  const complaints = await prisma.complaint.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="My Complaints"
        description={`${complaints.length} total report${complaints.length === 1 ? "" : "s"} submitted.`}
        actions={
          <Link
            href="/citizen/report"
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            <PlusCircle className="h-4 w-4" />
            New Report
          </Link>
        }
      />

      {complaints.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No complaints submitted"
          description="Use the reporting wizard to submit an infrastructure issue with photo evidence."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {complaints.map((c) => (
            <Link
              key={c.id}
              href={`/citizen/complaints/${c.id}`}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-red-300"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs font-bold text-red-600">{c.trackingNumber}</span>
                <StatusBadge status={c.status} />
              </div>
              <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:text-red-700">
                {c.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{c.description}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={c.severity} />
                  <PriorityPill score={c.priorityScore} />
                </div>
                <span>
                  {CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category} •{" "}
                  {formatDate(c.createdAt)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
