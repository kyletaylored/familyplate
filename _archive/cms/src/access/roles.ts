import type { Access } from 'payload'

export type Role = 'admin' | 'family_manager' | 'household_member'

const ROLE_RANK: Record<Role, number> = {
  household_member: 0,
  family_manager: 1,
  admin: 2,
}

function normalizeRole(role: unknown): Role {
  return role === 'admin' || role === 'family_manager' || role === 'household_member'
    ? role
    : 'household_member'
}

export function hasRole(user: { role?: unknown } | null | undefined, minimum: Role): boolean {
  if (!user) return false
  return ROLE_RANK[normalizeRole(user.role)] >= ROLE_RANK[minimum]
}

// Payload access-control functions — ported from the old app's
// requireRole()/hasRole() (apps/server/src/lib/auth/rbac.ts), expressed at
// the collection level instead of per-route. Same tiers, same meaning:
// admin > family_manager > household_member.
export const requireRole =
  (minimum: Role): Access =>
  ({ req }) =>
    hasRole(req.user, minimum)
