import { requireRole } from "@/lib/auth-helpers";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const CITIZEN_NAV = [
  { href: "/citizen", label: "Overview", icon: "LayoutDashboard" },
  { href: "/feed", label: "Community Feed", icon: "Newspaper" },
  { href: "/track", label: "Track & Clusters", icon: "Search" },
  { href: "/citizen/report", label: "Report Problem", icon: "PlusCircle" },
  { href: "/citizen/complaints", label: "My Complaints", icon: "FileText" },
  { href: "/citizen/map", label: "Issue Map", icon: "MapPin" },
  { href: "/citizen/profile", label: "Profile", icon: "User" },
];

export default async function CitizenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("CITIZEN");
  return (
    <DashboardShell
      role="CITIZEN"
      userName={user.name ?? "Citizen"}
      userEmail={user.email ?? ""}
      navItems={CITIZEN_NAV}
    >
      {children}
    </DashboardShell>
  );
}
