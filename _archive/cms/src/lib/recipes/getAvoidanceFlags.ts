import type { Payload } from 'payload'

export interface AvoidanceFlag {
  memberId: number
  memberName: string
  avoidanceValue: string
  severity: 'dislike' | 'avoid'
}

// Ported from apps/server/src/lib/recipes/filter-by-preferences.ts's
// getAvoidanceFlags — same substring-match logic against
// ingredient-catalog.nameNormalized, Payload local API instead of joins.
export async function getAvoidanceFlags(payload: Payload, recipeId: number): Promise<AvoidanceFlag[]> {
  const { docs: recipeIngredients } = await payload.find({
    collection: 'ingredients',
    where: { recipe: { equals: recipeId } },
    depth: 2,
    pagination: false,
  })

  const normalizedNames = recipeIngredients
    .map((ingredient) =>
      typeof ingredient.catalogItem === 'object' ? ingredient.catalogItem?.nameNormalized : undefined,
    )
    .filter((name): name is string => Boolean(name))

  const { docs: avoidances } = await payload.find({
    collection: 'member-avoidances',
    depth: 2,
    pagination: false,
  })

  const flags: AvoidanceFlag[] = []
  const seen = new Set<string>()

  for (const avoidance of avoidances) {
    if (typeof avoidance.member !== 'object' || !avoidance.member) continue
    const needle = avoidance.avoidanceValue.toLowerCase()
    const matches = normalizedNames.some((name) => name.includes(needle))
    if (!matches) continue

    const dedupeKey = `${avoidance.member.id}:${avoidance.avoidanceValue}`
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)

    flags.push({
      memberId: avoidance.member.id,
      memberName: avoidance.member.name,
      avoidanceValue: avoidance.avoidanceValue,
      severity: avoidance.severity as 'dislike' | 'avoid',
    })
  }

  return flags
}
