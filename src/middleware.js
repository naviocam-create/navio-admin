import { NextResponse } from "next/server";

// Runs server-side, before any protected page ever renders — this is what
// actually fixes the "flashes the dashboard, then bounces back to login"
// bug on a fresh (no-cookie) visit: the old guard was a client useEffect
// inside dashboard/layout.jsx that rendered the full dashboard UI first and
// only checked for a token afterwards, so an unauthenticated request always
// painted one frame of the real dashboard before redirecting. Checking the

// protected page's HTML in the first place — nothing to flash.
const PROTECTED_PREFIXES = ["/dashboard", "/modules", "/profile"];

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const token =
    request.cookies.get("accesstoken")?.value ||
    request.cookies.get("accessToken")?.value ||
    request.cookies.get("token")?.value;

  // If already logged in and visiting login root, redirect to modules
  if (pathname === "/" && token && token.trim()) {
    return NextResponse.redirect(new URL("/modules", request.url));
  }

  const isProtected = PROTECTED_PREFIXES.some(
    prefix => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!isProtected) return NextResponse.next();

  if (token && token.trim()) return NextResponse.next();

  return NextResponse.redirect(new URL("/", request.url));
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/modules/:path*", "/profile/:path*"],
};
