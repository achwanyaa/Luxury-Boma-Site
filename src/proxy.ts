import { NextResponse, type NextRequest } from "next/server";

// Sends signed-out visitors straight to the sign-in page. This is a convenience only:
// the real check (requireAdmin) runs in every admin page and action, next to the data.
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") return NextResponse.next();
  if (!request.cookies.get("lb_admin")) return NextResponse.redirect(new URL("/admin/login", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
