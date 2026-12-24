import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateAssignmentSchema } from "@/lib/validations";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || session.user.role === "CITIZEN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const assignment = await prisma.assignment.findUnique({
    where: { id },
    include: {
      complaint: {
        include: {
          user: { select: { id: true, name: true, email: true } },
          images: true,
          aiDetections: { orderBy: { createdAt: "desc" } },
          history: {
            orderBy: { createdAt: "desc" },
            include: { changedBy: { select: { id: true, name: true, role: true } } },
          },
        },
      },
      team: true,
      worker: { select: { id: true, name: true, email: true } },
      assignedBy: { select: { id: true, name: true } },
      evidence: { orderBy: { uploadedAt: "desc" } },
    },
  });

  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  }

  if (session.user.role === "MAINTENANCE") {
    const allowed =
      assignment.workerId === session.user.id ||
      (session.user.teamId && assignment.teamId === session.user.teamId);
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return NextResponse.json({ assignment });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || session.user.role === "CITIZEN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = updateAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
      { status: 400 }
    );
  }

  const existing = await prisma.assignment.findUnique({
    where: { id },
    include: { complaint: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  }

  // Maintenance workers CANNOT mark VERIFIED directly
  if (session.user.role === "MAINTENANCE") {
    const allowed =
      existing.workerId === session.user.id ||
      (session.user.teamId && existing.teamId === session.user.teamId);
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (parsed.data.status === "VERIFIED") {
      return NextResponse.json(
        { error: "Only municipal officers can verify and resolve repairs." },
        { status: 403 }
      );
    }
  }

  const nextStatus = parsed.data.status;
  const updated = await prisma.assignment.update({
    where: { id },
    data: {
      status: nextStatus,
      notes: parsed.data.notes ?? existing.notes,
      completedAt:
        nextStatus === "REPAIR_SUBMITTED" || nextStatus === "VERIFIED"
          ? new Date()
          : existing.completedAt,
      evidence: parsed.data.evidence?.length
        ? {
            create: parsed.data.evidence.map((ev) => ({
              uploadedById: session.user.id,
              imagePath: ev.imagePath,
              evidenceType: ev.evidenceType,
              notes: ev.notes ?? null,
            })),
          }
        : undefined,
    },
    include: { evidence: true },
  });

  // Sync complaint status
  const statusMap: Record<string, string> = {
    ASSIGNED: "ASSIGNED",
    IN_PROGRESS: "IN_PROGRESS",
    REPAIR_SUBMITTED: "REPAIR_SUBMITTED",
    VERIFIED: "RESOLVED",
    RETURNED: "IN_PROGRESS",
  };
  const nextComplaintStatus = statusMap[nextStatus] ?? existing.complaint.status;

  await prisma.complaint.update({
    where: { id: existing.complaintId },
    data: { status: nextComplaintStatus },
  });

  await prisma.complaintHistory.create({
    data: {
      complaintId: existing.complaintId,
      changedById: session.user.id,
      previousStatus: existing.complaint.status,
      newStatus: nextComplaintStatus,
      notes:
        parsed.data.notes ||
        `Task status updated to ${nextStatus.replaceAll("_", " ")}.`,
    },
  });

  if (nextStatus === "REPAIR_SUBMITTED") {
    const officers = await prisma.user.findMany({
      where: { role: "MUNICIPAL" },
      select: { id: true },
    });
    if (officers.length > 0) {
      await prisma.notification.createMany({
        data: officers.map((o) => ({
          userId: o.id,
          complaintId: existing.complaintId,
          title: "Repair ready for verification",
          message: `Evidence submitted for ${existing.complaint.trackingNumber}.`,
          type: "INFO",
        })),
      });
    }
  }

  return NextResponse.json({ assignment: updated });
}
