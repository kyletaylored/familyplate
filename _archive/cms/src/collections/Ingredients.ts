import type { CollectionConfig } from 'payload'
import { requireRole } from '../access/roles'

// Per-recipe ingredient line items. Ported from
// apps/server/src/lib/db/schema.ts's ingredients table.
export const Ingredients: CollectionConfig = {
  slug: 'ingredients',
  admin: {
    useAsTitle: 'quantity',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: requireRole('family_manager'),
    update: requireRole('family_manager'),
    delete: requireRole('family_manager'),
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
      name: 'catalogItem',
      type: 'relationship',
      relationTo: 'ingredient-catalog',
      required: true,
      hasMany: false,
    },
    {
      name: 'component',
      type: 'relationship',
      relationTo: 'recipe-components',
      hasMany: false,
    },
    {
      name: 'quantity',
      type: 'text',
      admin: {
        description: 'e.g. "2 cups"',
      },
    },
    {
      name: 'optional',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}
