import type { CollectionConfig } from 'payload'
import { AVOIDANCE_SEVERITIES } from '@familyplate/shared'
import { requireRole } from '../access/roles'

// Ported from apps/server/src/lib/db/schema.ts's member_avoidances table.
export const MemberAvoidances: CollectionConfig = {
  slug: 'member-avoidances',
  admin: {
    useAsTitle: 'avoidanceValue',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: requireRole('family_manager'),
    update: requireRole('family_manager'),
    delete: requireRole('family_manager'),
  },
  fields: [
    {
      name: 'member',
      type: 'relationship',
      relationTo: 'family-members',
      required: true,
      hasMany: false,
    },
    {
      name: 'avoidanceValue',
      type: 'text',
      required: true,
      admin: {
        description: 'Substring matched against ingredient-catalog.nameNormalized',
      },
    },
    {
      name: 'reason',
      type: 'text',
    },
    {
      name: 'severity',
      type: 'select',
      required: true,
      defaultValue: 'avoid',
      options: AVOIDANCE_SEVERITIES.map((severity) => ({ label: severity, value: severity })),
    },
  ],
}
