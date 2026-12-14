import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import { notifyListingClaimed } from "@/lib/notifications/service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ngo = await requireAuth(["ngo"]);
    const { id } = await context.params;
    const backend = getBackend();
    const listing = await backend.claimListing(id, ngo.id);

    const donor = await backend.getProfileById(listing.donorId);
    if (donor) {
      await notifyListingClaimed(backend, listing, donor, ngo);
    }

    return NextResponse.json({ listing });
  } catch (err) {
    return handleApiError(err);
  }
}
