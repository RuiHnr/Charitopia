import { NextResponse } from "next/server";
import { getDonorState, resetDonor } from "@/lib/db/donors";
import { donorIdFromCookie } from "@/lib/donor-cookie";

export const dynamic = "force-dynamic";

const unavailable = () =>
  NextResponse.json(
    { error: { code: "donor_unavailable", message: "Could not load your wallet." } },
    { status: 500 },
  );

export async function GET() {
  try {
    return NextResponse.json({ data: await getDonorState(await donorIdFromCookie()) });
  } catch (err) {
    console.error("GET /api/donor failed", err);
    return unavailable();
  }
}

/** The hidden demo reset (triple-click on the logo). */
export async function DELETE() {
  try {
    return NextResponse.json({ data: await resetDonor(await donorIdFromCookie()) });
  } catch (err) {
    console.error("DELETE /api/donor failed", err);
    return unavailable();
  }
}
