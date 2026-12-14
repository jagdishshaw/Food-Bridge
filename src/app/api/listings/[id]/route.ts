import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import { AppError } from "@/lib/backend/errors";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(["donor", "ngo", "admin"]);
    const { id } = await context.params;
    const backend = getBackend();
    const listing = await backend.getListingById(id);
    if (!listing) throw new AppError(404, "Listing not found.");
    return NextResponse.json({ listing });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(["donor", "admin"]);
    const { id } = await context.params;
    const backend = getBackend();
    const listing = await backend.removeOrCancelListing(
      id,
      user.id,
      user.role === "admin"
    );
    return NextResponse.json({ listing });
  } catch (err) {
    return handleApiError(err);
  }
}
