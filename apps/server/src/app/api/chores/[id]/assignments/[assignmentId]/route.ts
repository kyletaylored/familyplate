import { type NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { UpdateChoreAssignmentSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { choreAssignments } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

async function findAssignment(choreId: string, assignmentId: string) {
  return db.query.choreAssignments.findFirst({
    where: and(eq(choreAssignments.id, assignmentId), eq(choreAssignments.choreId, choreId)),
  });
}

export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string; assignmentId: string }> },
) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "family_manager");
  if (roleCheck) return roleCheck;

  const existing = await findAssignment(params.id, params.assignmentId);
  if (!existing) return err(ErrorCodes.NOT_FOUND, "Assignment not found", 404);

  const body = await request.json().catch(() => null);
  const parsed = UpdateChoreAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await db
    .update(choreAssignments)
    .set({
      ...parsed.data,
      recurrenceDays:
        parsed.data.recurrenceDays !== undefined
          ? parsed.data.recurrenceDays
            ? JSON.stringify(parsed.data.recurrenceDays)
            : null
          : undefined,
    })
    .where(eq(choreAssignments.id, params.assignmentId));

  const updated = await db.query.choreAssignments.findFirst({
    where: eq(choreAssignments.id, params.assignmentId),
  });
  return ok({
    ...updated,
    recurrenceDays: updated?.recurrenceDays ? JSON.parse(updated.recurrenceDays) : null,
  });
}

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string; assignmentId: string }> },
) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "family_manager");
  if (roleCheck) return roleCheck;

  const existing = await findAssignment(params.id, params.assignmentId);
  if (!existing) return err(ErrorCodes.NOT_FOUND, "Assignment not found", 404);

  await db.delete(choreAssignments).where(eq(choreAssignments.id, params.assignmentId));
  return ok({});
}
