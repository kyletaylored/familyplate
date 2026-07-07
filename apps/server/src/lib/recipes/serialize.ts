import { eq, avg } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { mealRatings, type Recipe as DbRecipe } from "@/lib/db/schema";
import { getAvoidanceFlags } from "./filter-by-preferences";
import type { Recipe } from "@familyplate/shared";

function parseJsonArray(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getAvgRating(recipeId: string): Promise<number | null> {
  const rows = await db
    .select({ avgRating: avg(mealRatings.rating) })
    .from(mealRatings)
    .where(eq(mealRatings.recipeId, recipeId));
  const value = rows[0]?.avgRating;
  return value === null || value === undefined ? null : Number(value);
}

export async function serializeRecipe(
  recipe: DbRecipe,
  options: { withComputed?: boolean } = { withComputed: true },
): Promise<Recipe> {
  const base: Recipe = {
    id: recipe.id,
    name: recipe.name,
    description: recipe.description,
    instructions: recipe.instructions,
    servings: recipe.servings ?? 4,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    complexity: recipe.complexity,
    kidFriendly: recipe.kidFriendly ?? 0,
    cuisine: recipe.cuisine,
    foodGroups: parseJsonArray(recipe.foodGroups),
    tags: parseJsonArray(recipe.tags),
    source: recipe.source ?? "user",
    imageUrl: recipe.imageUrl ?? null,
    createdByMemberId: recipe.createdByMemberId ?? null,
    createdAt: recipe.createdAt ?? "",
    updatedAt: recipe.updatedAt ?? "",
  };

  if (options.withComputed === false) return base;

  const [avgRating, avoidanceFlags] = await Promise.all([
    getAvgRating(recipe.id),
    getAvoidanceFlags(recipe.id),
  ]);

  return { ...base, avgRating, avoidanceFlags };
}
