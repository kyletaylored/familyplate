import { type NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { mealPlans, mealPlanEntries, recipes, SETTING_KEYS } from "@/lib/db/schema";
import { getSetting } from "@/lib/db/settings";
import { computeEventTimes } from "@/lib/calendar/sync";
import { buildIcs, type IcsEvent } from "@/lib/calendar/ical";
import { err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

// A plain .ics download for households that don't want to link Google
// Calendar — same event-time logic as the Calendar-sync feature
// (computeEventTimes), just written to a file instead of pushed via the
// Google Calendar API.
export async function GET(request: NextRequest, props: { params: Promise<{ planId: string }> }) {
  const params = await props.params;
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const plan = await db.query.mealPlans.findFirst({ where: eq(mealPlans.id, params.planId) });
  if (!plan) return err(ErrorCodes.NOT_FOUND, "Meal plan not found", 404);

  const entries = await db
    .select()
    .from(mealPlanEntries)
    .where(and(eq(mealPlanEntries.planId, plan.id), eq(mealPlanEntries.mealSlot, "dinner")));

  const mealTime = (await getSetting(SETTING_KEYS.GCAL_MEAL_TIME)) ?? "18:30";

  const events: IcsEvent[] = [];
  for (const entry of entries) {
    let summary: string;
    let description: string;
    let durationMinutes = 0;

    if (entry.entryKind === "freeform") {
      summary = entry.freeformLabel ?? "Meal";
      description = "";
    } else if (entry.entryKind === "leftovers") {
      const source = entry.leftoverSourceEntryId
        ? await db.query.mealPlanEntries.findFirst({ where: eq(mealPlanEntries.id, entry.leftoverSourceEntryId) })
        : undefined;
      const sourceRecipe = source?.recipeId
        ? await db.query.recipes.findFirst({ where: eq(recipes.id, source.recipeId) })
        : undefined;
      summary = sourceRecipe ? `Leftovers: ${sourceRecipe.name}` : "Leftovers";
      description = "";
    } else {
      if (!entry.recipeId) continue;
      const recipe = await db.query.recipes.findFirst({ where: eq(recipes.id, entry.recipeId) });
      if (!recipe) continue;
      summary = recipe.name;
      description = `Complexity: ${recipe.complexity ?? "?"}/5 · Prep: ${recipe.prepMinutes ?? 0}min · Cook: ${recipe.cookMinutes ?? 0}min`;
      durationMinutes = (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0);
    }

    const { start, end } = computeEventTimes(plan.weekStart, entry.dayOfWeek, mealTime, durationMinutes);

    events.push({
      uid: `${entry.id}@home-cms`,
      summary,
      description,
      start,
      end,
    });
  }

  const ics = buildIcs(`Home CMS — week of ${plan.weekStart}`, events);

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="home-cms-${plan.weekStart}.ics"`,
    },
  });
}
