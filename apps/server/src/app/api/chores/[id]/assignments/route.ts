import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { CreateChoreAssignmentSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { requireRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { chores, choreAssignments } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const assignments = await db
    .select()
    .from(choreAssignments)
    .where(eq(choreAssignments.choreId, params.id));

  return ok(
    assignments.map((a) => ({
      ...a,
      recurrenceDays: a.recurrenceDays ? JSON.parse(a.recurrenceDays) : null,
    })),
  );
}

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;
  const roleCheck = requireRole(authResult, "family_manager");
  if (roleCheck) return roleCheck;

  const chore = await db.query.chores.findFirst({ where: eq(chores.id, params.id) });
  if (!chore) return err(ErrorCodes.NOT_FOUND, "Chore not found", 404);

  const body = await request.json().catch(() => null);
  const parsed = CreateChoreAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const existing = await db
    .select()
    .from(choreAssignments)
    .where(
      and(eq(choreAssignments.choreId, params.id), eq(choreAssignments.memberId, parsed.data.memberId)),
    )
    .limit(1);
  if (existing.length > 0) {
    return err(
      ErrorCodes.CONFLICT,
      "This chore is already assigned to that person — update the existing assignment instead",
      409,
    );
  }

  const assignment = {
    id: randomUUID(),
    choreId: params.id,
    memberId: parsed.data.memberId,
    recurrence: parsed.data.recurrence,
    recurrenceDays: parsed.data.recurrenceDays ? JSON.stringify(parsed.data.recurrenceDays) : null,
  };
  await db.insert(choreAssignments).values(assignment);

  return ok({ ...assignment, recurrenceDays: parsed.data.recurrenceDays ?? null }, 201);
}
