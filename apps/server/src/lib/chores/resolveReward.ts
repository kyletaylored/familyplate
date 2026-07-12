import type { Chore, FamilyMember } from "@/lib/db/schema";

// Resolves which currency (and how much of it) a completion earns, from the
// completing member's own preference against what the chore actually
// offers — so the same chore can pay a points-preferring kid and a
// currency-preferring kid differently. Falls back to whichever the chore
// offers if the member's preference isn't available on it (e.g. a
// currency-only chore always pays currency, regardless of preference).
export function resolveReward(
  chore: Pick<Chore, "pointsValue" | "currencyValueCents">,
  member: Pick<FamilyMember, "rewardPreference">,
): { rewardType: "points" | "currency"; rewardAmount: number } {
  const prefersCurrency = member.rewardPreference === "currency";

  if (prefersCurrency && chore.currencyValueCents != null) {
    return { rewardType: "currency", rewardAmount: chore.currencyValueCents };
  }
  if (!prefersCurrency && chore.pointsValue != null) {
    return { rewardType: "points", rewardAmount: chore.pointsValue };
  }
  // Preference not offered on this chore — use whichever it does offer.
  if (chore.pointsValue != null) {
    return { rewardType: "points", rewardAmount: chore.pointsValue };
  }
  return { rewardType: "currency", rewardAmount: chore.currencyValueCents ?? 0 };
}
