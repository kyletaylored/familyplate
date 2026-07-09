import type { CollectionConfig } from 'payload'
import { MEAL_SLOTS } from '@familyplate/shared'

// Individual recipe assignments to a day/slot within a plan. Ported from
// apps/server/src/lib/db/schema.ts's meal_plan_entries table.
export const MealPlanEntries: CollectionConfig = {
  slug: 'meal-plan-entries',
  admin: {
    useAsTitle: 'mealSlot',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'plan',
      type: 'relationship',
      relationTo: 'meal-plans',
      required: true,
      hasMany: false,
    },
    {
      name: 'recipe',
      type: 'relationship',
      relationTo: 'recipes',
      required: true,
      hasMany: false,
    },
    {
      name: 'dayOfWeek',
      type: 'number',
      required: true,
      min: 0,
      max: 6,
      admin: {
        description: '0=Mon, 6=Sun',
      },
    },
    {
      name: 'mealSlot',
      type: 'select',
      required: true,
      options: MEAL_SLOTS.map((slot) => ({ label: slot, value: slot })),
    },
    {
      name: 'complexityOverride',
      type: 'number',
      min: 1,
      max: 5,
    },
    {
      name: 'gcalEventId',
      type: 'text',
    },
  ],
}
