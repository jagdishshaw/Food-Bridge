import { getEmailProvider } from "./index";
import type { FoodBridgeBackend } from "@/lib/backend/types";
import type { ListingWithContext, Profile } from "@/types/domain";
import { APP_CONFIG } from "@/lib/config";
import { FOOD_TYPE_LABELS } from "@/lib/validation";

async function dispatchAndLog(
  backend: FoodBridgeBackend,
  params: {
    recipientId: string | null;
    recipientEmail: string;
    listingId: string;
    eventType: "listing_posted" | "listing_claimed" | "listing_cancelled" | "listing_collected";
    subject: string;
    text: string;
    html: string;
    payload: Record<string, unknown>;
  }
): Promise<void> {
  const provider = getEmailProvider();
  const result = await provider.send({
    to: params.recipientEmail,
    subject: params.subject,
    text: params.text,
    html: params.html,
    eventType: params.eventType,
    listingId: params.listingId,
    recipientId: params.recipientId,
    payload: params.payload,
  });

  await backend.logNotification({
    recipientId: params.recipientId,
    recipientEmail: params.recipientEmail,
    listingId: params.listingId,
    eventType: params.eventType,
    provider: result.provider,
    status: result.status,
    subject: params.subject,
    payload: params.payload,
    errorMessage: result.errorMessage ?? null,
  });
}

export async function notifyNewListingNearby(
  backend: FoodBridgeBackend,
  listing: ListingWithContext
): Promise<number> {
  const nearbyNgos = await backend.listNearbyVerifiedNgos(
    listing.lat,
    listing.lng,
    APP_CONFIG.nearbyNotifyRadiusKm
  );

  const foodLabel = FOOD_TYPE_LABELS[listing.foodType] ?? listing.foodType;
  const vegLabel = listing.vegFlag ? "Vegetarian" : "Non-Vegetarian";

  await Promise.all(
    nearbyNgos.map((ngo) =>
      dispatchAndLog(backend, {
        recipientId: ngo.id,
        recipientEmail: ngo.email,
        listingId: listing.id,
        eventType: "listing_posted",
        subject: `[FoodBridge] Surplus ${listing.title} (${listing.quantity} ${listing.unit}) ${ngo.distanceKm} km away`,
        text: `Hi ${ngo.contactName},\n\n${listing.donorOrgName} just posted surplus food ${ngo.distanceKm} km from ${ngo.orgName}:\n- Item: ${listing.title} (${foodLabel}, ${vegLabel})\n- Quantity: ${listing.quantity} ${listing.unit}\n- Pickup: ${listing.pickupAddress}\n- Safe until: ${new Date(listing.safeUntil).toLocaleString()}\n\nLog in to FoodBridge to claim it before it expires.`,
        html: `<p>Hi ${ngo.contactName},</p><p><strong>${listing.donorOrgName}</strong> posted surplus food <strong>${ngo.distanceKm} km</strong> from ${ngo.orgName}:</p><ul><li><strong>Item:</strong> ${listing.title} (${foodLabel}, ${vegLabel})</li><li><strong>Quantity:</strong> ${listing.quantity} ${listing.unit}</li><li><strong>Pickup:</strong> ${listing.pickupAddress}</li><li><strong>Safe until:</strong> ${new Date(listing.safeUntil).toLocaleString()}</li></ul><p>Open FoodBridge to claim this donation before it expires.</p>`,
        payload: {
          distanceKm: ngo.distanceKm,
          donorOrgName: listing.donorOrgName,
          quantity: listing.quantity,
          unit: listing.unit,
        },
      })
    )
  );

  return nearbyNgos.length;
}

export async function notifyListingClaimed(
  backend: FoodBridgeBackend,
  listing: ListingWithContext,
  donor: Profile,
  ngo: Profile
): Promise<void> {
  await dispatchAndLog(backend, {
    recipientId: donor.id,
    recipientEmail: donor.email,
    listingId: listing.id,
    eventType: "listing_claimed",
    subject: `[FoodBridge] Your donation "${listing.title}" was claimed by ${ngo.orgName}`,
    text: `Hi ${donor.contactName},\n\nGreat news! ${ngo.orgName} (verified NGO) has claimed "${listing.title}".\nNGO Contact: ${ngo.contactName} (${ngo.phone})\nPickup window: ${new Date(listing.pickupWindowStart).toLocaleTimeString()} - ${new Date(listing.pickupWindowEnd).toLocaleTimeString()}\n\nThank you for preventing food waste!`,
    html: `<p>Hi ${donor.contactName},</p><p><strong>${ngo.orgName}</strong> (verified NGO) has claimed <strong>${listing.title}</strong>.</p><ul><li><strong>NGO Contact:</strong> ${ngo.contactName} (${ngo.phone})</li><li><strong>Pickup window:</strong> ${new Date(listing.pickupWindowStart).toLocaleTimeString()} - ${new Date(listing.pickupWindowEnd).toLocaleTimeString()}</li></ul>`,
    payload: {
      ngoId: ngo.id,
      ngoOrgName: ngo.orgName,
      ngoPhone: ngo.phone,
    },
  });
}

export async function notifyClaimCancelled(
  backend: FoodBridgeBackend,
  listing: ListingWithContext,
  donor: Profile,
  ngo: Profile
): Promise<void> {
  await dispatchAndLog(backend, {
    recipientId: donor.id,
    recipientEmail: donor.email,
    listingId: listing.id,
    eventType: "listing_cancelled",
    subject: `[FoodBridge] Claim cancelled on "${listing.title}" — listing is Available again`,
    text: `Hi ${donor.contactName},\n\n${ngo.orgName} had to cancel their claim on "${listing.title}". Your listing is now back in the Available feed for nearby NGOs.`,
    html: `<p>Hi ${donor.contactName},</p><p><strong>${ngo.orgName}</strong> cancelled their claim on <strong>${listing.title}</strong>. Your listing is now back in the Available feed for other verified NGOs nearby.</p>`,
    payload: {
      ngoId: ngo.id,
      ngoOrgName: ngo.orgName,
    },
  });
}

export async function notifyListingCollected(
  backend: FoodBridgeBackend,
  listing: ListingWithContext,
  donor: Profile,
  ngo: Profile | null
): Promise<void> {
  await dispatchAndLog(backend, {
    recipientId: donor.id,
    recipientEmail: donor.email,
    listingId: listing.id,
    eventType: "listing_collected",
    subject: `[FoodBridge] Collection confirmed for "${listing.title}"`,
    text: `Hi ${donor.contactName},\n\nCollection has been confirmed for "${listing.title}"${ngo ? ` by ${ngo.orgName}` : ""}.\nActual quantity recorded: ${listing.actualQuantity ?? listing.quantity} ${listing.unit}.\n\nYour impact is now live on the FoodBridge dashboard!`,
    html: `<p>Hi ${donor.contactName},</p><p>Collection is confirmed for <strong>${listing.title}</strong>${ngo ? ` with <strong>${ngo.orgName}</strong>` : ""}.</p><p><strong>Actual quantity recorded:</strong> ${listing.actualQuantity ?? listing.quantity} ${listing.unit}.</p>`,
    payload: {
      actualQuantity: listing.actualQuantity,
      unit: listing.unit,
      ngoOrgName: ngo?.orgName ?? null,
    },
  });
}
