import type { GlobalConfig } from 'payload'
import { requireRole } from '../access/roles'
import { encryptedTextField } from '../access/encryptedField'

// Third-party API keys and SMTP credentials, encrypted at rest — ported
// from apps/server's settings table (GEMINI_API_KEY_ENC/IV,
// PEXELS_API_KEY_ENC/IV, SMTP_PASSWORD_ENC/IV, etc.), collapsed into one
// JSON-encoded {encrypted, iv} value per field instead of two separate
// settings rows, via encryptedTextField()'s beforeChange hook.
//
// Google OAuth client ID/secret are NOT here, unlike the old app's
// DB-overridable pattern — payload-authjs's authjsPlugin takes a static
// NextAuthConfig at payload.config.ts build time, before any Payload
// instance (and therefore this Global) exists to query, so a DB override
// isn't straightforwardly wireable the way it was in the old app's
// per-request getAuthOptions(). Google OAuth stays env-var-only
// (GOOGLE_CLIENT_ID/SECRET) until/unless that constraint is worked around.
export const Integrations: GlobalConfig = {
  slug: 'integrations',
  access: {
    read: ({ req }) => Boolean(req.user),
    update: requireRole('admin'),
  },
  fields: [
    encryptedTextField('geminiApiKey', 'Gemini API key'),
    encryptedTextField('pexelsApiKey', 'Pexels API key'),
    {
      name: 'smtpHost',
      type: 'text',
    },
    {
      name: 'smtpPort',
      type: 'number',
      defaultValue: 587,
    },
    {
      name: 'smtpUser',
      type: 'text',
    },
    {
      name: 'smtpFrom',
      type: 'text',
    },
    {
      name: 'smtpSecure',
      type: 'checkbox',
      defaultValue: false,
    },
    encryptedTextField('smtpPassword', 'SMTP password'),
  ],
}
