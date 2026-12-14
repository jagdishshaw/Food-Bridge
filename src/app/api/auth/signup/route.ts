import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import { checkRateLimit } from "@/lib/rate-limit";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "local";
    const rl = checkRateLimit(`signup:${ip}`, 10, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many signup requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = signupSchema.parse(body);

    const backend = getBackend();
    const res = await backend.signup(parsed);
    if (res.error || !res.user) {
      return NextResponse.json(
        { error: res.error ?? "Signup failed." },
        { status: 400 }
      );
    }

    return NextResponse.json({ user: res.user }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
