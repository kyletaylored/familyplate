import type { Payload } from 'payload'

export type FactoryResetMode = 'data-only' | 'full'

const HOUSEHOLD_DATA_COLLECTIONS = [
  'kids-picks',
  'meal-plan-entries',
  'meal-plans',
  'meal-ratings',
  'ingredients',
  'recipe-components',
  'recipes',
  'ingredient-catalog',
  'member-avoidances',
  'family-members',
] as const

// Ported from apps/server/src/lib/db/factory-reset.ts — same two modes,
// same deletion order (children before parents, since several relationships
// here are ordinary FKs without cascading delete behavior at the DB level).
// Payload's local API `delete` with a `where` clause replaces the old app's
// raw `db.delete(table)` calls.
async function wipeHouseholdData(payload: Payload): Promise<void> {
  for (const collection of HOUSEHOLD_DATA_COLLECTIONS) {
    await payload.delete({ collection, where: {} })
  }
  // TODO (Phase 6): also clear uploaded recipe/avatar images once the Media
  // collection is wired into recipe/profile fields the same way the old
  // app's lib/images/uploads.ts writes next to the SQLite file.
}

export async function factoryResetDataOnly(payload: Payload): Promise<void> {
  await wipeHouseholdData(payload)
}

export async function factoryResetFull(payload: Payload): Promise<void> {
  await wipeHouseholdData(payload)
  await payload.delete({ collection: 'users', where: {} })
  // TODO (Phase 6): reset the household-settings / integrations Globals back
  // to their defaults once those exist — for now this only wipes collection
  // data, matching what's actually built so far.
}

export async function runFactoryReset(payload: Payload, mode: FactoryResetMode): Promise<void> {
  if (mode === 'full') {
    await factoryResetFull(payload)
  } else {
    await factoryResetDataOnly(payload)
  }
}
