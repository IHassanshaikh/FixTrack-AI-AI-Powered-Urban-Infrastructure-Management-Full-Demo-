import { prisma } from "../prisma";
import { calculateDistanceMeters } from "../utils";

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  return intersection / (setA.size + setB.size - intersection);
}

export function buildClusterKey(category: string, lat: number, lng: number) {
  // ~220m grid bucket (0.002 deg ≈ 220m)
  const latBucket = (Math.round(lat / 0.002) * 0.002).toFixed(3);
  const lngBucket = (Math.round(lng / 0.002) * 0.002).toFixed(3);
  return `${category}:${latBucket},${lngBucket}`;
}

export async function findAndFlagDuplicates(params: {
  complaintId: string;
  category: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
}) {
  const clusterKey = buildClusterKey(params.category, params.latitude, params.longitude);

  const candidates = await prisma.complaint.findMany({
    where: {
      id: { not: params.complaintId },
      category: params.category,
      status: { notIn: ["REJECTED"] },
    },
    select: {
      id: true,
      title: true,
      description: true,
      latitude: true,
      longitude: true,
      clusterKey: true,
    },
    take: 60,
    orderBy: { createdAt: "desc" },
  });

  const matches: Array<{
    primaryComplaintId: string;
    similarityScore: number;
    distanceMeters: number;
    clusterKey: string | null;
  }> = [];

  let resolvedClusterKey = clusterKey;

  for (const c of candidates) {
    const distance = calculateDistanceMeters(
      params.latitude,
      params.longitude,
      c.latitude,
      c.longitude
    );
    const textSim = jaccardSimilarity(
      `${params.title} ${params.description}`,
      `${c.title} ${c.description}`
    );

    const proximityScore = distance <= 250 ? Math.max(0, 1 - distance / 250) : 0;
    const combined = Number((proximityScore * 0.65 + textSim * 0.35).toFixed(2));

    if (distance <= 250 || combined >= 0.45) {
      if (distance <= 250 && c.clusterKey) {
        resolvedClusterKey = c.clusterKey;
      }
      matches.push({
        primaryComplaintId: c.id,
        similarityScore: combined,
        distanceMeters: distance,
        clusterKey: c.clusterKey,
      });
    }
  }

  // Persist clusterKey on the new complaint
  await prisma.complaint.update({
    where: { id: params.complaintId },
    data: { clusterKey: resolvedClusterKey },
  });

  for (const m of matches) {
    await prisma.complaintDuplicate.upsert({
      where: {
        primaryComplaintId_duplicateComplaintId: {
          primaryComplaintId: m.primaryComplaintId,
          duplicateComplaintId: params.complaintId,
        },
      },
      update: {
        similarityScore: m.similarityScore,
        distanceMeters: m.distanceMeters,
      },
      create: {
        primaryComplaintId: m.primaryComplaintId,
        duplicateComplaintId: params.complaintId,
        similarityScore: m.similarityScore,
        distanceMeters: m.distanceMeters,
        status: "FLAGGED",
      },
    });
  }

  return matches;
}
