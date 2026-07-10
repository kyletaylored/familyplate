import { getPayload } from 'payload'
import config from '../../src/payload.config.js'

export const testUser = {
  name: 'Test User',
  email: 'dev@payloadcms.com',
  password: 'test',
}

/**
 * Seeds a test user for e2e admin tests.
 */
export async function seedTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  // Delete existing test user if any
  await payload.delete({
    collection: 'users',
    where: {
      email: {
        equals: testUser.email,
      },
    },
  })

  // Create fresh test user. `password` isn't a real create-data field once
  // Payload's local auth strategy is disabled (see payload.config.ts —
  // NextAuth/payload-authjs is the only login path now), so Payload's own
  // generated types no longer model this shape cleanly. This template e2e
  // suite predates that decision and needs a real rework (create the test
  // user via the Auth.js adapter instead) as a follow-up — not blocking
  // Phase 3's actual deliverable (collections + RBAC).
  await payload.create({
    collection: 'users',
    data: testUser as never,
  })
}

/**
 * Cleans up test user after tests
 */
export async function cleanupTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.delete({
    collection: 'users',
    where: {
      email: {
        equals: testUser.email,
      },
    },
  })
}
