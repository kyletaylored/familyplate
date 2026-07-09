'use client'

import { signOut } from 'next-auth/react'

export function LogoutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="mt-1 block text-xs text-gray-400 hover:text-gray-700"
    >
      Sign out
    </button>
  )
}
