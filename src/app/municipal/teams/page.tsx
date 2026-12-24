import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { CATEGORY_LABELS } from "@/lib/constants";

export default async function MunicipalTeamsPage() {
  await requireRole("MUNICIPAL");
  const teams = await prisma.team.findMany({
    include: {
      members: { select: { id: true, name: true, email: true } },
      _count: { select: { assignments: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Maintenance Teams"
        description="Active field squads available for infrastructure dispatch."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((t) => (
          <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">{t.name}</h3>
                <p className="text-xs font-medium text-red-600">
                  {CATEGORY_LABELS[t.specialty as keyof typeof CATEGORY_LABELS] ?? t.specialty}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                {t.status}
              </span>
            </div>
            {t.description && <p className="mt-2 text-sm text-slate-600">{t.description}</p>}
            <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <strong>{t.members.length}</strong> member{t.members.length === 1 ? "" : "s"} •{" "}
              <strong>{t._count.assignments}</strong> total assignment
              {t._count.assignments === 1 ? "" : "s"} • {t.phone || "No phone"}
            </div>
            {t.members.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {t.members.map((m) => (
                  <span
                    key={m.id}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                  >
                    {m.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
