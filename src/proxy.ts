import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE, verifySessionToken } from "@/lib/admin-auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Login and logout endpoint must remain reachable before authentication
  if (pathname === "/api/admin/session") {
    return NextResponse.next();
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const authenticated = verifySessionToken(token);

  if (!authenticated) {
    if (pathname.startsWith("/api/admin/")) {
      return NextResponse.json(
        { error: "SYSOP_AUTH_REQUIRED" },
        { status: 401 }
      );
    }

    // Redirect unauthenticated sub-pages (/admin/topics/new, /admin/moderation) to /admin login
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path+", "/api/admin/:path*"],
};
