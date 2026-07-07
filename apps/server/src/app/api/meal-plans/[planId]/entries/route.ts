import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { CreateEntrySchema } from "@familyplate/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { mealPlans, mealPlanEntries } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function POST(request: NextRequest, props: { params: Promise<{ planId: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const plan = await db.query.mealPlans.findFirst({
    where: eq(mealPlans.id, params.planId),
  });
  if (!plan) return err(ErrorCodes.NOT_FOUND, "Meal plan not found", 404);

  const body = await request.json().catch(() => null);
  const parsed = CreateEntrySchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const entry = {
    id: randomUUID(),
    planId: params.planId,
    recipeId: parsed.data.recipeId,
    dayOfWeek: parsed.data.dayOfWeek,
    mealSlot: parsed.data.mealSlot,
    complexityOverride: null,
    gcalEventId: null,
  };
  await db.insert(mealPlanEntries).values(entry);

  return ok(entry, 201);
}
