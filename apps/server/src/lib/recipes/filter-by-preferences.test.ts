import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { getAvoidanceFlags, hasHardAvoidance } from "./filter-by-preferences";
import {
  createCatalogItem,
  createRecipe,
  addIngredient,
  createFamilyMember,
  addAvoidance,
} from "@/test/fixtures";

// Each test uses a unique token in both the ingredient name and the
// avoidance value so that avoidances inserted by other tests in this file
// (which share one sqlite db per test file) can never substring-match this
// test's ingredients.
function uniqueToken(): string {
  return randomUUID().slice(0, 8);
}

describe("getAvoidanceFlags", () => {
  it("matches substring (an avoidance matches within a longer ingredient name)", async () => {
    const token = uniqueToken();
    const shrimpId = await createCatalogItem(`garlic shrimp ${token}`, "protein");
    const recipe = await createRecipe({ name: "Garlic Shrimp Pasta" });
    await addIngredient(recipe, shrimpId, "1 lb");
    const member = await createFamilyMember("Kid A", 1);
    await addAvoidance(member, `shrimp ${token}`, "avoid");

    const flags = await getAvoidanceFlags(recipe);
    expect(flags).toHaveLength(1);
    expect(flags[0].avoidanceValue).toBe(`shrimp ${token}`);
  });

  it("is case insensitive", async () => {
    const token = uniqueToken();
    const steakId = await createCatalogItem(`ribeye steak ${token}`, "protein");
    const recipe = await createRecipe({ name: "Steak Dinner" });
    await addIngredient(recipe, steakId, "1");
    const member = await createFamilyMember("Kid B", 1);
    await addAvoidance(member, `STEAK ${token.toUpperCase()}`, "avoid");

    const flags = await getAvoidanceFlags(recipe);
    expect(flags).toHaveLength(1);
  });

  it("returns correct severity", async () => {
    const token = uniqueToken();
    const oliveId = await createCatalogItem(`kalamata olives ${token}`, "pantry");
    const recipe = await createRecipe({ name: "Greek Salad" });
    await addIngredient(recipe, oliveId, "0.5 cup");
    const member = await createFamilyMember("Parent", 0);
    await addAvoidance(member, `olives ${token}`, "dislike");

    const flags = await getAvoidanceFlags(recipe);
    expect(flags).toHaveLength(1);
    expect(flags[0].severity).toBe("dislike");
  });

  it("returns an empty array when no avoidances match", async () => {
    const token = uniqueToken();
    const riceId = await createCatalogItem(`jasmine rice ${token}`, "grain");
    const recipe = await createRecipe({ name: "Plain Rice" });
    await addIngredient(recipe, riceId, "2 cups");
    const member = await createFamilyMember("Kid C", 1);
    await addAvoidance(member, `shrimp ${uniqueToken()}`, "avoid");

    const flags = await getAvoidanceFlags(recipe);
    expect(flags).toHaveLength(0);
  });

  it("deduplicates by member + avoidance value", async () => {
    const token = uniqueToken();
    const shrimpId = await createCatalogItem(`shrimp scampi ${token}`, "protein");
    const shrimpId2 = await createCatalogItem(`shrimp cocktail ${token}`, "protein");
    const recipe = await createRecipe({ name: "Double Shrimp" });
    await addIngredient(recipe, shrimpId, "1 lb");
    await addIngredient(recipe, shrimpId2, "0.5 lb");
    const member = await createFamilyMember("Kid D", 1);
    // Both ingredient names embed the same token, so a single avoidance on
    // that token matches twice — dedup should still collapse it to one flag.
    await addAvoidance(member, token, "avoid");

    const flags = await getAvoidanceFlags(recipe);
    expect(flags).toHaveLength(1);
  });
});

describe("hasHardAvoidance", () => {
  it("returns true when an avoid-severity flag exists", async () => {
    const token = uniqueToken();
    const shrimpId = await createCatalogItem(`jumbo shrimp ${token}`, "protein");
    const recipe = await createRecipe({ name: "Shrimp Boil" });
    await addIngredient(recipe, shrimpId, "1 lb");
    const member = await createFamilyMember("Kid E", 1);
    await addAvoidance(member, `shrimp ${token}`, "avoid");

    expect(await hasHardAvoidance(recipe)).toBe(true);
  });

  it("returns false when only dislike-severity flags exist", async () => {
    const token = uniqueToken();
    const mushroomId = await createCatalogItem(`shiitake mushrooms ${token}`, "fresh");
    const recipe = await createRecipe({ name: "Mushroom Soup" });
    await addIngredient(recipe, mushroomId, "1 cup");
    const member = await createFamilyMember("Parent 2", 0);
    await addAvoidance(member, `mushroom ${token}`, "dislike");

    expect(await hasHardAvoidance(recipe)).toBe(false);
  });

  it("respects kidOnly filter", async () => {
    const token = uniqueToken();
    const steakId = await createCatalogItem(`porterhouse steak ${token}`, "protein");
    const recipe = await createRecipe({ name: "Steak Night" });
    await addIngredient(recipe, steakId, "1");
    const adult = await createFamilyMember("Adult Only", 0);
    await addAvoidance(adult, `steak ${token}`, "avoid");

    expect(await hasHardAvoidance(recipe, true)).toBe(false);
    expect(await hasHardAvoidance(recipe, false)).toBe(true);
  });
});
