import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getBackend } from "@/lib/backend";
import { AppError } from "@/lib/backend/errors";
import type { Profile, UserRole } from "@/types/domain";

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const message = firstIssue
      ? `${firstIssue.path.join(".") || "field"}: ${firstIssue.message}`
      : "Validation failed.";
    return NextResponse.json(
      {
        error: message,
        issues: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  console.error("[FoodBridge API Error]", err);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 }
  );
}

export async function requireAuth(allowedRoles?: UserRole[]): Promise<Profile> {
  const backend = getBackend();
  const user = await backend.getCurrentUser();
  if (!user) {
    throw new AppError(401, "Please sign in to continue.");
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new AppError(
      403,
      `Access denied. Required role: ${allowedRoles.join(" or ")}.`
    );
  }
  return user;
}
