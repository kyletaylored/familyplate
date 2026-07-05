import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { NEED_TO_BUY_CATEGORIES } from "@familyplate/shared";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import {
  recipes as recipesTable,
  recipeComponents,
  ingredients,
  ingredientCatalog,
  mealRatings,
} from "@/lib/db/schema";
import { serializeRecipe, getAvgRating } from "@/lib/recipes/serialize";
import { getAvoidanceFlags } from "@/lib/recipes/filter-by-preferences";
import { ComplexityBadge } from "@/components/complexity-badge";
import { AvoidanceFlagList } from "@/components/avoidance-flag";
import { RatingForm } from "./rating-form";

export default async function RecipeDetailPage({ params }: { params: { id: string } }) {
  await requireUser();

  const recipe = await db.query.recipes.findFirst({ where: eq(recipesTable.id, params.id) });
  if (!recipe) notFound();

  const [components, recipeIngredients, ratings, avgRating, avoidanceFlags] = await Promise.all([
    db.select().from(recipeComponents).where(eq(recipeComponents.recipeId, recipe.id)),
    db
      .select({
        id: ingredients.id,
        componentId: ingredients.componentId,
        quantity: ingredients.quantity,
        optional: ingredients.optional,
        name: ingredientCatalog.name,
        category: ingredientCatalog.category,
      })
      .from(ingredients)
      .innerJoin(ingredientCatalog, eq(ingredients.catalogId, ingredientCatalog.id))
      .where(eq(ingredients.recipeId, recipe.id)),
    db.select().from(mealRatings).where(eq(mealRatings.recipeId, recipe.id)),
    getAvgRating(recipe.id),
    getAvoidanceFlags(recipe.id),
  ]);

  const serialized = await serializeRecipe(recipe, { withComputed: false });
  const needToBuy = recipeIngredients.filter((i) => NEED_TO_BUY_CATEGORIES.includes(i.category as never));
  const probablyHave = recipeIngredients.filter((i) => !NEED_TO_BUY_CATEGORIES.includes(i.category as never));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{serialized.name}</h1>
        {serialized.description && (
          <p className="mt-1 text-muted-foreground">{serialized.description}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {serialized.complexity !== null && <ComplexityBadge complexity={serialized.complexity} />}
          {serialized.cuisine && (
            <span className="text-sm capitalize text-muted-foreground">{serialized.cuisine}</span>
          )}
          {avgRating !== null && <span className="text-sm">★ {avgRating.toFixed(1)}</span>}
          <span className="text-sm text-muted-foreground">
            Prep {serialized.prepMinutes ?? 0}min · Cook {serialized.cookMinutes ?? 0}min · Serves{" "}
            {serialized.servings}
          </span>
        </div>
        <div className="mt-2">
          <AvoidanceFlagList flags={avoidanceFlags} />
        </div>
      </div>

      {components.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-medium">Components</h2>
          <div className="space-y-2">
            {components.map((component) => (
              <div key={component.id} className="rounded-md border p-3">
                <p className="text-sm font-medium">{component.label}</p>
                <p className="text-xs uppercase text-muted-foreground">{component.role}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-lg font-medium">Ingredients</h2>
        <details open className="mb-2 rounded-md border p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Need to buy ({needToBuy.length})
          </summary>
          <ul className="mt-2 space-y-1 text-sm">
            {needToBuy.map((i) => (
              <li key={i.id}>
                {i.name} {i.quantity ? `— ${i.quantity}` : ""} {i.optional ? "(optional)" : ""}
              </li>
            ))}
          </ul>
        </details>
        <details className="rounded-md border p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Probably have ({probablyHave.length})
          </summary>
          <ul className="mt-2 space-y-1 text-sm">
            {probablyHave.map((i) => (
              <li key={i.id}>
                {i.name} {i.quantity ? `— ${i.quantity}` : ""} {i.optional ? "(optional)" : ""}
              </li>
            ))}
          </ul>
        </details>
      </section>

      {serialized.instructions && (
        <section>
          <h2 className="mb-2 text-lg font-medium">Instructions</h2>
          <div className="whitespace-pre-line rounded-md border p-4 text-sm leading-relaxed">
            {serialized.instructions}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-lg font-medium">Ratings</h2>
        <ul className="mb-4 space-y-1 text-sm">
          {ratings.map((rating) => (
            <li key={rating.id}>
              {"★".repeat(rating.rating)} — {rating.ratedBy}
              {rating.cookedOn ? ` on ${rating.cookedOn}` : ""}
              {rating.notes ? `: ${rating.notes}` : ""}
            </li>
          ))}
          {ratings.length === 0 && (
            <li className="text-muted-foreground">No ratings yet.</li>
          )}
        </ul>
        <RatingForm recipeId={recipe.id} />
      </section>
    </div>
  );
}
