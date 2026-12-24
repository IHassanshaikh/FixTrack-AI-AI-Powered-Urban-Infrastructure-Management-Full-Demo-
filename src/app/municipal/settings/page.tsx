import { requireRole } from "@/lib/auth-helpers";
import { PageHeader } from "@/components/shared/page-header";

export default async function MunicipalSettingsPage() {
  await requireRole("MUNICIPAL");
  const aiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const databaseUrl =
    process.env.TURSO_MAIN_DATABASE_URL ||
    process.env.TURSO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    "";
  const usingHostedDatabase =
    Boolean(process.env.TURSO_MAIN_DATABASE_URL || process.env.TURSO_DATABASE_URL) ||
    databaseUrl.startsWith("libsql://") ||
    databaseUrl.startsWith("https://");
  let databaseHost = "";
  try {
    databaseHost = new URL(databaseUrl.replace(/^libsql:\/\//, "https://")).hostname;
  } catch {
    databaseHost = "";
  }
  const usingDeploymentBranch = databaseHost.startsWith("dpl-");

  return (
    <div>
      <PageHeader
        title="System Settings"
        description="Runtime configuration overview for FixTrack AI."
      />
      <div className="max-w-2xl space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">Database Storage</h3>
          <p className="mt-1 text-sm text-slate-600">
            {usingDeploymentBranch ? (
              <>
                Connected to a per-deployment Turso branch. Live data written now will reset on
                the next deployment. Set{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                  TURSO_MAIN_DATABASE_URL
                </code>{" "}
                and{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                  TURSO_MAIN_AUTH_TOKEN
                </code>{" "}
                in Vercel Production to use the persistent main database.
              </>
            ) : usingHostedDatabase ? (
              <>
                Hosted Turso (libSQL) database with persistent serverless storage for complaints,
                evidence photos, and audit history.
              </>
            ) : (
              <>
                Local SQLite database at{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">prisma/dev.db</code>.
              </>
            )}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">AI Infrastructure Vision Engine</h3>
          <p className="mt-1 text-sm text-slate-600">
            Model: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{modelName}</code>
          </p>
          <p className="mt-1 text-sm">
            API Key status:{" "}
            {aiConfigured ? (
              <span className="font-semibold text-emerald-600">Configured</span>
            ) : (
              <span className="font-semibold text-amber-600">
                Not set (manual fallback active — add GEMINI_API_KEY to .env)
              </span>
            )}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">Priority Engine Weights</h3>
          <ul className="mt-2 space-y-1 text-xs text-slate-600">
            <li>• AI-estimated severity: max 40 pts</li>
            <li>• Public safety risk: max 25 pts</li>
            <li>• Location impact: max 15 pts</li>
            <li>• Complaint frequency: max 10 pts</li>
            <li>• Time pending: max 10 pts</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
