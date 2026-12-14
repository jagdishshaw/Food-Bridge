import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import { verifyUserSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(["admin"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = verifyUserSchema.parse(body);

    const backend = getBackend();
    const user = await backend.setUserVerified(id, parsed.verified);
    return NextResponse.json({ user });
  } catch (err) {
    return handleApiError(err);
  }
}
