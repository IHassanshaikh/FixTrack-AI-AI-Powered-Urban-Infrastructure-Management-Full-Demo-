import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { ROLE_HOME } from "@/lib/constants";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isCitizenRoute = pathname.startsWith("/citizen");
  const isMunicipalRoute = pathname.startsWith("/municipal");
  const isMaintenanceRoute = pathname.startsWith("/maintenance");

  if (!isCitizenRoute && !isMunicipalRoute && !isMaintenanceRoute) {
    return NextResponse.next();
  }

  // On HTTPS deployments (Vercel, etc.) Auth.js stores the session in the
  // `__Secure-authjs.session-token` cookie. Local HTTP dev uses the
  // non-prefixed cookie, so pick the matching name for the request protocol.
  const isSecure =
    req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie: isSecure,
  });

  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = String(token.role || "");

  if (isCitizenRoute && role !== "CITIZEN") {
    return NextResponse.redirect(new URL(ROLE_HOME[role] ?? "/unauthorized", req.url));
  }
  if (isMunicipalRoute && role !== "MUNICIPAL") {
    return NextResponse.redirect(new URL(ROLE_HOME[role] ?? "/unauthorized", req.url));
  }
  if (isMaintenanceRoute && role !== "MAINTENANCE") {
    return NextResponse.redirect(new URL(ROLE_HOME[role] ?? "/unauthorized", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/citizen/:path*", "/municipal/:path*", "/maintenance/:path*"],
};
