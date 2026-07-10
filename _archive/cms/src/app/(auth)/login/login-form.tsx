'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { Button, Input } from '@/components/ui/primitives'

export function LoginForm() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const result = await signIn('credentials', {
      identifier,
      password,
      redirect: false,
    })
    setSubmitting(false)
    if (result?.error) {
      setError('Wrong username/email or password')
      return
    }
    window.location.href = '/planner'
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <label className="block text-sm font-medium">
        Username or email
        <Input
          className="mt-1"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          autoComplete="username"
        />
      </label>
      <label className="block text-sm font-medium">
        Password
        <Input
          type="password"
          className="mt-1"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
      </label>
      <Button type="submit" className="w-full" disabled={submitting || !identifier.trim() || !password}>
        {submitting ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  )
}
