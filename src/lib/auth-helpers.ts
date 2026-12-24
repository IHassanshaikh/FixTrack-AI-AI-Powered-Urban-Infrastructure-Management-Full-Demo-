import { redirect } from "next/navigation";
import { auth } from "./auth";
import { ROLE_HOME, type UserRole } from "./constants";

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

export async function requireRole(allowed: UserRole | UserRole[]) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const roles = Array.isArray(allowed) ? allowed : [allowed];
  if (!roles.includes(user.role as UserRole)) {
    redirect("/unauthorized");
  }
  return user;
}

export function getHomeForRole(role: string) {
  return ROLE_HOME[role] ?? "/login";
}
