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

  // Payload does NOT re-apply each field's `defaultValue` on update when a
  // field is simply omitted from the payload — omitted fields are left
  // untouched (confirmed: an empty `data: {}` update is a no-op merge, not a
  // reset). Every field has to be explicitly written back to its documented
  // default, mirroring apps/server's DEFAULT_SETTINGS re-insert on reset.
  await payload.updateGlobal({
    slug: 'household-settings',
    data: {
      householdName: 'Our Family',
      complexityWeekdayMax: 5,
      complexityWeekendMax: 5,
      nutritionGoals: null,
      gcalEnabled: false,
      gcalCalendarId: 'primary',
      gcalMealTime: '18:30',
      gcalPrepReminderMins: 30,
      kidsModePinHash: null,
    },
    overrideAccess: true,
  })
  await payload.updateGlobal({
    slug: 'integrations',
    data: {
      geminiApiKey: null,
      pexelsApiKey: null,
      smtpHost: null,
      smtpPort: 587,
      smtpUser: null,
      smtpFrom: null,
      smtpSecure: false,
      smtpPassword: null,
    },
    overrideAccess: true,
  })
}

export async function runFactoryReset(payload: Payload, mode: FactoryResetMode): Promise<void> {
  if (mode === 'full') {
    await factoryResetFull(payload)
  } else {
    await factoryResetDataOnly(payload)
  }
}
