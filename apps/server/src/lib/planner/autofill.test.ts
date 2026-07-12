import { randomUUID } from "node:crypto";
import { describe, it, expect, vi } from "vitest";
import { autofillPlan } from "./autofill";
import { db } from "@/lib/db/client";
import { recipes as recipesTable } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  createCatalogItem,
  createRecipe,
  addIngredient,
  createFamilyMember,
  addAvoidance,
  createPlan,
  addEntry,
  addRating,
  setSettingRaw,
} from "@/test/fixtures";

function uniqueToken(): string {
  return randomUUID().slice(0, 8);
}

async function todayIso(offsetDays = 0): Promise<string> {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

describe("autofillPlan", () => {
  it("never assigns a recipe whose complexity exceeds the configured budget", async () => {
    const token = uniqueToken();
    await setSettingRaw("complexity_weekday_max", "1");
    await setSettingRaw("complexity_weekend_max", "1");
    const lowComplexityId = await createRecipe({
      name: `Low Complexity ${token}`,
      complexity: 1,
      kidFriendly: 1,
    });
    void lowComplexityId;

    const weekStart = await todayIso();
    const planId = await createPlan(`${weekStart}-budget-${token}`);
    const entries = await autofillPlan(planId, false);

    for (const entry of entries) {
      const recipe = await db.query.recipes.findFirst({
        where: eq(recipesTable.id, entry.recipeId!),
      });
      expect(recipe!.complexity ?? 0).toBeLessThanOrEqual(1);
    }
  });

  it("excludes recipes cooked within the last 14 days", async () => {
    const token = uniqueToken();
    await setSettingRaw("complexity_weekday_max", "5");
    await setSettingRaw("complexity_weekend_max", "5");

    const recentRecipeId = await createRecipe({
      name: `Recently Cooked ${token}`,
      complexity: 2,
      kidFriendly: 1,
    });
    await createRecipe({ name: `Fresh Option ${token}`, complexity: 2, kidFriendly: 1 });
    await addRating(recentRecipeId, 5, await todayIso(-2));

    const planId = await createPlan(`week-recent-${token}`);
    const entries = await autofillPlan(planId, false);

    expect(entries.every((e) => e.recipeId !== recentRecipeId)).toBe(true);
  });

  it("excludes recipes with an avoid-severity avoidance", async () => {
    const token = uniqueToken();
    await setSettingRaw("complexity_weekday_max", "5");
    await setSettingRaw("complexity_weekend_max", "5");

    const catalogId = await createCatalogItem(`banned ingredient ${token}`, "protein");
    const avoidedRecipeId = await createRecipe({
      name: `Avoided Recipe ${token}`,
      complexity: 2,
      kidFriendly: 1,
    });
    await addIngredient(avoidedRecipeId, catalogId, "1 lb");
    const member = await createFamilyMember(`Kid ${token}`, 1);
    await addAvoidance(member, `banned ingredient ${token}`, "avoid");

    await createRecipe({ name: `Safe Recipe ${token}`, complexity: 2, kidFriendly: 1 });

    const planId = await createPlan(`week-avoid-${token}`);
    const entries = await autofillPlan(planId, false);

    expect(entries.every((e) => e.recipeId !== avoidedRecipeId)).toBe(true);
  });

  it("strongly prefers a recipe covering an underrepresented food group", async () => {
    const token = uniqueToken();
    await setSettingRaw("complexity_weekday_max", "5");
    await setSettingRaw("complexity_weekend_max", "5");
    await setSettingRaw(
      "nutrition_goals",
      JSON.stringify({ [`rarefood_${token}_per_week`]: 7 }),
    );

    const boostedRecipeId = await createRecipe({
      name: `Boosted Recipe ${token}`,
      complexity: 2,
      kidFriendly: 0,
      foodGroups: JSON.stringify([`rarefood_${token}`]),
    });

    const penalizedRecipeId = await createRecipe({
      name: `Penalized Recipe ${token}`,
      complexity: 2,
      kidFriendly: 0,
      foodGroups: JSON.stringify(["other"]),
    });
    const catalogId = await createCatalogItem(`disliked ingredient ${token}`, "fresh");
    await addIngredient(penalizedRecipeId, catalogId, "1 cup");
    const parent = await createFamilyMember(`Parent ${token}`, 0);
    await addAvoidance(parent, `disliked ingredient ${token}`, "dislike");

    // Single-day plan: pre-fill days 1-6 so only day 0 remains a target.
    const planId = await createPlan(`week-pref-${token}`);
    for (let day = 1; day <= 6; day++) {
      await addEntry(planId, boostedRecipeId, day);
    }

    // Force weightedRandomPick to always take the top-scored candidate so
    // this assertion doesn't depend on the random draw — the candidate pool
    // includes recipes created by earlier tests in this file, so without
    // this the boosted recipe would only win probabilistically, not always.
    const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0);
    try {
      const entries = await autofillPlan(planId, false);
      expect(entries).toHaveLength(1);
      expect(entries[0].recipeId).toBe(boostedRecipeId);
      expect(entries[0].recipeId).not.toBe(penalizedRecipeId);
    } finally {
      randomSpy.mockRestore();
    }
  });

  it("does not overwrite existing entries when overwriteExisting is false", async () => {
    const token = uniqueToken();
    await setSettingRaw("complexity_weekday_max", "5");
    await setSettingRaw("complexity_weekend_max", "5");

    const existingRecipeId = await createRecipe({
      name: `Existing Recipe ${token}`,
      complexity: 2,
      kidFriendly: 1,
    });
    await createRecipe({ name: `Other Recipe ${token}`, complexity: 2, kidFriendly: 1 });

    const planId = await createPlan(`week-noverwrite-${token}`);
    await addEntry(planId, existingRecipeId, 0);

    const newEntries = await autofillPlan(planId, false);

    expect(newEntries.every((e) => e.dayOfWeek !== 0)).toBe(true);

    const allEntries = await db.query.mealPlanEntries.findMany({
      where: (entries, { eq }) => eq(entries.planId, planId),
    });
    const dayZero = allEntries.find((e) => e.dayOfWeek === 0);
    expect(dayZero?.recipeId).toBe(existingRecipeId);
  });
});
