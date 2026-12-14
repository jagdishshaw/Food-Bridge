import { getBackendMode } from "@/lib/config";
import { LocalFoodBridgeBackend } from "./local/repository";
import { SupabaseFoodBridgeBackend } from "./supabase/repository";
import type { FoodBridgeBackend } from "./types";

const localInstance = new LocalFoodBridgeBackend();
const supabaseInstance = new SupabaseFoodBridgeBackend();

export function getBackend(): FoodBridgeBackend {
  return getBackendMode() === "supabase" ? supabaseInstance : localInstance;
}
