import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Sparkles, Copy } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { ComplaintTimeline } from "@/components/complaints/complaint-timeline";
import { MunicipalActions } from "@/components/complaints/municipal-actions";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export default async function MunicipalComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("MUNICIPAL");
  const { id } = await params;

  const [complaint, teams] = await Promise.all([
    prisma.complaint.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        images: true,
        aiDetections: { orderBy: { createdAt: "desc" }, take: 1 },
        history: {
          orderBy: { createdAt: "desc" },
          include: { changedBy: { select: { name: true, role: true } } },
        },
        assignments: {
          orderBy: { assignedAt: "desc" },
          include: {
            team: true,
            worker: { select: { name: true } },
            evidence: { orderBy: { uploadedAt: "desc" } },
          },
        },
        duplicates: {
          include: {
            duplicateComplaint: {
              select: { id: true, trackingNumber: true, title: true },
            },
          },
        },
        duplicateOf: {
          include: {
            primaryComplaint: {
              select: { id: true, trackingNumber: true, title: true },
            },
          },
        },
      },
    }),
    prisma.team.findMany({
      include: { members: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!complaint) notFound();
  const ai = complaint.aiDetections[0];
  const latestAssignment = complaint.assignments[0];

  return (
    <div>
      <Link
        href="/municipal/complaints"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-red-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to all complaints
      </Link>

      <PageHeader
        title={complaint.title}
        description={`${complaint.trackingNumber} • Reported by ${complaint.user.name} (${complaint.user.email}) on ${formatDateTime(complaint.createdAt)}`}
        actions={
          <div className="flex items-center gap-2">
            <PriorityPill score={complaint.priorityScore} />
            <SeverityBadge severity={complaint.severity} />
            <StatusBadge status={complaint.status} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">Complaint Details</h2>
            <p className="mt-2 text-sm text-slate-700">{complaint.description}</p>
            <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-2">
              <p>
                <strong>Category:</strong>{" "}
                {CATEGORY_LABELS[complaint.category as keyof typeof CATEGORY_LABELS] ?? complaint.category}
              </p>
              <p className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-red-600" />
                {complaint.address} ({complaint.latitude.toFixed(4)}, {complaint.longitude.toFixed(4)})
              </p>
              <p className="sm:col-span-2">
                <strong>Priority reasoning:</strong> {complaint.priorityReason || "Calculated deterministically."}
              </p>
            </div>
          </div>

          {ai && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-red-600" />
                <h2 className="text-sm font-bold text-slate-900">AI Detection Analysis</h2>
                <span className="ml-auto text-xs text-slate-500">Model: {ai.model}</span>
              </div>
              <p className="mt-2 text-sm text-slate-700">
                <strong>{ai.detectedIssue}</strong> — {ai.description}
              </p>
              <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  Confidence: <strong>{Math.round(ai.confidence * 100)}%</strong>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  Severity: <strong>{ai.severity}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  Safety risk: <strong>{ai.publicSafetyRisk ? "Yes" : "No"}</strong>
                </div>
              </div>
              {ai.recommendedAction && (
                <p className="mt-3 text-xs text-slate-600">
                  <strong>Recommendation:</strong> {ai.recommendedAction}
                </p>
              )}
            </div>
          )}

          {(complaint.duplicates.length > 0 || complaint.duplicateOf.length > 0) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <Copy className="h-4 w-4" />
                Potential Duplicate Reports Flagged
              </div>
              <ul className="mt-2 space-y-1 text-xs text-amber-800">
                {complaint.duplicates.map((d) => (
                  <li key={d.id}>
                    <Link
                      href={`/municipal/complaints/${d.duplicateComplaint.id}`}
                      className="font-semibold underline"
                    >
                      {d.duplicateComplaint.trackingNumber}
                    </Link>{" "}
                    — {d.duplicateComplaint.title} ({Math.round(d.similarityScore * 100)}% match,{" "}
                    {d.distanceMeters ?? "?"}m away)
                  </li>
                ))}
                {complaint.duplicateOf.map((d) => (
                  <li key={d.id}>
                    Possible duplicate of{" "}
                    <Link
                      href={`/municipal/complaints/${d.primaryComplaint.id}`}
                      className="font-semibold underline"
                    >
                      {d.primaryComplaint.trackingNumber}
                    </Link>{" "}
                    — {d.primaryComplaint.title} ({Math.round(d.similarityScore * 100)}% match)
                  </li>
                ))}
              </ul>
            </div>
          )}

          {complaint.images.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-3 text-sm font-bold text-slate-900">Before Photos (Citizen)</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {complaint.images.map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={img.id}
                    src={img.imagePath}
                    alt={complaint.title}
                    className="h-56 w-full rounded-lg border border-slate-200 object-cover"
                  />
                ))}
              </div>
            </div>
          )}

          {latestAssignment && latestAssignment.evidence.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                After Photos (Maintenance Evidence)
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {latestAssignment.evidence.map((ev) => (
                  <div key={ev.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ev.imagePath}
                      alt="Repair evidence"
                      className="h-52 w-full rounded-lg border border-slate-200 object-cover"
                    />
                    {ev.notes && <p className="mt-1 text-xs text-slate-600">{ev.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-sm font-bold text-slate-900">Audit & Status History</h2>
            <ComplaintTimeline entries={complaint.history} />
          </div>
        </div>

        <div>
          <MunicipalActions
            complaintId={complaint.id}
            currentStatus={complaint.status}
            currentSeverity={complaint.severity}
            currentPriorityScore={complaint.priorityScore}
            teams={teams}
          />
        </div>
      </div>
    </div>
  );
}
