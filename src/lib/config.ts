function parsePositiveNumber(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const APP_CONFIG = {
  appName: "FoodBridge",
  mealWeightKg: parsePositiveNumber(process.env.NEXT_PUBLIC_MEAL_WEIGHT_KG, 0.4),
  co2PerKg: parsePositiveNumber(process.env.NEXT_PUBLIC_CO2_PER_KG, 2.5),
  maxSafeHours: parsePositiveNumber(process.env.NEXT_PUBLIC_MAX_SAFE_HOURS, 6),
  nearbyNotifyRadiusKm: 25,
  defaultCityCenter: {
    lat: 12.9716,
    lng: 77.5946,
    name: "Bengaluru, India",
  },
} as const;

export type BackendMode = "local" | "supabase";

export function getBackendMode(): BackendMode {
  const override = process.env.FOODBRIDGE_BACKEND?.toLowerCase();
  if (override === "local") return "local";
  if (override === "supabase") return "supabase";

  const hasSupabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim());

  return hasSupabase ? "supabase" : "local";
}
