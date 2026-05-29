import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL("/admin", req.url));
  res.cookies.delete("admin_session");
  return res;
}
