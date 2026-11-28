import { NextResponse } from "next/server";
import { sendDonations } from "@/lib/db/donors";
import { donationRequestSchema } from "@/lib/donations";
import { donorIdFromCookie } from "@/lib/donor-cookie";

const MESSAGES = {
  invalid_request: "That donation doesn't look right.",
  insufficient_balance: "Your wallet doesn't cover this donation.",
  unknown_target: "One of these projects or organizations is no longer available.",
} as const;

const fail = (code: keyof typeof MESSAGES, status: number) =>
  NextResponse.json({ error: { code, message: MESSAGES[code] } }, { status });

export async function POST(request: Request) {
  const body = donationRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail("invalid_request", 400);

  try {
    const result = await sendDonations(await donorIdFromCookie(), body.data);
    if (!result.ok) return fail(result.code, result.code === "insufficient_balance" ? 409 : 422);
    return NextResponse.json({ data: result.state }, { status: 201 });
  } catch (err) {
    console.error("POST /api/donations failed", err);
    return NextResponse.json(
      { error: { code: "send_failed", message: "Your donation couldn't be sent." } },
      { status: 500 },
    );
  }
}
