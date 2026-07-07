import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { UpdateProfileSchema } from "@familyplate/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import { db } from "@/lib/db/client";
import { users, familyMembers } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const { user } = authResult;

  return ok({
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    email: user.email,
    avatarUrl: user.avatarUrl,
  });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const { user } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const updates: { name?: string; email?: string | null; passwordHash?: string } = {};
  if (parsed.data.name) updates.name = parsed.data.name;
  if (parsed.data.email !== undefined) updates.email = parsed.data.email;

  if (parsed.data.newPassword) {
    if (!parsed.data.currentPassword) {
      return err(ErrorCodes.VALIDATION_ERROR, "Current password is required to set a new password", 400);
    }
    const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
    if (!valid) {
      return err(ErrorCodes.UNAUTHORIZED, "Current password is incorrect", 401);
    }
    updates.passwordHash = await hashPassword(parsed.data.newPassword);
  }

  if (Object.keys(updates).length === 0) {
    return ok({
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      email: user.email,
      avatarUrl: user.avatarUrl,
    });
  }

  try {
    await db.update(users).set(updates).where(eq(users.id, user.id));
  } catch {
    return err(ErrorCodes.CONFLICT, "That email is already in use", 409);
  }

  if (updates.name) {
    await db
      .update(familyMembers)
      .set({ name: updates.name })
      .where(eq(familyMembers.userId, user.id));
  }

  const updated = await db.query.users.findFirst({ where: eq(users.id, user.id) });
  return ok({
    id: updated!.id,
    name: updated!.name,
    username: updated!.username,
    role: updated!.role,
    email: updated!.email,
    avatarUrl: updated!.avatarUrl,
  });
}
