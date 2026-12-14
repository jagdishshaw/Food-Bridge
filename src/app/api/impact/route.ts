import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";

export async function GET() {
  try {
    const backend = getBackend();
    const stats = await backend.getImpactStats();
    return NextResponse.json(stats);
  } catch (err) {
    return handleApiError(err);
  }
}
