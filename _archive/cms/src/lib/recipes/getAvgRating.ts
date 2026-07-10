import type { Payload } from 'payload'

// Ported from apps/server/src/lib/recipes/serialize.ts's getAvgRating —
// same shape, Payload local API instead of a raw Drizzle avg() query.
export async function getAvgRating(payload: Payload, recipeId: number): Promise<number | null> {
  const { docs } = await payload.find({
    collection: 'meal-ratings',
    where: { recipe: { equals: recipeId } },
    pagination: false,
  })
  if (docs.length === 0) return null
  const sum = docs.reduce((total, doc) => total + doc.rating, 0)
  return sum / docs.length
}
