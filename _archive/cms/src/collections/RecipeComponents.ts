import type { CollectionConfig } from 'payload'
import { COMPONENT_ROLES } from '@familyplate/shared'
import { requireRole } from '../access/roles'

// Sub-parts of a recipe (e.g. "glaze") for swappable ingredient grouping.
// Ported from apps/server/src/lib/db/schema.ts's recipe_components table.
export const RecipeComponents: CollectionConfig = {
  slug: 'recipe-components',
  admin: {
    useAsTitle: 'label',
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
      name: 'role',
      type: 'select',
      required: true,
      options: COMPONENT_ROLES.map((role) => ({ label: role, value: role })),
    },
    {
      name: 'label',
      type: 'text',
      required: true,
      admin: {
        description: 'e.g. "Honey garlic glaze"',
      },
    },
    {
      name: 'swappable',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
    },
  ],
}
