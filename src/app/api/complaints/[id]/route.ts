import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateComplaintSchema } from "@/lib/validations";
import { calculatePriority } from "@/lib/priority/priority-engine";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const complaint = await prisma.complaint.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      images: true,
      aiDetections: { orderBy: { createdAt: "desc" } },
      history: {
        orderBy: { createdAt: "desc" },
        include: { changedBy: { select: { id: true, name: true, role: true } } },
      },
      assignments: {
        orderBy: { assignedAt: "desc" },
        include: {
          team: true,
          worker: { select: { id: true, name: true, email: true, phone: true } },
          assignedBy: { select: { id: true, name: true } },
          evidence: { orderBy: { uploadedAt: "desc" } },
        },
      },
      duplicates: {
        include: {
          duplicateComplaint: {
            select: { id: true, trackingNumber: true, title: true, status: true },
          },
        },
      },
      duplicateOf: {
        include: {
          primaryComplaint: {
            select: { id: true, trackingNumber: true, title: true, status: true },
          },
        },
      },
    },
  });

  if (!complaint) {
    return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
  }

  if (session.user.role === "CITIZEN" && complaint.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (session.user.role === "MAINTENANCE") {
    const isAssigned = complaint.assignments.some(
      (a) =>
        a.workerId === session.user.id ||
        (session.user.teamId && a.teamId === session.user.teamId)
    );
    if (!isAssigned) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return NextResponse.json({ complaint });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "MUNICIPAL") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = updateComplaintSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
      { status: 400 }
    );
  }

  const existing = await prisma.complaint.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
  }

  const data = parsed.data;
  const nextSeverity = data.severity ?? existing.severity;

  let priorityScore = existing.priorityScore;
  let priorityLevel = existing.priorityLevel;
  let priorityReason = existing.priorityReason;

  if (typeof data.priorityScore === "number") {
    priorityScore = data.priorityScore;
    priorityLevel =
      priorityScore >= 80
        ? "CRITICAL"
        : priorityScore >= 60
          ? "HIGH"
          : priorityScore >= 35
            ? "MEDIUM"
            : "LOW";
    priorityReason = data.priorityReason || "Overridden by municipal officer.";
  } else if (data.severity && data.severity !== existing.severity) {
    const recalc = calculatePriority({
      severity: nextSeverity,
      publicSafetyRisk: existing.publicSafetyRisk,
      locationImpact: existing.locationImpact,
      daysPending: (Date.now() - existing.createdAt.getTime()) / (1000 * 60 * 60 * 24),
    });
    priorityScore = recalc.score;
    priorityLevel = recalc.level;
    priorityReason = recalc.reason;
  }

  const nextStatus = data.status ?? existing.status;

  const updated = await prisma.complaint.update({
    where: { id },
    data: {
      status: nextStatus,
      severity: nextSeverity,
      priorityScore,
      priorityLevel,
      priorityReason,
      rejectionReason: data.rejectionReason ?? existing.rejectionReason,
    },
  });

  // Record history
  if (nextStatus !== existing.status || data.notes || data.severity) {
    await prisma.complaintHistory.create({
      data: {
        complaintId: id,
        changedById: session.user.id,
        previousStatus: existing.status,
        newStatus: nextStatus,
        notes:
          data.notes ||
          (data.severity ? `Severity adjusted to ${data.severity}.` : null) ||
          (data.rejectionReason ? `Rejected: ${data.rejectionReason}` : null) ||
          `Updated to ${nextStatus.replaceAll("_", " ")}.`,
      },
    });
  }

  // If marked RESOLVED, mark active assignment VERIFIED
  if (nextStatus === "RESOLVED") {
    await prisma.assignment.updateMany({
      where: {
        complaintId: id,
        status: { in: ["ASSIGNED", "IN_PROGRESS", "REPAIR_SUBMITTED"] },
      },
      data: { status: "VERIFIED", completedAt: new Date() },
    });
  }

  // Notify citizen
  if (nextStatus !== existing.status) {
    await prisma.notification.create({
      data: {
        userId: existing.userId,
        complaintId: id,
        title: `Status updated: ${nextStatus.replaceAll("_", " ")}`,
        message: `Complaint ${existing.trackingNumber} is now ${nextStatus.replaceAll("_", " ").toLowerCase()}.`,
        type: nextStatus === "RESOLVED" ? "SUCCESS" : nextStatus === "REJECTED" ? "CRITICAL" : "INFO",
      },
    });
  }

  return NextResponse.json({ complaint: updated });
}
