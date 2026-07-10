import type { CollectionConfig } from 'payload'

// Weekly "kid's choice" recipe picks per member. Ported from
// apps/server/src/lib/db/schema.ts's kids_picks table. Self-service, same
// as meal ratings — any authenticated user (including Kids Mode) can pick.
export const KidsPicks: CollectionConfig = {
  slug: 'kids-picks',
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
      name: 'recipe',
      type: 'relationship',
      relationTo: 'recipes',
      required: true,
      hasMany: false,
    },
    {
      name: 'member',
      type: 'relationship',
      relationTo: 'family-members',
      required: true,
      hasMany: false,
    },
    {
      name: 'weekStart',
      type: 'date',
      required: true,
    },
  ],
}
