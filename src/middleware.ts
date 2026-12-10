import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge middleware: protects /dashboard routes.
 * This is a fast cookie-presence check; full JWT validation and
 * ownership checks always happen server-side in layouts and API routes.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/dashboard")) {
    const token = request.cookies.get("formbox_session")?.value;
    if (!token) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
