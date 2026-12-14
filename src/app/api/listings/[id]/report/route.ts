import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import { reportSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAuth(["donor", "ngo", "admin"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = reportSchema.parse(body);

    const backend = getBackend();
    const report = await backend.createReport(id, actor.id, {
      rating: parsed.rating ?? null,
      reason: parsed.reason,
      details: parsed.details ?? null,
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
