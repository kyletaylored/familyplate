import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireUser } from '@/lib/auth/session'
import { hasRole } from '@/access/roles'
import { PageHeader } from '@/components/ui/primitives'
import { SettingsForm } from './settings-form'

export default async function SettingsPage() {
  const user = await requireUser()
  if (!hasRole(user, 'admin')) redirect('/planner')

  const payload = await getPayload({ config })
  const householdSettings = await payload.findGlobal({ slug: 'household-settings', overrideAccess: true })
  const integrations = await payload.findGlobal({ slug: 'integrations', overrideAccess: true })

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" />
      <SettingsForm
        householdSettings={{
          householdName: householdSettings.householdName ?? '',
          complexityWeekdayMax: householdSettings.complexityWeekdayMax ?? 5,
          complexityWeekendMax: householdSettings.complexityWeekendMax ?? 5,
        }}
        smtpConfigured={Boolean(integrations.smtpHost)}
      />
    </div>
  )
}
