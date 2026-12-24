import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export default async function CitizenProfilePage() {
  const sessionUser = await requireRole("CITIZEN");
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    include: { _count: { select: { complaints: true } } },
  });

  return (
    <div>
      <PageHeader title="My Profile" description="Manage your citizen account details." />
      <div className="max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Full Name</p>
          <p className="text-base font-semibold text-slate-900">{user?.name}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Email</p>
          <p className="text-sm text-slate-800">{user?.email}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Phone</p>
          <p className="text-sm text-slate-800">{user?.phone || "Not provided"}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Role</p>
          <p className="text-sm text-red-700 font-medium">{ROLE_LABELS[user?.role ?? "CITIZEN"]}</p>
        </div>
        <div className="border-t border-slate-100 pt-4 text-xs text-slate-500">
          Member since {user ? formatDate(user.createdAt) : "—"} • {user?._count.complaints ?? 0}{" "}
          complaints submitted
        </div>
      </div>
    </div>
  );
}
