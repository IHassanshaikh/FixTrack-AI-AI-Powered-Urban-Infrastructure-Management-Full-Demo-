import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Sparkles } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { ComplaintTimeline } from "@/components/complaints/complaint-timeline";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export default async function CitizenComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole("CITIZEN");
  const { id } = await params;

  const complaint = await prisma.complaint.findFirst({
    where: { id, userId: user.id },
    include: {
      images: true,
      aiDetections: { orderBy: { createdAt: "desc" }, take: 1 },
      history: {
        orderBy: { createdAt: "desc" },
        include: { changedBy: { select: { name: true, role: true } } },
      },
      assignments: {
        include: { team: true, evidence: true },
        orderBy: { assignedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!complaint) notFound();
  const ai = complaint.aiDetections[0];
  const assignment = complaint.assignments[0];

  return (
    <div>
      <Link
        href="/citizen/complaints"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-red-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to my complaints
      </Link>

      <PageHeader
        title={complaint.title}
        description={`${complaint.trackingNumber} • Submitted ${formatDateTime(complaint.createdAt)}`}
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
            <h2 className="text-sm font-bold text-slate-900">Description</h2>
            <p className="mt-2 text-sm text-slate-700">{complaint.description}</p>
            <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <span>
                <strong>Category:</strong>{" "}
                {CATEGORY_LABELS[complaint.category as keyof typeof CATEGORY_LABELS] ?? complaint.category}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-red-600" />
                {complaint.address} ({complaint.latitude.toFixed(4)}, {complaint.longitude.toFixed(4)})
              </span>
            </div>
          </div>

          {complaint.images.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-3 text-sm font-bold text-slate-900">Submitted Photographs</h2>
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

          {ai && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-red-600" />
                <h2 className="text-sm font-bold text-slate-900">AI Assessment Summary</h2>
              </div>
              <p className="mt-2 text-sm text-slate-700">
                <strong>{ai.detectedIssue}:</strong> {ai.description}
              </p>
              <p className="mt-2 text-xs text-slate-600">
                Confidence: {Math.round(ai.confidence * 100)}% • Recommended action:{" "}
                {ai.recommendedAction}
              </p>
            </div>
          )}

          {assignment && assignment.evidence.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-3 text-sm font-bold text-slate-900">Repair Evidence</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {assignment.evidence.map((ev) => (
                  <div key={ev.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ev.imagePath}
                      alt="Repair evidence"
                      className="h-48 w-full rounded-lg border border-slate-200 object-cover"
                    />
                    {ev.notes && <p className="mt-1 text-xs text-slate-600">{ev.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-sm font-bold text-slate-900">Complaint Timeline</h2>
            <ComplaintTimeline entries={complaint.history} />
          </div>
          {assignment && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">Assigned Team</h3>
              <p className="mt-1 text-sm font-medium text-red-700">{assignment.team.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Status: {assignment.status.replaceAll("_", " ")}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
