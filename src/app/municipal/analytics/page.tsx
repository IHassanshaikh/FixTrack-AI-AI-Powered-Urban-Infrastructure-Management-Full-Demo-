import { requireRole } from "@/lib/auth-helpers";
import { getMunicipalAnalytics } from "@/lib/analytics/analytics-service";
import { PageHeader } from "@/components/shared/page-header";
import { CategoryBarChart, SeverityPieChart } from "@/components/analytics/charts";

export default async function MunicipalAnalyticsPage() {
  await requireRole("MUNICIPAL");
  const analytics = await getMunicipalAnalytics();

  return (
    <div>
      <PageHeader
        title="Infrastructure Analytics"
        description="Live statistics queried directly from the local SQLite database."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-slate-900">By Category</h2>
          <CategoryBarChart data={analytics.byCategory} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-slate-900">By Severity</h2>
          <SeverityPieChart data={analytics.bySeverity} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <h2 className="mb-3 text-sm font-bold text-slate-900">By Status</h2>
          <CategoryBarChart data={analytics.byStatus} />
        </div>
      </div>
    </div>
  );
}
