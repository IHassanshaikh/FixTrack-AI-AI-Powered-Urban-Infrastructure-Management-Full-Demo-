import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTeamSchema } from "@/lib/validations";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role === "CITIZEN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const teams = await prisma.team.findMany({
    include: {
      members: { select: { id: true, name: true, email: true, phone: true } },
      _count: { select: { assignments: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ teams });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "MUNICIPAL") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createTeamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid team details." },
        { status: 400 }
      );
    }

    const team = await prisma.team.create({
      data: {
        name: parsed.data.name,
        specialty: parsed.data.specialty,
        description: parsed.data.description || null,
        phone: parsed.data.phone || null,
      },
    });
    return NextResponse.json({ team }, { status: 201 });
  } catch (error) {
    console.error("Create team error:", error);
    return NextResponse.json({ error: "Could not create team." }, { status: 500 });
  }
}
