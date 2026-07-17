import { NextResponse, type NextRequest } from "next/server";

// Visited once on a dedicated wall-mounted browser to turn kiosk mode on
// for that device — not a page of its own. Kiosk mode stays fully
// interactive (every page still works normally); it only trims the nav to
// fewer icons and blocks /settings + /users (see proxy.ts), enforced via a
// long-lived cookie rather than a per-request toggle, since the whole
// point is "this physical device is always in kiosk mode."
export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  response.cookies.set("kiosk_mode", "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
