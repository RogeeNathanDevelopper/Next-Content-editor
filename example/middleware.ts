import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const session = request.cookies.get("admin_session")?.value;
  const secret = process.env.ADMIN_SECRET;

  if (!secret || !session || session !== secret) {
    const loginUrl = new URL("/admin", request.url);
    loginUrl.searchParams.set("error", "auth");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/edit", "/admin/edit/:path*"],
};
