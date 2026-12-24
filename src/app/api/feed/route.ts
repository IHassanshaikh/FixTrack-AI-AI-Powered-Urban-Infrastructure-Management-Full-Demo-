import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const status = searchParams.get("status");
  const search = searchParams.get("search")?.trim();

  const where: Record<string, unknown> = { isPublic: true };
  if (category && category !== "ALL") where.category = category;
  if (status && status !== "ALL") where.status = status;
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
      { address: { contains: search } },
      { area: { contains: search } },
      { trackingNumber: { contains: search } },
    ];
  }

  const complaints = await prisma.complaint.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, role: true } },
      images: { orderBy: { uploadedAt: "asc" } },
      aiDetections: { take: 1, orderBy: { createdAt: "desc" } },
      likes: { select: { userId: true } },
      reshares: { select: { userId: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true, role: true } } },
      },
      _count: { select: { likes: true, comments: true, reshares: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  // Compute cluster counts (same address/radius & category)
  const clusterCounts: Record<string, number> = {};
  for (const c of complaints) {
    if (c.clusterKey) {
      clusterCounts[c.clusterKey] = (clusterCounts[c.clusterKey] ?? 0) + 1;
    }
  }

  const items = complaints.map((c) => ({
    id: c.id,
    trackingNumber: c.trackingNumber,
    title: c.title,
    description: c.description,
    category: c.category,
    severity: c.severity,
    priorityScore: c.priorityScore,
    status: c.status,
    address: c.address,
    area: c.area,
    city: c.city,
    landmark: c.landmark,
    latitude: c.latitude,
    longitude: c.longitude,
    clusterKey: c.clusterKey,
    clusterCount: c.clusterKey ? clusterCounts[c.clusterKey] ?? 1 : 1,
    createdAt: c.createdAt,
    author: c.user,
    images: c.images,
    aiDetection: c.aiDetections[0] ?? null,
    likeCount: c._count.likes,
    commentCount: c._count.comments,
    reshareCount: c._count.reshares,
    likedByMe: userId ? c.likes.some((l) => l.userId === userId) : false,
    resharedByMe: userId ? c.reshares.some((r) => r.userId === userId) : false,
    comments: c.comments.map((cm) => ({
      id: cm.id,
      content: cm.content,
      createdAt: cm.createdAt,
      user: cm.user,
    })),
  }));

  return NextResponse.json({ items });
}
