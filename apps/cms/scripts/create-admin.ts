// One-time bootstrap: apps/cms has no setup wizard (unlike the old
// apps/server) since Payload's own "create first admin" UI only works with
// its local password strategy, which this app disables in favor of
// NextAuth (see payload.config.ts). Run this once against a fresh
// database to create the first admin login.
//
// Usage: pnpm create-admin -- --name "Your Name" --username admin --email you@example.com --password "at least 8 chars"
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.js'

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`)
  return index !== -1 ? process.argv[index + 1] : undefined
}

async function main() {
  const name = arg('name')
  const username = arg('username')
  const email = arg('email')
  const password = arg('password')

  if (!name || !username || !email || !password) {
    console.error(
      'Usage: pnpm create-admin -- --name "Your Name" --username admin --email you@example.com --password "at least 8 chars"',
    )
    process.exit(1)
  }
  if (password.length < 8) {
    console.error('Password must be at least 8 characters.')
    process.exit(1)
  }

  const payload = await getPayload({ config })
  const user = await payload.create({
    collection: 'users',
    data: { name, username, email, role: 'admin', passwordHash: password },
    overrideAccess: true,
  })
  console.log(`Created admin user "${user.username}" (id: ${user.id}). You can now log in at /login.`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
