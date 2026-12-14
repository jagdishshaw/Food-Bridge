import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import { notifyListingCollected } from "@/lib/notifications/service";
import { collectListingSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAuth(["donor", "ngo", "admin"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = collectListingSchema.parse(body);

    const backend = getBackend();
    const listing = await backend.confirmCollection(
      id,
      actor.id,
      parsed.actualQuantity
    );

    const donor = await backend.getProfileById(listing.donorId);
    const ngo = listing.claimedBy
      ? await backend.getProfileById(listing.claimedBy)
      : null;

    if (donor) {
      await notifyListingCollected(backend, listing, donor, ngo);
    }

    return NextResponse.json({ listing });
  } catch (err) {
    return handleApiError(err);
  }
}
