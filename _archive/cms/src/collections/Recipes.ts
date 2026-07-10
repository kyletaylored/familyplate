import type { CollectionConfig } from 'payload'
import { CUISINES, FOOD_GROUPS } from '@familyplate/shared'
import { requireRole } from '../access/roles'

// Ported from apps/server/src/lib/db/schema.ts's recipes table. imageUrl
// stays a plain text field (not a Payload upload relationship) since it can
// be either an external Pexels URL or a locally-uploaded path — matching
// the old app's dual-source design (lib/images/pexels.ts + uploads.ts).
export const Recipes: CollectionConfig = {
  slug: 'recipes',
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
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'instructions',
      type: 'textarea',
      admin: {
        description: 'Markdown — numbered/bulleted lines are parsed into structured steps for display and JSON-LD.',
      },
    },
    {
      name: 'servings',
      type: 'number',
      defaultValue: 4,
    },
    {
      name: 'prepMinutes',
      type: 'number',
    },
    {
      name: 'cookMinutes',
      type: 'number',
    },
    {
      name: 'complexity',
      type: 'number',
      min: 1,
      max: 5,
    },
    {
      name: 'kidFriendly',
      type: 'checkbox',
      defaultValue: true,
    },
    {
      name: 'cuisine',
      type: 'select',
      options: CUISINES.map((cuisine) => ({ label: cuisine, value: cuisine })),
    },
    {
      name: 'foodGroups',
      type: 'select',
      hasMany: true,
      options: FOOD_GROUPS.map((group) => ({ label: group, value: group })),
    },
    {
      name: 'tags',
      type: 'text',
      hasMany: true,
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'user',
      options: [
        { label: 'User', value: 'user' },
        { label: 'AI', value: 'ai' },
      ],
    },
    {
      name: 'imageUrl',
      type: 'text',
    },
    {
      name: 'createdByMember',
      type: 'relationship',
      relationTo: 'family-members',
      hasMany: false,
      admin: {
        description: 'Null for AI-generated recipes with no human author.',
      },
    },
  ],
}
