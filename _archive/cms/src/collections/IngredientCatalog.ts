import type { CollectionConfig } from 'payload'
import { INGREDIENT_CATEGORIES } from '@familyplate/shared'
import { requireRole } from '../access/roles'

// Master ingredient list, normalized name + category. Ported from
// apps/server/src/lib/db/schema.ts's ingredient_catalog table.
export const IngredientCatalog: CollectionConfig = {
  slug: 'ingredient-catalog',
  admin: {
    useAsTitle: 'name',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: requireRole('family_manager'),
    update: requireRole('family_manager'),
    delete: requireRole('family_manager'),
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'nameNormalized',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description: 'Lowercase, trimmed — used for de-duplication lookups.',
      },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: INGREDIENT_CATEGORIES.map((category) => ({ label: category, value: category })),
    },
    {
      name: 'isBuiltin',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}
