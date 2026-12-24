import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { ROLE_LABELS } from "@/lib/constants";

export default async function MaintenanceProfilePage() {
  const sessionUser = await requireRole("MAINTENANCE");
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    include: { team: true },
  });

  return (
    <div>
      <PageHeader title="Worker Profile" description="Your maintenance squad assignment and contact details." />
      <div className="max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Name</p>
          <p className="text-base font-semibold text-slate-900">{user?.name}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Email</p>
          <p className="text-sm text-slate-800">{user?.email}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Role</p>
          <p className="text-sm font-medium text-red-700">{ROLE_LABELS[user?.role ?? "MAINTENANCE"]}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Assigned Squad</p>
          <p className="text-sm text-slate-800">{user?.team?.name ?? "Unassigned"}</p>
        </div>
      </div>
    </div>
  );
}
