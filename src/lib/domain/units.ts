import { APP_CONFIG } from "@/lib/config";
import type { QuantityUnit } from "@/types/domain";

export function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function quantityToKg(
  quantity: number,
  unit: QuantityUnit,
  mealWeightKg: number = APP_CONFIG.mealWeightKg
): number {
  if (unit === "kg") return roundToTwo(quantity);
  return roundToTwo(quantity * mealWeightKg);
}

export function estimateMealsFromKg(
  kg: number,
  mealWeightKg: number = APP_CONFIG.mealWeightKg
): number {
  if (kg <= 0 || mealWeightKg <= 0) return 0;
  return Math.round(kg / mealWeightKg);
}

export function estimateCo2AvoidedKg(
  kg: number,
  co2PerKg: number = APP_CONFIG.co2PerKg
): number {
  if (kg <= 0) return 0;
  return roundToTwo(kg * co2PerKg);
}
