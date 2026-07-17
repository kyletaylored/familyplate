import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { NavOrientationSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { familyMembers, uiPreferences } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const member = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.userId, authResult.user.id),
  });
  if (!member) return ok({ navOrientation: "auto" });

  const pref = await db.query.uiPreferences.findFirst({ where: eq(uiPreferences.memberId, member.id) });
  return ok({ navOrientation: pref?.navOrientation ?? "auto" });
}

export async function PUT(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const member = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.userId, authResult.user.id),
  });
  if (!member) return err(ErrorCodes.NOT_FOUND, "No family member profile linked to this account", 404);

  const body = await request.json().catch(() => null);
  const parsed = NavOrientationSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await db
    .insert(uiPreferences)
    .values({ memberId: member.id, navOrientation: parsed.data.navOrientation })
    .onConflictDoUpdate({ target: uiPreferences.memberId, set: { navOrientation: parsed.data.navOrientation } });

  return ok({ navOrientation: parsed.data.navOrientation });
}
