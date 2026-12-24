import { requireRole } from "@/lib/auth-helpers";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const MAINTENANCE_NAV = [
  { href: "/maintenance", label: "Overview", icon: "LayoutDashboard" },
  { href: "/feed", label: "Community Feed", icon: "Newspaper" },
  { href: "/track", label: "Track & Clusters", icon: "Search" },
  { href: "/maintenance/tasks", label: "Assigned Tasks", icon: "Wrench" },
  { href: "/maintenance/map", label: "Task Map", icon: "MapPin" },
  { href: "/maintenance/history", label: "Completed Work", icon: "History" },
  { href: "/maintenance/profile", label: "Profile", icon: "User" },
];

export default async function MaintenanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("MAINTENANCE");
  return (
    <DashboardShell
      role="MAINTENANCE"
      userName={user.name ?? "Worker"}
      userEmail={user.email ?? ""}
      navItems={MAINTENANCE_NAV}
    >
      {children}
    </DashboardShell>
  );
}
