import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { memberAvoidances } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string; avoidanceId: string }> }
) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "family_manager");
  if (roleCheck) return roleCheck;

  const existing = await db.query.memberAvoidances.findFirst({
    where: eq(memberAvoidances.id, params.avoidanceId),
  });
  if (!existing) return err(ErrorCodes.NOT_FOUND, "Avoidance not found", 404);

  await db.delete(memberAvoidances).where(eq(memberAvoidances.id, params.avoidanceId));
  return ok({});
}
