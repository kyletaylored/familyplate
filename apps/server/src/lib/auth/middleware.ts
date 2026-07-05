import { type NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { users, type User } from "@/lib/db/schema";
import { verifyAccessToken } from "./jwt";

export async function requireAuth(
  request: NextRequest,
): Promise<{ user: User } | NextResponse> {
  const authHeader = request.headers.get("authorization");
  // The web app stores tokens in httpOnly cookies (inaccessible to client JS),
  // so same-origin browser fetches rely on the cookie instead of the header.
  // The mobile app always sends an explicit Authorization: Bearer header.
  const token = authHeader?.replace("Bearer ", "") || request.cookies.get("accessToken")?.value;
  if (!token) {
    return NextResponse.json(
      { data: null, error: { code: "UNAUTHORIZED", message: "No token" } },
      { status: 401 },
    );
  }

  const payload = await verifyAccessToken(token);
  if (!payload) {
    return NextResponse.json(
      { data: null, error: { code: "UNAUTHORIZED", message: "Invalid token" } },
      { status: 401 },
    );
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.userId),
  });
  if (!user) {
    return NextResponse.json(
      { data: null, error: { code: "UNAUTHORIZED", message: "User not found" } },
      { status: 401 },
    );
  }

  return { user };
}
