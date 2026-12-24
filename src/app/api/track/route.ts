import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateDistanceMeters } from "@/lib/utils";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q")?.trim();

  if (query) {
    const complaint = await prisma.complaint.findFirst({
      where: {
        isPublic: true,
        OR: [
          { trackingNumber: { equals: query.toUpperCase() } },
          { trackingNumber: { contains: query } },
          { address: { contains: query } },
          { area: { contains: query } },
        ],
      },
      include: {
        images: { take: 2 },
        history: {
          orderBy: { createdAt: "desc" },
          include: { changedBy: { select: { name: true, role: true } } },
        },
        assignments: {
          take: 1,
          orderBy: { assignedAt: "desc" },
          include: { team: { select: { name: true } } },
        },
      },
    });

    if (!complaint) {
      return NextResponse.json({ complaint: null, nearby: [] });
    }

    // Find all public complaints within 250m & same category (same cluster)
    const sameCategory = await prisma.complaint.findMany({
      where: {
        isPublic: true,
        category: complaint.category,
        id: { not: complaint.id },
      },
      select: {
        id: true,
        trackingNumber: true,
        title: true,
        status: true,
        severity: true,
        address: true,
        latitude: true,
        longitude: true,
        createdAt: true,
      },
    });

    const nearby = sameCategory
      .map((other) => ({
        ...other,
        distanceMeters: calculateDistanceMeters(
          complaint.latitude,
          complaint.longitude,
          other.latitude,
          other.longitude
        ),
      }))
      .filter((other) => other.distanceMeters <= 300)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    return NextResponse.json({ complaint, nearby });
  }

  // Otherwise return grouped clusters of public complaints
  const all = await prisma.complaint.findMany({
    where: { isPublic: true },
    select: {
      id: true,
      trackingNumber: true,
      title: true,
      category: true,
      severity: true,
      priorityScore: true,
      status: true,
      address: true,
      area: true,
      latitude: true,
      longitude: true,
      clusterKey: true,
      createdAt: true,
    },
    orderBy: [{ priorityScore: "desc" }, { createdAt: "desc" }],
  });

  const groups = new Map<
    string,
    {
      clusterKey: string;
      category: string;
      area: string;
      count: number;
      highestSeverity: string;
      primaryStatus: string;
      reports: typeof all;
    }
  >();

  for (const c of all) {
    const key =
      c.clusterKey ||
      `${c.category}:${(Math.round(c.latitude / 0.002) * 0.002).toFixed(3)},${(Math.round(c.longitude / 0.002) * 0.002).toFixed(3)}`;
    if (!groups.has(key)) {
      groups.set(key, {
        clusterKey: key,
        category: c.category,
        area: c.area || c.address,
        count: 0,
        highestSeverity: c.severity,
        primaryStatus: c.status,
        reports: [],
      });
    }
    const g = groups.get(key)!;
    g.count += 1;
    g.reports.push(c);
  }

  return NextResponse.json({
    clusters: Array.from(groups.values()).sort((a, b) => b.count - a.count),
  });
}
