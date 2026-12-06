import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Fast first gate: no session cookie → login. This is only a redirect, not the security boundary;
 * every page and action checks role and status on the server (lib/session.ts, lib/authorize.ts).
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/chat/:path*", "/account/:path*", "/counselor/:path*", "/admin/:path*", "/onboarding"],
};
