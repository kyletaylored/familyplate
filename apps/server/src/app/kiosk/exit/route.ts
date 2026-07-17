import { NextResponse, type NextRequest } from "next/server";

// The escape hatch — not linked from anywhere in the UI (kiosk mode
// intentionally reduces what's reachable), typed in manually by an adult
// who wants to take the device out of kiosk mode.
export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  response.cookies.delete("kiosk_mode");
  return response;
}
