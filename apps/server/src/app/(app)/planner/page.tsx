import Link from "next/link";
import { PlannerGrid } from "@/components/planner-grid";
import { NutritionPanel } from "@/components/nutrition-panel";
import { PlannerActions } from "./planner-actions";
import { currentWeekStart, addWeeks, formatWeekRange } from "@/lib/date";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { mealPlans, mealPlanEntries, recipes } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { serializeRecipe } from "@/lib/recipes/serialize";
import type { MealSlot } from "@familyplate/shared";

export default async function PlannerPage(
  props: {
    searchParams: Promise<{ week?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const user = await requireUser();
  const weekStart = searchParams.week ?? currentWeekStart();

  let plan = await db.query.mealPlans.findFirst({ where: eq(mealPlans.weekStart, weekStart) });
  if (!plan) {
    const newPlanId = randomUUID();
    await db.insert(mealPlans).values({ id: newPlanId, weekStart, createdBy: user.id, notes: null });
    plan = await db.query.mealPlans.findFirst({ where: eq(mealPlans.id, newPlanId) });
  }

  const rawEntries = await db
    .select()
    .from(mealPlanEntries)
    .where(eq(mealPlanEntries.planId, plan!.id));

  const entries = await Promise.all(
    rawEntries.map(async (entry) => {
      const recipe = await db.query.recipes.findFirst({ where: eq(recipes.id, entry.recipeId) });
      return {
        ...entry,
        mealSlot: entry.mealSlot as MealSlot,
        recipe: recipe ? await serializeRecipe(recipe) : undefined,
      };
    }),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/planner?week=${addWeeks(weekStart, -1)}`}
            className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
          >
            ← Prev
          </Link>
          <h1 className="text-lg font-semibold">{formatWeekRange(weekStart)}</h1>
          <Link
            href={`/planner?week=${addWeeks(weekStart, 1)}`}
            className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
          >
            Next →
          </Link>
        </div>
        <PlannerActions planId={plan!.id} weekStart={weekStart} />
      </div>

      <NutritionPanel weekStart={weekStart} />

      <PlannerGrid planId={plan!.id} weekStart={weekStart} entries={entries} />
    </div>
  );
}
