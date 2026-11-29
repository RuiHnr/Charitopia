import { NextResponse } from "next/server";
import { getPaidDonations } from "@/lib/db/donors";
import { donorIdFromCookie } from "@/lib/donor-cookie";

export const dynamic = "force-dynamic";

/** The donor's paid donations with their send time: the client groups them into receipts. */
export async function GET() {
  try {
    return NextResponse.json({ data: await getPaidDonations(await donorIdFromCookie()) });
  } catch (err) {
    console.error("GET /api/donor/receipts failed", err);
    return NextResponse.json(
      { error: { code: "receipts_unavailable", message: "Could not load your receipts." } },
      { status: 500 },
    );
  }
}
