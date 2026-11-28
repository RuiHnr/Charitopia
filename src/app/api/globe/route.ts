import { NextResponse } from "next/server";
import { getGlobeData } from "@/lib/db/queries";

// Read the DB per request; it must not be prerendered at build time.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getGlobeData();
    return NextResponse.json({ data });
  } catch (err) {
    console.error("GET /api/globe failed", err);
    return NextResponse.json(
      { error: { code: "globe_data_unavailable", message: "Could not load projects." } },
      { status: 500 },
    );
  }
}
