import type { Endpoint } from 'payload'
import bcrypt from 'bcryptjs'
import { signMobileToken } from '../access/mobileAuthStrategy'

// Mirrors the old app's POST /api/auth/login for the mobile client — same
// identifier (username or email) + password check against the same
// bcrypt-hashed passwordHash field the Credentials provider uses, but
// mints a long-lived Bearer JWT (see mobileAuthStrategy.ts) instead of a
// browser session cookie, since React Native's fetch has no cookie jar.
export const mobileLoginEndpoint: Endpoint = {
  method: 'post',
  path: '/mobile-login',
  handler: async (req) => {
    const body = ((await req.json?.()) ?? {}) as { username?: string; password?: string }
    if (!body.username || !body.password) {
      return Response.json({ errors: [{ message: 'username and password are required' }] }, { status: 400 })
    }

    const { docs } = await req.payload.find({
      collection: 'users',
      where: {
        or: [{ email: { equals: body.username } }, { username: { equals: body.username } }],
      },
      overrideAccess: true,
    })
    const user = docs[0]
    if (!user?.passwordHash) {
      return Response.json({ errors: [{ message: 'Invalid username or password' }] }, { status: 401 })
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash)
    if (!valid) {
      return Response.json({ errors: [{ message: 'Invalid username or password' }] }, { status: 401 })
    }

    const token = await signMobileToken(user.id)
    return Response.json({ data: { token } })
  },
}
