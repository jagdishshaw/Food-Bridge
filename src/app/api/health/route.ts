import { NextResponse } from "next/server";
import { getBackendMode } from "@/lib/config";
import { getBackend } from "@/lib/backend";

export async function GET() {
  const backend = getBackend();
  const impact = await backend.getImpactStats();
  return NextResponse.json({
    ok: true,
    mode: getBackendMode(),
    activeListings: impact.activeListingsCount,
  });
}
