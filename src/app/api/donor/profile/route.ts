import { NextResponse } from "next/server";
import { getDonorProfile, saveDonorProfile } from "@/lib/db/donor-profile";
import { profileRequestSchema } from "@/lib/donor-profile";
import { donorIdFromCookie } from "@/lib/donor-cookie";

export const dynamic = "force-dynamic";

/** The donor's archetype and buildings, or `null` before the utopia intro (which then shows). */
export async function GET() {
  try {
    return NextResponse.json({ data: await getDonorProfile(await donorIdFromCookie()) });
  } catch (err) {
    console.error("GET /api/donor/profile failed", err);
    return NextResponse.json(
      { error: { code: "profile_unavailable", message: "Could not load your archetype." } },
      { status: 500 },
    );
  }
}

/** Finishing (or retaking) the intro. The archetype is derived on the server from the buildings. */
export async function PUT(request: Request) {
  const body = profileRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "Place all five buildings first." } },
      { status: 400 },
    );
  }
  try {
    return NextResponse.json({ data: await saveDonorProfile(await donorIdFromCookie(), body.data.buildings) });
  } catch (err) {
    console.error("PUT /api/donor/profile failed", err);
    return NextResponse.json(
      { error: { code: "profile_save_failed", message: "Could not save your archetype." } },
      { status: 500 },
    );
  }
}
