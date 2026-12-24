import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getHomeForRole } from "@/lib/auth-helpers";
import { CommunityFeedClient, type FeedPost } from "@/components/feed/community-feed";

export const dynamic = "force-dynamic";

export default async function PublicFeedPage() {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const complaints = await prisma.complaint.findMany({
    where: { isPublic: true },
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

  const clusterCounts: Record<string, number> = {};
  for (const c of complaints) {
    if (c.clusterKey) {
      clusterCounts[c.clusterKey] = (clusterCounts[c.clusterKey] ?? 0) + 1;
    }
  }

  const initialItems: FeedPost[] = complaints.map((c) => ({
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
    clusterKey: c.clusterKey,
    clusterCount: c.clusterKey ? clusterCounts[c.clusterKey] ?? 1 : 1,
    createdAt: c.createdAt.toISOString(),
    author: c.user,
    images: c.images.map((i) => ({ id: i.id, imagePath: i.imagePath })),
    aiDetection: c.aiDetections[0]
      ? {
          detectedIssue: c.aiDetections[0].detectedIssue,
          confidence: c.aiDetections[0].confidence,
        }
      : null,
    likeCount: c._count.likes,
    commentCount: c._count.comments,
    reshareCount: c._count.reshares,
    likedByMe: userId ? c.likes.some((l) => l.userId === userId) : false,
    resharedByMe: userId ? c.reshares.some((r) => r.userId === userId) : false,
    comments: c.comments.map((cm) => ({
      id: cm.id,
      content: cm.content,
      createdAt: cm.createdAt.toISOString(),
      user: cm.user,
    })),
  }));

  const backHref = session?.user ? getHomeForRole(session.user.role) : "/";

  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      <SiteHeader isAuthenticated={Boolean(session?.user)} dashboardHref={backHref} />

      <main className="px-4 py-8 sm:px-6">
        <div className="mx-auto mb-6 max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-red-600">
            Live Community Feed
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Public Infrastructure Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Every report below is live from the FixTrack AI database. Like, comment, reshare, or track any issue.
          </p>
        </div>
        <CommunityFeedClient
          initialItems={initialItems}
          isAuthenticated={Boolean(session?.user)}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
