// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Pages reachable WITHOUT a session (the login flow). Every other page requires
// a refresh-token cookie; without one the visitor is sent to /welcome.
const PUBLIC_PREFIXES = ["/welcome", "/login", "/signup", "/forgetpassword"];

export function middleware(req: NextRequest) {
  const refreshToken = req.cookies.get("refreshToken")?.value;
  const { pathname } = req.nextUrl;

  const isPublic = PUBLIC_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );

  // Already signed in but sitting on the login/signup screen → send to the app.
  if (
    refreshToken &&
    (pathname.startsWith("/login") || pathname.startsWith("/signup"))
  ) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Any protected page without a session → welcome.
  if (!isPublic && !refreshToken) {
    return NextResponse.redirect(new URL("/welcome", req.url));
  }

  return NextResponse.next();
}

export const config = {
  // Run on every route except Next internals, API routes, and static files.
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
