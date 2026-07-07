import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { mealPlans } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const UpdatePlanSchema = z.object({ notes: z.string().nullable().optional() });

export async function PATCH(request: NextRequest, props: { params: Promise<{ planId: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const existing = await db.query.mealPlans.findFirst({
    where: eq(mealPlans.id, params.planId),
  });
  if (!existing) return err(ErrorCodes.NOT_FOUND, "Meal plan not found", 404);

  const body = await request.json().catch(() => null);
  const parsed = UpdatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  await db
    .update(mealPlans)
    .set(parsed.data)
    .where(eq(mealPlans.id, params.planId));

  const updated = await db.query.mealPlans.findFirst({
    where: eq(mealPlans.id, params.planId),
  });
  return ok(updated);
}
