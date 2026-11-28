import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { getImpact } from "@/lib/db/impact";
import { donorIdFromCookie } from "@/lib/donor-cookie";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const donorId = await donorIdFromCookie();
    const data = await db.transaction((tx) => getImpact(tx, donorId), { behavior: "deferred" });
    return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/impact failed", error);
    return NextResponse.json({ error: { code: "impact_unavailable", message: "We couldn't load your impact. Please try again." } }, { status: 500 });
  }
}
