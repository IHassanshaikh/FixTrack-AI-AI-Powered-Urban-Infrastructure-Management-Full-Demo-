import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const where: Record<string, unknown> = {};
  if (session.user.role === "MAINTENANCE") {
    where.assignments = {
      some: {
        OR: [
          { workerId: session.user.id },
          ...(session.user.teamId ? [{ teamId: session.user.teamId }] : []),
        ],
      },
    };
  }

  const complaints = await prisma.complaint.findMany({
    where,
    select: {
      id: true,
      trackingNumber: true,
      title: true,
      category: true,
      severity: true,
      priorityScore: true,
      status: true,
      latitude: true,
      longitude: true,
      address: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ complaints });
}
