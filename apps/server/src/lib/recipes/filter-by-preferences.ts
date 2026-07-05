import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  ingredients,
  ingredientCatalog,
  memberAvoidances,
  familyMembers,
} from "@/lib/db/schema";
import type { AvoidanceFlag } from "@familyplate/shared";

export async function getAvoidanceFlags(recipeId: string): Promise<AvoidanceFlag[]> {
  const recipeIngredients = await db
    .select({ nameNormalized: ingredientCatalog.nameNormalized })
    .from(ingredients)
    .innerJoin(ingredientCatalog, eq(ingredients.catalogId, ingredientCatalog.id))
    .where(eq(ingredients.recipeId, recipeId));

  const avoidances = await db
    .select({
      memberId: memberAvoidances.memberId,
      memberName: familyMembers.name,
      avoidanceValue: memberAvoidances.avoidanceValue,
      severity: memberAvoidances.severity,
    })
    .from(memberAvoidances)
    .innerJoin(familyMembers, eq(memberAvoidances.memberId, familyMembers.id));

  const flags: AvoidanceFlag[] = [];
  const seen = new Set<string>();

  for (const avoidance of avoidances) {
    const needle = avoidance.avoidanceValue.toLowerCase();
    const matches = recipeIngredients.some((ingredient) =>
      ingredient.nameNormalized.includes(needle),
    );
    if (!matches) continue;

    const dedupeKey = `${avoidance.memberId}:${avoidance.avoidanceValue}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    flags.push({
      memberId: avoidance.memberId,
      memberName: avoidance.memberName,
      avoidanceValue: avoidance.avoidanceValue,
      severity: avoidance.severity as "dislike" | "avoid",
    });
  }

  return flags;
}

export async function hasHardAvoidance(
  recipeId: string,
  kidOnly = false,
): Promise<boolean> {
  const flags = await getAvoidanceFlags(recipeId);
  if (!kidOnly) return flags.some((flag) => flag.severity === "avoid");

  const kids = await db
    .select({ id: familyMembers.id })
    .from(familyMembers)
    .where(eq(familyMembers.isKid, 1));
  const kidIds = new Set(kids.map((k) => k.id));

  return flags.some(
    (flag) => flag.severity === "avoid" && kidIds.has(flag.memberId),
  );
}
