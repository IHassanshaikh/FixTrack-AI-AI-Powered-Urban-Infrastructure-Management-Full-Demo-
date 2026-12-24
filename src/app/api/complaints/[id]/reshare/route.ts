import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function resolveActiveUserId(sessionUser: { id?: string; email?: string | null }) {
  if (sessionUser.id) {
    const byId = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { id: true },
    });
    if (byId) return byId.id;
  }
  if (sessionUser.email) {
    const byEmail = await prisma.user.findUnique({
      where: { email: sessionUser.email.toLowerCase() },
      select: { id: true },
    });
    if (byEmail) return byEmail.id;
  }
  return null;
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please sign in to reshare." }, { status: 401 });
  }

  try {
    const userId = await resolveActiveUserId(session.user);
    if (!userId) {
      return NextResponse.json(
        { error: "Your session is outdated. Please sign out and sign back in." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const existing = await prisma.complaintReshare.findUnique({
      where: {
        complaintId_userId: {
          complaintId: id,
          userId,
        },
      },
    });

    if (existing) {
      await prisma.complaintReshare.delete({ where: { id: existing.id } });
    } else {
      await prisma.complaintReshare.create({
        data: { complaintId: id, userId },
      });
    }

    const reshareCount = await prisma.complaintReshare.count({ where: { complaintId: id } });
    return NextResponse.json({ reshared: !existing, reshareCount });
  } catch (error) {
    console.error("Reshare error:", error);
    return NextResponse.json({ error: "Could not update reshare." }, { status: 500 });
  }
}
