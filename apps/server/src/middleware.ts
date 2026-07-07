import { NextResponse, type NextRequest } from "next/server";
import { verifyAccessToken, rotateRefreshToken, accessTokenExpiry, durationToSeconds } from "@/lib/auth/jwt";

// Runs on the Node.js runtime (not Edge) because token rotation hits
// better-sqlite3, which needs real Node APIs.
export const config = {
  runtime: "nodejs",
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|login|setup).*)"],
};

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

// Silently refreshes an expired-or-missing access token from a still-valid
// refresh token, so a page load never bounces to /login just because the
// short-lived access token expired mid-session — the actual fix for
// "logged out too often," rather than just lengthening expiries. Runs
// before every page in the (app)/(setup) route groups; API routes handle
// their own 401s via requireAuth so refresh-on-behalf-of-the-client doesn't
// apply there.
export async function middleware(request: NextRequest) {
  const accessToken = request.cookies.get("accessToken")?.value;
  if (accessToken && (await verifyAccessToken(accessToken))) {
    return NextResponse.next();
  }

  const refreshToken = request.cookies.get("refreshToken")?.value;
  if (!refreshToken) return NextResponse.next();

  const rotated = await rotateRefreshToken(refreshToken);
  if (!rotated) return NextResponse.next();

  // Update the incoming request's own cookies too, so Server Components
  // rendering this same request see the refreshed session immediately
  // instead of redirecting to /login and needing a second round trip.
  request.cookies.set("accessToken", rotated.accessToken);
  request.cookies.set("refreshToken", rotated.refreshToken);

  const response = NextResponse.next({ request });
  const refreshMaxAge = Math.max(
    Math.round((new Date(rotated.refreshExpiresAt).getTime() - Date.now()) / 1000),
    0,
  );
  response.cookies.set("accessToken", rotated.accessToken, cookieOptions(durationToSeconds(accessTokenExpiry())));
  response.cookies.set("refreshToken", rotated.refreshToken, cookieOptions(refreshMaxAge));
  return response;
}
