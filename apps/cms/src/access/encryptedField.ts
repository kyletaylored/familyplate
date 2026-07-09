import type { Field } from 'payload'
import { encryptSecret, decryptSecret } from '../lib/crypto'

// A text field that's encrypted at rest (AES-256-GCM, same cipher as the old
// app's lib/crypto.ts) and never readable through the API/admin UI — same
// "never included in API responses" rule as the old app's settings table.
// Use `retrieveEncryptedGlobalField()` below for the one legitimate
// server-side read (e.g. actually calling the Gemini API).
export function encryptedTextField(name: string, label?: string): Field {
  return {
    name,
    type: 'text',
    label,
    access: {
      read: () => false,
    },
    hooks: {
      beforeChange: [
        ({ value }) => {
          if (!value || typeof value !== 'string') return value
          const { encrypted, iv } = encryptSecret(value)
          return JSON.stringify({ encrypted, iv })
        },
      ],
    },
  }
}

// Bypasses the field's `read: () => false` access control — only call this
// from trusted server-side code (a custom endpoint, a lib function), never
// expose its result directly in an API response.
export async function retrieveEncryptedGlobalField<T extends string>(
  payload: import('payload').Payload,
  globalSlug: string,
  fieldName: T,
): Promise<string | null> {
  const doc = (await payload.findGlobal({ slug: globalSlug as never, overrideAccess: true })) as Record<
    string,
    unknown
  >
  const raw = doc[fieldName]
  if (!raw || typeof raw !== 'string') return null
  const { encrypted, iv } = JSON.parse(raw) as { encrypted: string; iv: string }
  return decryptSecret(encrypted, iv)
}
