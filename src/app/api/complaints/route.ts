import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createComplaintSchema } from "@/lib/validations";
import { calculatePriority } from "@/lib/priority/priority-engine";
import { findAndFlagDuplicates } from "@/lib/complaints/duplicate-detection";
import { generateTrackingNumber } from "@/lib/utils";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const category = searchParams.get("category");
  const severity = searchParams.get("severity");
  const search = searchParams.get("search")?.trim();

  const where: Record<string, unknown> = {};
  if (session.user.role === "CITIZEN") {
    where.userId = session.user.id;
  } else if (session.user.role === "MAINTENANCE") {
    where.assignments = {
      some: {
        OR: [
          { workerId: session.user.id },
          ...(session.user.teamId ? [{ teamId: session.user.teamId }] : []),
        ],
      },
    };
  }

  if (status && status !== "ALL") where.status = status;
  if (category && category !== "ALL") where.category = category;
  if (severity && severity !== "ALL") where.severity = severity;
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { trackingNumber: { contains: search } },
      { address: { contains: search } },
    ];
  }

  const complaints = await prisma.complaint.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
      images: { take: 1 },
      aiDetections: { take: 1, orderBy: { createdAt: "desc" } },
      assignments: {
        take: 1,
        orderBy: { assignedAt: "desc" },
        include: {
          team: { select: { id: true, name: true } },
          worker: { select: { id: true, name: true } },
        },
      },
      _count: { select: { duplicates: true, duplicateOf: true } },
    },
    orderBy: [{ priorityScore: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ complaints });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createComplaintSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid complaint data." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const priority = calculatePriority({
      severity: data.severity,
      publicSafetyRisk: data.publicSafetyRisk,
      locationImpact: data.locationImpact,
      duplicateCount: 0,
      daysPending: 0,
    });

    const count = await prisma.complaint.count();
    const trackingNumber = generateTrackingNumber(count + 1);

    const complaint = await prisma.complaint.create({
      data: {
        trackingNumber,
        userId: session.user.id,
        title: data.title,
        description: data.description,
        category: data.category,
        severity: data.severity,
        priorityScore: priority.score,
        priorityLevel: priority.level,
        priorityReason: priority.reason,
        publicSafetyRisk: data.publicSafetyRisk,
        locationImpact: data.locationImpact,
        status: "PENDING_REVIEW",
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address,
        street: data.street || null,
        area: data.area || null,
        city: data.city || null,
        postalCode: data.postalCode || null,
        landmark: data.landmark || null,
        durationNoticed: data.durationNoticed || null,
        contactPreference: data.contactPreference ?? "IN_APP",
        isPublic: data.isPublic ?? true,
        images: data.images.length
          ? {
              create: data.images.map((img) => ({
                imagePath: img.imagePath,
                fileName: img.fileName,
                mimeType: img.mimeType,
                sizeBytes: img.sizeBytes,
              })),
            }
          : undefined,
        aiDetections: data.aiDetection
          ? {
              create: {
                detectedCategory: data.aiDetection.detectedCategory ?? null,
                detectedIssue: data.aiDetection.detectedIssue ?? null,
                description: data.aiDetection.description ?? null,
                severity: data.aiDetection.severity ?? null,
                confidence: data.aiDetection.confidence ?? 0,
                publicSafetyRisk: data.aiDetection.publicSafetyRisk ?? false,
                recommendedAction: data.aiDetection.recommendedAction ?? null,
                requiresHumanReview: data.aiDetection.requiresHumanReview ?? true,
                detectionsJson: data.aiDetection.detectionsJson ?? null,
                model: data.aiDetection.model ?? "gemini-2.0-flash",
              },
            }
          : undefined,
        history: {
          create: [
            {
              changedById: session.user.id,
              previousStatus: null,
              newStatus: "SUBMITTED",
              notes: "Complaint submitted by citizen.",
            },
            {
              changedById: session.user.id,
              previousStatus: "SUBMITTED",
              newStatus: "PENDING_REVIEW",
              notes: `Queued for municipal review (priority score: ${priority.score}).`,
            },
          ],
        },
      },
      include: {
        images: true,
        aiDetections: true,
      },
    });

    // Run basic duplicate detection in the background
    const duplicateMatches = await findAndFlagDuplicates({
      complaintId: complaint.id,
      category: complaint.category,
      title: complaint.title,
      description: complaint.description,
      latitude: complaint.latitude,
      longitude: complaint.longitude,
    });

    // Notify municipal officers for high/critical complaints
    if (priority.score >= 60) {
      const officers = await prisma.user.findMany({
        where: { role: "MUNICIPAL" },
        select: { id: true },
      });
      if (officers.length > 0) {
        await prisma.notification.createMany({
          data: officers.map((o) => ({
            userId: o.id,
            complaintId: complaint.id,
            title: `${priority.level} priority complaint`,
            message: `${trackingNumber}: ${complaint.title} (score ${priority.score}).`,
            type: priority.score >= 80 ? "CRITICAL" : "WARNING",
          })),
        });
      }
    }

    return NextResponse.json(
      { complaint, duplicateMatchesCount: duplicateMatches.length },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create complaint error:", error);
    return NextResponse.json({ error: "Could not submit complaint." }, { status: 500 });
  }
}
