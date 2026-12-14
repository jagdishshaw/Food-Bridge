import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import { checkRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "local";
    const rl = checkRateLimit(`login:${ip}`, 20, 5 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a moment and try again." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const backend = getBackend();
    const res = await backend.login(parsed.email, parsed.password);
    if (res.error || !res.user) {
      return NextResponse.json(
        { error: res.error ?? "Invalid credentials." },
        { status: 401 }
      );
    }

    return NextResponse.json({ user: res.user });
  } catch (err) {
    return handleApiError(err);
  }
}
