import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";

const resolveSchema = z.object({ resolved: z.boolean() });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(["admin"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = resolveSchema.parse(body);

    const backend = getBackend();
    const report = await backend.resolveReport(id, parsed.resolved);
    return NextResponse.json({ report });
  } catch (err) {
    return handleApiError(err);
  }
}
