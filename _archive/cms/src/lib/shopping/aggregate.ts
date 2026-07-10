import type { Payload } from 'payload'
import { NEED_TO_BUY_CATEGORIES, CHECK_PANTRY_CATEGORIES } from '@familyplate/shared'

export interface ShoppingItem {
  name: string
  quantity: string
  category: string
  ambiguous: boolean
  sourceRecipes: string[]
}

export interface ShoppingList {
  weekStart: string
  needToBuy: ShoppingItem[]
  checkPantry: ShoppingItem[]
}

interface AggregatedItem {
  name: string
  nameNormalized: string
  category: string
  quantities: string[]
  sourceRecipes: string[]
}

const QUANTITY_PATTERN = /^(\d+(?:\.\d+)?)\s*([a-zA-Z]*)/

function summarizeQuantities(quantities: string[]): { quantity: string; ambiguous: boolean } {
  const parsed = quantities.map((q) => {
    const match = QUANTITY_PATTERN.exec(q.trim())
    return match ? { amount: Number(match[1]), unit: match[2].toLowerCase() } : null
  })

  const allParsed = parsed.every((p) => p !== null)
  const firstUnit = allParsed ? parsed[0]!.unit : ''
  const sameUnit = allParsed && firstUnit !== '' && parsed.every((p) => p!.unit === firstUnit)

  if (sameUnit) {
    const sum = parsed.reduce((total, p) => total + p!.amount, 0)
    return { quantity: `${sum} ${firstUnit}`, ambiguous: false }
  }

  return { quantity: quantities.join(' + '), ambiguous: true }
}

// Ported from apps/server/src/lib/shopping/aggregate.ts — same aggregation
// logic (sum matching units, flag mismatched ones as ambiguous, bucket by
// category), Payload local API instead of Drizzle joins.
export async function aggregateShoppingList(payload: Payload, weekStart: string): Promise<ShoppingList> {
  // Payload's `date` field stores a full ISO datetime even when only a date
  // was provided (e.g. "2026-07-06T00:00:00.000Z"), so an `equals` match
  // against a plain "YYYY-MM-DD" string never matches — `like` against the
  // date-only prefix does.
  const { docs: plans } = await payload.find({
    collection: 'meal-plans',
    where: { weekStart: { like: weekStart } },
    limit: 1,
  })
  const plan = plans[0]

  const itemsMap = new Map<string, AggregatedItem>()

  if (plan) {
    const { docs: entries } = await payload.find({
      collection: 'meal-plan-entries',
      where: { plan: { equals: plan.id }, mealSlot: { equals: 'dinner' } },
      depth: 1,
      pagination: false,
    })

    for (const entry of entries) {
      const recipeId = typeof entry.recipe === 'object' ? entry.recipe.id : entry.recipe
      const recipeName = typeof entry.recipe === 'object' ? entry.recipe.name : ''

      const { docs: recipeIngredients } = await payload.find({
        collection: 'ingredients',
        where: { recipe: { equals: recipeId } },
        depth: 2,
        pagination: false,
      })

      for (const ingredient of recipeIngredients) {
        if (typeof ingredient.catalogItem !== 'object' || !ingredient.catalogItem) continue
        const catalogItem = ingredient.catalogItem
        const key = catalogItem.nameNormalized
        const quantity = ingredient.quantity ?? ''

        const existing = itemsMap.get(key)
        if (existing) {
          existing.quantities.push(quantity)
          if (recipeName && !existing.sourceRecipes.includes(recipeName)) {
            existing.sourceRecipes.push(recipeName)
          }
        } else {
          itemsMap.set(key, {
            name: catalogItem.name,
            nameNormalized: catalogItem.nameNormalized,
            category: catalogItem.category,
            quantities: [quantity],
            sourceRecipes: recipeName ? [recipeName] : [],
          })
        }
      }
    }
  }

  const needToBuy: ShoppingItem[] = []
  const checkPantry: ShoppingItem[] = []

  for (const item of itemsMap.values()) {
    const { quantity, ambiguous } = summarizeQuantities(item.quantities)
    const shoppingItem: ShoppingItem = {
      name: item.name,
      quantity,
      category: item.category,
      ambiguous,
      sourceRecipes: item.sourceRecipes,
    }

    if ((NEED_TO_BUY_CATEGORIES as readonly string[]).includes(item.category)) {
      needToBuy.push(shoppingItem)
    } else if ((CHECK_PANTRY_CATEGORIES as readonly string[]).includes(item.category)) {
      checkPantry.push(shoppingItem)
    } else {
      needToBuy.push(shoppingItem)
    }
  }

  needToBuy.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
  checkPantry.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))

  return { weekStart, needToBuy, checkPantry }
}
