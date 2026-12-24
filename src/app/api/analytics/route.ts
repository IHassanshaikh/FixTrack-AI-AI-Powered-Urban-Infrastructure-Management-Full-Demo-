import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getMunicipalAnalytics } from "@/lib/analytics/analytics-service";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "MUNICIPAL") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const analytics = await getMunicipalAnalytics();
  return NextResponse.json(analytics);
}
