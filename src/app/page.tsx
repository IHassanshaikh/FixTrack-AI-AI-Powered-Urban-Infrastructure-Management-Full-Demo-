import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Heart,
  Layers,
  MapPin,
  MessageCircle,
  Newspaper,
  Search,
  Share2,
  Sparkles,
  Wrench,
} from "lucide-react";
import { getCurrentUser, getHomeForRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { StatusBadge, SeverityBadge } from "@/components/shared/badges";
import { CATEGORY_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const dashboardHref = user ? getHomeForRole(user.role) : "/login";

  const [totalComplaints, resolvedCount, criticalCount, teamsCount, recentPublic] =
    await Promise.all([
      prisma.complaint.count(),
      prisma.complaint.count({ where: { status: "RESOLVED" } }),
      prisma.complaint.count({ where: { severity: "CRITICAL" } }),
      prisma.team.count(),
      prisma.complaint.findMany({
        where: { isPublic: true },
        take: 3,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true } },
          _count: { select: { likes: true, comments: true, reshares: true } },
        },
      }),
    ]);

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#16191D]">
      {/* Unique Floating Pill Header */}
      <SiteHeader isAuthenticated={Boolean(user)} dashboardHref={dashboardHref} />

      {/* Hero Section */}
      <section className="civic-grid-bg border-b border-[#E5E2DC]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C81E1E]/25 bg-red-50 px-3.5 py-1 text-xs font-semibold text-[#9B1C1C]">
                <span className="h-2 w-2 rounded-full bg-[#C81E1E] animate-pulse" />
                Live Municipal Civic-Tech Platform
              </div>
              <h1 className="mt-6 text-4xl font-bold leading-[1.06] tracking-tight text-[#16191D] sm:text-6xl">
                Every broken road deserves a{" "}
                <span className="underline decoration-[#C81E1E] decoration-4 underline-offset-4">
                  public record.
                </span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#4B505A] sm:text-lg">
                FixTrack AI turns citizen photographs into verified, priority-scored work orders.
                Nearby reports in the same radius automatically cluster together, appear in a
                public Instagram-style civic feed, and stay transparent until a municipal officer
                verifies the repair.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={user ? "/citizen/report" : "/register"}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C81E1E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#9B1C1C]"
                >
                  Submit a Complaint
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/feed"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#16191D] bg-white px-6 py-3 text-sm font-semibold text-[#16191D] transition hover:bg-[#16191D] hover:text-white"
                >
                  <Newspaper className="h-4 w-4" />
                  Explore Public Feed
                </Link>
                <Link
                  href="/track"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E5E2DC] bg-white px-5 py-3 text-sm font-semibold text-[#4B505A] hover:border-[#C81E1E] hover:text-[#C81E1E]"
                >
                  <Search className="h-4 w-4" />
                  Track ID
                </Link>
              </div>
            </div>

            {/* Live Editorial Telemetry Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#16191D]/15 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-3">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#5C616B]">
                    City Infrastructure Pulse
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Database Live
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#FAF9F7] p-4 border border-[#E5E2DC]">
                    <p className="font-mono text-xs text-[#5C616B]">Total Reports</p>
                    <p className="mt-1 font-display text-3xl font-bold text-[#16191D]">
                      {totalComplaints}
                    </p>
                  </div>
                  <div className="rounded-xl bg-red-50/70 p-4 border border-red-200">
                    <p className="font-mono text-xs text-[#9B1C1C]">Critical Open</p>
                    <p className="mt-1 font-display text-3xl font-bold text-[#C81E1E]">
                      {criticalCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F7] p-4 border border-[#E5E2DC]">
                    <p className="font-mono text-xs text-[#5C616B]">Verified Fixed</p>
                    <p className="mt-1 font-display text-3xl font-bold text-emerald-700">
                      {resolvedCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F7] p-4 border border-[#E5E2DC]">
                    <p className="font-mono text-xs text-[#5C616B]">Active Squads</p>
                    <p className="mt-1 font-display text-3xl font-bold text-[#16191D]">
                      {teamsCount}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-[#E5E2DC] pt-4">
                  <p className="text-xs font-medium text-[#5C616B]">
                    Supported AI Detection Categories
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {Object.values(CATEGORY_LABELS).map((label) => (
                      <span
                        key={label}
                        className="rounded-md border border-[#E5E2DC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#16191D]"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#C81E1E]">
            01 — End-to-End Lifecycle
          </p>
          <h2 className="mt-2 text-3xl font-bold text-[#16191D] sm:text-4xl">
            From citizen photo to verified public repair.
          </h2>
          <p className="mt-3 text-[#4B505A]">
            No black-box ticketing. Every stage is recorded in an immutable audit timeline visible
            to residents, officers, and maintenance crews.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Capture & Address",
              desc: "Citizens upload photographs, enter structured street/area/landmark details, and drop a precise map pin.",
              icon: Camera,
            },
            {
              step: "02",
              title: "Gemini AI Triage",
              desc: "Gemini 2.5 Flash identifies damage type, severity, and safety risk as an editable recommendation.",
              icon: Sparkles,
            },
            {
              step: "03",
              title: "Radius Clustering",
              desc: "Reports of the same issue within ~250 meters automatically group together so authorities see real demand.",
              icon: Layers,
            },
            {
              step: "04",
              title: "Repair & Verify",
              desc: "Crews upload after-repair photo evidence. Only municipal officers can mark a complaint officially resolved.",
              icon: CheckCircle2,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-[#E5E2DC] bg-white p-6 transition hover:border-[#C81E1E]/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#C81E1E]">{item.step}</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-[#C81E1E]">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#16191D]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B505A]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Public Community Feed Preview */}
      <section className="border-y border-[#E5E2DC] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#C81E1E]">
                02 — Public Civic Feed
              </p>
              <h2 className="mt-2 text-3xl font-bold text-[#16191D] sm:text-4xl">
                Transparent reporting, community amplified.
              </h2>
              <p className="mt-2 max-w-xl text-[#4B505A]">
                All public complaints appear in an Instagram-style feed where anyone can upvote
                visibility, leave updates, and reshare urgent hazards.
              </p>
            </div>
            <Link
              href="/feed"
              className="inline-flex items-center gap-2 rounded-lg bg-[#16191D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C81E1E] transition-colors"
            >
              Open Full Feed
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {recentPublic.map((post) => (
              <div
                key={post.id}
                className="flex flex-col rounded-2xl border border-[#E5E2DC] bg-[#FAF9F7] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#C81E1E]">
                    {post.trackingNumber}
                  </span>
                  <StatusBadge status={post.status} />
                </div>
                <h3 className="mt-3 text-base font-bold text-[#16191D]">{post.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-[#4B505A]">{post.description}</p>
                <div className="mt-3 flex items-center gap-1.5 text-xs text-[#5C616B]">
                  <MapPin className="h-3.5 w-3.5 text-[#C81E1E]" />
                  <span className="truncate">{post.area || post.address}</span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#E5E2DC] pt-3">
                  <SeverityBadge severity={post.severity} />
                  <div className="flex items-center gap-3 text-xs text-[#5C616B]">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" /> {post._count.likes}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="h-3.5 w-3.5" /> {post._count.comments}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Share2 className="h-3.5 w-3.5" /> {post._count.reshares}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Deterministic Priority Scoring */}
      <section id="priority" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#C81E1E]">
              03 — Deterministic Triage
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[#16191D] sm:text-4xl">
              Fair, auditable priority scores — never buried in a prompt.
            </h2>
            <p className="mt-4 text-[#4B505A]">
              FixTrack AI separates computer vision from prioritization. Every complaint receives a
              transparent 0–100 score so municipal officers know why a hazard ranks Critical.
              Officers may override any score with a recorded reason.
            </p>
          </div>
          <div className="lg:col-span-7 space-y-3">
            {[
              { label: "AI-Estimated Severity", pts: 40, pct: "100%" },
              { label: "Public Safety Risk", pts: 25, pct: "62%" },
              { label: "Location & Traffic Impact", pts: 15, pct: "38%" },
              { label: "Nearby Report Frequency", pts: 10, pct: "25%" },
              { label: "Time Pending (Aging)", pts: 10, pct: "25%" },
            ].map((row) => (
              <div
                key={row.label}
                className="rounded-xl border border-[#E5E2DC] bg-white p-4"
              >
                <div className="flex items-center justify-between text-sm font-semibold text-[#16191D]">
                  <span>{row.label}</span>
                  <span className="font-mono text-[#C81E1E]">{row.pts} pts max</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFECE7]">
                  <div
                    className="h-full rounded-full bg-[#C81E1E]"
                    style={{ width: row.pct }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three Role Dashboards */}
      <section className="border-t border-[#E5E2DC] bg-[#16191D] text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-red-400">
              04 — Role-Based Workspaces
            </p>
            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
              Built for every link in the repair chain.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                role: "Citizen",
                href: "/citizen",
                icon: Camera,
                points: [
                  "Structured address + GPS pin wizard",
                  "Live Gemini AI damage & severity detection",
                  "Track personal & clustered neighborhood issues",
                  "Engage in the public community feed",
                ],
              },
              {
                role: "Municipal Officer",
                href: "/municipal",
                icon: MapPin,
                points: [
                  "Review AI detections & approve/reject",
                  "Adjust severity & override priority scores",
                  "Manage duplicate clusters & dispatch squads",
                  "Verify before/after repair photographs",
                ],
              },
              {
                role: "Maintenance Crew",
                href: "/maintenance",
                icon: Wrench,
                points: [
                  "View assigned tasks sorted by urgency",
                  "Direct map navigation to damage sites",
                  "Upload after-repair photo evidence",
                  "Submit work for official officer verification",
                ],
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.role}
                  className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C81E1E] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-xl font-bold">{card.role}</h3>
                  <ul className="mt-4 space-y-2 text-sm text-slate-300">
                    {card.points.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/login"
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-red-400 hover:text-red-300"
                  >
                    Sign in as {card.role} <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#C81E1E]">
            05 — Frequently Asked Questions
          </p>
          <h2 className="mt-2 text-3xl font-bold text-[#16191D]">How FixTrack AI works</h2>
        </div>

        <div className="mt-10 space-y-4">
          {[
            {
              q: "What happens if multiple citizens report the same pothole or leak?",
              a: "FixTrack AI automatically computes distance (~250m radius) and category match. Matching reports are grouped into the same cluster and surfaced together on the Tracking & Clusters page so officers can prioritize high-demand issues.",
            },
            {
              q: "Can maintenance workers close a complaint themselves?",
              a: "No. Crews can update status to In Progress and upload after-repair evidence for verification, but only a municipal officer can mark the complaint officially Resolved.",
            },
            {
              q: "Where is my data stored?",
              a: "Local development uses a SQLite database file (prisma/dev.db). Hosted deployments use a hosted Turso (libSQL) database, and uploaded complaint photographs and repair evidence are stored in the database so they persist on serverless hosting.",
            },
            {
              q: "What if AI detection fails or an image is blurry?",
              a: "AI results are always recommendations, never hard gates. You can edit the detected category, severity, and description before submitting.",
            },
          ].map((faq) => (
            <div key={faq.q} className="rounded-xl border border-[#E5E2DC] bg-white p-6">
              <h3 className="text-base font-bold text-[#16191D]">{faq.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B505A]">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
