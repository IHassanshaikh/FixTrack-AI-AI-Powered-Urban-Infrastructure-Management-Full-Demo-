import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const commentSchema = z.object({
  content: z.string().trim().min(1, "Comment cannot be empty").max(600),
});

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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const comments = await prisma.complaintComment.findMany({
    where: { complaintId: id },
    include: { user: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ comments });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Please sign in to comment." }, { status: 401 });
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
    const body = await req.json();
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid comment." },
        { status: 400 }
      );
    }

    const comment = await prisma.complaintComment.create({
      data: {
        complaintId: id,
        userId,
        content: parsed.data.content,
      },
      include: { user: { select: { id: true, name: true, role: true } } },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("Comment error:", error);
    return NextResponse.json({ error: "Could not post comment." }, { status: 500 });
  }
}
