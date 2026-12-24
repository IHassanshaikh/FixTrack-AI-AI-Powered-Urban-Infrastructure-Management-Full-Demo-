import { Suspense } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getHomeForRole } from "@/lib/auth-helpers";
import { TrackClient } from "@/components/track/track-client";

export const dynamic = "force-dynamic";

export default async function TrackPage() {
  const session = await auth();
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
      reports: Array<{
        id: string;
        trackingNumber: string;
        title: string;
        status: string;
        severity: string;
        priorityScore: number;
        address: string;
        createdAt: string;
      }>;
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
    g.reports.push({
      id: c.id,
      trackingNumber: c.trackingNumber,
      title: c.title,
      status: c.status,
      severity: c.severity,
      priorityScore: c.priorityScore,
      address: c.address,
      createdAt: c.createdAt.toISOString(),
    });
  }

  const initialClusters = Array.from(groups.values()).sort((a, b) => b.count - a.count);
  const backHref = session?.user ? getHomeForRole(session.user.role) : "/";

  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      <SiteHeader isAuthenticated={Boolean(session?.user)} dashboardHref={backHref} />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-red-600">
            Tracking & Clustering
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Track Complaints & Radius Clusters
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Look up any tracking number or browse complaints automatically grouped by location radius.
          </p>
        </div>
        <Suspense fallback={<div className="text-sm text-[#5C616B]">Loading clusters...</div>}>
          <TrackClient initialClusters={initialClusters} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
