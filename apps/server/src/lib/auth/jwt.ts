import { randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { refreshTokens } from "@/lib/db/schema";

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return new TextEncoder().encode(secret);
}

// Parses simple durations like "15m", "30d", "1h", "45s" into milliseconds.
function parseDurationMs(duration: string): number {
  const match = /^(\d+)\s*(s|m|h|d)$/.exec(duration.trim());
  if (!match) throw new Error(`Invalid duration: ${duration}`);
  const value = Number(match[1]);
  const unit = match[2];
  const unitMs = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit]!;
  return value * unitMs;
}

export async function signAccessToken(userId: string): Promise<string> {
  const expiry = process.env.JWT_ACCESS_EXPIRY ?? "15m";
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiry)
    .sign(getSecret());
}

export async function verifyAccessToken(
  token: string,
): Promise<{ userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.userId !== "string") return null;
    return { userId: payload.userId };
  } catch {
    return null;
  }
}

export function generateRefreshToken(): string {
  return randomBytes(32).toString("hex");
}

export async function storeRefreshToken(
  token: string,
  userId: string,
): Promise<void> {
  const expiry = process.env.JWT_REFRESH_EXPIRY ?? "30d";
  const expiresAt = new Date(Date.now() + parseDurationMs(expiry)).toISOString();
  await db.insert(refreshTokens).values({ token, userId, expiresAt });
}

export async function invalidateRefreshToken(token: string): Promise<void> {
  await db.delete(refreshTokens).where(eq(refreshTokens.token, token));
}

export async function rotateRefreshToken(
  oldToken: string,
): Promise<{ accessToken: string; refreshToken: string } | null> {
  const rows = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.token, oldToken))
    .limit(1);
  const existing = rows[0];
  if (!existing) return null;
  if (new Date(existing.expiresAt).getTime() < Date.now()) {
    await invalidateRefreshToken(oldToken);
    return null;
  }

  await invalidateRefreshToken(oldToken);
  const newRefreshToken = generateRefreshToken();
  await storeRefreshToken(newRefreshToken, existing.userId);
  const accessToken = await signAccessToken(existing.userId);
  return { accessToken, refreshToken: newRefreshToken };
}
