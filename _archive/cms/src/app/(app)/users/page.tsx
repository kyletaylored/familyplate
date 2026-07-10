import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireUser } from '@/lib/auth/session'
import { hasRole } from '@/access/roles'
import { PageHeader } from '@/components/ui/primitives'
import { UsersTable } from './users-table'

export default async function UsersPage() {
  const currentUser = await requireUser()
  if (!hasRole(currentUser, 'admin')) redirect('/planner')

  const payload = await getPayload({ config })
  const { docs: users } = await payload.find({ collection: 'users', pagination: false, overrideAccess: true })

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Users"
        description="Manage logins and roles — admins have full access, family managers can manage recipes and family, household members can plan and rate."
      />
      <UsersTable
        users={users.map((u) => ({ id: u.id, name: u.name, username: u.username ?? null, email: u.email, role: u.role }))}
        currentUserId={currentUser.id}
      />
    </div>
  )
}
