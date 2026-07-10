import type { CollectionConfig } from 'payload'
import { ROLES } from '@familyplate/shared'
import { requireRole } from '../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  // Payload's own native local strategy (email/username + password) is the
  // real session mechanism for /admin, the web app's own /login page, and
  // the mobile app's Bearer-token requests. payload-authjs (see
  // payload.config.ts) merges its own Auth.js strategy into this same
  // `strategies` array, so Google OAuth keeps working alongside standard
  // login rather than replacing it.
  auth: {
    loginWithUsername: {
      allowEmailLogin: true,
      requireUsername: false,
    },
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
    // email, username, and password fields are auto-injected by Payload's
    // native local strategy (`loginWithUsername` above) — declaring them
    // here would conflict with that auto-generation.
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
