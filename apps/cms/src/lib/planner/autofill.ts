import type { Payload } from 'payload'
import { getAvgRating } from '../recipes/getAvgRating'
import { getAvoidanceFlags } from '../recipes/getAvoidanceFlags'

const RECENTLY_COOKED_WINDOW_DAYS = 14

function weightedRandomPick<T>(items: Array<{ item: T; score: number }>): T {
  const positiveScores = items.map((entry) => Math.max(entry.score, 0.01))
  const total = positiveScores.reduce((sum, s) => sum + s, 0)
  let roll = Math.random() * total
  for (let i = 0; i < items.length; i++) {
    roll -= positiveScores[i]
    if (roll <= 0) return items[i].item
  }
  return items[items.length - 1].item
}

// Ported from apps/server/src/lib/planner/autofill.ts — same scoring
// algorithm (avoid recently-cooked, respect complexity caps, boost
// underrepresented food groups and kid-friendly recipes, penalize
// disliked ingredients, weighted-random pick from the top 5), Payload
// local API instead of Drizzle.
export async function autofillPlan(
  payload: Payload,
  planId: number,
  overwriteExisting: boolean,
) {
  const plan = await payload.findByID({ collection: 'meal-plans', id: planId })
  if (!plan) throw new Error('Meal plan not found')

  const { docs: existingEntries } = await payload.find({
    collection: 'meal-plan-entries',
    where: { plan: { equals: planId } },
    depth: 1,
    pagination: false,
  })
  const existingDinnerDays = new Set(
    existingEntries.filter((e) => e.mealSlot === 'dinner').map((e) => e.dayOfWeek),
  )

  const targetDays: number[] = []
  for (let day = 0; day <= 6; day++) {
    if (!overwriteExisting && existingDinnerDays.has(day)) continue
    targetDays.push(day)
  }

  const householdSettings = await payload.findGlobal({ slug: 'household-settings' })
  const weekdayMax = householdSettings.complexityWeekdayMax ?? 5
  const weekendMax = householdSettings.complexityWeekendMax ?? 5

  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - RECENTLY_COOKED_WINDOW_DAYS)
  const cutoffIso = cutoff.toISOString().slice(0, 10)
  const { docs: recentRatings } = await payload.find({
    collection: 'meal-ratings',
    where: { cookedOn: { greater_than_equal: cutoffIso } },
    depth: 0,
    pagination: false,
  })
  const recentlyCooked = new Set(
    recentRatings.map((r) => (typeof r.recipe === 'object' ? r.recipe.id : r.recipe)),
  )

  const nutritionGoals = householdSettings.nutritionGoals ?? {}
  const foodGroupCounts: Record<string, number> = {}
  for (const entry of existingEntries) {
    if (entry.mealSlot !== 'dinner') continue
    const recipe = typeof entry.recipe === 'object' ? entry.recipe : null
    for (const group of recipe?.foodGroups ?? []) {
      foodGroupCounts[group] = (foodGroupCounts[group] ?? 0) + 1
    }
  }

  function underrepresentedGroups(): Set<string> {
    const underrepresented = new Set<string>()
    for (const [group, goal] of Object.entries(nutritionGoals as Record<string, number>)) {
      const groupKey = group.replace(/_per_week$/, '')
      if ((foodGroupCounts[groupKey] ?? 0) < goal) underrepresented.add(groupKey)
    }
    return underrepresented
  }

  const { docs: allRecipes } = await payload.find({ collection: 'recipes', pagination: false })
  const hardAvoidedByRecipe = new Map<number, boolean>()
  const dislikedByRecipe = new Map<number, boolean>()
  for (const recipe of allRecipes) {
    const flags = await getAvoidanceFlags(payload, recipe.id)
    hardAvoidedByRecipe.set(recipe.id, flags.some((f) => f.severity === 'avoid'))
    dislikedByRecipe.set(recipe.id, flags.some((f) => f.severity === 'dislike'))
  }

  const created: Array<Awaited<ReturnType<typeof payload.create>>> = []

  for (const day of targetDays) {
    const maxComplexity = day <= 4 ? weekdayMax : weekendMax
    const underrepresented = underrepresentedGroups()

    const candidates = allRecipes.filter((recipe) => {
      if ((recipe.complexity ?? 1) > maxComplexity) return false
      if (recentlyCooked.has(recipe.id)) return false
      if (hardAvoidedByRecipe.get(recipe.id)) return false
      return true
    })

    if (candidates.length === 0) continue

    const scored = await Promise.all(
      candidates.map(async (recipe) => {
        const avgRating = (await getAvgRating(payload, recipe.id)) ?? 0
        let score = avgRating * 20
        const foodGroups = recipe.foodGroups ?? []
        if (foodGroups.some((g) => underrepresented.has(g))) score += 15
        if (recipe.kidFriendly) score += 10
        if (dislikedByRecipe.get(recipe.id)) score -= 30
        return { item: recipe, score }
      }),
    )

    scored.sort((a, b) => b.score - a.score)
    const top5 = scored.slice(0, 5)
    const chosen = weightedRandomPick(top5)

    if (overwriteExisting) {
      const { docs: toDelete } = await payload.find({
        collection: 'meal-plan-entries',
        where: {
          plan: { equals: planId },
          dayOfWeek: { equals: day },
          mealSlot: { equals: 'dinner' },
        },
      })
      for (const doc of toDelete) {
        await payload.delete({ collection: 'meal-plan-entries', id: doc.id })
      }
    }

    const entry = await payload.create({
      collection: 'meal-plan-entries',
      data: {
        plan: planId,
        recipe: chosen.id,
        dayOfWeek: day,
        mealSlot: 'dinner',
      },
    })
    created.push(entry)

    for (const group of chosen.foodGroups ?? []) {
      foodGroupCounts[group] = (foodGroupCounts[group] ?? 0) + 1
    }
  }

  return created
}
