import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getCurrentUser, getHomeForRole } from "@/lib/auth-helpers";
import { ShieldCheck, Sparkles, Users, Database } from "lucide-react";

export default async function AboutPage() {
  const user = await getCurrentUser();
  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      <SiteHeader
        isAuthenticated={Boolean(user)}
        dashboardHref={user ? getHomeForRole(user.role) : undefined}
      />
      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-red-600">
          About FixTrack AI
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Making municipal infrastructure accountable to every citizen.
        </h1>
        <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
          FixTrack AI bridges the gap between residents who spot everyday infrastructure failures
          and the municipal teams responsible for fixing them. Instead of burying complaints inside
          disconnected ticketing silos, every report becomes a structured, trackable public record
          backed by AI visual triage and officer-verified completion evidence.
        </p>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {[
            {
              icon: Sparkles,
              title: "AI-Assisted, Human-Verified",
              desc: "Gemini 2.5 Flash helps classify damage, estimate severity, and flag safety risks — while municipal officers retain final decision authority.",
            },
            {
              icon: Users,
              title: "Community Powered",
              desc: "Public reports appear in an interactive feed where neighbors can upvote urgency, comment updates, and reshare tracking links.",
            },
            {
              icon: ShieldCheck,
              title: "Strict Role Separation",
              desc: "Citizens report and track, crews execute and upload after-repair photos, and only municipal officers can officially close complaints.",
            },
            {
              icon: Database,
              title: "Reliable Persistence",
              desc: "Built on a Prisma-backed database (SQLite locally, Turso/libSQL when hosted) with deterministic priority scoring and complete status audit history.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
