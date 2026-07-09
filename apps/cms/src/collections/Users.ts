import type { CollectionConfig } from 'payload'
import { ROLES } from '@familyplate/shared'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [
    // Email added by default
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'household_member',
      options: ROLES.map((role) => ({ label: role, value: role })),
      // Only an admin can change roles — enforced here (field-level access),
      // more granular than the old app's route-level requireRole() checks.
      access: {
        update: ({ req }) => req.user?.role === 'admin',
      },
    },
  ],
}
