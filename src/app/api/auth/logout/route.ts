import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";

export async function POST() {
  try {
    const backend = getBackend();
    await backend.logout();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
