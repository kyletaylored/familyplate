import type { CollectionConfig } from 'payload'

// Ported from apps/server/src/lib/db/schema.ts's meal_ratings table. Rating
// a recipe is self-service in the old app — any authenticated user can rate,
// not just family managers.
export const MealRatings: CollectionConfig = {
  slug: 'meal-ratings',
  admin: {
    useAsTitle: 'ratedBy',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'recipe',
      type: 'relationship',
      relationTo: 'recipes',
      required: true,
      hasMany: false,
    },
    {
      name: 'rating',
      type: 'number',
      required: true,
      min: 1,
      max: 5,
    },
    {
      name: 'ratedBy',
      type: 'text',
      required: true,
      admin: {
        description: '"family" or a member name',
      },
    },
    {
      name: 'ratedByMember',
      type: 'relationship',
      relationTo: 'family-members',
      hasMany: false,
      admin: {
        description: 'Populated when the rater is a specific linked member.',
      },
    },
    {
      name: 'notes',
      type: 'textarea',
    },
    {
      name: 'cookedOn',
      type: 'date',
    },
  ],
}
