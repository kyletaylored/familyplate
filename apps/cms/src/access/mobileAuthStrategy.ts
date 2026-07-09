import type { AuthStrategy } from 'payload'
import { SignJWT, jwtVerify } from 'jose'

const MOBILE_TOKEN_EXPIRY = '30d'

function getSecret(): Uint8Array {
  const secret = process.env.PAYLOAD_SECRET || ''
  return new TextEncoder().encode(secret)
}

// Payload/NextAuth's session model relies on a browser-style cookie jar,
// which React Native's `fetch` doesn't provide. Rather than bolting cookie-jar
// emulation onto the mobile client, this gives it what it already expects:
// a long-lived Bearer token it stores itself (matching apps/mobile's existing
// SecureStore + `Authorization: Bearer` pattern from the old app) — verified
// independently of the web session, alongside (not instead of) the Auth.js
// strategy the web login uses.
export async function signMobileToken(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(MOBILE_TOKEN_EXPIRY)
    .sign(getSecret())
}

export const mobileAuthStrategy: AuthStrategy = {
  name: 'mobile-jwt',
  authenticate: async ({ headers, payload }) => {
    const authHeader = headers.get('authorization')
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null
    if (!token) return { user: null }

    try {
      const { payload: claims } = await jwtVerify(token, getSecret())
      const userId = claims.userId as string
      const user = await payload.findByID({ collection: 'users', id: userId, overrideAccess: true })
      if (!user) return { user: null }
      return { user: { ...user, collection: 'users', _strategy: 'mobile-jwt' } }
    } catch {
      return { user: null }
    }
  },
}
