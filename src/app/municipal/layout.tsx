import { requireRole } from "@/lib/auth-helpers";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const MUNICIPAL_NAV = [
  { href: "/municipal", label: "Overview", icon: "LayoutDashboard" },
  { href: "/feed", label: "Community Feed", icon: "Newspaper" },
  { href: "/track", label: "Track & Clusters", icon: "Search" },
  { href: "/municipal/complaints", label: "All Complaints", icon: "FileText" },
  { href: "/municipal/priority", label: "High Priority", icon: "Flame" },
  { href: "/municipal/map", label: "Live Map", icon: "MapPin" },
  { href: "/municipal/teams", label: "Teams", icon: "Users" },
  { href: "/municipal/assignments", label: "Assignments", icon: "ClipboardList" },
  { href: "/municipal/analytics", label: "Analytics", icon: "BarChart3" },
  { href: "/municipal/users", label: "Users", icon: "User" },
  { href: "/municipal/settings", label: "Settings", icon: "Settings" },
];

export default async function MunicipalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("MUNICIPAL");
  return (
    <DashboardShell
      role="MUNICIPAL"
      userName={user.name ?? "Officer"}
      userEmail={user.email ?? ""}
      navItems={MUNICIPAL_NAV}
    >
      {children}
    </DashboardShell>
  );
}
