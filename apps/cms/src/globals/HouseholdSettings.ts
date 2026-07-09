import type { GlobalConfig } from 'payload'
import { requireRole } from '../access/roles'

// Minimal for now — just what the autofill algorithm needs (Phase 5).
// Phase 6 expands this Global with household name, Google Calendar config,
// kids-mode PIN, and a separate encrypted "integrations" Global for
// third-party API keys — matching apps/server's settings table split
// between plain values and encrypted secrets.
export const HouseholdSettings: GlobalConfig = {
  slug: 'household-settings',
  access: {
    read: ({ req }) => Boolean(req.user),
    update: requireRole('admin'),
  },
  fields: [
    {
      name: 'complexityWeekdayMax',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 5,
    },
    {
      name: 'complexityWeekendMax',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 5,
    },
    {
      name: 'nutritionGoals',
      type: 'json',
      admin: {
        description: 'e.g. { "vegetable_per_week": 5, "protein_per_week": 4, "grain_per_week": 5 }',
      },
    },
  ],
}
