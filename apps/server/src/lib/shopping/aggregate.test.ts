import { describe, it, expect } from "vitest";
import { aggregateShoppingList } from "./aggregate";
import {
  createCatalogItem,
  createRecipe,
  addIngredient,
  createPlan,
  addEntry,
} from "@/test/fixtures";

describe("aggregateShoppingList", () => {
  it("sums matching units", async () => {
    const weekStart = "2025-02-03";
    const flourId = await createCatalogItem("flour", "grain");
    const recipeA = await createRecipe({ name: "Recipe A" });
    const recipeB = await createRecipe({ name: "Recipe B" });
    await addIngredient(recipeA, flourId, "2 cups");
    await addIngredient(recipeB, flourId, "1 cups");
    const planId = await createPlan(weekStart);
    await addEntry(planId, recipeA, 0);
    await addEntry(planId, recipeB, 1);

    const list = await aggregateShoppingList(weekStart);
    const flour = [...list.needToBuy, ...list.checkPantry].find((i) => i.name === "flour");
    expect(flour).toBeDefined();
    expect(flour!.quantity).toBe("3 cups");
    expect(flour!.ambiguous).toBe(false);
  });

  it("flags mismatched units", async () => {
    const weekStart = "2025-02-10";
    const chickenId = await createCatalogItem("chicken breast", "protein");
    const recipeA = await createRecipe({ name: "Recipe C" });
    const recipeB = await createRecipe({ name: "Recipe D" });
    await addIngredient(recipeA, chickenId, "1 lb");
    await addIngredient(recipeB, chickenId, "2 cups");
    const planId = await createPlan(weekStart);
    await addEntry(planId, recipeA, 0);
    await addEntry(planId, recipeB, 1);

    const list = await aggregateShoppingList(weekStart);
    const chicken = list.needToBuy.find((i) => i.name === "chicken breast");
    expect(chicken).toBeDefined();
    expect(chicken!.ambiguous).toBe(true);
    expect(chicken!.quantity).toBe("1 lb + 2 cups");
  });

  it("never drops an ingredient, even with a blank quantity", async () => {
    const weekStart = "2025-02-17";
    const saltId = await createCatalogItem("salt", "spice");
    const recipe = await createRecipe({ name: "Recipe E" });
    await addIngredient(recipe, saltId, null);
    const planId = await createPlan(weekStart);
    await addEntry(planId, recipe, 0);

    const list = await aggregateShoppingList(weekStart);
    const salt = [...list.needToBuy, ...list.checkPantry].find((i) => i.name === "salt");
    expect(salt).toBeDefined();
  });

  it("splits into correct sections: fresh/protein → needToBuy, staple → checkPantry", async () => {
    const weekStart = "2025-02-24";
    const broccoliId = await createCatalogItem("broccoli", "fresh");
    const riceId = await createCatalogItem("rice", "staple");
    const recipe = await createRecipe({ name: "Recipe F" });
    await addIngredient(recipe, broccoliId, "1 lb");
    await addIngredient(recipe, riceId, "2 cups");
    const planId = await createPlan(weekStart);
    await addEntry(planId, recipe, 0);

    const list = await aggregateShoppingList(weekStart);
    expect(list.needToBuy.some((i) => i.name === "broccoli")).toBe(true);
    expect(list.checkPantry.some((i) => i.name === "rice")).toBe(true);
    expect(list.needToBuy.some((i) => i.name === "rice")).toBe(false);
  });

  it("ignores non-dinner meal slots", async () => {
    const weekStart = "2025-03-03";
    const eggId = await createCatalogItem("eggs", "protein");
    const recipe = await createRecipe({ name: "Breakfast Recipe" });
    await addIngredient(recipe, eggId, "2");
    const planId = await createPlan(weekStart);
    await addEntry(planId, recipe, 0, "breakfast");

    const list = await aggregateShoppingList(weekStart);
    expect(list.needToBuy.some((i) => i.name === "eggs")).toBe(false);
  });
});
