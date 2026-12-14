import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";

export async function GET() {
  try {
    const backend = getBackend();
    const user = await backend.getCurrentUser();
    return NextResponse.json({ user });
  } catch (err) {
    return handleApiError(err);
  }
}
