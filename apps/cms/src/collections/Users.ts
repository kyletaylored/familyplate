import type { CollectionConfig } from 'payload'
import bcrypt from 'bcryptjs'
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
      name: 'username',
      type: 'text',
      unique: true,
      admin: {
        description: 'Optional — login accepts either username or email.',
      },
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
    // Payload's own local strategy is disabled (see payload.config.ts —
    // NextAuth/payload-authjs is the only session mechanism), so it no
    // longer manages a password field. This is a separate, hand-rolled
    // credential used by auth.config.ts's Credentials provider, bcrypt-
    // hashed the same way the old app's lib/auth/password.ts did.
    {
      name: 'passwordHash',
      type: 'text',
      access: {
        read: () => false,
      },
      hooks: {
        beforeChange: [
          async ({ value }) => {
            if (!value || typeof value !== 'string') return value
            if (value.startsWith('$2')) return value // already hashed
            return bcrypt.hash(value, 12)
          },
        ],
      },
    },
  ],
}
