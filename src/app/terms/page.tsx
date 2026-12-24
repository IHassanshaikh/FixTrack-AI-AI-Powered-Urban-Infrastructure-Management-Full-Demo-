import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getCurrentUser, getHomeForRole } from "@/lib/auth-helpers";

export default async function TermsPage() {
  const user = await getCurrentUser();
  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      <SiteHeader
        isAuthenticated={Boolean(user)}
        dashboardHref={user ? getHomeForRole(user.role) : undefined}
      />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-red-600">
          Legal
        </p>
        <h1 className="mt-2 text-4xl font-bold text-slate-900">Terms of Service</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-8 text-sm leading-relaxed text-slate-600 shadow-xs">
          <section>
            <h2 className="text-base font-bold text-slate-900">1. Responsible Reporting</h2>
            <p className="mt-1">
              Users agree to submit truthful, accurate infrastructure complaints accompanied by
              authentic photographs taken on-site. Spam, abusive comments, or falsified hazard
              reports may be rejected by municipal officers.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">2. AI Recommendations</h2>
            <p className="mt-1">
              AI-generated detections, severities, and priority scores are automated triage aids —
              not certified civil engineering assessments or emergency dispatch guarantees.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">3. Repair Verification Authority</h2>
            <p className="mt-1">
              Authorized municipal officers hold final decision authority to approve, prioritize,
              assign, reopen, or resolve submitted complaints after reviewing field evidence.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
