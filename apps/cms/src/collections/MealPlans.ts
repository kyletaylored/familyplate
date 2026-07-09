import type { CollectionConfig } from 'payload'

// Weekly meal plan headers. Ported from
// apps/server/src/lib/db/schema.ts's meal_plans table. Day-to-day planning
// stays open to any authenticated user (matches the old app's RBAC — meal
// plan entry CRUD was never gated behind family_manager).
export const MealPlans: CollectionConfig = {
  slug: 'meal-plans',
  admin: {
    useAsTitle: 'weekStart',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'weekStart',
      type: 'date',
      required: true,
      admin: {
        description: 'ISO date, must be a Monday.',
      },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      hasMany: false,
    },
    {
      name: 'notes',
      type: 'textarea',
    },
  ],
}
