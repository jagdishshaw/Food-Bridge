import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { getBackendMode } from "@/lib/config";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session-token";
import type { UserRole } from "@/types/domain";

const ROLE_ROUTE_RULES: Array<{ prefix: string; role: UserRole }> = [
  { prefix: "/donor", role: "donor" },
  { prefix: "/ngo", role: "ngo" },
  { prefix: "/admin", role: "admin" },
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const matchedRule = ROLE_ROUTE_RULES.find((rule) =>
    pathname.startsWith(rule.prefix)
  );

  if (!matchedRule) return NextResponse.next();

  if (getBackendMode() === "supabase") {
    const response = NextResponse.next({ request });
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(
            cookiesToSet: Array<{
              name: string;
              value: string;
              options: CookieOptions;
            }>
          ) {
            cookiesToSet.forEach(({ name, value, options }) => {
              request.cookies.set(name, value);
              response.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return response;
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (session.role !== matchedRule.role && session.role !== "admin") {
    const homeForRole =
      session.role === "donor"
        ? "/donor"
        : session.role === "ngo"
          ? "/ngo"
          : "/admin";
    return NextResponse.redirect(new URL(homeForRole, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/donor/:path*", "/ngo/:path*", "/admin/:path*"],
};
