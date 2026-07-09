import type { CollectionConfig } from 'payload'
import bcrypt from 'bcryptjs'
import { ROLES } from '@familyplate/shared'
import { requireRole } from '../access/roles'
import { mobileAuthStrategy } from '../access/mobileAuthStrategy'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  // payload-authjs's plugin (see payload.config.ts) reads this `auth` object
  // if it's already one (rather than the boolean `true` shorthand) and
  // merges its own Auth.js strategy into `strategies` alongside whatever's
  // here — this is what lets the web (Auth.js session) and mobile (JWT
  // Bearer) login paths coexist without one disabling the other.
  auth: {
    strategies: [mobileAuthStrategy],
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: requireRole('admin'),
    update: requireRole('admin'),
    delete: requireRole('admin'),
  },
  hooks: {
    beforeDelete: [
      async ({ req, id }) => {
        const target = await req.payload.findByID({ collection: 'users', id, overrideAccess: true })
        if (target.role !== 'admin') return
        const { totalDocs: otherAdmins } = await req.payload.find({
          collection: 'users',
          where: { and: [{ role: { equals: 'admin' } }, { id: { not_equals: id } }] },
          limit: 0,
          overrideAccess: true,
        })
        if (otherAdmins === 0) {
          throw new Error('Cannot delete the last remaining admin')
        }
      },
    ],
    beforeChange: [
      async ({ req, data, originalDoc }) => {
        if (originalDoc?.role === 'admin' && data.role && data.role !== 'admin') {
          const { totalDocs: otherAdmins } = await req.payload.find({
            collection: 'users',
            where: { and: [{ role: { equals: 'admin' } }, { id: { not_equals: originalDoc.id } }] },
            limit: 0,
            overrideAccess: true,
          })
          if (otherAdmins === 0) {
            throw new Error('Cannot demote the last remaining admin')
          }
        }
        return data
      },
    ],
  },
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
