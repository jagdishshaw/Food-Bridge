const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle distance in kilometers using the Haversine formula.
 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const clamped = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clamped), Math.sqrt(1 - clamped));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export type FeedSortMode = "recommended" | "distance" | "urgency";

export interface LocatableListing {
  lat: number;
  lng: number;
  safeUntil: string;
}

/**
 * Filters items within `radiusKm` of (originLat, originLng) and sorts by
 * combined urgency+distance ("recommended"), closest distance, or earliest expiry.
 */
export function filterAndSortByDistance<T extends LocatableListing>(
  items: T[],
  originLat: number,
  originLng: number,
  radiusKm: number,
  sortMode: FeedSortMode = "recommended",
  now: Date = new Date()
): Array<T & { distanceKm: number }> {
  const nowMs = now.getTime();

  const withDistance = items
    .map((item) => ({
      ...item,
      distanceKm: haversineKm(originLat, originLng, item.lat, item.lng),
    }))
    .filter((item) => item.distanceKm <= radiusKm);

  withDistance.sort((a, b) => {
    if (sortMode === "distance") {
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return new Date(a.safeUntil).getTime() - new Date(b.safeUntil).getTime();
    }

    if (sortMode === "urgency") {
      const diff = new Date(a.safeUntil).getTime() - new Date(b.safeUntil).getTime();
      if (diff !== 0) return diff;
      return a.distanceKm - b.distanceKm;
    }

    // Combined urgency + distance score: each hour remaining adds 4 km of penalty,
    // so urgent nearby donations rise to the top of the NGO feed.
    const aHours = Math.max(0, (new Date(a.safeUntil).getTime() - nowMs) / 3_600_000);
    const bHours = Math.max(0, (new Date(b.safeUntil).getTime() - nowMs) / 3_600_000);
    const aScore = aHours * 4 + a.distanceKm;
    const bScore = bHours * 4 + b.distanceKm;
    return aScore - bScore;
  });

  return withDistance;
}
