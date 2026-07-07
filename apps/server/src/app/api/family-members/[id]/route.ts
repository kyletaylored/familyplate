import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { UpdateFamilyMemberSchema } from "@familyplate/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { familyMembers, memberAvoidances } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function PATCH(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const existing = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.id, params.id),
  });
  if (!existing) return err(ErrorCodes.NOT_FOUND, "Family member not found", 404);

  const body = await request.json().catch(() => null);
  const parsed = UpdateFamilyMemberSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await db
    .update(familyMembers)
    .set(parsed.data)
    .where(eq(familyMembers.id, params.id));

  const updated = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.id, params.id),
  });
  const avoidances = await db
    .select()
    .from(memberAvoidances)
    .where(eq(memberAvoidances.memberId, params.id));

  return ok({ ...updated, avoidances });
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const existing = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.id, params.id),
  });
  if (!existing) return err(ErrorCodes.NOT_FOUND, "Family member not found", 404);

  await db.delete(familyMembers).where(eq(familyMembers.id, params.id));
  return ok({});
}
