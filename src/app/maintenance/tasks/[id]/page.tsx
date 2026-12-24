import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ExternalLink, Sparkles } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { TaskActions } from "@/components/maintenance/task-actions";
import { formatDateTime } from "@/lib/utils";

export default async function MaintenanceTaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole("MAINTENANCE");
  const { id } = await params;

  const assignment = await prisma.assignment.findUnique({
    where: { id },
    include: {
      complaint: {
        include: {
          images: true,
          aiDetections: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
      team: true,
      evidence: { orderBy: { uploadedAt: "desc" } },
    },
  });

  if (!assignment) notFound();

  const allowed =
    assignment.workerId === user.id ||
    (user.teamId && assignment.teamId === user.teamId);
  if (!allowed) notFound();

  const c = assignment.complaint;
  const ai = c.aiDetections[0];
  const mapsUrl = `https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}#map=16/${c.latitude}/${c.longitude}`;

  return (
    <div>
      <Link
        href="/maintenance/tasks"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-red-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to assigned tasks
      </Link>

      <PageHeader
        title={c.title}
        description={`${c.trackingNumber} • Assigned ${formatDateTime(assignment.assignedAt)} to ${assignment.team.name}`}
        actions={
          <div className="flex items-center gap-2">
            <PriorityPill score={c.priorityScore} />
            <SeverityBadge severity={c.severity} />
            <StatusBadge status={assignment.status} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">Problem Details</h2>
            <p className="mt-2 text-sm text-slate-700">{c.description}</p>
            {assignment.instructions && (
              <div className="mt-4 rounded-lg border border-red-100 bg-red-50/60 p-3 text-xs text-red-900">
                <strong>Officer instructions:</strong> {assignment.instructions}
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-red-600" />
                {c.address} ({c.latitude.toFixed(4)}, {c.longitude.toFixed(4)})
              </span>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline"
              >
                Open navigation
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {ai && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-red-600" />
                <h2 className="text-sm font-bold text-slate-900">AI Detection Summary</h2>
              </div>
              <p className="mt-2 text-sm text-slate-700">
                <strong>{ai.detectedIssue}:</strong> {ai.description}
              </p>
              {ai.recommendedAction && (
                <p className="mt-2 text-xs text-slate-600">
                  <strong>Recommended action:</strong> {ai.recommendedAction}
                </p>
              )}
            </div>
          )}

          {c.images.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-3 text-sm font-bold text-slate-900">Problem Photographs</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {c.images.map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={img.id}
                    src={img.imagePath}
                    alt={c.title}
                    className="h-52 w-full rounded-lg border border-slate-200 object-cover"
                  />
                ))}
              </div>
            </div>
          )}

          {assignment.evidence.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-3 text-sm font-bold text-slate-900">Uploaded Repair Evidence</h2>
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

        <div>
          <TaskActions assignmentId={assignment.id} currentStatus={assignment.status} />
        </div>
      </div>
    </div>
  );
}
