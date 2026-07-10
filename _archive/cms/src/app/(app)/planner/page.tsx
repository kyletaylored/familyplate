import { getPayload } from 'payload'
import config from '@payload-config'
import { requireUser } from '@/lib/auth/session'
import { PageHeader } from '@/components/ui/primitives'
import { PlannerGrid } from './planner-grid'
import { PlannerActions } from './planner-actions'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function currentWeekMonday(): string {
  const now = new Date()
  const day = now.getUTCDay()
  const diff = (day === 0 ? -6 : 1) - day
  now.setUTCDate(now.getUTCDate() + diff)
  return now.toISOString().slice(0, 10)
}

export default async function PlannerPage() {
  await requireUser()
  const payload = await getPayload({ config })
  const weekStart = currentWeekMonday()

  const { docs: plans } = await payload.find({
    collection: 'meal-plans',
    where: { weekStart: { like: weekStart } },
    limit: 1,
  })
  let plan = plans[0]
  if (!plan) {
    plan = await payload.create({ collection: 'meal-plans', data: { weekStart }, overrideAccess: true })
  }

  const { docs: entries } = await payload.find({
    collection: 'meal-plan-entries',
    where: { plan: { equals: plan.id }, mealSlot: { equals: 'dinner' } },
    depth: 1,
    pagination: false,
  })

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <PageHeader title="This week's plan" description={`Week of ${weekStart}`} />
        <PlannerActions planId={plan.id} />
      </div>
      <PlannerGrid days={DAYS} entries={entries} />
    </div>
  )
}
