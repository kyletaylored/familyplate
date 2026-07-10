import type { CollectionConfig } from 'payload'
import { requireRole } from '../access/roles'

// Household roster — first-class identity other features (recipe/rating
// authorship) attribute to. A row optionally links to a `users` login via
// `user`; most rows (kids) have no login. Ported from
// apps/server/src/lib/db/schema.ts's family_members table.
export const FamilyMembers: CollectionConfig = {
  slug: 'family-members',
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
      name: 'isKid',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'avatarColor',
      type: 'text',
      defaultValue: '#6366f1',
    },
    {
      name: 'icon',
      type: 'text',
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      hasMany: false,
    },
  ],
}
