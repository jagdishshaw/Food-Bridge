import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import type { FeedSortMode } from "@/lib/domain/distance";
import { notifyNewListingNearby } from "@/lib/notifications/service";
import { checkRateLimit } from "@/lib/rate-limit";
import { createListingSchema, FOOD_TYPES } from "@/lib/validation";
import type { FoodType } from "@/types/domain";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(["donor", "ngo", "admin"]);
    const backend = getBackend();
    const url = new URL(request.url);
    const scope = url.searchParams.get("scope");

    if (user.role === "donor" || scope === "mine") {
      const listings = await backend.listDonorListings(user.id);
      return NextResponse.json({ listings });
    }

    const radiusRaw = Number(url.searchParams.get("radiusKm") ?? 25);
    const radiusKm = Number.isFinite(radiusRaw) && radiusRaw > 0 ? radiusRaw : 25;

    const foodTypeParam = url.searchParams.get("foodType") ?? "all";
    const foodType: FoodType | "all" =
      foodTypeParam !== "all" &&
      (FOOD_TYPES as readonly string[]).includes(foodTypeParam)
        ? (foodTypeParam as FoodType)
        : "all";

    const vegOnly = url.searchParams.get("vegOnly") === "true";
    const minQuantityKg = Number(url.searchParams.get("minQuantityKg") ?? 0) || 0;
    const sortParam = url.searchParams.get("sort");
    const sort: FeedSortMode =
      sortParam === "distance" || sortParam === "urgency"
        ? sortParam
        : "recommended";

    const listings = await backend.listNgoFeed(user, {
      radiusKm,
      foodType,
      vegOnly,
      minQuantityKg,
      sort,
    });

    return NextResponse.json({ listings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(["donor", "admin"]);

    // Basic anti-spam rate limiting: max 8 listings per 10 minutes per donor
    const rl = checkRateLimit(`create-listing:${user.id}`, 8, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit reached. Please wait ${rl.retryAfterSeconds}s before posting another listing.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createListingSchema.parse(body);

    const backend = getBackend();
    const listing = await backend.createListing(user.id, parsed);
    const notifiedCount = await notifyNewListingNearby(backend, listing);

    return NextResponse.json(
      { listing, notifiedNgosCount: notifiedCount },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
