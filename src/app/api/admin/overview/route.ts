import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";

export async function GET() {
  try {
    await requireAuth(["admin"]);
    const backend = getBackend();
    const overview = await backend.getAdminOverview();
    return NextResponse.json(overview);
  } catch (err) {
    return handleApiError(err);
  }
}
