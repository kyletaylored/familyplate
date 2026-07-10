'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input, Card } from '@/components/ui/primitives'
import type { FamilyMember, MemberAvoidance } from '@/payload-types'

type MemberWithAvoidances = FamilyMember & { avoidances: MemberAvoidance[] }

export function FamilyMembersSection({
  members,
  canManage,
}: {
  members: MemberWithAvoidances[]
  canManage: boolean
}) {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [avoidanceDrafts, setAvoidanceDrafts] = useState<Record<number, string>>({})

  async function addMember() {
    if (!newName.trim()) return
    await fetch('/api/family-members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName }),
    })
    setNewName('')
    setAdding(false)
    router.refresh()
  }

  async function removeMember(id: number) {
    await fetch(`/api/family-members/${id}`, { method: 'DELETE' })
    router.refresh()
  }

  async function addAvoidance(memberId: number) {
    const value = avoidanceDrafts[memberId]?.trim()
    if (!value) return
    await fetch('/api/member-avoidances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member: memberId, avoidanceValue: value, severity: 'avoid' }),
    })
    setAvoidanceDrafts((d) => ({ ...d, [memberId]: '' }))
    router.refresh()
  }

  async function removeAvoidance(avoidanceId: number) {
    await fetch(`/api/member-avoidances/${avoidanceId}`, { method: 'DELETE' })
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {members.map((member) => (
          <Card key={member.id}>
            <div className="mb-2 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span
                  className="h-10 w-10 rounded-full"
                  style={{ backgroundColor: member.avatarColor ?? '#6366f1' }}
                  aria-hidden
                />
                <div>
                  <p className="font-medium">{member.name}</p>
                  {member.isKid && <span className="text-xs text-gray-500">Kid</span>}
                </div>
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => removeMember(member.id)}
                  className="text-xs text-gray-400 hover:text-red-600"
                >
                  Remove
                </button>
              )}
            </div>
            <ul className="mb-2 flex flex-wrap gap-1">
              {member.avoidances.map((avoidance) => (
                <li
                  key={avoidance.id}
                  className="flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700"
                >
                  {avoidance.avoidanceValue}
                  {canManage && (
                    <button type="button" onClick={() => removeAvoidance(avoidance.id)}>
                      ×
                    </button>
                  )}
                </li>
              ))}
              {member.avoidances.length === 0 && (
                <li className="text-xs text-gray-400">No avoidances</li>
              )}
            </ul>
            {canManage && (
              <div className="flex gap-2">
                <Input
                  placeholder="Add avoidance"
                  className="h-8 text-xs"
                  value={avoidanceDrafts[member.id] ?? ''}
                  onChange={(e) => setAvoidanceDrafts((d) => ({ ...d, [member.id]: e.target.value }))}
                />
                <Button variant="outline" className="h-8 px-2 text-xs" onClick={() => addAvoidance(member.id)}>
                  Add
                </Button>
              </div>
            )}
          </Card>
        ))}

        {canManage &&
          (adding ? (
            <Card>
              <Input
                placeholder="Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="mb-2"
              />
              <div className="flex gap-2">
                <Button onClick={addMember}>Save</Button>
                <Button variant="ghost" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
              </div>
            </Card>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-gray-400 hover:border-green-600 hover:text-green-600"
            >
              + Add family member
            </button>
          ))}
      </div>
    </div>
  )
}
