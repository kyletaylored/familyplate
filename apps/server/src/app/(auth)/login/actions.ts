"use server";

import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { verifyPassword } from "@/lib/auth/password";
import {
  signAccessToken,
  generateRefreshToken,
  storeRefreshToken,
} from "@/lib/auth/jwt";

export async function loginAction(
  formData: FormData,
): Promise<{ error: string } | { success: true }> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const user = await db.query.users.findFirst({
    where: eq(users.username, username),
  });
  if (!user) return { error: "Wrong username or password" };

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return { error: "Wrong username or password" };

  const accessToken = await signAccessToken(user.id);
  const refreshToken = generateRefreshToken();
  await storeRefreshToken(refreshToken, user.id);

  const cookieStore = cookies();
  cookieStore.set("accessToken", accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15,
  });
  cookieStore.set("refreshToken", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return { success: true };
}
