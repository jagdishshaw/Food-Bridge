import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";

export async function GET() {
  try {
    const ngo = await requireAuth(["ngo", "admin"]);
    const backend = getBackend();
    const claims = await backend.listNgoClaims(ngo.id);
    return NextResponse.json({ claims });
  } catch (err) {
    return handleApiError(err);
  }
}
