'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Input, Button } from '@/components/ui/primitives'

type Role = 'admin' | 'family_manager' | 'household_member'
const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  family_manager: 'Family manager',
  household_member: 'Household member',
}

interface UserRow {
  id: string
  name: string
  username: string | null
  email?: string | null
  role?: string | null
}

export function UsersTable({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('household_member')
  const [saving, setSaving] = useState(false)

  async function changeRole(id: string, newRole: string) {
    await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole }),
    })
    router.refresh()
  }

  async function removeUser(id: string) {
    await fetch(`/api/users/${id}`, { method: 'DELETE' })
    router.refresh()
  }

  async function createUser() {
    setSaving(true)
    await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, username, email, passwordHash: password, role }),
    })
    setSaving(false)
    setAdding(false)
    setName('')
    setUsername('')
    setEmail('')
    setPassword('')
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Username</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t">
                <td className="px-3 py-2">
                  {user.name}
                  {user.id === currentUserId && <span className="ml-2 text-xs text-gray-400">(you)</span>}
                </td>
                <td className="px-3 py-2 text-gray-500">{user.username ?? '—'}</td>
                <td className="px-3 py-2">
                  <select
                    className="rounded-md border border-gray-300 px-2 py-1 text-sm"
                    value={user.role ?? 'household_member'}
                    onChange={(e) => changeRole(user.id, e.target.value)}
                  >
                    {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2 text-right">
                  <button onClick={() => removeUser(user.id)} className="text-xs text-gray-400 hover:text-red-600">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {adding ? (
        <div className="space-y-3 rounded-lg border p-4">
          <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <select
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <Button onClick={createUser} disabled={saving || !name.trim() || password.length < 8}>
              {saving ? 'Creating...' : 'Create user'}
            </Button>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setAdding(true)}>
          + Add user
        </Button>
      )}
    </div>
  )
}
