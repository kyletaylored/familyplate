import { type NextRequest } from "next/server";
import { LoginRequestSchema } from "@familyplate/shared";
import { findUserByLoginIdentifier } from "@/lib/auth/user-lookup";
import { verifyPassword } from "@/lib/auth/password";
import {
  signAccessToken,
  generateRefreshToken,
  storeRefreshToken,
  refreshTokenExpiry,
} from "@/lib/auth/jwt";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = LoginRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const { username, password } = parsed.data;
  const user = await findUserByLoginIdentifier(username);
  if (!user) {
    return err(ErrorCodes.UNAUTHORIZED, "Invalid username or password", 401);
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return err(ErrorCodes.UNAUTHORIZED, "Invalid username or password", 401);
  }

  const accessToken = await signAccessToken(user.id);
  const refreshToken = generateRefreshToken();
  // The mobile app has no "session" concept of its own — always store the
  // long-lived duration, same as a web "Remember me" login.
  await storeRefreshToken(refreshToken, user.id, refreshTokenExpiry(true));

  return ok({ accessToken, refreshToken });
}
