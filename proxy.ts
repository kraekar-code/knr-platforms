import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/admin/auth/session";

// A convenience only: it spares an anonymous visitor a flash of the admin shell. The real
// check is requirePageSession() at the top of every admin page and layout and adminRoute() around every admin API.
export default function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/admin/login", request.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/((?!login).*)"],
};
