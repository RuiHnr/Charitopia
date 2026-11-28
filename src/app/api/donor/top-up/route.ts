import { NextResponse } from "next/server";
import { topUpWallet } from "@/lib/db/donors";
import { donorIdFromCookie } from "@/lib/donor-cookie";

/** The fake "Top up": demo money only, no payment. */
export async function POST() {
  try {
    return NextResponse.json({ data: await topUpWallet(await donorIdFromCookie()) });
  } catch (err) {
    console.error("POST /api/donor/top-up failed", err);
    return NextResponse.json(
      { error: { code: "top_up_failed", message: "Could not top up your wallet." } },
      { status: 500 },
    );
  }
}
