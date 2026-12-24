import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAssignmentSchema } from "@/lib/validations";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const where: Record<string, unknown> = {};
  if (session.user.role === "MAINTENANCE") {
    where.OR = [
      { workerId: session.user.id },
      ...(session.user.teamId ? [{ teamId: session.user.teamId }] : []),
    ];
  } else if (session.user.role === "CITIZEN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const assignments = await prisma.assignment.findMany({
    where,
    include: {
      complaint: {
        include: {
          images: { take: 1 },
          aiDetections: { take: 1, orderBy: { createdAt: "desc" } },
        },
      },
      team: true,
      worker: { select: { id: true, name: true, email: true } },
      assignedBy: { select: { id: true, name: true } },
      evidence: true,
    },
    orderBy: { assignedAt: "desc" },
  });

  return NextResponse.json({ assignments });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "MUNICIPAL") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid assignment payload." },
        { status: 400 }
      );
    }

    const { complaintId, teamId, workerId, instructions } = parsed.data;
    const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
    if (!complaint) {
      return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
    }

    const assignment = await prisma.assignment.create({
      data: {
        complaintId,
        teamId,
        workerId: workerId || null,
        assignedById: session.user.id,
        status: "ASSIGNED",
        instructions: instructions || null,
      },
      include: {
        team: true,
        worker: { select: { id: true, name: true, email: true } },
      },
    });

    await prisma.complaint.update({
      where: { id: complaintId },
      data: { status: "ASSIGNED" },
    });

    await prisma.complaintHistory.create({
      data: {
        complaintId,
        changedById: session.user.id,
        previousStatus: complaint.status,
        newStatus: "ASSIGNED",
        notes: `Assigned to ${assignment.team.name}${assignment.worker ? ` (${assignment.worker.name})` : ""}.`,
      },
    });

    // Notify citizen & assigned worker
    await prisma.notification.create({
      data: {
        userId: complaint.userId,
        complaintId,
        title: "Maintenance team assigned",
        message: `${assignment.team.name} has been assigned to ${complaint.trackingNumber}.`,
        type: "INFO",
      },
    });

    if (workerId) {
      await prisma.notification.create({
        data: {
          userId: workerId,
          complaintId,
          title: "New repair task assigned",
          message: `You were assigned ${complaint.trackingNumber}: ${complaint.title}.`,
          type: "WARNING",
        },
      });
    }

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    console.error("Create assignment error:", error);
    return NextResponse.json({ error: "Could not assign team." }, { status: 500 });
  }
}
