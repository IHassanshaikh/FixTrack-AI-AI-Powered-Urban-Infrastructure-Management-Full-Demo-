import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getCurrentUser, getHomeForRole } from "@/lib/auth-helpers";

export default async function PrivacyPage() {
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
        <h1 className="mt-2 text-4xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-8 text-sm leading-relaxed text-slate-600 shadow-xs">
          <section>
            <h2 className="text-base font-bold text-slate-900">1. Data Storage</h2>
            <p className="mt-1">
              Locally, FixTrack AI uses an SQLite database (<code>prisma/dev.db</code>). Hosted
              deployments use a hosted Turso (libSQL) database and store uploaded complaint
              photographs and repair evidence in the database.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">2. Public Feed Visibility</h2>
            <p className="mt-1">
              When citizens enable the &ldquo;Publish to Community Feed&rdquo; option, the report title,
              description, category, location area, photographs, and status updates are displayed
              publicly so community members can engage and track resolution.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">3. Account Security</h2>
            <p className="mt-1">
              Passwords are encrypted using bcrypt hashing. Contact preferences, phone numbers, and
              email addresses are never shown publicly on the community feed.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">4. AI Image Processing</h2>
            <p className="mt-1">
              When AI detection is triggered, the uploaded image is sent securely server-side to the
              configured Gemini Vision API solely to suggest category, severity, and safety risk.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
