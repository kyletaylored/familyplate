import type { GlobalConfig } from 'payload'
import bcrypt from 'bcryptjs'
import { requireRole } from '../access/roles'

// Non-secret household config — ported from apps/server's `settings` table
// (the plain-value rows; encrypted API keys live in the separate
// Integrations global). kidsModePinHash is hashed via a beforeChange hook,
// same bcrypt approach as the old app's kids-pin route, and is write-only
// (never returned by the API) since it's still a credential even though
// it's not a third-party secret.
export const HouseholdSettings: GlobalConfig = {
  slug: 'household-settings',
  access: {
    read: ({ req }) => Boolean(req.user),
    update: requireRole('admin'),
  },
  fields: [
    {
      name: 'householdName',
      type: 'text',
      defaultValue: 'Our Family',
    },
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
    {
      name: 'gcalEnabled',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'gcalCalendarId',
      type: 'text',
      defaultValue: 'primary',
    },
    {
      name: 'gcalMealTime',
      type: 'text',
      defaultValue: '18:30',
    },
    {
      name: 'gcalPrepReminderMins',
      type: 'number',
      defaultValue: 30,
    },
    {
      name: 'kidsModePinHash',
      type: 'text',
      access: {
        read: () => false,
      },
      hooks: {
        beforeChange: [
          async ({ value }) => {
            if (!value || typeof value !== 'string') return value
            // Already a bcrypt hash (e.g. re-saving the global without
            // changing the PIN) — don't double-hash.
            if (value.startsWith('$2')) return value
            return bcrypt.hash(value, 10)
          },
        ],
      },
    },
  ],
}
