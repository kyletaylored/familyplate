import { redirect } from 'next/navigation'
import { getPayloadSession } from 'payload-authjs'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { User } from '@/payload-types'

// Thin wrapper matching the old app's requireUser() shape — redirect to
// /login if there's no valid session, otherwise return the full Payload
// user document (not just the session's minimal { id } shape).
export async function requireUser(): Promise<User> {
  const session = await getPayloadSession()
  if (!session?.user?.id) redirect('/login')

  const payload = await getPayload({ config })
  const user = await payload.findByID({ collection: 'users', id: session.user.id, overrideAccess: true })
  if (!user) redirect('/login')
  return user
}
