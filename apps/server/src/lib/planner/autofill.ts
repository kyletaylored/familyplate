import { randomUUID } from "node:crypto";
import { eq, and, gte } from "drizzle-orm";
import type { MealPlanEntry } from "@home-cms/shared";
import { db } from "@/lib/db/client";
import {
  mealPlans,
  mealPlanEntries,
  mealRatings,
  recipes,
  SETTING_KEYS,
} from "@/lib/db/schema";
import { getSetting } from "@/lib/db/settings";
import { getAvoidanceFlags } from "@/lib/recipes/filter-by-preferences";
import { getAvgRating } from "@/lib/recipes/serialize";

const RECENTLY_COOKED_WINDOW_DAYS = 14;

function parseJsonArray(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function weightedRandomPick<T>(items: Array<{ item: T; score: number }>): T {
  const positiveScores = items.map((entry) => Math.max(entry.score, 0.01));
  const total = positiveScores.reduce((sum, s) => sum + s, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= positiveScores[i];
    if (roll <= 0) return items[i].item;
  }
  return items[items.length - 1].item;
}

export async function autofillPlan(
  planId: string,
  overwriteExisting: boolean,
): Promise<MealPlanEntry[]> {
  const plan = await db.query.mealPlans.findFirst({ where: eq(mealPlans.id, planId) });
  if (!plan) throw new Error("Meal plan not found");

  const existingEntries = await db
    .select()
    .from(mealPlanEntries)
    .where(eq(mealPlanEntries.planId, planId));
  const existingDinnerDays = new Set(
    existingEntries.filter((e) => e.mealSlot === "dinner").map((e) => e.dayOfWeek),
  );

  const targetDays: number[] = [];
  for (let day = 0; day <= 6; day++) {
    if (!overwriteExisting && existingDinnerDays.has(day)) continue;
    targetDays.push(day);
  }

  const weekdayMax = Number((await getSetting(SETTING_KEYS.COMPLEXITY_WEEKDAY_MAX)) ?? "5");
  const weekendMax = Number((await getSetting(SETTING_KEYS.COMPLEXITY_WEEKEND_MAX)) ?? "5");

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - RECENTLY_COOKED_WINDOW_DAYS);
  const cutoffIso = cutoff.toISOString().slice(0, 10);
  const recentRatings = await db
    .select({ recipeId: mealRatings.recipeId })
    .from(mealRatings)
    .where(gte(mealRatings.cookedOn, cutoffIso));
  const recentlyCooked = new Set(recentRatings.map((r) => r.recipeId));

  const nutritionGoalsRaw = await getSetting(SETTING_KEYS.NUTRITION_GOALS);
  let nutritionGoals: Record<string, number> = {};
  if (nutritionGoalsRaw) {
    try {
      nutritionGoals = JSON.parse(nutritionGoalsRaw);
    } catch {
      nutritionGoals = {};
    }
  }
  const foodGroupCounts: Record<string, number> = {};
  for (const entry of existingEntries) {
    if (entry.mealSlot !== "dinner" || !entry.recipeId) continue;
    const recipe = await db.query.recipes.findFirst({ where: eq(recipes.id, entry.recipeId) });
    for (const group of parseJsonArray(recipe?.foodGroups ?? null)) {
      foodGroupCounts[group] = (foodGroupCounts[group] ?? 0) + 1;
    }
  }

  function underrepresentedGroups(): Set<string> {
    const underrepresented = new Set<string>();
    for (const [group, goal] of Object.entries(nutritionGoals)) {
      const groupKey = group.replace(/_per_week$/, "");
      if ((foodGroupCounts[groupKey] ?? 0) < goal) underrepresented.add(groupKey);
    }
    return underrepresented;
  }

  const allRecipes = await db.select().from(recipes);
  const hardAvoidedByRecipe = new Map<string, boolean>();
  const dislikedByRecipe = new Map<string, boolean>();
  for (const recipe of allRecipes) {
    const flags = await getAvoidanceFlags(recipe.id);
    hardAvoidedByRecipe.set(recipe.id, flags.some((f) => f.severity === "avoid"));
    dislikedByRecipe.set(recipe.id, flags.some((f) => f.severity === "dislike"));
  }

  const kidsModeEnabled = (await getSetting("kids_mode_enabled")) === "1";

  const created: MealPlanEntry[] = [];

  for (const day of targetDays) {
    const maxComplexity = day <= 4 ? weekdayMax : weekendMax;
    const underrepresented = underrepresentedGroups();

    const candidates = allRecipes.filter((recipe) => {
      if ((recipe.complexity ?? 1) > maxComplexity) return false;
      if (recentlyCooked.has(recipe.id)) return false;
      if (hardAvoidedByRecipe.get(recipe.id)) return false;
      if (kidsModeEnabled && recipe.kidFriendly !== 1) return false;
      return true;
    });

    if (candidates.length === 0) continue;

    const scored = await Promise.all(
      candidates.map(async (recipe) => {
        const avgRating = (await getAvgRating(recipe.id)) ?? 0;
        let score = avgRating * 20;
        const foodGroups = parseJsonArray(recipe.foodGroups);
        if (foodGroups.some((g) => underrepresented.has(g))) score += 15;
        if (recipe.kidFriendly === 1) score += 10;
        if (dislikedByRecipe.get(recipe.id)) score -= 30;
        return { item: recipe, score };
      }),
    );

    scored.sort((a, b) => b.score - a.score);
    const top5 = scored.slice(0, 5);
    const chosen = weightedRandomPick(top5);

    if (overwriteExisting) {
      await db
        .delete(mealPlanEntries)
        .where(
          and(
            eq(mealPlanEntries.planId, planId),
            eq(mealPlanEntries.dayOfWeek, day),
            eq(mealPlanEntries.mealSlot, "dinner"),
          ),
        );
    }

    const entry = {
      id: randomUUID(),
      planId,
      recipeId: chosen.id,
      dayOfWeek: day,
      mealSlot: "dinner" as const,
      entryKind: "recipe" as const,
      leftoverSourceEntryId: null,
      freeformLabel: null,
      complexityOverride: null,
      gcalEventId: null,
    };
    await db.insert(mealPlanEntries).values(entry);
    created.push(entry);

    for (const group of parseJsonArray(chosen.foodGroups)) {
      foodGroupCounts[group] = (foodGroupCounts[group] ?? 0) + 1;
    }
  }

  return created;
}
