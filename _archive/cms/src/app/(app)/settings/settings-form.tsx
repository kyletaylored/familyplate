'use client'

import { useState } from 'react'
import { Input, Button, Card } from '@/components/ui/primitives'

export function SettingsForm({
  householdSettings,
  smtpConfigured,
}: {
  householdSettings: { householdName: string; complexityWeekdayMax: number; complexityWeekendMax: number }
  smtpConfigured: boolean
}) {
  const [householdName, setHouseholdName] = useState(householdSettings.householdName)
  const [weekdayMax, setWeekdayMax] = useState(String(householdSettings.complexityWeekdayMax))
  const [weekendMax, setWeekendMax] = useState(String(householdSettings.complexityWeekendMax))
  const [smtpHost, setSmtpHost] = useState('')
  const [smtpUser, setSmtpUser] = useState('')
  const [smtpPassword, setSmtpPassword] = useState('')
  const [smtpFrom, setSmtpFrom] = useState('')
  const [saving, setSaving] = useState(false)
  const [savingSmtp, setSavingSmtp] = useState(false)

  async function saveHousehold(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await fetch('/api/globals/household-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        householdName,
        complexityWeekdayMax: Number(weekdayMax),
        complexityWeekendMax: Number(weekendMax),
      }),
    })
    setSaving(false)
  }

  async function saveSmtp() {
    setSavingSmtp(true)
    await fetch('/api/globals/integrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        smtpHost,
        smtpUser,
        smtpPassword,
        smtpFrom,
        smtpPort: 587,
        smtpSecure: false,
      }),
    })
    setSavingSmtp(false)
    setSmtpPassword('')
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="mb-3 font-medium">Household &amp; meal planning</h2>
        <form onSubmit={saveHousehold} className="space-y-3">
          <label className="block text-sm">
            Household name
            <Input className="mt-1" value={householdName} onChange={(e) => setHouseholdName(e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Weekday complexity max
              <Input
                type="number"
                min={1}
                max={5}
                className="mt-1"
                value={weekdayMax}
                onChange={(e) => setWeekdayMax(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              Weekend complexity max
              <Input
                type="number"
                min={1}
                max={5}
                className="mt-1"
                value={weekendMax}
                onChange={(e) => setWeekendMax(e.target.value)}
              />
            </label>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save settings'}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 font-medium">Email (SMTP)</h2>
        <p className="mb-3 text-xs text-gray-500">
          {smtpConfigured ? 'Currently configured.' : 'Not configured yet.'}
        </p>
        <div className="space-y-3">
          <label className="block text-sm">
            Host
            <Input className="mt-1" value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} />
          </label>
          <label className="block text-sm">
            Username
            <Input className="mt-1" value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} />
          </label>
          <label className="block text-sm">
            Password
            <Input
              type="password"
              className="mt-1"
              value={smtpPassword}
              onChange={(e) => setSmtpPassword(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            From address
            <Input className="mt-1" value={smtpFrom} onChange={(e) => setSmtpFrom(e.target.value)} />
          </label>
          <Button onClick={saveSmtp} disabled={savingSmtp}>
            {savingSmtp ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
