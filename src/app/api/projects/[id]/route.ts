import { NextResponse } from "next/server";
import { getProjectDetails } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const data = await getProjectDetails(id);
    if (!data) {
      return NextResponse.json({ error: { code: "project_not_found", message: "No details for this project." } }, { status: 404 });
    }
    return NextResponse.json({ data });
  } catch (err) {
    console.error(`GET /api/projects/${id} failed`, err);
    return NextResponse.json(
      { error: { code: "project_details_unavailable", message: "Could not load the project." } },
      { status: 500 },
    );
  }
}
