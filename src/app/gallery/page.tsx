import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getHomeForRole } from "@/lib/auth-helpers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { StatusBadge, SeverityBadge } from "@/components/shared/badges";
import { CATEGORY_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const user = await getCurrentUser();
  const records = await prisma.complaint.findMany({
    where: { isPublic: true },
    include: {
      images: { take: 1 },
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      <SiteHeader
        isAuthenticated={Boolean(user)}
        dashboardHref={user ? getHomeForRole(user.role) : undefined}
      />
      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-red-600">
              Field Evidence Gallery
            </p>
            <h1 className="mt-2 text-4xl font-bold text-slate-900">
              Infrastructure Issues & Work Done
            </h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Every photograph below comes directly from citizen reports stored in our local SQLite
              database. Click any card to inspect its live repair status.
            </p>
          </div>
          <Link
            href="/feed"
            className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Open Community Feed
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {records.map((item) => (
            <Link
              key={item.id}
              href={`/track?q=${encodeURIComponent(item.trackingNumber)}`}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md"
            >
              <div className="relative h-56 bg-slate-100 overflow-hidden">
                {item.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.images[0].imagePath}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    No photo attached
                  </div>
                )}
                <div className="absolute left-3 top-3">
                  <StatusBadge status={item.status} />
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-red-600">
                    {item.trackingNumber}
                  </span>
                  <SeverityBadge severity={item.severity} />
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900 group-hover:text-red-700">
                  {item.title}
                </h2>
                <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-red-600" />
                  {item.area ? `${item.area}, ` : ""}
                  {item.city || item.address}
                </p>
                <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  {CATEGORY_LABELS[item.category as keyof typeof CATEGORY_LABELS] ?? item.category} •
                  Reported by <strong>{item.user.name}</strong>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
