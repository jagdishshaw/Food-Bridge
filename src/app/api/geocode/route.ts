import { NextResponse } from "next/server";

interface GeocodePlace {
  displayName: string;
  lat: number;
  lng: number;
}

const BENGALURU_PRESETS: GeocodePlace[] = [
  { displayName: "Koramangala 4th Block, Bengaluru, Karnataka", lat: 12.9352, lng: 77.6245 },
  { displayName: "Indiranagar 100 Feet Road, Bengaluru, Karnataka", lat: 12.9784, lng: 77.6408 },
  { displayName: "Jayanagar 4th Block, Bengaluru, Karnataka", lat: 12.9299, lng: 77.5824 },
  { displayName: "Malleswaram, Bengaluru, Karnataka", lat: 13.0055, lng: 77.5692 },
  { displayName: "HSR Layout Sector 1, Bengaluru, Karnataka", lat: 12.9121, lng: 77.6446 },
  { displayName: "Whitefield ITPL Main Rd, Bengaluru, Karnataka", lat: 12.9698, lng: 77.7499 },
  { displayName: "MG Road, Shivajinagar, Bengaluru, Karnataka", lat: 12.9756, lng: 77.6066 },
  { displayName: "Electronic City Phase 1, Bengaluru, Karnataka", lat: 12.8452, lng: 77.6602 },
];

const geocodeCache = new Map<string, { expiresAt: number; results: GeocodePlace[] }>();

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const cacheKey = q.toLowerCase();
  const cached = geocodeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ results: cached.results });
  }

  try {
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(nominatimUrl, {
      headers: {
        "User-Agent": "FoodBridgePilot/1.0 (contact@foodbridge.local)",
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = (await res.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
      }>;
      const results: GeocodePlace[] = data.map((item) => ({
        displayName: item.display_name,
        lat: Number(item.lat),
        lng: Number(item.lon),
      }));
      if (results.length > 0) {
        geocodeCache.set(cacheKey, {
          expiresAt: Date.now() + 5 * 60 * 1000,
          results,
        });
        return NextResponse.json({ results });
      }
    }
  } catch {
    // Fall back to curated Bengaluru landmarks when offline or rate-limited
  }

  const fallback = BENGALURU_PRESETS.filter((p) =>
    p.displayName.toLowerCase().includes(cacheKey)
  );
  return NextResponse.json({
    results: fallback.length > 0 ? fallback : BENGALURU_PRESETS.slice(0, 4),
    fallback: true,
  });
}
