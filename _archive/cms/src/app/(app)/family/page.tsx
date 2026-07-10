import { getPayload } from 'payload'
import config from '@payload-config'
import { requireUser } from '@/lib/auth/session'
import { hasRole } from '@/access/roles'
import { PageHeader } from '@/components/ui/primitives'
import { FamilyMembersSection } from './family-members-section'

export default async function FamilyPage() {
  const user = await requireUser()
  const isAdmin = hasRole(user, 'admin') || hasRole(user, 'family_manager')

  const payload = await getPayload({ config })
  const { docs: members } = await payload.find({ collection: 'family-members', pagination: false, depth: 1 })
  const membersWithAvoidances = await Promise.all(
    members.map(async (member) => {
      const { docs: avoidances } = await payload.find({
        collection: 'member-avoidances',
        where: { member: { equals: member.id } },
        pagination: false,
      })
      return { ...member, avoidances }
    }),
  )

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Family"
        description="Manage who's in your household — names, icons, and what they avoid eating."
      />
      <FamilyMembersSection members={membersWithAvoidances} canManage={isAdmin} />
    </div>
  )
}
