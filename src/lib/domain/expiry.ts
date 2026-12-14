import { APP_CONFIG } from "@/lib/config";
import type { ListingStatus } from "@/types/domain";

export interface SafeWindowValidationResult {
  ok: boolean;
  error?: string;
}

/**
 * Enforces food-safety expiry rules:
 * 1. safeUntil must be after preparedAt
 * 2. safeUntil must be within MAX_SAFE_HOURS (default 6h) of preparedAt
 * 3. safeUntil must be in the future relative to `now`
 */
export function validateSafeWindow(
  preparedAtIso: string,
  safeUntilIso: string,
  now: Date = new Date(),
  maxSafeHours: number = APP_CONFIG.maxSafeHours
): SafeWindowValidationResult {
  const preparedMs = new Date(preparedAtIso).getTime();
  const safeUntilMs = new Date(safeUntilIso).getTime();
  const nowMs = now.getTime();

  if (Number.isNaN(preparedMs) || Number.isNaN(safeUntilMs)) {
    return { ok: false, error: "Prepared time and safe-until time must be valid dates." };
  }

  if (preparedMs > nowMs + 15 * 60 * 1000) {
    return {
      ok: false,
      error: "Prepared time cannot be more than 15 minutes in the future.",
    };
  }

  if (safeUntilMs <= preparedMs) {
    return {
      ok: false,
      error: "Safe-to-consume-until time must be after the prepared time.",
    };
  }

  const maxWindowMs = maxSafeHours * 60 * 60 * 1000;
  if (safeUntilMs - preparedMs > maxWindowMs) {
    return {
      ok: false,
      error: `For food safety, 'safe to consume until' cannot exceed ${maxSafeHours} hours from prepared time.`,
    };
  }

  if (safeUntilMs <= nowMs) {
    return {
      ok: false,
      error: "Safe-to-consume-until time must be in the future.",
    };
  }

  return { ok: true };
}

export function isListingExpired(
  status: ListingStatus,
  safeUntilIso: string,
  now: Date = new Date()
): boolean {
  if (status === "expired") return true;
  if (status !== "available") return false;
  return new Date(safeUntilIso).getTime() <= now.getTime();
}

export function getEffectiveStatus(
  status: ListingStatus,
  safeUntilIso: string,
  now: Date = new Date()
): ListingStatus {
  return isListingExpired(status, safeUntilIso, now) ? "expired" : status;
}

export interface CountdownInfo {
  expired: boolean;
  totalSeconds: number;
  label: string;
  urgency: "critical" | "warning" | "normal";
}

export function getCountdownInfo(
  safeUntilIso: string,
  now: Date = new Date()
): CountdownInfo {
  const diffMs = new Date(safeUntilIso).getTime() - now.getTime();
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { expired: true, totalSeconds: 0, label: "Expired", urgency: "critical" };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let label: string;
  if (hours > 0) {
    label = `${hours}h ${String(minutes).padStart(2, "0")}m left`;
  } else if (minutes > 0) {
    label = `${minutes}m ${String(seconds).padStart(2, "0")}s left`;
  } else {
    label = `${seconds}s left`;
  }

  const urgency =
    totalSeconds <= 30 * 60
      ? "critical"
      : totalSeconds <= 90 * 60
        ? "warning"
        : "normal";

  return { expired: false, totalSeconds, label, urgency };
}
